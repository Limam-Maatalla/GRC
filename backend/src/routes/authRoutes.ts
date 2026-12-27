import express, { Request, Response } from 'express';
import { protect, AuthenticatedRequest } from '../middleware/auth';
import { validateRequest } from '../middleware/validate';
import { asyncHandler } from '../middleware/errorHandler';
import { authLimiter, otpLimiter } from '../middleware/rateLimiter';
import {
  registerValidator,
  verifyRegistrationOtpValidator,
  resendRegistrationOtpValidator,
  loginValidator,
  forgotPasswordValidator,
  verifyResetOtpValidator,
  resetPasswordValidator,
} from '../validators/authValidator';
import {
  registerStaff,
  verifyRegistrationOtp,
  resendRegistrationOtp,
  forgotPassword,
  verifyResetOtp,
  resetPassword,
  loginStaff,
  getCurrentUser,
  logoutStaff,
} from '../controllers/authController';

const router = express.Router();

router.post(
  '/register',
  authLimiter,
  registerValidator,
  validateRequest,
  asyncHandler(registerStaff)
);

router.post(
  '/verify-registration-otp',
  otpLimiter,
  verifyRegistrationOtpValidator,
  validateRequest,
  asyncHandler(verifyRegistrationOtp)
);

router.post(
  '/resend-registration-otp',
  otpLimiter,
  resendRegistrationOtpValidator,
  validateRequest,
  asyncHandler(resendRegistrationOtp)
);

router.post(
  '/forgot-password',
  otpLimiter,
  forgotPasswordValidator,
  validateRequest,
  asyncHandler(forgotPassword)
);

router.post(
  '/verify-reset-otp',
  otpLimiter,
  verifyResetOtpValidator,
  validateRequest,
  asyncHandler(verifyResetOtp)
);

router.post(
  '/reset-password',
  otpLimiter,
  resetPasswordValidator,
  validateRequest,
  asyncHandler(resetPassword)
);

router.post(
  '/login',
  authLimiter,
  loginValidator,
  validateRequest,
  asyncHandler(loginStaff)
);

router.get(
  '/me',
  protect,
  asyncHandler((req: Request, res: Response) =>
    getCurrentUser(req as AuthenticatedRequest, res)
  )
);

router.post('/logout', protect, asyncHandler(logoutStaff));

export default router;
