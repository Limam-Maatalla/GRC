import express from 'express';
import { protect, authorize } from '../middleware/auth';
import { validateRequest } from '../middleware/validate';
import { asyncHandler } from '../middleware/errorHandler';
import {
  riskIdParamValidator,
  createRiskValidator,
  updateRiskValidator,
  updateRiskStatusValidator,
} from '../validators/riskValidator';
import {
  listRisks,
  createRisk,
  updateRisk,
  updateRiskStatus,
  deleteRisk,
} from '../controllers/riskController';

const router = express.Router();

router.use(protect);

router.get('/', asyncHandler(listRisks));

router.post(
  '/',
  authorize('admin', 'analyst'),
  createRiskValidator,
  validateRequest,
  asyncHandler(createRisk)
);

router.put(
  '/:id',
  authorize('admin', 'analyst'),
  updateRiskValidator,
  validateRequest,
  asyncHandler(updateRisk)
);

router.patch(
  '/:id/status',
  authorize('admin', 'analyst'),
  updateRiskStatusValidator,
  validateRequest,
  asyncHandler(updateRiskStatus)
);

router.delete(
  '/:id',
  authorize('admin'),
  riskIdParamValidator,
  validateRequest,
  asyncHandler(deleteRisk)
);

export default router;
