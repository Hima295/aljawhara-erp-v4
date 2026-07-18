import React, { useState } from 'react';
import { Account, CurrencyType } from '../../types';
import { Plus, Trash2, Edit2, Folder, FileText, ChevronRight, ChevronDown } from 'lucide-react';

interface ChartOfAccountsProps {
  accounts: Account[];
  onAddAccount: (acc: Account) => void;
  onUpdateAccount: (acc: Account) => void;
  onDeleteAccount?: (id: string) => void;
  isRtl: boolean;
}

export default function ChartOfAccounts({
  accounts,
  onAddAccount,
  onUpdateAccount,
  onDeleteAccount,
  isRtl
}: ChartOfAccountsProps) {
  const [expandedNodes, setExpandedNodes] = useState<{ [id: string]: boolean }>({
    'acc-1100': true,
    'acc-1200': true,
    'acc-2100': true,
    'acc-3100': true,
    'acc-4100': true,
    'acc-5100': true,
    'acc-5200': true
  });
  
  const [selectedParentId, setSelectedParentId] = useState<string | undefined>(undefined);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingAccountId, setEditingAccountId] = useState<string | null>(null);

  // Form Fields
  const [code, setCode] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [type, setType] = useState<'Asset' | 'Liability' | 'Equity' | 'Revenue' | 'Expense'>('Asset');
  const [currency, setCurrency] = useState<CurrencyType>('SDG');
  const [balanceSDG, setBalanceSDG] = useState(0);

  const toggleExpand = (id: string) => {
    setExpandedNodes(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleOpenAddForm = (parentAcc?: Account) => {
    setIsEditing(false);
    setSelectedParentId(parentAcc?.id);
    setCode(parentAcc ? `${parentAcc.code}-` : '');
    setNameEn('');
    setNameAr('');
    setType(parentAcc ? parentAcc.type : 'Asset');
    setCurrency(parentAcc ? parentAcc.currency : 'SDG');
    setBalanceSDG(0);
    setIsFormOpen(true);
  };

  const handleOpenEditForm = (acc: Account) => {
    setIsEditing(true);
    setEditingAccountId(acc.id);
    setSelectedParentId(acc.parentId);
    setCode(acc.code);
    setNameEn(acc.nameEn);
    setNameAr(acc.nameAr);
    setType(acc.type);
    setCurrency(acc.currency);
    setBalanceSDG(acc.balanceSDG);
    setIsFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isEditing && editingAccountId) {
      onUpdateAccount({
        id: editingAccountId,
        code,
        nameEn,
        nameAr,
        type,
        parentId: selectedParentId,
        currency,
        balanceSDG,
        balanceOriginal: balanceSDG
      });
    } else {
      const newAcc: Account = {
        id: `acc-${Date.now()}`,
        code,
        nameEn,
        nameAr,
        type,
        parentId: selectedParentId,
        currency,
        balanceSDG,
        balanceOriginal: balanceSDG,
        isSystem: false
      };
      onAddAccount(newAcc);
    }
    setIsFormOpen(false);
  };

  // Helper to filter children
  const getChildren = (parentId?: string) => {
    return accounts.filter(a => a.parentId === parentId).sort((a, b) => a.code.localeCompare(b.code));
  };

  // Standard Roots
  const rootTypes: { type: 'Asset' | 'Liability' | 'Equity' | 'Revenue' | 'Expense'; nameEn: string; nameAr: string }[] = [
    { type: 'Asset', nameEn: 'Assets', nameAr: 'الأصول والموجودات' },
    { type: 'Liability', nameEn: 'Liabilities', nameAr: 'الالتزامات والمطالب' },
    { type: 'Equity', nameEn: 'Equity', nameAr: 'حقوق الملكية ورأس المال' },
    { type: 'Revenue', nameEn: 'Revenue', nameAr: 'الإيرادات والمبيعات' },
    { type: 'Expense', nameEn: 'Expenses', nameAr: 'المصروفات والتكاليف' }
  ];

  // Render Account Node Recursively
  const renderAccountNode = (acc: Account, depth: number) => {
    const children = getChildren(acc.id);
    const hasChildren = children.length > 0;
    const isExpanded = expandedNodes[acc.id];

    return (
      <div key={acc.id} className="select-none">
        <div 
          className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-zinc-800/40 border border-transparent hover:border-slate-150 transition-all text-xs"
          style={{ paddingLeft: `${depth * 20 + 8}px`, paddingRight: isRtl ? `${depth * 20 + 8}px` : '8px' }}
        >
          <div className="flex items-center gap-2">
            <button 
              onClick={() => toggleExpand(acc.id)}
              className={`p-1 hover:bg-slate-100 dark:hover:bg-zinc-700 rounded transition-colors ${hasChildren ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
            >
              {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
            </button>

            {hasChildren ? (
              <Folder className="w-4 h-4 text-amber-500 shrink-0" />
            ) : (
              <FileText className="w-4 h-4 text-slate-400 shrink-0" />
            )}

            <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 mr-1 shrink-0">{acc.code}</span>
            <span className="font-semibold text-slate-700 dark:text-zinc-200">
              {isRtl ? acc.nameAr : acc.nameEn}
            </span>
            <span className="text-[10px] text-slate-400 bg-slate-50 dark:bg-zinc-800 px-1.5 py-0.5 rounded uppercase shrink-0">
              {acc.currency}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <span className="font-mono font-bold text-slate-800 dark:text-zinc-100">
              {acc.balanceSDG.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} SDG
            </span>

            <div className="flex items-center gap-1">
              <button 
                onClick={() => handleOpenAddForm(acc)}
                title={isRtl ? 'إضافة حساب فرعي' : 'Add Sub-Account'}
                className="p-1 hover:bg-indigo-50 hover:text-indigo-600 rounded text-slate-400 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              <button 
                onClick={() => handleOpenEditForm(acc)}
                title={isRtl ? 'تعديل الحساب' : 'Edit Account'}
                className="p-1 hover:bg-amber-50 hover:text-amber-600 rounded text-slate-400 transition-colors"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
              {onDeleteAccount && !acc.isSystem && (
                <button 
                  onClick={() => onDeleteAccount(acc.id)}
                  title={isRtl ? 'حذف الحساب' : 'Delete Account'}
                  className="p-1 hover:bg-rose-50 hover:text-rose-600 rounded text-slate-400 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {hasChildren && isExpanded && (
          <div className="space-y-0.5 mt-0.5">
            {children.map(child => renderAccountNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Interactive Account Tree */}
      <div className="lg:col-span-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 shadow-sm space-y-6">
        <div className="flex justify-between items-center border-b border-slate-100 dark:border-zinc-800 pb-3">
          <div className="space-y-0.5">
            <h4 className="text-xs font-black text-slate-800 dark:text-zinc-100 uppercase tracking-wide">
              {isRtl ? 'شجرة الحسابات والدليل المحاسبي' : 'Interactive Chart of Accounts (COA)'}
            </h4>
            <p className="text-[10px] text-slate-400">
              {isRtl ? 'مستويات غير محدودة لتصنيف وتنظيم حسابات المركز والشركة' : 'Unlimited dynamic nested account branches'}
            </p>
          </div>
          <button 
            onClick={() => handleOpenAddForm(undefined)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] px-3.5 py-2 rounded-xl shadow-sm flex items-center gap-1 transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isRtl ? 'حساب رئيسي جديد' : 'New Primary Account'}</span>
          </button>
        </div>

        <div className="space-y-4 max-h-[600px] overflow-y-auto pr-1">
          {rootTypes.map(root => {
            const rootLevelAccounts = accounts.filter(a => a.type === root.type && !a.parentId);
            return (
              <div key={root.type} className="border border-slate-100 dark:border-zinc-800 rounded-xl overflow-hidden">
                <div className="bg-slate-50 dark:bg-zinc-800/60 px-4 py-2 flex justify-between items-center">
                  <span className="text-[11px] font-black uppercase text-slate-600 dark:text-zinc-300">
                    {isRtl ? root.nameAr : root.nameEn}
                  </span>
                  <span className="font-mono text-[10px] text-slate-400 font-bold">
                    {accounts.filter(a => a.type === root.type).length} {isRtl ? 'حسابات' : 'accounts'}
                  </span>
                </div>
                <div className="p-2 space-y-1">
                  {rootLevelAccounts.map(acc => renderAccountNode(acc, 0))}
                  {rootLevelAccounts.length === 0 && (
                    <p className="text-[10px] text-slate-400 p-2 text-center">
                      {isRtl ? 'لا يوجد حسابات رئيسية من هذا النوع' : 'No primary accounts found for this type.'}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Account Add/Edit Sidebar form */}
      <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 shadow-sm h-fit">
        {isFormOpen ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <h4 className="text-xs font-black text-slate-800 dark:text-zinc-100 uppercase tracking-wide border-b pb-2">
              {isEditing 
                ? (isRtl ? 'تعديل بيانات الحساب' : 'Edit Account Details')
                : (isRtl ? 'إنشاء حساب جديد' : 'Create New Account')}
            </h4>

            {selectedParentId && (
              <div className="bg-indigo-50 dark:bg-zinc-800/60 p-3 rounded-lg text-[10px] text-slate-500">
                <span className="font-bold block uppercase">{isRtl ? 'الحساب الأب المحدد:' : 'Selected Parent Account:'}</span>
                <span className="font-mono text-indigo-600 dark:text-indigo-400 block">
                  {accounts.find(a => a.id === selectedParentId)?.code} - {isRtl ? accounts.find(a => a.id === selectedParentId)?.nameAr : accounts.find(a => a.id === selectedParentId)?.nameEn}
                </span>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                {isRtl ? 'رقم الحساب (الكود)' : 'Account Code'}
              </label>
              <input 
                type="text" 
                required
                value={code}
                onChange={e => setCode(e.target.value)}
                placeholder="e.g. 1101-05"
                className="w-full text-xs bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg p-2 font-mono text-slate-800 dark:text-zinc-100"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                {isRtl ? 'الاسم بالإنجليزية' : 'Account Name (EN)'}
              </label>
              <input 
                type="text" 
                required
                value={nameEn}
                onChange={e => setNameEn(e.target.value)}
                placeholder="e.g. Faisal Bank A/C"
                className="w-full text-xs bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg p-2 text-slate-800 dark:text-zinc-100"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                {isRtl ? 'الاسم بالعربية' : 'Account Name (AR)'}
              </label>
              <input 
                type="text" 
                required
                value={nameAr}
                onChange={e => setNameAr(e.target.value)}
                placeholder="مثال: حساب بنك فيصل الجاري"
                className="w-full text-xs bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg p-2 text-slate-800 dark:text-zinc-100"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  {isRtl ? 'التصنيف الرئيسي' : 'Account Type'}
                </label>
                <select 
                  value={type}
                  onChange={e => setType(e.target.value as any)}
                  disabled={!!selectedParentId}
                  className="w-full text-xs bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg p-2 text-slate-800 dark:text-zinc-100"
                >
                  <option value="Asset">Asset</option>
                  <option value="Liability">Liability</option>
                  <option value="Equity">Equity</option>
                  <option value="Revenue">Revenue</option>
                  <option value="Expense">Expense</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  {isRtl ? 'العملة الأساسية' : 'Currency'}
                </label>
                <select 
                  value={currency}
                  onChange={e => setCurrency(e.target.value as any)}
                  className="w-full text-xs bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg p-2 text-slate-800 dark:text-zinc-100"
                >
                  <option value="SDG">SDG</option>
                  <option value="USD">USD</option>
                  <option value="AED">AED</option>
                  <option value="SAR">SAR</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                {isRtl ? 'الرصيد الافتتاحي (بالجنيه السوداني)' : 'Opening Balance (SDG)'}
              </label>
              <input 
                type="number" 
                value={balanceSDG}
                onChange={e => setBalanceSDG(Number(e.target.value))}
                placeholder="0"
                className="w-full text-xs bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg p-2 font-mono text-slate-800 dark:text-zinc-100"
              />
            </div>

            <div className="flex gap-2 pt-2 border-t mt-4">
              <button 
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="flex-1 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 font-bold text-xs py-2 rounded-lg transition-colors"
              >
                {isRtl ? 'إلغاء' : 'Cancel'}
              </button>
              <button 
                type="submit"
                className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2 rounded-lg transition-colors shadow-sm"
              >
                {isRtl ? 'حفظ الحساب' : 'Save Account'}
              </button>
            </div>
          </form>
        ) : (
          <div className="text-center py-12 space-y-4 text-slate-400 dark:text-zinc-500">
            <FileText className="w-12 h-12 mx-auto stroke-1" />
            <div className="space-y-1">
              <h5 className="text-xs font-black uppercase text-slate-700 dark:text-zinc-200">
                {isRtl ? 'إضافة أو تعديل الحسابات' : 'Account Quick Inspector'}
              </h5>
              <p className="text-[10px] leading-relaxed max-w-[200px] mx-auto">
                {isRtl 
                  ? 'اضغط على أزرار الإضافة (+) أو التعديل بجوار الحساب في الشجرة للتحكم السريع ببياناته.'
                  : 'Click on Plus (+) or Edit button next to any account in the tree to manage detail values.'}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
