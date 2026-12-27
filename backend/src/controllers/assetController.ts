import { Response } from 'express';
import Asset, { AssetCategoryType, AssetClassification } from '../models/Asset';
import Risk from '../models/Risk';
import { AuthenticatedRequest } from '../middleware/auth';
import { HttpError } from '../middleware/errorHandler';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function listAssets(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { classification, search } = req.query as {
    classification?: string;
    search?: string;
  };

  const filter: Record<string, unknown> = {};

  if (classification && classification !== 'ALL') {
    filter.classification = classification;
  }

  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ name: regex }, { owner: regex }, { department: regex }];
  }

  const assets = await Asset.find(filter).sort({ createdAt: -1 });
  res.json({ count: assets.length, data: assets });
}

export async function createAsset(req: AuthenticatedRequest, res: Response): Promise<void> {
  const payload = req.body as {
    name: string;
    assetType?: AssetCategoryType;
    owner: string;
    department?: string;
    classification?: AssetClassification;
    sensitivityScore?: number;
    assetValue?: number;
    description?: string;
  };

  const actorId = req.user?._id ?? req.staffMember?._id;

  const asset = await Asset.create({
    name: payload.name,
    assetType: payload.assetType,
    owner: payload.owner,
    department: payload.department,
    classification: payload.classification,
    sensitivityScore: payload.sensitivityScore,
    assetValue: payload.assetValue,
    description: payload.description,
    createdBy: actorId,
  });

  res.status(201).json({ message: 'Asset created successfully', data: asset });
}

export async function updateAsset(req: AuthenticatedRequest, res: Response): Promise<void> {
  const payload = req.body as {
    name?: string;
    assetType?: AssetCategoryType;
    owner?: string;
    department?: string;
    classification?: AssetClassification;
    sensitivityScore?: number;
    assetValue?: number;
    description?: string;
  };

  const updateFields: Record<string, unknown> = {};
  if (payload.name !== undefined) updateFields.name = payload.name;
  if (payload.assetType !== undefined) updateFields.assetType = payload.assetType;
  if (payload.owner !== undefined) updateFields.owner = payload.owner;
  if (payload.department !== undefined) updateFields.department = payload.department;
  if (payload.classification !== undefined) updateFields.classification = payload.classification;
  if (payload.sensitivityScore !== undefined) updateFields.sensitivityScore = payload.sensitivityScore;
  if (payload.assetValue !== undefined) updateFields.assetValue = payload.assetValue;
  if (payload.description !== undefined) updateFields.description = payload.description;

  const updated = await Asset.findByIdAndUpdate(req.params.id, updateFields, {
    new: true,
    runValidators: true,
  });

  if (!updated) {
    throw new HttpError(404, 'Asset not found');
  }

  res.json({ message: 'Asset updated successfully', data: updated });
}

export async function deleteAsset(req: AuthenticatedRequest, res: Response): Promise<void> {
  const asset = await Asset.findByIdAndDelete(req.params.id);
  if (!asset) {
    throw new HttpError(404, 'Asset not found');
  }

  await Risk.deleteMany({ asset: asset._id });
  res.json({ message: 'Asset and associated risks deleted successfully' });
}
