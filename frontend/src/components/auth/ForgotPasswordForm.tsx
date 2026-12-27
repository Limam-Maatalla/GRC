import React from 'react';
import { ArrowRight } from 'lucide-react';

interface ForgotPasswordFormProps {
  email: string;
  submitting: boolean;
  onEmailChange: (value: string) => void;
  onBackToLogin: () => void;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
}

export function ForgotPasswordForm({
  email,
  submitting,
  onEmailChange,
  onBackToLogin,
  onSubmit,
}: ForgotPasswordFormProps): React.JSX.Element {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="text-sm font-bold text-slate-800">استعادة كلمة المرور</div>
      <div>
        <label className="block text-xs font-semibold text-slate-600 mb-1">
          البريد الإلكتروني
        </label>
        <input
          type="email"
          required
          dir="ltr"
          value={email}
          onChange={(e) => onEmailChange(e.target.value)}
          placeholder="analyst@grc.local"
          className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>
      <button
        type="submit"
        disabled={submitting}
        className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-bold py-2.5 rounded-xl transition"
      >
        {submitting ? 'جاري الإرسال...' : 'إرسال رمز الاستعادة'}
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
