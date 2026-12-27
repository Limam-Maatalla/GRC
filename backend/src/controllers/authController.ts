import crypto from 'crypto';
import { Request, Response } from 'express';
import StaffMember, { StaffRole, IStaffMember } from '../models/StaffMember';
import { AuthenticatedRequest } from '../middleware/auth';
import { HttpError } from '../middleware/errorHandler';
import { verifyEmailAuthenticity } from '../utils/emailVerifier';
import { generateToken } from '../services/tokenService';
import { hashOtp, issueAndSendOtp } from '../services/otpService';

const OTP_REGEX = /^\d{6}$/;
const MAX_OTP_ATTEMPTS = 5;
const LOGIN_ERROR_MESSAGE = 'أنت غير مسجل دخولك أو البيانات التي أدخلتها غير صحيحة';

const serializeUser = (member: IStaffMember) => ({
  id: member._id,
  name: member.name,
  email: member.email,
  role: member.role,
  isEmailVerified: member.isEmailVerified,
});

function isOtpFormatValid(otp: unknown): otp is string {
  return typeof otp === 'string' && OTP_REGEX.test(otp.trim());
}

function isHashMatch(expectedHash: string, candidateOtp: string): boolean {
  const actualHash = hashOtp(candidateOtp.trim());
  const expectedBuf = Buffer.from(expectedHash, 'utf8');
  const actualBuf = Buffer.from(actualHash, 'utf8');

  if (expectedBuf.length !== actualBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

function validateOtpState(params: {
  otp: unknown;
  hash?: string;
  expires?: Date;
  attempts?: number;
  expiredMessage: string;
  invalidMessage: string;
}): void {
  const { otp, hash, expires, attempts = 0, expiredMessage, invalidMessage } = params;

  if (!isOtpFormatValid(otp)) {
    throw new HttpError(400, invalidMessage);
  }
  if (!hash || !expires) {
    throw new HttpError(400, 'No active verification code found for this email');
  }
  if (attempts >= MAX_OTP_ATTEMPTS) {
    throw new HttpError(429, 'Too many invalid attempts. Please request a new code.');
  }
  if (expires.getTime() <= Date.now()) {
    throw new HttpError(400, expiredMessage);
  }
  if (!isHashMatch(hash, otp)) {
    throw new HttpError(400, invalidMessage);
  }
}

function getDevOtpHint(hint?: string): string | undefined {
  return process.env.NODE_ENV !== 'production' ? hint : undefined;
}

export async function registerStaff(req: Request, res: Response): Promise<void> {
  const { name, email, password, role } = req.body as {
    name: string;
    email: string;
    password: string;
    role?: StaffRole;
  };

  const normalizedEmail = email.trim().toLowerCase();

  const emailCheck = await verifyEmailAuthenticity(normalizedEmail);
  if (!emailCheck.valid) {
    throw new HttpError(400, emailCheck.reason || 'Email address is invalid or disposable');
  }

  const existing = await StaffMember.findOne({ email: normalizedEmail }).select(
    '+emailOtpHash +emailOtpExpires +emailOtpAttempts'
  );
  if (existing && existing.isEmailVerified) {
    throw new HttpError(409, 'Email is already registered for a staff member');
  }

  const otp = await issueAndSendOtp({
    email: normalizedEmail,
    subject: 'GRC Shield - Email Verification Code',
    label: 'email verification',
  });

  if (existing && !existing.isEmailVerified) {
    existing.name = name.trim();
    existing.password = password;
    existing.role = role || existing.role || 'viewer';
    existing.emailOtpHash = otp.hash;
    existing.emailOtpExpires = otp.expires;
    existing.emailOtpAttempts = 0;
    await existing.save();
  } else {
    await StaffMember.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: role || 'viewer',
      isEmailVerified: false,
      emailOtpHash: otp.hash,
      emailOtpExpires: otp.expires,
      emailOtpAttempts: 0,
    });
  }

  res.status(200).json({
    verificationRequired: true,
    message:
      'A 6-digit verification code has been sent to your email. Enter it to complete registration.',
    email: normalizedEmail,
    devOtpHint: getDevOtpHint(otp.devOtpHint),
  });
}

export async function verifyRegistrationOtp(req: Request, res: Response): Promise<void> {
  const { email, otp } = req.body as { email: string; otp: string };
  const normalizedEmail = email.trim().toLowerCase();

  const member = await StaffMember.findOne({ email: normalizedEmail }).select(
    '+emailOtpHash +emailOtpExpires +emailOtpAttempts'
  );

  if (!member) {
    throw new HttpError(404, 'No pending registration found for this email');
  }
  if (member.isEmailVerified) {
    res.json({
      token: generateToken(String(member._id)),
      user: serializeUser(member),
      message: 'Email is already verified.',
    });
    return;
  }

  try {
    validateOtpState({
      otp,
      hash: member.emailOtpHash,
      expires: member.emailOtpExpires,
      attempts: member.emailOtpAttempts,
      expiredMessage: 'Verification code has expired. Please request a new code.',
      invalidMessage: 'Invalid or fake email verification code',
    });
  } catch (err) {
    if (err instanceof HttpError && err.statusCode === 400 && member.emailOtpHash) {
      member.emailOtpAttempts = (member.emailOtpAttempts || 0) + 1;
      await member.save();
    }
    throw err;
  }

  member.isEmailVerified = true;
  member.emailVerifiedAt = new Date();
  member.emailOtpHash = undefined;
  member.emailOtpExpires = undefined;
  member.emailOtpAttempts = 0;
  member.lastLoginAt = new Date();
  await member.save();

  res.status(201).json({
    token: generateToken(String(member._id)),
    user: serializeUser(member),
    message: 'Email verified and account created successfully.',
  });
}

