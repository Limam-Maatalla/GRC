import React from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';

interface AlertBannerProps {
  variant: 'error' | 'info';
  message: string;
  devOtpHint?: string;
}

export function AlertBanner({ variant, message, devOtpHint }: AlertBannerProps): React.JSX.Element | null {
  if (!message) return null;
  const isError = variant === 'error';

  return (
    <div
      className={`mb-4 p-3 rounded-xl border text-sm flex items-start gap-2 ${
        isError
          ? 'bg-red-50 border-red-200 text-red-700'
          : 'bg-emerald-50 border-emerald-200 text-emerald-800'
      }`}
    >
      {isError ? (
        <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
      ) : (
        <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
      )}
      <div>
        <div>{message}</div>
        {devOtpHint && (
          <div className="text-xs mt-1 font-bold" dir="ltr">
            DEV OTP: {devOtpHint}
          </div>
        )}
      </div>
    </div>
  );
}
