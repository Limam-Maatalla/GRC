import React, { useEffect, useState, useCallback } from 'react';
import { AxiosError } from 'axios';
import api, { extractApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  ApiErrorResponse,
  Asset,
  AssetType,
  DataClassification,
} from '../types';
import {
  Plus,
  Search,
  Filter,
  Trash2,
  Shield,
  X,
  AlertCircle,
} from 'lucide-react';

type ClassificationFilter = 'ALL' | DataClassification;

interface ClassificationOption {
  value: ClassificationFilter;
  label: string;
}

const CLASSIFICATIONS: ClassificationOption[] = [
  { value: 'ALL', label: 'جميع التصنيفات' },
  { value: 'Restricted', label: 'Restricted (مقيّد للغاية)' },
  { value: 'Confidential', label: 'Confidential (سري)' },
  { value: 'Internal', label: 'Internal (داخلي)' },
  { value: 'Public', label: 'Public (عام)' },
  { value: 'Unclassified', label: 'Unclassified (غير مصنف)' },
];

const BADGE_STYLES: Record<DataClassification, string> = {
  Restricted: 'bg-red-100 text-red-800 border-red-200',
  Confidential: 'bg-amber-100 text-amber-800 border-amber-200',
  Internal: 'bg-blue-100 text-blue-800 border-blue-200',
  Public: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Unclassified: 'bg-slate-200 text-slate-800 border-slate-300',
};

interface NewAssetFormState {
  name: string;
  assetType: AssetType;
  owner: string;
  department: string;
  classification: DataClassification;
  sensitivityScore: string;
  assetValue: string;
  description: string;
}

const INITIAL_ASSET_FORM: NewAssetFormState = {
  name: '',
  assetType: 'Database',
  owner: '',
  department: 'IT & Security',
  classification: 'Confidential',
  sensitivityScore: '4',
  assetValue: '100000',
  description: '',
};

