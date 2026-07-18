import React, { useState } from 'react';
import { CostCenter, FiscalYear, UserRole } from '../../types';
import { Plus, ToggleLeft, ToggleRight, Key, ShieldAlert, Sparkles, Folder, Calendar } from 'lucide-react';

interface FinanceSettingsProps {
  costCenters: CostCenter[];
  fiscalYears: FiscalYear[];
  currentUserRole: UserRole;
  setCurrentUserRole: (r: UserRole) => void;
  isRtl: boolean;
  onAddCostCenter: (cc: CostCenter) => void;
  onAddFiscalYear: (fy: FiscalYear) => void;
  onUpdateFiscalYear: (fy: FiscalYear) => void;
}

export default function FinanceSettings({
  costCenters,
  fiscalYears,
  currentUserRole,
  setCurrentUserRole,
  isRtl,
  onAddCostCenter,
  onAddFiscalYear,
  onUpdateFiscalYear
}: FinanceSettingsProps) {
  const [activeSubTab, setActiveSubTab] = useState<'centers' | 'years' | 'roles'>('centers');

  // Form fields
  const [ccCode, setCcCode] = useState('');
  const [ccNameEn, setCcNameEn] = useState('');
  const [ccNameAr, setCcNameAr] = useState('');

  const [fyYear, setFyYear] = useState('2026');
  const [fyStart, setFyStart] = useState('2026-01-01');
  const [fyEnd, setFyEnd] = useState('2026-12-31');

  // Security Toggles (Mocking enterprise parameters)
  const [approvalsEnabled, setApprovalsEnabled] = useState({
    priceOverrides: true,
    largeDiscounts: true,
    largePurchaseOrders: true,
    manualJVs: true
  });

  const handleCreateCC = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ccCode) return;
    const newCC: CostCenter = {
      id: `cc-${Date.now()}`,
      code: ccCode,
      nameEn: ccNameEn,
      nameAr: ccNameAr,
      type: 'Branch'
    };
    onAddCostCenter(newCC);
    setCcCode('');
    setCcNameEn('');
    setCcNameAr('');
  };

  const handleCreateFY = (e: React.FormEvent) => {
    e.preventDefault();
    const newFY: FiscalYear = {
      id: `fy-${Date.now()}`,
      year: fyYear,
      startDate: fyStart,
      endDate: fyEnd,
      status: 'Open',
      lockedPeriods: []
    };
    onAddFiscalYear(newFY);
  };

  const handleToggleLockYear = (fy: FiscalYear) => {
    onUpdateFiscalYear({
      ...fy,
      status: fy.status === 'Open' ? 'Closed' : 'Open'
    });
  };

  const toggleApproval = (field: keyof typeof approvalsEnabled) => {
    setApprovalsEnabled(prev => ({
      ...prev,
      [field]: !prev[field]
    }));
  };

  return (
    <div className="space-y-6">
      {/* Settings Navigation */}
      <div className="flex border-b border-slate-200 dark:border-zinc-800 gap-4 text-xs font-bold font-sans">
        <button 
          onClick={() => setActiveSubTab('centers')}
          className={`pb-2.5 px-1 border-b-2 transition-all flex items-center gap-2 ${activeSubTab === 'centers' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400'}`}
        >
          <Folder className="w-4 h-4" />
          <span>{isRtl ? 'إدارة مراكز التكلفة' : 'Cost Centers'}</span>
        </button>
        <button 
          onClick={() => setActiveSubTab('years')}
          className={`pb-2.5 px-1 border-b-2 transition-all flex items-center gap-2 ${activeSubTab === 'years' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400'}`}
        >
          <Calendar className="w-4 h-4" />
          <span>{isRtl ? 'الفترات والسنوات المالية' : 'Fiscal Years & Periods'}</span>
        </button>
        <button 
          onClick={() => setActiveSubTab('roles')}
          className={`pb-2.5 px-1 border-b-2 transition-all flex items-center gap-2 ${activeSubTab === 'roles' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400'}`}
        >
          <Key className="w-4 h-4" />
          <span>{isRtl ? 'الصلاحيات والتحقق الثنائي للمدراء' : 'Security, Roles & Approvals'}</span>
        </button>
      </div>

      {/* 1. Cost Centers management */}
      {activeSubTab === 'centers' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 shadow-sm space-y-4">
            <h4 className="text-xs font-black uppercase text-slate-800 dark:text-zinc-100">{isRtl ? 'قائمة مراكز التكلفة النشطة' : 'Active Cost Center Segments'}</h4>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 border-b">
                  <tr>
                    <th className="p-3">CC Code</th>
                    <th className="p-3">Segment / Branch Name</th>
                    <th className="p-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y font-mono text-slate-700">
                  {costCenters.map(cc => (
                    <tr key={cc.id}>
                      <td className="p-3 font-bold text-indigo-600">{cc.code}</td>
                      <td className="p-3 font-sans font-semibold">{isRtl ? cc.nameAr : cc.nameEn}</td>
                      <td className="p-3 text-center">
                        <span className="bg-emerald-50 text-emerald-600 text-[10px] font-bold px-2 py-0.5 rounded-full">Active</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* CC form */}
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 shadow-sm h-fit">
            <form onSubmit={handleCreateCC} className="space-y-4 text-xs">
              <h5 className="font-bold uppercase text-slate-700">{isRtl ? 'إضافة مركز تكلفة جديد' : 'New Cost Center'}</h5>
              <div className="space-y-2">
                <input type="text" required placeholder="CC Code (e.g. CC-KRT-01)" value={ccCode} onChange={e => setCcCode(e.target.value)} className="w-full p-2 bg-slate-50 border rounded-lg font-mono" />
                <input type="text" required placeholder="Branch Name (EN)" value={ccNameEn} onChange={e => setCcNameEn(e.target.value)} className="w-full p-2 bg-slate-50 border rounded-lg" />
                <input type="text" required placeholder="الاسم بالعربية (مثال: فرع الخرطوم)" value={ccNameAr} onChange={e => setCcNameAr(e.target.value)} className="w-full p-2 bg-slate-50 border rounded-lg" />
              </div>
              <button type="submit" className="w-full bg-indigo-600 text-white font-bold py-2 rounded-lg">Create Center</button>
            </form>
          </div>
        </div>
      )}

      {/* 2. Fiscal Years Management */}
      {activeSubTab === 'years' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 shadow-sm space-y-4">
            <h4 className="text-xs font-black uppercase text-slate-800 dark:text-zinc-100">{isRtl ? 'قائمة الفترات المالية والسنوات المفتوحة' : 'Operational Fiscal Years'}</h4>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 border-b">
                  <tr>
                    <th className="p-3">Year</th>
                    <th className="p-3">Start Date</th>
                    <th className="p-3">End Date</th>
                    <th className="p-3 text-center">Status</th>
                    <th className="p-3 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y font-mono text-slate-700">
                  {fiscalYears.map(fy => {
                    const isClosed = fy.status === 'Closed';
                    return (
                      <tr key={fy.id}>
                        <td className="p-3 font-bold text-slate-800">{fy.year}</td>
                        <td className="p-3">{fy.startDate}</td>
                        <td className="p-3">{fy.endDate}</td>
                        <td className="p-3 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${isClosed ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'}`}>
                            {isClosed ? 'Locked/Closed' : 'Active Open'}
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          <button 
                            onClick={() => handleToggleLockYear(fy)}
                            className={`text-[10px] px-2 py-1 rounded font-bold ${isClosed ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}
                          >
                            {isClosed ? 'Reopen year' : 'Close Period / Roll-over'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* FY form */}
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 shadow-sm h-fit">
            <form onSubmit={handleCreateFY} className="space-y-4 text-xs">
              <h5 className="font-bold uppercase text-slate-700">{isRtl ? 'تهيئة سنة مالية جديدة' : 'New Fiscal Period'}</h5>
              <div className="space-y-2">
                <input type="text" required placeholder="Fiscal Year Name (e.g. 2026)" value={fyYear} onChange={e => setFyYear(e.target.value)} className="w-full p-2 bg-slate-50 border rounded-lg font-mono" />
                <input type="date" required value={fyStart} onChange={e => setFyStart(e.target.value)} className="w-full p-2 bg-slate-50 border rounded-lg" />
                <input type="date" required value={fyEnd} onChange={e => setFyEnd(e.target.value)} className="w-full p-2 bg-slate-50 border rounded-lg" />
              </div>
              <button type="submit" className="w-full bg-indigo-600 text-white font-bold py-2 rounded-lg">Open Fiscal Year</button>
            </form>
          </div>
        </div>
      )}

      {/* 3. Security, Roles & approvals */}
      {activeSubTab === 'roles' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Active Role selection */}
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="border-b pb-2">
              <h4 className="text-xs font-black uppercase text-slate-800 dark:text-zinc-100 flex items-center gap-1.5">
                <Key className="w-4 h-4 text-indigo-600" />
                <span>{isRtl ? 'تبديل دور وصلاحيات المستخدم النشط' : 'Security Context simulator'}</span>
              </h4>
            </div>
            <p className="text-[10px] text-slate-400">
              {isRtl ? 'لأغراض المراجعة واختبار ترحيل القيود وإقرار المعاملات، يمكنك تغيير دورك في النظام فورًا.' : 'For compliance testing, toggle your current session authorization context:'}
            </p>

            <div className="grid grid-cols-2 gap-2 text-xs">
              {['Owner', 'Accountant', 'Sales', 'Warehouse', 'Viewer'].map((role) => (
                <button 
                  key={role}
                  type="button"
                  onClick={() => setCurrentUserRole(role as UserRole)}
                  className={`p-3 rounded-xl border text-center font-bold transition-all ${currentUserRole === role ? 'bg-indigo-600 text-white shadow-sm border-indigo-600' : 'bg-slate-50 hover:bg-slate-100'}`}
                >
                  {role}
                </button>
              ))}
            </div>
          </div>

          {/* Workflow approval togglers */}
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="border-b pb-2">
              <h4 className="text-xs font-black uppercase text-slate-800 dark:text-zinc-100 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-rose-500" />
                <span>{isRtl ? 'قواعد وإقرار الموافقات المالية المتعددة' : 'Compliancy workflow controls'}</span>
              </h4>
            </div>

            <div className="space-y-4 text-xs font-sans">
              <div className="flex justify-between items-center">
                <div>
                  <p className="font-bold text-slate-800">{isRtl ? 'إقرار تعديل أسعار البيع' : 'Repricing approval rule'}</p>
                  <p className="text-[9px] text-slate-400">{isRtl ? 'يتطلب موافقة المدير المالي لتثبيت الأسعار الجديدة' : 'Requires General Manager confirmation'}</p>
                </div>
                <button onClick={() => toggleApproval('priceOverrides')}>
                  {approvalsEnabled.priceOverrides ? <ToggleRight className="w-8 h-8 text-indigo-600" /> : <ToggleLeft className="w-8 h-8 text-slate-300" />}
                </button>
              </div>

              <div className="flex justify-between items-center">
                <div>
                  <p className="font-bold text-slate-800">{isRtl ? 'إقرار الخصومات الاستثنائية' : 'Large discount approval rule'}</p>
                  <p className="text-[9px] text-slate-400">{isRtl ? 'الخصومات التي تزيد عن 5% تتطلب ترحيلًا خاصًا' : 'Discounts > 5% require Owner approval'}</p>
                </div>
                <button onClick={() => toggleApproval('largeDiscounts')}>
                  {approvalsEnabled.largeDiscounts ? <ToggleRight className="w-8 h-8 text-indigo-600" /> : <ToggleLeft className="w-8 h-8 text-slate-300" />}
                </button>
              </div>

              <div className="flex justify-between items-center">
                <div>
                  <p className="font-bold text-slate-800">{isRtl ? 'موافقة طلبات الشراء الكبرى' : 'High volume purchase approval'}</p>
                  <p className="text-[9px] text-slate-400">{isRtl ? 'طلبات الاستيراد فوق 50,000$ تتطلب التحقق والاعتماد' : 'Imports above $50k require board clearance'}</p>
                </div>
                <button onClick={() => toggleApproval('largePurchaseOrders')}>
                  {approvalsEnabled.largePurchaseOrders ? <ToggleRight className="w-8 h-8 text-indigo-600" /> : <ToggleLeft className="w-8 h-8 text-slate-300" />}
                </button>
              </div>

              <div className="flex justify-between items-center">
                <div>
                  <p className="font-bold text-slate-800">{isRtl ? 'مراجعة قيود اليومية اليدوية' : 'JV audit review rule'}</p>
                  <p className="text-[9px] text-slate-400">{isRtl ? 'يمنع إدراج القيود المحاسبية اليدوية دون موافقة المحاسب القانوني' : 'Blocks manual JVs from non-accountant roles'}</p>
                </div>
                <button onClick={() => toggleApproval('manualJVs')}>
                  {approvalsEnabled.manualJVs ? <ToggleRight className="w-8 h-8 text-indigo-600" /> : <ToggleLeft className="w-8 h-8 text-slate-300" />}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
