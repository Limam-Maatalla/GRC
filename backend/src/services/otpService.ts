import crypto from 'crypto';
import { sendSystemEmail } from '../utils/mailer';

const DEFAULT_OTP_TTL_MS = 10 * 60 * 1000;
const OTP_REGEX = /^\d{6}$/;

export const generateOtpCode = (): string =>
  crypto.randomInt(100000, 999999).toString();

export const hashOtp = (code: string): string => {
  const normalized = code.trim();
  const secret = process.env.OTP_HASH_SECRET;

  if (secret) {
    return crypto.createHmac('sha256', secret).update(normalized).digest('hex');
  }

  return crypto.createHash('sha256').update(normalized).digest('hex');
};

export const verifyOtpHash = (expectedHash: string, candidateCode: string): boolean => {
  const normalized = candidateCode.trim();
  if (!OTP_REGEX.test(normalized) || !expectedHash) {
    return false;
  }

  const actualHash = hashOtp(normalized);
  const expectedBuf = Buffer.from(expectedHash, 'utf8');
  const actualBuf = Buffer.from(actualHash, 'utf8');

  if (expectedBuf.length !== actualBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, actualBuf);
};

export const createOtpExpiry = (ttlMs: number = DEFAULT_OTP_TTL_MS): Date =>
  new Date(Date.now() + ttlMs);

export const isOtpExpired = (expiresAt?: Date | null): boolean => {
  if (!expiresAt) return true;
  return expiresAt.getTime() <= Date.now();
};

export async function issueAndSendOtp(params: {
  email: string;
  subject: string;
  label: string;
  ttlMs?: number;
}): Promise<{
  hash: string;
  expires: Date;
  delivered: boolean;
  devOtpHint?: string;
}> {
  const ttlMs = params.ttlMs ?? DEFAULT_OTP_TTL_MS;
  const ttlMinutes = Math.max(1, Math.round(ttlMs / 60000));
  const code = generateOtpCode();
  const expires = createOtpExpiry(ttlMs);

  const mailResult = await sendSystemEmail({
    to: params.email,
    subject: params.subject,
    text: `Your ${params.label} code is: ${code}. It expires in ${ttlMinutes} minutes.`,
    html: `<p>Your ${params.label} code is: <strong>${code}</strong>. It expires in ${ttlMinutes} minutes.</p>`,
  });

  const isDev = process.env.NODE_ENV !== 'production';

  return {
    hash: hashOtp(code),
    expires,
    delivered: Boolean(mailResult.delivered),
    devOtpHint: !mailResult.delivered && isDev ? code : undefined,
  };
}
