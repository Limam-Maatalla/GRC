import express from 'express';
import { protect } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import { getDashboardSummary } from '../controllers/dashboardController';

const router = express.Router();

router.use(protect);

router.get('/summary', asyncHandler(getDashboardSummary));

export default router;
