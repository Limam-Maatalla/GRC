import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { ApiErrorResponse } from '../types';

const importMetaEnv = (
  import.meta as unknown as { env?: Record<string, string | undefined> }
).env;

const rawBaseUrl = importMetaEnv?.VITE_API_URL?.trim();
const normalizedBaseUrl = rawBaseUrl ? rawBaseUrl.replace(/\/+$/, '') : '/api';

const api = axios.create({
  baseURL: normalizedBaseUrl,
  timeout: 60000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

const AUTH_PUBLIC_ROUTES = [
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/verify-otp',
];

export function extractApiErrorMessage(
  error: unknown,
  fallback = 'حدث خطأ غير متوقع، يرجى المحاولة مرة أخرى.'
): string {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    const data = error.response?.data;
    if (data?.message) {
      return data.message;
    }
    if (Array.isArray(data?.errors) && data.errors.length > 0) {
      return data.errors[0]?.message || fallback;
    }
    if (error.code === 'ECONNABORTED') {
      return 'انتهت مهلة الاتصال بالخادم، يرجى المحاولة مرة أخرى.';
    }
  }
  return fallback;
}

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = localStorage.getItem('grc_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorResponse>) => {
    const currentPath = window.location.pathname;
    const isAuthRoute = AUTH_PUBLIC_ROUTES.some((route) => currentPath.includes(route));

    if (error.response?.status === 401 && !isAuthRoute) {
      localStorage.removeItem('grc_token');
      localStorage.removeItem('grc_user');
      window.location.href = '/login';
    }

    return Promise.reject(error);
  }
);

export default api;
