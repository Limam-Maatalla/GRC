import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';
import { Role, User } from '../types';

export interface RegisterResponse {
  verificationRequired?: boolean;
  message?: string;
  email: string;
  devOtpHint?: string;
}

interface AuthSessionResponse {
  token: string;
  user: User;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (
    name: string,
    email: string,
    password: string,
    confirmPassword: string,
    role?: Role
  ) => Promise<RegisterResponse>;
  verifyRegistrationOtp: (email: string, otp: string) => Promise<void>;
  resendRegistrationOtp: (email: string) => Promise<RegisterResponse>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const normalizeEmail = (value: string) => value.trim().toLowerCase();

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem('grc_user');
      return saved ? (JSON.parse(saved) as User) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('grc_token'));
  const [loading, setLoading] = useState<boolean>(true);

  const clearSession = useCallback(() => {
    localStorage.removeItem('grc_token');
    localStorage.removeItem('grc_user');
    setToken(null);
    setUser(null);
  }, []);

  const applySession = useCallback((newToken: string, newUser: User) => {
    localStorage.setItem('grc_token', newToken);
    localStorage.setItem('grc_user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  }, []);

  useEffect(() => {
    let active = true;

    const loadUser = async () => {
      if (!token) {
        if (active) setLoading(false);
        return;
      }

      try {
        const { data } = await api.get<{ user: User }>('/auth/me');
        if (!active) return;
        localStorage.setItem('grc_user', JSON.stringify(data.user));
        setUser(data.user);
      } catch {
        if (!active) return;
        clearSession();
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadUser();

    return () => {
      active = false;
    };
  }, [token, clearSession]);

  const login = useCallback(
    async (email: string, password: string) => {
      const { data } = await api.post<AuthSessionResponse>('/auth/login', {
        email: normalizeEmail(email),
        password,
      });
      applySession(data.token, data.user);
    },
    [applySession]
  );

  const register = useCallback(
    async (
      name: string,
      email: string,
      password: string,
      confirmPassword: string,
      role: Role = 'viewer'
    ): Promise<RegisterResponse> => {
      const { data } = await api.post<RegisterResponse>('/auth/register', {
        name: name.trim(),
        email: normalizeEmail(email),
        password,
        confirmPassword,
        role,
      });
      return data;
    },
    []
  );

  const verifyRegistrationOtp = useCallback(
    async (email: string, otp: string) => {
      const { data } = await api.post<AuthSessionResponse>('/auth/verify-registration-otp', {
        email: normalizeEmail(email),
        otp: otp.trim(),
      });
      applySession(data.token, data.user);
    },
    [applySession]
  );

  const resendRegistrationOtp = useCallback(async (email: string): Promise<RegisterResponse> => {
    const { data } = await api.post<RegisterResponse>('/auth/resend-registration-otp', {
      email: normalizeEmail(email),
    });
    return data;
  }, []);

  const logout = useCallback(async () => {
    try {
      if (localStorage.getItem('grc_token')) {
        await api.post('/auth/logout');
      }
    } catch {
      // تجاهل أخطاء الشبكة أثناء إنهاء الجلسة محليًا
    } finally {
      clearSession();
    }
  }, [clearSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        verifyRegistrationOtp,
        resendRegistrationOtp,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
