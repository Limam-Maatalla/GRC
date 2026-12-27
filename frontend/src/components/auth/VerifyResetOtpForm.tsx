import React from 'react';
import { ArrowRight, KeyRound } from 'lucide-react';

interface VerifyResetOtpFormProps {
  otp: string;
  submitting: boolean;
  onOtpChange: (value: string) => void;
  onBackToLogin: () => void;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
}

export function VerifyResetOtpForm({
  otp,
  submitting,
  onOtpChange,
  onBackToLogin,
  onSubmit,
}: VerifyResetOtpFormProps): React.JSX.Element {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="text-sm font-bold text-slate-800 flex items-center gap-2">
        <KeyRound className="w-4 h-4 text-indigo-600" />
        <span>التحقق من رمز استعادة كلمة المرور</span>
      </div>
      <input
        type="text"
        required
        inputMode="numeric"
        maxLength={6}
        dir="ltr"
        value={otp}
        onChange={(e) => onOtpChange(e.target.value)}
        placeholder="رمز OTP (6 أرقام)"
        className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-center tracking-widest font-bold text-lg outline-none focus:ring-2 focus:ring-indigo-500"
      />
      <button
        type="submit"
        disabled={submitting || otp.length !== 6}
        className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-bold py-2.5 rounded-xl transition"
      >
        {submitting ? 'جاري التحقق...' : 'التحقق من الرمز'}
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