export async function resendRegistrationOtp(req: Request, res: Response): Promise<void> {
  const { email } = req.body as { email: string };
  const normalizedEmail = email.trim().toLowerCase();

  const emailCheck = await verifyEmailAuthenticity(normalizedEmail);
  if (!emailCheck.valid) {
    throw new HttpError(400, emailCheck.reason || 'Email address is invalid or disposable');
  }

  const member = await StaffMember.findOne({ email: normalizedEmail }).select(
    '+emailOtpHash +emailOtpExpires +emailOtpAttempts'
  );

  if (!member) {
    throw new HttpError(404, 'No pending registration found for this email');
  }
  if (member.isEmailVerified) {
    throw new HttpError(400, 'Email is already verified. You can log in directly.');
  }

  const otp = await issueAndSendOtp({
    email: member.email,
    subject: 'GRC Shield - Email Verification Code',
    label: 'email verification',
  });

  member.emailOtpHash = otp.hash;
  member.emailOtpExpires = otp.expires;
  member.emailOtpAttempts = 0;
  await member.save();

  res.json({
    verificationRequired: true,
    message: 'A new verification code has been sent to your email.',
    email: member.email,
    devOtpHint: getDevOtpHint(otp.devOtpHint),
  });
}

export async function forgotPassword(req: Request, res: Response): Promise<void> {
  const { email } = req.body as { email: string };
  const normalizedEmail = email.trim().toLowerCase();

  const member = await StaffMember.findOne({ email: normalizedEmail }).select(
    '+resetOtpHash +resetOtpExpires +resetOtpAttempts'
  );

  if (!member || !member.isEmailVerified) {
    res.status(200).json({
      message: 'If the email is registered and verified, a password reset code has been sent.',
    });
    return;
  }

  const otp = await issueAndSendOtp({
    email: member.email,
    subject: 'GRC Shield - Password Reset Code',
    label: 'password reset',
  });

  member.resetOtpHash = otp.hash;
  member.resetOtpExpires = otp.expires;
  member.resetOtpAttempts = 0;
  await member.save();

  res.status(200).json({
    message: 'If the email is registered and verified, a password reset code has been sent.',
    devOtpHint: getDevOtpHint(otp.devOtpHint),
  });
}

export async function verifyResetOtp(req: Request, res: Response): Promise<void> {
  const { email, otp } = req.body as { email: string; otp: string };
  const normalizedEmail = email.trim().toLowerCase();

  const member = await StaffMember.findOne({ email: normalizedEmail }).select(
    '+resetOtpHash +resetOtpExpires +resetOtpAttempts'
  );

  if (!member) {
    throw new HttpError(400, 'Invalid or expired reset code');
  }

  try {
    validateOtpState({
      otp,
      hash: member.resetOtpHash,
      expires: member.resetOtpExpires,
      attempts: member.resetOtpAttempts,
      expiredMessage: 'Reset code has expired. Please request a new code.',
      invalidMessage: 'Invalid or fake password reset code',
    });
  } catch (err) {
    if (err instanceof HttpError && err.statusCode === 400 && member.resetOtpHash) {
      member.resetOtpAttempts = (member.resetOtpAttempts || 0) + 1;
      await member.save();
    }
    throw err;
  }

  res.status(200).json({
    valid: true,
    message: 'Reset code is valid. You can now set a new password.',
  });
}

export async function resetPassword(req: Request, res: Response): Promise<void> {
  const { email, otp, newPassword } = req.body as {
    email: string;
    otp: string;
    newPassword: string;
  };
  const normalizedEmail = email.trim().toLowerCase();

  const member = await StaffMember.findOne({ email: normalizedEmail }).select(
    '+password +resetOtpHash +resetOtpExpires +resetOtpAttempts'
  );

  if (!member) {
    throw new HttpError(400, 'Invalid or expired reset code');
  }

  try {
    validateOtpState({
      otp,
      hash: member.resetOtpHash,
      expires: member.resetOtpExpires,
      attempts: member.resetOtpAttempts,
      expiredMessage: 'Reset code has expired. Please request a new code.',
      invalidMessage: 'Invalid or fake password reset code',
    });
  } catch (err) {
    if (err instanceof HttpError && err.statusCode === 400 && member.resetOtpHash) {
      member.resetOtpAttempts = (member.resetOtpAttempts || 0) + 1;
      await member.save();
    }
    throw err;
  }

  member.password = newPassword;
  member.resetOtpHash = undefined;
  member.resetOtpExpires = undefined;
  member.resetOtpAttempts = 0;
  await member.save();

  res.status(200).json({
    message: 'Password has been reset successfully. You can now log in.',
  });
}

export async function loginStaff(req: Request, res: Response): Promise<void> {
  const { email, password } = req.body as { email?: string; password?: string };

  if (!email || !password) {
    throw new HttpError(401, LOGIN_ERROR_MESSAGE);
  }

  const normalizedEmail = email.trim().toLowerCase();
  const member = await StaffMember.findOne({ email: normalizedEmail }).select('+password');

  if (!member || !(await member.matchPassword(password))) {
    throw new HttpError(401, LOGIN_ERROR_MESSAGE);
  }

  if (!member.isEmailVerified) {
    res.status(403).json({
      verificationRequired: true,
      message:
        'Email is not verified yet. Please verify your email using the registration code or resend it.',
      email: member.email,
    });
    return;
  }

  member.lastLoginAt = new Date();
  await member.save();
  res.json({ token: generateToken(String(member._id)), user: serializeUser(member) });
}

export async function getCurrentUser(req: AuthenticatedRequest, res: Response): Promise<void> {
  res.json({ user: req.staffMember });
}

export async function logoutStaff(_req: Request, res: Response): Promise<void> {
  res.json({ message: 'Logged out successfully' });
}
