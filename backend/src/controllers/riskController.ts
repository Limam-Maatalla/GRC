import { Response } from 'express';
import Risk, {
  calculateRiskMetrics,
  RiskLifecycleStatus,
  ThreatCategoryType,
} from '../models/Risk';
import Asset from '../models/Asset';
import { AuthenticatedRequest } from '../middleware/auth';
import { HttpError } from '../middleware/errorHandler';

const PRIORITY_RANK: Record<string, number> = {
  Critical: 4,
  High: 3,
  Medium: 2,
  Low: 1,
};

export async function listRisks(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { priority, status } = req.query as { priority?: string; status?: string };
  const filter: Record<string, unknown> = {};

  if (priority && priority !== 'ALL') filter.priority = priority;
  if (status && status !== 'ALL') filter.status = status;

  const risks = await Risk.find(filter).populate('asset', 'name owner classification assetValue');

  risks.sort((a, b) => {
    const rankDiff = (PRIORITY_RANK[b.priority] || 0) - (PRIORITY_RANK[a.priority] || 0);
    if (rankDiff !== 0) return rankDiff;
    return b.ale - a.ale;
  });

  res.json({ count: risks.length, data: risks });
}

export async function createRisk(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { title, asset, threatCategory, assetValue, exposureFactor, aro, mitigationPlan } =
    req.body as {
      title: string;
      asset: string;
      threatCategory?: ThreatCategoryType;
      assetValue?: number;
      exposureFactor: number;
      aro: number;
      mitigationPlan?: string;
    };

  const linkedAsset = await Asset.findById(asset);
  if (!linkedAsset) {
    throw new HttpError(404, 'Referenced asset does not exist');
  }

  const effectiveAssetValue =
    assetValue !== undefined && assetValue !== null
      ? Number(assetValue)
      : Number(linkedAsset.assetValue);

  const actorId = req.user?._id ?? req.staffMember?._id;

  const risk = await Risk.create({
    title,
    asset,
    threatCategory: threatCategory || 'Unauthorized Access',
    assetValue: effectiveAssetValue,
    exposureFactor: Number(exposureFactor),
    aro: Number(aro),
    mitigationPlan: mitigationPlan || '',
    createdBy: actorId,
  });

  await risk.populate('asset', 'name owner classification assetValue');
  res.status(201).json({ message: 'Risk recorded with auto-calculated ALE', data: risk });
}

export async function updateRisk(req: AuthenticatedRequest, res: Response): Promise<void> {
  const existing = await Risk.findById(req.params.id);
  if (!existing) {
    throw new HttpError(404, 'Risk not found');
  }

  const bodyData = req.body as Partial<{
    title: string;
    threatCategory: ThreatCategoryType;
    assetValue: number;
    exposureFactor: number;
    aro: number;
    status: RiskLifecycleStatus;
    mitigationPlan: string;
  }>;

  const nextAV =
    bodyData.assetValue !== undefined ? Number(bodyData.assetValue) : existing.assetValue;
  const nextEF =
    bodyData.exposureFactor !== undefined
      ? Number(bodyData.exposureFactor)
      : existing.exposureFactor;
  const nextARO = bodyData.aro !== undefined ? Number(bodyData.aro) : existing.aro;
  const metrics = calculateRiskMetrics(nextAV, nextEF, nextARO);

  existing.title = bodyData.title ?? existing.title;
  existing.threatCategory = bodyData.threatCategory ?? existing.threatCategory;
  existing.assetValue = nextAV;
  existing.exposureFactor = nextEF;
  existing.aro = nextARO;
  existing.sle = metrics.sle;
  existing.ale = metrics.ale;
  existing.priority = metrics.priority;
  existing.status = bodyData.status ?? existing.status;
  existing.mitigationPlan = bodyData.mitigationPlan ?? existing.mitigationPlan;

  await existing.save();
  await existing.populate('asset', 'name owner classification assetValue');

  res.json({ message: 'Risk updated and ALE recalculated', data: existing });
}

export async function updateRiskStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { status } = req.body as { status: RiskLifecycleStatus };

  const updated = await Risk.findByIdAndUpdate(
    req.params.id,
    { status },
    { new: true, runValidators: true }
  ).populate('asset', 'name owner classification assetValue');

  if (!updated) {
    throw new HttpError(404, 'Risk not found');
  }

  res.json({ message: 'Risk status updated', data: updated });
}

export async function deleteRisk(req: AuthenticatedRequest, res: Response): Promise<void> {
  const deleted = await Risk.findByIdAndDelete(req.params.id);
  if (!deleted) {
    throw new HttpError(404, 'Risk not found');
  }

  res.json({ message: 'Risk deleted successfully' });
}
