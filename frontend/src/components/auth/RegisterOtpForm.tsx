import React from 'react';
import { ArrowRight, KeyRound, RotateCw } from 'lucide-react';

interface RegisterOtpFormProps {
  email: string;
  otp: string;
  submitting: boolean;
  resendCooldown: number;
  onOtpChange: (value: string) => void;
  onResend: () => void;
  onBackToLogin: () => void;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
}

export function RegisterOtpForm({
  email,
  otp,
  submitting,
  resendCooldown,
  onOtpChange,
  onResend,
  onBackToLogin,
  onSubmit,
}: RegisterOtpFormProps): React.JSX.Element {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="text-sm font-bold text-slate-800 flex items-center gap-2">
        <KeyRound className="w-4 h-4 text-indigo-600" />
        <span>تفعيل الحساب عبر رمز OTP</span>
      </div>
      <p className="text-xs text-slate-500">
        أدخل الرمز المكوّن من 6 أرقام المرسل إلى{' '}
        <span dir="ltr" className="font-semibold text-slate-700">
          {email}
        </span>
      </p>
      <input
        type="text"
        required
        inputMode="numeric"
        maxLength={6}
        dir="ltr"
        value={otp}
        onChange={(e) => onOtpChange(e.target.value)}
        placeholder="123456"
        className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-center tracking-widest font-bold text-lg outline-none focus:ring-2 focus:ring-indigo-500"
      />
      <button
        type="submit"
        disabled={submitting || otp.length !== 6}
        className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-bold py-2.5 rounded-xl transition"
      >
        {submitting ? 'جاري التحقق...' : 'تأكيد الرمز والدخول'}
      </button>
      <button
        type="button"
        onClick={onResend}
        disabled={resendCooldown > 0 || submitting}
        className="w-full text-xs font-bold text-indigo-600 hover:text-indigo-800 disabled:text-slate-400 flex items-center justify-center gap-1.5"
      >
        <RotateCw className="w-3.5 h-3.5" />
        <span>
          {resendCooldown > 0
            ? `إعادة إرسال الرمز بعد ${resendCooldown} ثانية`
            : 'إعادة إرسال رمز التحقق'}
        </span>
      </button>
      <button
        type="button"
        onClick={onBackToLogin}
        className="w-full text-xs font-semibold text-slate-500 hover:text-slate-700 flex items-center justify-center gap-1"
      >
        <ArrowRight className="w-3.5 h-3.5" />
        <span>العودة لتسجيل الدخول</span>
      </button>
    </form>
  );
}
