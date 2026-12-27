import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';
import {
  ShieldAlert,
  LayoutDashboard,
  Server,
  AlertTriangle,
  LogOut,
  UserCheck,
  LucideIcon,
} from 'lucide-react';

interface RoleMeta {
  label: string;
  badge: string;
}

const ROLE_LABELS: Record<UserRole, RoleMeta> = {
  admin: {
    label: 'مدير النظام (Admin)',
    badge: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  },
  analyst: {
    label: 'محلل مخاطر (Analyst)',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
  viewer: {
    label: 'مراقب (Viewer)',
    badge: 'bg-slate-100 text-slate-700 border-slate-200',
  },
};

interface NavItemConfig {
  to: string;
  label: string;
  subLabel: string;
  icon: LucideIcon;
}

const NAV_ITEMS: NavItemConfig[] = [
  {
    to: '/dashboard',
    label: 'لوحة التحكم الرئيسية',
    subLabel: 'Data Classification & Risk Dashboard',
    icon: LayoutDashboard,
  },
  {
    to: '/assets',
    label: 'جدول الأصول',
    subLabel: 'Asset Inventory View',
    icon: Server,
  },
  {
    to: '/risks',
    label: 'سجل المخاطر',
    subLabel: 'Risk Register View',
    icon: AlertTriangle,
  },
];

export default function Layout(): React.JSX.Element {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async (): Promise<void> => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  const roleMeta = user ? ROLE_LABELS[user.role] ?? ROLE_LABELS.viewer : ROLE_LABELS.viewer;

  return (
    <div dir="rtl" className="min-h-screen flex flex-col bg-slate-50">
      <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-600 p-2 rounded-xl shadow-md">
              <ShieldAlert className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-lg leading-tight">GRC Shield</h1>
              <p className="text-xs text-slate-400">الحوكمة والمخاطر وتصنيف البيانات</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex flex-col items-end">
              <span className="text-sm font-semibold text-slate-100 flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-indigo-400" />
                {user?.name}
              </span>
              <span
                className={`text-[11px] px-2 py-0.5 rounded-full border font-medium mt-0.5 ${roleMeta.badge}`}
              >
                {roleMeta.label}
              </span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="flex items-center gap-2 bg-rose-600/90 hover:bg-rose-600 disabled:opacity-60 text-white text-sm font-semibold px-3.5 py-2 rounded-lg transition shadow-sm"
              title="تسجيل الخروج"
            >
              <LogOut className="w-4 h-4" />
              <span>{loggingOut ? 'جاري الخروج...' : 'تسجيل الخروج'}</span>
            </button>
          </div>
        </div>

        <nav aria-label="التنقل الرئيسي" className="bg-slate-800/80 border-t border-slate-700/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex gap-2 overflow-x-auto py-2">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-4 py-2.5 rounded-lg text-sm font-semibold transition whitespace-nowrap ${
                      isActive
                        ? 'bg-indigo-600 text-white shadow'
                        : 'text-slate-300 hover:bg-slate-700/70 hover:text-white'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <div className="text-right">
                    <div>{item.label}</div>
                    <div className="text-[10px] opacity-75 font-normal">{item.subLabel}</div>
                  </div>
                </NavLink>
              );
            })}
          </div>
        </nav>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>
    </div>
  );
}