export default function AssetInventoryView(): React.JSX.Element {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const canModify = user?.role === 'admin' || user?.role === 'analyst';

  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [listError, setListError] = useState<string>('');
  const [filterClass, setFilterClass] = useState<ClassificationFilter>('ALL');
  const [search, setSearch] = useState<string>('');

  const [showModal, setShowModal] = useState<boolean>(false);
  const [formError, setFormError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [newAsset, setNewAsset] = useState<NewAssetFormState>(INITIAL_ASSET_FORM);

  const fetchAssets = useCallback(
    async (searchQuery?: string): Promise<void> => {
      setLoading(true);
      setListError('');
      try {
        const params: Record<string, string> = {};
        if (filterClass !== 'ALL') params.classification = filterClass;
        const effectiveSearch = (searchQuery ?? search).trim();
        if (effectiveSearch) params.search = effectiveSearch;

        const res = await api.get<{ data: Asset[] }>('/assets', { params });
        setAssets(res.data.data ?? []);
      } catch (err) {
        setListError(extractApiErrorMessage(err, 'تعذر تحميل قائمة الأصول'));
      } finally {
        setLoading(false);
      }
    },
    [filterClass, search]
  );

  useEffect(() => {
    void fetchAssets(search);
  }, [filterClass]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSearchSubmit = (e: React.FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    void fetchAssets(search);
  };

  const handleCreateAsset = async (e: React.FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      await api.post('/assets', {
        ...newAsset,
        name: newAsset.name.trim(),
        owner: newAsset.owner.trim(),
        department: newAsset.department.trim() || 'General',
        description: newAsset.description.trim(),
        sensitivityScore: Number(newAsset.sensitivityScore),
        assetValue: Number(newAsset.assetValue),
      });
      setShowModal(false);
      setNewAsset(INITIAL_ASSET_FORM);
      await fetchAssets(search);
    } catch (err) {
      const axiosErr = err as AxiosError<ApiErrorResponse>;
      const apiErr = axiosErr.response?.data;
      setFormError(
        apiErr?.errors?.map((item) => item.message).join(' • ') ||
          apiErr?.message ||
          'فشل في إضافة الأصل'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickClassificationChange = async (
    assetId: string,
    classification: DataClassification
  ): Promise<void> => {
    try {
      await api.put(`/assets/${assetId}`, { classification });
      await fetchAssets(search);
    } catch (err) {
      window.alert(extractApiErrorMessage(err, 'فشل في تحديث التصنيف'));
    }
  };

  const handleDelete = async (assetId: string): Promise<void> => {
    if (!window.confirm('هل أنت متأكد من حذف هذا الأصل وجميع المخاطر المرتبطة به؟')) return;
    try {
      await api.delete(`/assets/${assetId}`);
      await fetchAssets(search);
    } catch (err) {
      window.alert(extractApiErrorMessage(err, 'فشل في حذف الأصل'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Asset Inventory View (جدول الأصول)</h2>
          <p className="text-slate-500 text-sm">
            إدارة الأصول المعلوماتية، تحديد الملاك، وتصنيف مستوى السرية والحساسية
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
            <span>إضافة أصل جديد</span>
          </button>
        )}
      </div>

      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4 justify-between">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-bold text-slate-500 flex items-center gap-1 ml-1">
            <Filter className="w-4 h-4" />
            التصنيف:
          </span>
          {CLASSIFICATIONS.map((c) => (
            <button
              type="button"
              key={c.value}
              onClick={() => setFilterClass(c.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition border ${
                filterClass === c.value
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSearchSubmit} className="flex gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث بالاسم أو مالك الأصل..."
              className="w-full pr-9 pl-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-sm font-semibold rounded-xl transition"
          >
            بحث
          </button>
        </form>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-500">جاري تحميل الأصول...</div>
        ) : listError ? (
          <div className="p-8 text-center text-red-700 bg-red-50/60 flex flex-col items-center gap-3">
            <span>{listError}</span>
            <button
              type="button"
              onClick={() => void fetchAssets(search)}
              className="px-4 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold hover:bg-red-700 transition"
            >
              إعادة المحاولة
            </button>
          </div>
        ) : assets.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            لا توجد أصول مطابقة لمعايير التصفية الحالية.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="bg-slate-100/80 border-b border-slate-200 text-xs font-extrabold text-slate-600 uppercase">
                  <th className="py-3.5 px-4">اسم الأصل</th>
                  <th className="py-3.5 px-4">النوع</th>
                  <th className="py-3.5 px-4">مالك الأصل (Owner)</th>
                  <th className="py-3.5 px-4">تصنيف البيانات</th>
                  <th className="py-3.5 px-4">درجة الحساسية</th>
                  <th className="py-3.5 px-4">القيمة التقديرية</th>
                  {isAdmin && <th className="py-3.5 px-4 text-center">إجراءات</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {assets.map((asset) => (
                  <tr key={asset._id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{asset.name}</div>
                      {asset.description && (
                        <div className="text-xs text-slate-500 line-clamp-1">{asset.description}</div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 font-medium">{asset.assetType}</td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-800">{asset.owner}</div>
                      <div className="text-xs text-slate-400">{asset.department}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      {canModify ? (
                        <select
                          value={asset.classification}
                          onChange={(e) =>
                            void handleQuickClassificationChange(
                              asset._id,
                              e.target.value as DataClassification
                            )
                          }
                          className={`text-xs font-extrabold px-2.5 py-1 rounded-lg border cursor-pointer outline-none ${
                            BADGE_STYLES[asset.classification] || BADGE_STYLES.Unclassified
                          }`}
                        >
                          <option value="Restricted">Restricted</option>
                          <option value="Confidential">Confidential</option>
                          <option value="Internal">Internal</option>
                          <option value="Public">Public</option>
                          <option value="Unclassified">Unclassified</option>
                        </select>
                      ) : (
                        <span
                          className={`text-xs font-extrabold px-2.5 py-1 rounded-lg border ${
                            BADGE_STYLES[asset.classification] || BADGE_STYLES.Unclassified
                          }`}
                        >
                          {asset.classification}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5">
                        <Shield
                          className={`w-4 h-4 ${
                            asset.sensitivityScore >= 4
                              ? 'text-red-600'
                              : asset.sensitivityScore === 3
                              ? 'text-amber-500'
                              : 'text-emerald-600'
                          }`}
                        />
                        <span className="font-bold text-slate-800">{asset.sensitivityScore} / 5</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-800" dir="ltr">
                      ${Number(asset.assetValue ?? 0).toLocaleString()}
                    </td>
                    {isAdmin && (
                      <td className="py-3.5 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => void handleDelete(asset._id)}
                          className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg transition"
                          title="حذف الأصل"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="font-bold text-lg">إضافة أصل معلوماتي جديد</h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateAsset} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">اسم الأصل *</label>
                <input
                  type="text"
                  required
                  value={newAsset.name}
                  onChange={(e) => setNewAsset({ ...newAsset, name: e.target.value })}
                  placeholder="مثال: قاعدة بيانات المعاملات المالية"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">مالك الأصل (Owner) *</label>
                  <input
                    type="text"
                    required
                    value={newAsset.owner}
                    onChange={(e) => setNewAsset({ ...newAsset, owner: e.target.value })}
                    placeholder="مثال: إدارة تقنية المعلومات"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">نوع الأصل</label>
                  <select
                    value={newAsset.assetType}
                    onChange={(e) => setNewAsset({ ...newAsset, assetType: e.target.value as AssetType })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm bg-white outline-none"
                  >
                    <option value="Database">Database</option>
                    <option value="Server">Server</option>
                    <option value="Application">Application</option>
                    <option value="Cloud Storage">Cloud Storage</option>
                    <option value="Endpoint">Endpoint</option>
                    <option value="Network Device">Network Device</option>
                    <option value="Document">Document</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">تصنيف البيانات *</label>
                  <select
                    value={newAsset.classification}
                    onChange={(e) =>
                      setNewAsset({ ...newAsset, classification: e.target.value as DataClassification })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm bg-white outline-none"
                  >
                    <option value="Restricted">Restricted</option>
                    <option value="Confidential">Confidential</option>
                    <option value="Internal">Internal</option>
                    <option value="Public">Public</option>
                    <option value="Unclassified">Unclassified</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">الحساسية (1-5) *</label>
                  <input
                    type="number"
                    min="1"
                    max="5"
                    required
                    value={newAsset.sensitivityScore}
                    onChange={(e) => setNewAsset({ ...newAsset, sensitivityScore: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">قيمة الأصل ($)</label>
                  <input
                    type="number"
                    min="0"
                    value={newAsset.assetValue}
                    onChange={(e) => setNewAsset({ ...newAsset, assetValue: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">وصف مختصر</label>
                <textarea
                  rows={2}
                  value={newAsset.description}
                  onChange={(e) => setNewAsset({ ...newAsset, description: e.target.value })}
                  placeholder="تفاصيل حول طبيعة البيانات المخزنة في هذا الأصل..."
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
                  {submitting ? 'جاري الحفظ...' : 'حفظ الأصل'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
