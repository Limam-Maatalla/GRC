import React from 'react';
import { ArrowRight } from 'lucide-react';
import { PasswordInput } from '../ui/PasswordInput';

interface ResetPasswordFormProps {
  newPassword: string;
  confirmNewPassword: string;
  submitting: boolean;
  onNewPasswordChange: (value: string) => void;
  onConfirmNewPasswordChange: (value: string) => void;
  onBackToLogin: () => void;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
}

export function ResetPasswordForm({
  newPassword,
  confirmNewPassword,
  submitting,
  onNewPasswordChange,
  onConfirmNewPasswordChange,
  onBackToLogin,
  onSubmit,
}: ResetPasswordFormProps): React.JSX.Element {
  return (
    <form onSubmit={onSubmit} className="space-y-3.5">
      <div className="text-sm font-bold text-slate-800">تعيين كلمة مرور جديدة</div>
      <PasswordInput
        withLockIcon={false}
        value={newPassword}
        onChange={onNewPasswordChange}
        placeholder="كلمة المرور الجديدة"
      />
      <PasswordInput
        withLockIcon={false}
        value={confirmNewPassword}
        onChange={onConfirmNewPasswordChange}
        placeholder="تأكيد كلمة المرور الجديدة"
      />
      <button
        type="submit"
        disabled={submitting}
        className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-bold py-2.5 rounded-xl transition"
      >
        {submitting ? 'جاري التحديث...' : 'حفظ كلمة المرور الجديدة'}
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
