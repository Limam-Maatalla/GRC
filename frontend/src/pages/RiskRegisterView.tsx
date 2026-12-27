import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { AxiosError } from 'axios';
import api, { extractApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  ApiErrorResponse,
  Asset,
  Risk,
  RiskPriority,
  RiskStatus,
  ThreatCategory,
} from '../types';
import {
  Plus,
  Calculator,
  Trash2,
  X,
  AlertCircle,
  AlertTriangle,
} from 'lucide-react';

type PriorityFilter = 'ALL' | RiskPriority;

const PRIORITY_BADGES: Record<RiskPriority, string> = {
  Critical: 'bg-red-600 text-white border-red-700',
  High: 'bg-amber-500 text-slate-950 border-amber-600',
  Medium: 'bg-blue-100 text-blue-800 border-blue-200',
  Low: 'bg-emerald-100 text-emerald-800 border-emerald-200',
};

interface NewRiskFormState {
  title: string;
  asset: string;
  threatCategory: ThreatCategory;
  assetValue: string;
  exposureFactor: string;
  aro: string;
  mitigationPlan: string;
}

interface LiveCalculationResult {
  sle: number;
  ale: number;
  priority: RiskPriority;
}

export default function RiskRegisterView(): React.JSX.Element {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const canModify = user?.role === 'admin' || user?.role === 'analyst';

  const [risks, setRisks] = useState<Risk[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [listError, setListError] = useState<string>('');
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('ALL');

  const [showModal, setShowModal] = useState<boolean>(false);
  const [formError, setFormError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [newRisk, setNewRisk] = useState<NewRiskFormState>({
    title: '',
    asset: '',
    threatCategory: 'Unauthorized Access',
    assetValue: '100000',
    exposureFactor: '0.5',
    aro: '0.5',
    mitigationPlan: '',
  });

  const fetchData = useCallback(async (): Promise<void> => {
    setLoading(true);
    setListError('');
    try {
      const params: Record<string, string> = {};
      if (priorityFilter !== 'ALL') params.priority = priorityFilter;

      const [riskRes, assetRes] = await Promise.all([
        api.get<{ data: Risk[] }>('/risks', { params }),
        api.get<{ data: Asset[] }>('/assets'),
      ]);

      const fetchedRisks = riskRes.data.data ?? [];
      const fetchedAssets = assetRes.data.data ?? [];

      setRisks(fetchedRisks);
      setAssets(fetchedAssets);

      if (fetchedAssets.length > 0) {
        const firstAsset = fetchedAssets[0];
        setNewRisk((prev) =>
          prev.asset
            ? prev
            : {
                ...prev,
                asset: firstAsset._id,
                assetValue: String(firstAsset.assetValue ?? 100000),
              }
        );
      }
    } catch (err) {
      setListError(extractApiErrorMessage(err, 'تعذر تحميل سجل المخاطر'));
    } finally {
      setLoading(false);
    }
  }, [priorityFilter]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const liveCalculation = useMemo<LiveCalculationResult>(() => {
    const av = Math.max(0, Number(newRisk.assetValue) || 0);
    const ef = Math.min(1, Math.max(0, Number(newRisk.exposureFactor) || 0));
    const aro = Math.max(0, Number(newRisk.aro) || 0);

    const sle = Number((av * ef).toFixed(2));
    const ale = Number((sle * aro).toFixed(2));

    let priority: RiskPriority = 'Low';
    if (ale >= 100000) priority = 'Critical';
    else if (ale >= 40000) priority = 'High';
    else if (ale >= 10000) priority = 'Medium';

    return { sle, ale, priority };
  }, [newRisk.assetValue, newRisk.exposureFactor, newRisk.aro]);

  const handleAssetSelection = (assetId: string): void => {
    const selected = assets.find((a) => a._id === assetId);
    setNewRisk((prev) => ({
      ...prev,
      asset: assetId,
      assetValue: selected?.assetValue !== undefined ? String(selected.assetValue) : prev.assetValue,
    }));
  };

  const handleCreateRisk = async (e: React.FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);

    try {
      await api.post('/risks', {
        ...newRisk,
        title: newRisk.title.trim(),
        mitigationPlan: newRisk.mitigationPlan.trim(),
        assetValue: Number(newRisk.assetValue),
        exposureFactor: Number(newRisk.exposureFactor),
        aro: Number(newRisk.aro),
      });
      setShowModal(false);
      setNewRisk((prev) => ({
        ...prev,
        title: '',
        mitigationPlan: '',
      }));
      await fetchData();
    } catch (err) {
      const axiosErr = err as AxiosError<ApiErrorResponse>;
      const apiErr = axiosErr.response?.data;
      setFormError(
        apiErr?.errors?.map((item) => item.message).join(' • ') ||
          apiErr?.message ||
          'فشل في إضافة الخطر'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (riskId: string, status: RiskStatus): Promise<void> => {
    try {
      await api.patch(`/risks/${riskId}/status`, { status });
      await fetchData();
    } catch (err) {
      window.alert(extractApiErrorMessage(err, 'فشل في تحديث حالة الخطر'));
    }
  };

  const handleDelete = async (riskId: string): Promise<void> => {
    if (!window.confirm('هل تريد حذف هذا الخطر من السجل؟')) return;
    try {
      await api.delete(`/risks/${riskId}`);
      await fetchData();
    } catch (err) {
      window.alert(extractApiErrorMessage(err, 'فشل في حذف الخطر'));
    }
  };

  const priorityOptions: PriorityFilter[] = ['ALL', 'Critical', 'High', 'Medium', 'Low'];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Risk Register View (سجل المخاطر)</h2>
          <p className="text-slate-500 text-sm">
            تقييم المخاطر المرتبطة بالأصول، الحساب التلقائي لـ (SLE & ALE)، والترتيب حسب الأولوية (Critical / High)
          </p>
        </div>

        {canModify && (
          <button
            type="button"
            onClick={() => {
              setFormError('');
              setShowModal(true);
            }}
            className="inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-4 py-2.5 rounded-xl shadow-sm transition"
          >
            <Plus className="w-5 h-5" />
            <span>تسجيل خطر جديد</span>
          </button>
        )}
      </div>

      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs text-slate-600 bg-slate-100 px-3.5 py-2 rounded-xl">
          <Calculator className="w-4 h-4 text-indigo-600 shrink-0" />
          <span>
            معادلة الحساب التلقائي: <strong dir="ltr">SLE = Asset Value × EF</strong> |{' '}
            <strong dir="ltr">ALE = SLE × ARO</strong>
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {priorityOptions.map((prio) => (
            <button
              type="button"
              key={prio}
              onClick={() => setPriorityFilter(prio)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition border ${
                priorityFilter === prio
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {prio === 'ALL' ? 'جميع الأولويات' : prio}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-500">جاري تحميل سجل المخاطر...</div>
        ) : listError ? (
          <div className="p-8 text-center text-red-700 bg-red-50/60 flex flex-col items-center gap-3">
            <span>{listError}</span>
            <button
              type="button"
              onClick={() => void fetchData()}
              className="px-4 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold hover:bg-red-700 transition"
            >
              إعادة المحاولة
            </button>
          </div>
        ) : risks.length === 0 ? (
          <div className="p-12 text-center text-slate-500">لا توجد مخاطر مسجلة حالياً.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="bg-slate-100/80 border-b border-slate-200 text-xs font-extrabold text-slate-600 uppercase">
                  <th className="py-3.5 px-4">الأولوية</th>
                  <th className="py-3.5 px-4">وصف الخطر والتهديد</th>
                  <th className="py-3.5 px-4">الأصل المرتبط</th>
                  <th className="py-3.5 px-4">SLE</th>
                  <th className="py-3.5 px-4">ARO</th>
                  <th className="py-3.5 px-4">ALE (الخسارة السنوية)</th>
                  <th className="py-3.5 px-4">الحالة</th>
                  {isAdmin && <th className="py-3.5 px-4 text-center">حذف</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {risks.map((risk) => {
                  const isCritical = risk.priority === 'Critical';
                  const isHigh = risk.priority === 'High';
                  return (
                    <tr
                      key={risk._id}
                      className={`transition ${
                        isCritical
                          ? 'bg-red-50/40 hover:bg-red-50/70'
                          : isHigh
                          ? 'bg-amber-50/30 hover:bg-amber-50/60'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-extrabold px-2.5 py-1 rounded-full border ${
                            PRIORITY_BADGES[risk.priority]
                          }`}
                        >
                          {(isCritical || isHigh) && <AlertTriangle className="w-3.5 h-3.5" />}
                          {risk.priority}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">{risk.title}</div>
                        <div className="text-xs text-slate-500">{risk.threatCategory}</div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-800">{risk.asset?.name || '—'}</div>
                        <div className="text-xs text-slate-500">
                          التصنيف: {risk.asset?.classification || 'N/A'}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-semibold text-slate-700" dir="ltr">
                        ${Number(risk.sle ?? 0).toLocaleString()}
                      </td>

                      <td className="py-3.5 px-4 font-semibold text-slate-700" dir="ltr">
                        {risk.aro} / yr
                      </td>

                      <td className="py-3.5 px-4" dir="ltr">
                        <span
                          className={`font-extrabold text-base ${
                            isCritical
                              ? 'text-red-600'
                              : isHigh
                              ? 'text-amber-700'
                              : 'text-slate-900'
                          }`}
                        >
                          ${Number(risk.ale ?? 0).toLocaleString()}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        {canModify ? (
                          <select
                            value={risk.status}
                            onChange={(e) =>
                              void handleStatusChange(risk._id, e.target.value as RiskStatus)
                            }
                            className="text-xs font-bold px-2.5 py-1 rounded-lg border border-slate-300 bg-white outline-none"
                          >
                            <option value="Open">Open</option>
                            <option value="Mitigating">Mitigating</option>
                            <option value="Accepted">Accepted</option>
                            <option value="Closed">Closed</option>
                          </select>
                        ) : (
                          <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">
                            {risk.status}
                          </span>
                        )}
                      </td>

                      {isAdmin && (
                        <td className="py-3.5 px-4 text-center">
                          <button
                            type="button"
                            onClick={() => void handleDelete(risk._id)}
                            className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg transition"
                            title="حذف الخطر"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="font-bold text-lg">تسجيل خطر وحساب ALE تلقائياً</h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateRisk} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">عنوان الخطر *</label>
                <input
                  type="text"
                  required
                  value={newRisk.title}
                  onChange={(e) => setNewRisk({ ...newRisk, title: e.target.value })}
                  placeholder="مثال: تسرب بيانات العملاء عبر واجهة API غير محمية"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">الأصل المرتبط *</label>
                  <select
                    required
                    value={newRisk.asset}
                    onChange={(e) => handleAssetSelection(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm bg-white outline-none"
                  >
                    <option value="">-- اختر الأصل --</option>
                    {assets.map((a) => (
                      <option key={a._id} value={a._id}>
                        {a.name} ({a.classification})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">فئة التهديد</label>
                  <select
                    value={newRisk.threatCategory}
                    onChange={(e) =>
                      setNewRisk({ ...newRisk, threatCategory: e.target.value as ThreatCategory })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm bg-white outline-none"
                  >
                    <option value="Data Breach">Data Breach</option>
                    <option value="Ransomware">Ransomware</option>
                    <option value="Unauthorized Access">Unauthorized Access</option>
                    <option value="Service Outage">Service Outage</option>
                    <option value="Compliance Violation">Compliance Violation</option>
                    <option value="Insider Threat">Insider Threat</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">قيمة الأصل ($)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={newRisk.assetValue}
                    onChange={(e) => setNewRisk({ ...newRisk, assetValue: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">EF (0 - 1)</label>
                  <input
                    type="number"
                    step="0.05"
                    min="0"
                    max="1"
                    required
                    value={newRisk.exposureFactor}
                    onChange={(e) => setNewRisk({ ...newRisk, exposureFactor: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">ARO (سنوياً)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    required
                    value={newRisk.aro}
                    onChange={(e) => setNewRisk({ ...newRisk, aro: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm outline-none"
                  />
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-900 text-white flex items-center justify-between">
                <div>
                  <div className="text-xs text-slate-400">
                    SLE:{' '}
                    <span className="text-slate-200 font-bold">
                      ${liveCalculation.sle.toLocaleString()}
                    </span>
                  </div>
                  <div className="text-base font-extrabold mt-0.5">
                    ALE المتوقع:{' '}
                    <span className="text-indigo-400">
                      ${liveCalculation.ale.toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="text-left">
                  <span className="text-[11px] text-slate-400 block mb-1">الأولوية التلقائية</span>
                  <span
                    className={`text-xs font-extrabold px-3 py-1 rounded-full ${
                      PRIORITY_BADGES[liveCalculation.priority]
                    }`}
                  >
                    {liveCalculation.priority}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  خطة المعالجة (Mitigation)
                </label>
                <textarea
                  rows={2}
                  value={newRisk.mitigationPlan}
                  onChange={(e) => setNewRisk({ ...newRisk, mitigationPlan: e.target.value })}
                  placeholder="الإجراءات الوقائية المقترحة لتقليل الخطر..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-sm font-bold bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-xl shadow-sm"
                >
                  {submitting ? 'جاري التسجيل...' : 'حفظ الخطر'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
