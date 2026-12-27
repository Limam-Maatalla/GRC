import { body } from 'express-validator';

const emailRule = body('email')
  .trim()
  .isEmail()
  .withMessage('Valid email is required')
  .normalizeEmail();

const otpRule = body('otp')
  .trim()
  .matches(/^\d{6}$/)
  .withMessage('OTP must be a valid 6-digit code');

export const registerValidator = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  emailRule,
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters'),
  body('confirmPassword')
    .custom((value, { req }) => value === req.body.password)
    .withMessage('Password confirmation does not match'),
  body('role')
    .optional()
    .isIn(['admin', 'analyst', 'viewer'])
    .withMessage('Invalid role'),
];

export const verifyRegistrationOtpValidator = [emailRule, otpRule];

export const resendRegistrationOtpValidator = [emailRule];

export const loginValidator = [
  emailRule,
  body('password').notEmpty().withMessage('Password is required'),
];

export const forgotPasswordValidator = [emailRule];

export const verifyResetOtpValidator = [emailRule, otpRule];

export const resetPasswordValidator = [
  emailRule,
  otpRule,
  body('newPassword')
    .isLength({ min: 8 })
    .withMessage('New password must be at least 8 characters'),
];
