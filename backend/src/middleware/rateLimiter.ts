import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import { Request, Response } from 'express';

function buildRateLimitHandler(message: string, code: string) {
  return (_req: Request, res: Response): void => {
    res.status(429).json({
      success: false,
      code,
      message,
    });
  };
}

function buildEmailIpKey(req: Request): string {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const ip = ipKeyGenerator(req.ip ?? '');
  return email ? `${ip}:${email}` : ip;
}

const isProduction = process.env.NODE_ENV === 'production';

const apiMax = Number(process.env.API_RATE_LIMIT_MAX) || (isProduction ? 300 : 1000);
const authMax = Number(process.env.AUTH_RATE_LIMIT_MAX) || (isProduction ? 15 : 100);
const otpMax = Number(process.env.OTP_RATE_LIMIT_MAX) || (isProduction ? 8 : 50);

export const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: apiMax,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: buildRateLimitHandler(
    'تم تجاوز الحد المسموح من الطلبات، يرجى المحاولة بعد قليل.',
    'RATE_LIMIT_EXCEEDED'
  ),
});

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: authMax,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skipSuccessfulRequests: false,
  keyGenerator: buildEmailIpKey,
  handler: buildRateLimitHandler(
    'محاولات دخول كثيرة جداً. يرجى الانتظار 15 دقيقة قبل إعادة المحاولة.',
    'AUTH_RATE_LIMIT_EXCEEDED'
  ),
});

export const otpRateLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: otpMax,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: buildEmailIpKey,
  handler: buildRateLimitHandler(
    'تم تجاوز حد طلبات رمز التحقق (OTP). يرجى المحاولة بعد 10 دقائق.',
    'OTP_RATE_LIMIT_EXCEEDED'
  ),
});

// أسماء مستعارة للتوافق مع authRoutes.ts وserver.ts
export const apiLimiter = apiRateLimiter;
export const authLimiter = authRateLimiter;
export const otpLimiter = otpRateLimiter;
