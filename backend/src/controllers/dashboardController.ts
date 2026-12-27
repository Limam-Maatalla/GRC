import { Response } from 'express';
import Asset from '../models/Asset';
import Risk from '../models/Risk';
import { AuthenticatedRequest } from '../middleware/auth';

const CLASSIFICATION_ORDER = [
  'Restricted',
  'Confidential',
  'Internal',
  'Public',
  'Unclassified',
] as const;

export async function getDashboardSummary(
  _req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const [totalAssets, unclassifiedAssets, classificationAgg, risks] = await Promise.all([
    Asset.countDocuments(),
    Asset.countDocuments({ classification: 'Unclassified' }),
    Asset.aggregate<{ _id: string; count: number }>([
      { $group: { _id: '$classification', count: { $sum: 1 } } },
    ]),
    Risk.find({ status: { $ne: 'Closed' } })
      .populate('asset', 'name owner classification')
      .sort({ ale: -1 }),
  ]);

  const aggMap: Record<string, number> = {};
  for (const item of classificationAgg) {
    aggMap[item._id] = item.count;
  }

  const classificationDistribution = CLASSIFICATION_ORDER.map((level) => ({
    name: level,
    value: aggMap[level] || 0,
  }));

  const criticalRisks = risks.filter((r) => r.priority === 'Critical').length;
  const highRisks = risks.filter((r) => r.priority === 'High').length;
  const totalALE = Number(risks.reduce((sum, r) => sum + (r.ale || 0), 0).toFixed(2));

  const topElevatedRisks = risks
    .filter((r) => r.priority === 'Critical' || r.priority === 'High')
    .slice(0, 6);

  res.json({
    data: {
      kpis: {
        totalAssets,
        criticalRisks,
        highRisks,
        unclassifiedAssets,
        totalALE,
      },
      classificationDistribution,
      topElevatedRisks,
    },
  });
}
