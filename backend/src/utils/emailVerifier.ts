import dns from 'dns/promises';

const DISPOSABLE_DOMAINS = new Set<string>([
  '10minutemail.com',
  'tempmail.com',
  'temp-mail.org',
  'guerrillamail.com',
  'guerrillamail.net',
  'mailinator.com',
  'yopmail.com',
  'trashmail.com',
  'getnada.com',
  'sharklasers.com',
  'throwawaymail.com',
  'dispostable.com',
  'fakeinbox.com',
  'tempail.com',
  'mohmal.com',
  'emailondeck.com',
]);

const BLOCKED_EXACT_DOMAINS = new Set<string>([
  'example.com',
  'example.net',
  'example.org',
  'localhost',
]);

const BLOCKED_SUFFIXES = [
  '.invalid',
  '.localtest',
  '.test',
  '.example',
  '.localhost',
];

const EMAIL_LOCAL_REGEX = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i;
const DOMAIN_REGEX = /^(?!-)[a-z0-9-]+(\.[a-z0-9-]+)+$/i;

export interface EmailVerificationResult {
  valid: boolean;
  reason?: string;
  domain: string;
}

const DNS_TIMEOUT_MS = 4000;

function getExtraDisposableDomains(): Set<string> {
  const raw = process.env.EXTRA_DISPOSABLE_DOMAINS;
  if (!raw) return new Set();
  return new Set(
    raw
      .split(',')
      .map((d) => d.trim().toLowerCase())
      .filter(Boolean)
  );
}

function isDisposableDomain(domain: string, extraDisposable: Set<string>): boolean {
  if (DISPOSABLE_DOMAINS.has(domain) || extraDisposable.has(domain)) {
    return true;
  }

  for (const disposable of DISPOSABLE_DOMAINS) {
    if (domain.endsWith(`.${disposable}`)) {
      return true;
    }
  }

  for (const disposable of extraDisposable) {
    if (domain.endsWith(`.${disposable}`)) {
      return true;
    }
  }

  return false;
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timeoutId: NodeJS.Timeout | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error('DNS lookup timeout')), ms);
  });
  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

async function hasAddressFallback(domain: string): Promise<boolean> {
  try {
    const [aRecords, aaaaRecords] = await Promise.allSettled([
      withTimeout(dns.resolve4(domain), DNS_TIMEOUT_MS),
      withTimeout(dns.resolve6(domain), DNS_TIMEOUT_MS),
    ]);
    return (
      (aRecords.status === 'fulfilled' && aRecords.value.length > 0) ||
      (aaaaRecords.status === 'fulfilled' && aaaaRecords.value.length > 0)
    );
  } catch {
    return false;
  }
}

export async function verifyEmailAuthenticity(email: string): Promise<EmailVerificationResult> {
  const normalized = email.trim().toLowerCase();
  const parts = normalized.split('@');
  if (parts.length !== 2) {
    return { valid: false, reason: 'Invalid email format', domain: '' };
  }

  const [localPart, domain] = parts;
  if (
    !localPart ||
    localPart.length > 64 ||
    !EMAIL_LOCAL_REGEX.test(localPart) ||
    !domain ||
    domain.length > 253 ||
    !DOMAIN_REGEX.test(domain)
  ) {
    return { valid: false, reason: 'Invalid email format', domain: domain || '' };
  }

  const extraDisposable = getExtraDisposableDomains();
  if (isDisposableDomain(domain, extraDisposable)) {
    return {
      valid: false,
      reason: 'Disposable or temporary email addresses are not allowed',
      domain,
    };
  }

  if (
    BLOCKED_EXACT_DOMAINS.has(domain) ||
    BLOCKED_SUFFIXES.some((suffix) => domain.endsWith(suffix))
  ) {
    return {
      valid: false,
      reason: 'Fake or non-routable email domain is not allowed',
      domain,
    };
  }

  const isProd = process.env.NODE_ENV === 'production';
  const skipDnsCheck = !isProd && process.env.SKIP_DNS_MX_CHECK === 'true';
  const allowLocalDomains = !isProd && process.env.ALLOW_LOCAL_EMAIL_DOMAINS === 'true';

  if (domain.endsWith('.local') || domain === 'localhost') {
    if (allowLocalDomains || skipDnsCheck) return { valid: true, domain };
    return {
      valid: false,
      reason: 'Local email domains are not allowed in this environment',
      domain,
    };
  }

  if (skipDnsCheck) return { valid: true, domain };

  try {
    const mxRecords = await withTimeout(dns.resolveMx(domain), DNS_TIMEOUT_MS);
    const validMx = mxRecords.filter((record) => record.exchange && record.exchange !== '.');
    if (validMx.length > 0) {
      return { valid: true, domain };
    }
  } catch {
    // Fallback to A/AAAA below if enabled
  }

  const allowFallback =
    process.env.ALLOW_MX_FALLBACK_A_RECORDS === 'true' ||
    (!isProd && process.env.ALLOW_MX_FALLBACK_A_RECORDS !== 'false');

  if (allowFallback && (await hasAddressFallback(domain))) {
    return { valid: true, domain };
  }

  return { valid: false, reason: 'Unable to verify email domain mail servers', domain };
}
