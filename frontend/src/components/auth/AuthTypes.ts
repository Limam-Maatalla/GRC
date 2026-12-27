import { UserRole } from '../../types';

export type AuthMode =
  | 'login'
  | 'register'
  | 'register-otp'
  | 'forgot-password'
  | 'verify-reset-otp'
  | 'reset-password';

export interface AuthFormState {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  role: UserRole;
  otp: string;
  newPassword: string;
  confirmNewPassword: string;
}

export const INITIAL_FORM: AuthFormState = {
  name: '',
  email: '',
  password: '',
  confirmPassword: '',
  role: 'analyst',
  otp: '',
  newPassword: '',
  confirmNewPassword: '',
};

export const RESEND_COOLDOWN_SECONDS = 60;
