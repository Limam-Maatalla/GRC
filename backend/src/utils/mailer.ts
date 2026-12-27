import nodemailer, { Transporter } from 'nodemailer';

export interface MailPayload {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export interface SendMailResult {
  delivered: boolean;
  messageId?: string;
}

let cachedTransporter: Transporter | null = null;
let cachedKey = '';

function parseBooleanEnv(value: string | undefined): boolean | undefined {
  if (value === undefined) return undefined;
  const normalized = value.trim().toLowerCase();
  if (normalized === 'true') return true;
  if (normalized === 'false') return false;
  return undefined;
}

function getTransporter(params: {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
}): Transporter {
  const key = `${params.host}:${params.port}:${params.secure}:${params.user}`;
  if (cachedTransporter && cachedKey === key) {
    return cachedTransporter;
  }

  cachedTransporter = nodemailer.createTransport({
    host: params.host,
    port: params.port,
    secure: params.secure,
    auth: {
      user: params.user,
      pass: params.pass,
    },
    connectionTimeout: Number(process.env.SMTP_CONNECTION_TIMEOUT_MS || 10000),
    greetingTimeout: Number(process.env.SMTP_GREETING_TIMEOUT_MS || 10000),
    socketTimeout: Number(process.env.SMTP_SOCKET_TIMEOUT_MS || 15000),
  });
  cachedKey = key;

  return cachedTransporter;
}

export async function sendSystemEmail(payload: MailPayload): Promise<SendMailResult> {
  const to = payload.to.trim();
  const host = process.env.SMTP_HOST?.trim();
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS;
  const from = (process.env.SMTP_FROM || 'grc-risk-asset<limammaatalla@gmail.com>').trim();
  const isProd = process.env.NODE_ENV === 'production';

  if (!host || !user || !pass) {
    if (isProd) {
      throw new Error('SMTP configuration is missing in production environment');
    }

    // Development fallback: log OTP clearly in server console so local testing works without SMTP
    console.log('====================================================');
    console.log(`[DEV MAIL FALLBACK] To: ${to}`);
    console.log(`[DEV MAIL FALLBACK] Subject: ${payload.subject}`);
    console.log(payload.text);
    console.log('====================================================');
    return { delivered: false };
  }

  const secure = parseBooleanEnv(process.env.SMTP_SECURE) ?? port === 465;
  const transporter = getTransporter({ host, port, secure, user, pass });

  const info = await transporter.sendMail({
    from,
    to,
    subject: payload.subject,
    text: payload.text,
    html: payload.html,
  });

  return {
    delivered: true,
    messageId: info.messageId,
  };
}
