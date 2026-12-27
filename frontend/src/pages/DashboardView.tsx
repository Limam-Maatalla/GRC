import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { extractApiErrorMessage } from '../services/api';
import { DashboardSummary } from '../types';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import {
  Server,
  ShieldAlert,
  FileQuestion,
  DollarSign,
  ArrowUpLeft,
  RotateCw,
} from 'lucide-react';

const CLASSIFICATION_COLORS: Record<string, string> = {
  Restricted: '#dc2626',
  Confidential: '#f59e0b',
  Internal: '#3b82f6',
  Public: '#10b981',
  Unclassified: '#64748b',
};

const CLASSIFICATION_LABELS: Record<string, string> = {
  Restricted: 'مقيّد للغاية (Restricted)',
  Confidential: 'سري (Confidential)',
  Internal: 'داخلي (Internal)',
  Public: 'عام (Public)',
  Unclassified: 'غير مصنف (Unclassified)',
};

interface PieChartDatum {
  name: string;
  value: number;
  displayName: string;
}

export default function DashboardView(): React.JSX.Element {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const fetchSummary = useCallback(async (isRefresh = false): Promise<void> => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError('');

    try {
      const res = await api.get<{ data: DashboardSummary }>('/dashboard/summary');
      setSummary(res.data.data);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'تعذر تحميل بيانات لوحة التحكم'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const res = await api.get<{ data: DashboardSummary }>('/dashboard/summary');
        if (active) setSummary(res.data.data);
      } catch (err) {
        if (active) setError(extractApiErrorMessage(err, 'تعذر تحميل بيانات لوحة التحكم'));
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  if (error || !summary) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl flex items-center justify-between gap-4">
        <span>{error || 'لا توجد بيانات متاحة'}</span>
        <button
          type="button"
          onClick={() => void fetchSummary(true)}
          className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold hover:bg-red-700 transition shrink-0"
        >
          إعادة المحاولة
        </button>
      </div>
    );
  }

  const { kpis, classificationDistribution, topElevatedRisks } = summary;

  const pieData: PieChartDatum[] = classificationDistribution
    .filter((item) => item.value > 0)
    .map((item) => ({
      name: item.name,
      value: item.value,
      displayName: CLASSIFICATION_LABELS[item.name] || item.name,
    }));

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Data Classification & Risk Dashboard
          </h2>
          <p className="text-slate-500 text-sm">
            نظرة شاملة على تصنيف الأصول، المخاطر الحرجة، والخسارة السنوية المتوقعة (ALE)
          </p>
        </div>
        <button
          type="button"
          onClick={() => void fetchSummary(true)}
          disabled={refreshing}
          className="self-start sm:self-auto inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 disabled:opacity-60 transition shadow-sm"
        >
          <RotateCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          <span>{refreshing ? 'جاري التحديث...' : 'تحديث المؤشرات'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-slate-500">إجمالي الأصول</p>
            <p className="text-3xl font-extrabold text-slate-900 mt-1">{kpis.totalAssets}</p>
            <p className="text-xs text-slate-400 mt-1">أصل مسجل في النظام</p>
          </div>
          <div className="p-3.5 rounded-2xl bg-indigo-50 text-indigo-600">
            <Server className="w-7 h-7" />
          </div>
        </div>

        <div
          className={`rounded-2xl p-5 border shadow-sm flex items-center justify-between transition ${
            kpis.criticalRisks > 0
              ? 'bg-red-50/90 border-red-300 ring-2 ring-red-500/20'
              : 'bg-white border-slate-200'
          }`}
        >
          <div>
            <p className="text-sm font-bold text-red-700">المخاطر الحرجة (Critical)</p>
            <p className="text-3xl font-extrabold text-red-600 mt-1">{kpis.criticalRisks}</p>
            <p className="text-xs text-red-600/80 mt-1">
              {kpis.highRisks} مخاطر مرتفعة (High) إضافية
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-red-600 text-white shadow-sm animate-pulse">
            <ShieldAlert className="w-7 h-7" />
          </div>
        </div>

        <div
          className={`rounded-2xl p-5 border shadow-sm flex items-center justify-between transition ${
            kpis.unclassifiedAssets > 0
              ? 'bg-amber-50/90 border-amber-300 ring-2 ring-amber-500/20'
              : 'bg-white border-slate-200'
          }`}
        >
          <div>
            <p className="text-sm font-bold text-amber-800">الأصول غير المصنفة</p>
            <p className="text-3xl font-extrabold text-amber-600 mt-1">{kpis.unclassifiedAssets}</p>
            <p className="text-xs text-amber-700/80 mt-1">تتطلب تحديد مستوى السرية فوراً</p>
          </div>
          <div className="p-3.5 rounded-2xl bg-amber-500 text-white shadow-sm">
            <FileQuestion className="w-7 h-7" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-slate-500">إجمالي التعرض السنوي (ALE)</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1" dir="ltr">
              ${Number(kpis.totalALE ?? 0).toLocaleString()}
            </p>
            <p className="text-xs text-slate-400 mt-1">للمخاطر النشطة المفتوحة</p>
          </div>
          <div className="p-3.5 rounded-2xl bg-emerald-50 text-emerald-600">
            <DollarSign className="w-7 h-7" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900">توزيع الأصول حسب مستوى السرية</h3>
              <p className="text-xs text-slate-500">Data Classification Breakdown (Pie Chart)</p>
            </div>
            <Link
              to="/assets"
              className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
            >
              <span>إدارة الأصول</span>
              <ArrowUpLeft className="w-3.5 h-3.5" />
            </Link>
          </div>

          {pieData.length === 0 ? (
            <div className="h-72 flex items-center justify-center text-slate-400 text-sm">
              لا توجد أصول مسجلة لعرض الرسم البياني
            </div>
          ) : (
            <div className="h-80 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={105}
                    paddingAngle={4}
                    dataKey="value"
                    nameKey="displayName"
                    label={({ name, percent }) =>
                      `${String(name ?? '')} (${((percent ?? 0) * 100).toFixed(0)}%)`
                    }
                  >
                    {pieData.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={CLASSIFICATION_COLORS[entry.name] || '#64748b'}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => [`${String(value ?? 0)} أصل`, 'العدد']}
                    contentStyle={{ borderRadius: '12px', borderColor: '#e2e8f0' }}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-6 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900">مؤشرات المخاطر الحرجة والمرتفعة</h3>
              <p className="text-xs text-slate-500">تنبيهات بصرية فورية (أحمر: Critical | أصفر: High)</p>
            </div>
            <Link
              to="/risks"
              className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
            >
              <span>سجل المخاطر</span>
              <ArrowUpLeft className="w-3.5 h-3.5" />
            </Link>
          </div>

          {topElevatedRisks.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 bg-emerald-50/50 rounded-xl border border-emerald-100">
              <p className="text-emerald-700 font-bold">لا توجد مخاطر حرجة أو مرتفعة نشطة حالياً</p>
              <p className="text-xs text-emerald-600 mt-1">جميع المخاطر ضمن المستوى المقبول</p>
            </div>
          ) : (
            <div className="space-y-3 flex-1">
              {topElevatedRisks.map((risk) => {
                const isCritical = risk.priority === 'Critical';
                return (
                  <div
                    key={risk._id}
                    className={`p-4 rounded-xl border-r-4 flex items-start justify-between gap-3 ${
                      isCritical
                        ? 'bg-red-50/80 border-red-600 border border-red-200'
                        : 'bg-amber-50/80 border-amber-500 border border-amber-200'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={`mt-1 w-3 h-3 rounded-full shrink-0 ${
                          isCritical ? 'bg-red-600 animate-ping' : 'bg-amber-500'
                        }`}
                      />
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full ${
                              isCritical
                                ? 'bg-red-600 text-white'
                                : 'bg-amber-500 text-slate-950'
                            }`}
                          >
                            {risk.priority}
                          </span>
                          <h4 className="font-bold text-sm text-slate-900">{risk.title}</h4>
                        </div>
                        <p className="text-xs text-slate-600 mt-1">
                          الأصل المتأثر:{' '}
                          <span className="font-semibold">{risk.asset?.name}</span> • المالك:{' '}
                          {risk.asset?.owner}
                        </p>
                      </div>
                    </div>

                    <div className="text-left shrink-0" dir="ltr">
                      <span className="text-[11px] uppercase font-bold text-slate-500 block">
                        ALE
                      </span>
                      <span
                        className={`text-sm font-extrabold ${
                          isCritical ? 'text-red-700' : 'text-amber-800'
                        }`}
                      >
                        ${Number(risk.ale ?? 0).toLocaleString()}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-5 pt-3 border-t border-slate-100 flex items-center gap-4 text-xs text-slate-500">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-red-600" />
              Critical (ALE ≥ $100,000)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
              High (ALE ≥ $40,000)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
