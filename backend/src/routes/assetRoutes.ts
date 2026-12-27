import express from 'express';
import { protect, authorize } from '../middleware/auth';
import { validateRequest } from '../middleware/validate';
import { asyncHandler } from '../middleware/errorHandler';
import {
  assetIdParamValidator,
  createAssetValidator,
  updateAssetValidator,
} from '../validators/assetValidator';
import {
  listAssets,
  createAsset,
  updateAsset,
  deleteAsset,
} from '../controllers/assetController';

const router = express.Router();

router.use(protect);

router.get('/', asyncHandler(listAssets));

router.post(
  '/',
  authorize('admin', 'analyst'),
  createAssetValidator,
  validateRequest,
  asyncHandler(createAsset)
);

router.put(
  '/:id',
  authorize('admin', 'analyst'),
  updateAssetValidator,
  validateRequest,
  asyncHandler(updateAsset)
);

router.delete(
  '/:id',
  authorize('admin'),
  assetIdParamValidator,
  validateRequest,
  asyncHandler(deleteAsset)
);

export default router;
