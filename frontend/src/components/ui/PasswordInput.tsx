import React, { useState } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';

interface PasswordInputProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  withLockIcon?: boolean;
  className?: string;
}

export function PasswordInput({
  label,
  value,
  onChange,
  placeholder = '••••••••',
  required = true,
  withLockIcon = true,
  className = '',
}: PasswordInputProps): React.JSX.Element {
  const [visible, setVisible] = useState(false);

  return (
    <div>
      {label && <label className="block text-sm font-semibold text-slate-700 mb-1">{label}</label>}
      <div className="relative">
        {withLockIcon && <Lock className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5" />}
        <input
          type={visible ? 'text' : 'password'}
          required={required}
          dir="ltr"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`w-full ${withLockIcon ? 'pr-10' : 'pr-3'} pl-10 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm text-left ${className}`}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
          aria-pressed={visible}
          className="absolute left-3 top-2.5 text-slate-400 hover:text-slate-700 focus:outline-none"
        >
          {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}
