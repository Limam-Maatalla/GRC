import React from 'react';
import { Mail, User } from 'lucide-react';
import { UserRole } from '../../types';
import { PasswordInput } from '../ui/PasswordInput';
import { AuthFormState } from './AuthTypes';

interface LoginRegisterFormProps {
  mode: 'login' | 'register';
  formData: AuthFormState;
  submitting: boolean;
  onFieldChange: <K extends keyof AuthFormState>(key: K, value: AuthFormState[K]) => void;
  onForgotPassword: () => void;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
}

export function LoginRegisterForm({
  mode,
  formData,
  submitting,
  onFieldChange,
  onForgotPassword,
  onSubmit,
}: LoginRegisterFormProps): React.JSX.Element {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {mode === 'register' && (
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">الاسم الكامل</label>
          <div className="relative">
            <User className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5" />
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => onFieldChange('name', e.target.value)}
              placeholder="مثال: محمد الأمين"
              className="w-full pr-10 pl-3 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
            />
          </div>
        </div>
      )}

      <div>
        <label className="block text-sm font-semibold text-slate-700 mb-1">
          البريد الإلكتروني الوظيفي
        </label>
        <div className="relative">
          <Mail className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5" />
          <input
            type="email"
            required
            dir="ltr"
            value={formData.email}
            onChange={(e) => onFieldChange('email', e.target.value)}
            placeholder="admin@grc.local"
            className="w-full pr-10 pl-3 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm text-left"
          />
        </div>
      </div>

      <PasswordInput
        label="كلمة المرور"
        value={formData.password}
        onChange={(v) => onFieldChange('password', v)}
      />

      {mode === 'register' && (
        <>
          <PasswordInput
            label="تأكيد كلمة المرور"
            value={formData.confirmPassword}
            onChange={(v) => onFieldChange('confirmPassword', v)}
            placeholder="أعد إدخال كلمة المرور"
          />
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">
              الدور الوظيفي (Role)
            </label>
            <select
              value={formData.role}
              onChange={(e) => onFieldChange('role', e.target.value as UserRole)}
              className="w-full px-3 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm bg-white"
            >
              <option value="admin">مدير النظام (Admin)</option>
              <option value="analyst">محلل مخاطر (Analyst)</option>
              <option value="viewer">مراقب (Viewer)</option>
            </select>
          </div>
        </>
      )}

      {mode === 'login' && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onForgotPassword}
            className="text-xs font-bold text-indigo-600 hover:text-indigo-800"
          >
            نسيت كلمة المرور؟
          </button>
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-bold py-2.5 rounded-xl transition shadow-md"
      >
        {submitting
          ? 'جاري التحقق...'
          : mode === 'register'
            ? 'إنشاء حساب وإرسال OTP'
            : 'تسجيل الدخول'}
      </button>
    </form>
  );
}
