import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AxiosError } from 'axios';
import { ShieldAlert } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { ApiErrorResponse } from '../types';
import { AlertBanner } from '../components/ui/AlertBanner';
import {
  AuthFormState,
  AuthMode,
  INITIAL_FORM,
  RESEND_COOLDOWN_SECONDS,
} from '../components/auth/AuthTypes';
import { LoginRegisterForm } from '../components/auth/LoginRegisterForm';
import { RegisterOtpForm } from '../components/auth/RegisterOtpForm';
import { ForgotPasswordForm } from '../components/auth/ForgotPasswordForm';
import { VerifyResetOtpForm } from '../components/auth/VerifyResetOtpForm';
import { ResetPasswordForm } from '../components/auth/ResetPasswordForm';

const DEMO_ACCOUNTS = [
  {
    label: 'Admin',
    email: 'admin@grc.local',
    pass: 'Admin@1234',
    cls: 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200',
  },
  {
    label: 'Analyst',
    email: 'analyst@grc.local',
    pass: 'Analyst@1234',
    cls: 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200',
  },
  {
    label: 'Viewer',
    email: 'viewer@grc.local',
    pass: 'Viewer@1234',
    cls: 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300',
  },
];

export default function LoginPage(): React.JSX.Element {
  const [mode, setMode] = useState<AuthMode>('login');
  const [formData, setFormData] = useState<AuthFormState>(INITIAL_FORM);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [devOtpHint, setDevOtpHint] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const { login, register, verifyRegistrationOtp, resendRegistrationOtp } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const setField = <K extends keyof AuthFormState>(key: K, value: AuthFormState[K]): void => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const setOtpField = (value: string): void => {
    const digitsOnly = value.replace(/\D/g, '').slice(0, 6);
    setFormData((prev) => ({ ...prev, otp: digitsOnly }));
  };

  const clearAlerts = (): void => {
    setError('');
    setInfo('');
    setDevOtpHint('');
  };

  const backToLogin = (): void => {
    clearAlerts();
    setMode('login');
  };

  const runAuthAction = async (action: () => Promise<void>, fallbackMsg: string): Promise<void> => {
    clearAlerts();
    setSubmitting(true);
    try {
      await action();
    } catch (err) {
      const apiErr = (err as AxiosError<ApiErrorResponse>).response?.data;
      setError(
        apiErr?.errors?.map((item) => item.message).join(' • ') || apiErr?.message || fallbackMsg
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleLoginOrRegister = (e: React.FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    void runAuthAction(async () => {
      if (mode === 'register') {
        if (formData.password !== formData.confirmPassword) {
          setError('تأكيد كلمة المرور غير متطابق مع كلمة المرور');
          return;
        }
        const res = await register(
          formData.name,
          formData.email,
          formData.password,
          formData.confirmPassword,
          formData.role
        );
        setField('otp', '');
        setMode('register-otp');
        setResendCooldown(RESEND_COOLDOWN_SECONDS);
        setInfo(
          res.message ||
            'تم إنشاء الحساب وإرسال رمز التحقق (OTP) إلى بريدك الإلكتروني لتفعيل الحساب.'
        );
        if (res.devOtpHint) setDevOtpHint(res.devOtpHint);
        return;
      }

      await login(formData.email, formData.password);
      navigate('/dashboard');
    }, 'أنت غير مسجل دخولك أو البيانات التي أدخلتها غير صحيحة');
  };

  const handleVerifyRegistrationOtp = (e: React.FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    void runAuthAction(async () => {
      await verifyRegistrationOtp(formData.email, formData.otp);
      navigate('/dashboard');
    }, 'رمز التحقق غير صحيح أو منتهي الصلاحية');
  };

  const handleResendRegistrationOtp = (): void => {
    if (resendCooldown > 0 || submitting) return;
    void runAuthAction(async () => {
      const res = await resendRegistrationOtp(formData.email);
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      setInfo(res.message || 'تمت إعادة إرسال رمز التحقق إلى بريدك الإلكتروني.');
      if (res.devOtpHint) setDevOtpHint(res.devOtpHint);
    }, 'تعذر إعادة إرسال رمز التحقق');
  };

  const handleForgotPassword = (e: React.FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    void runAuthAction(async () => {
      const res = await api.post<{ message?: string; devOtpHint?: string }>(
        '/auth/forgot-password',
        { email: formData.email.trim().toLowerCase() }
      );
      setField('otp', '');
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      setInfo(res.data.message || 'تم إرسال رمز استعادة كلمة المرور إلى بريدك الإلكتروني.');
      if (res.data.devOtpHint) setDevOtpHint(res.data.devOtpHint);
      setMode('verify-reset-otp');
    }, 'تعذر إرسال رمز الاستعادة');
  };

  const handleVerifyResetOtp = (e: React.FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    void runAuthAction(async () => {
      const res = await api.post<{ message?: string }>('/auth/verify-reset-otp', {
        email: formData.email.trim().toLowerCase(),
        otp: formData.otp,
      });
      setInfo(res.data.message || 'تم التحقق من الرمز بنجاح. أدخل كلمة المرور الجديدة.');
      setMode('reset-password');
    }, 'رمز التحقق غير صحيح أو منتهي الصلاحية');
  };

  const handleResetPassword = (e: React.FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    if (formData.newPassword !== formData.confirmNewPassword) {
      setError('تأكيد كلمة المرور الجديدة غير متطابق');
      return;
    }
    void runAuthAction(async () => {
      const res = await api.post<{ message?: string }>('/auth/reset-password', {
        email: formData.email.trim().toLowerCase(),
        otp: formData.otp,
        newPassword: formData.newPassword,
        confirmPassword: formData.confirmNewPassword,
      });
      setInfo(res.data.message || 'تم تحديث كلمة المرور بنجاح. يمكنك تسجيل الدخول الآن.');
      setMode('login');
      setFormData((prev) => ({
        ...prev,
        password: '',
        otp: '',
        newPassword: '',
        confirmNewPassword: '',
      }));
    }, 'فشل في إعادة تعيين كلمة المرور');
  };

  const fillDemo = (email: string, password: string): void => {
    clearAlerts();
    setMode('login');
    setFormData((prev) => ({ ...prev, email, password }));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200">
        <div className="bg-slate-900 p-6 text-center text-white">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-indigo-600 mb-3 shadow-lg">
            <ShieldAlert className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold">GRC Shield Platform</h1>
          <p className="text-slate-400 text-sm mt-1">
            بوابة العاملين — إدارة الأصول، المخاطر (ALE) وتصنيف البيانات
          </p>
        </div>

        <div className="p-6 sm:p-8">
          {(mode === 'login' || mode === 'register') && (
            <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl mb-6">
              {(['login', 'register'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    clearAlerts();
                    setMode(tab);
                  }}
                  className={`py-2 text-sm font-bold rounded-lg transition ${
                    mode === tab ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  {tab === 'login' ? 'تسجيل الدخول' : 'حساب عامل جديد'}
                </button>
              ))}
            </div>
          )}

          <AlertBanner variant="error" message={error} />
          <AlertBanner variant="info" message={info} devOtpHint={devOtpHint} />

          {(mode === 'login' || mode === 'register') && (
            <LoginRegisterForm
              mode={mode}
              formData={formData}
              submitting={submitting}
              onFieldChange={setField}
              onForgotPassword={() => {
                clearAlerts();
                setMode('forgot-password');
              }}
              onSubmit={handleLoginOrRegister}
            />
          )}

          {mode === 'register-otp' && (
            <RegisterOtpForm
              email={formData.email}
              otp={formData.otp}
              submitting={submitting}
              resendCooldown={resendCooldown}
              onOtpChange={setOtpField}
              onResend={handleResendRegistrationOtp}
              onBackToLogin={backToLogin}
              onSubmit={handleVerifyRegistrationOtp}
            />
          )}

          {mode === 'forgot-password' && (
            <ForgotPasswordForm
              email={formData.email}
              submitting={submitting}
              onEmailChange={(v) => setField('email', v)}
              onBackToLogin={backToLogin}
              onSubmit={handleForgotPassword}
            />
          )}

          {mode === 'verify-reset-otp' && (
            <VerifyResetOtpForm
              otp={formData.otp}
              submitting={submitting}
              onOtpChange={setOtpField}
              onBackToLogin={backToLogin}
              onSubmit={handleVerifyResetOtp}
            />
          )}

          {mode === 'reset-password' && (
            <ResetPasswordForm
              newPassword={formData.newPassword}
              confirmNewPassword={formData.confirmNewPassword}
              submitting={submitting}
              onNewPasswordChange={(v) => setField('newPassword', v)}
              onConfirmNewPasswordChange={(v) => setField('confirmNewPassword', v)}
              onBackToLogin={backToLogin}
              onSubmit={handleResetPassword}
            />
          )}

          <div className="mt-6 pt-5 border-t border-slate-200">
            <p className="text-xs font-semibold text-slate-500 mb-2.5 text-center">
              تعبئة سريعة لحسابات العاملين التجريبية:
            </p>
            <div className="grid grid-cols-3 gap-2 text-xs">
              {DEMO_ACCOUNTS.map((demo) => (
                <button
                  key={demo.label}
                  type="button"
                  onClick={() => fillDemo(demo.email, demo.pass)}
                  className={`py-1.5 px-2 font-semibold rounded-lg border transition ${demo.cls}`}
                >
                  {demo.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
