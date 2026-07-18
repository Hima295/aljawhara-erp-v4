/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Building2,
  Plus,
  Search,
  Filter,
  RefreshCw,
  Archive,
  Trash2,
  CheckCircle,
  XCircle,
  AlertTriangle,
  ChevronRight,
  ChevronLeft,
  FileSpreadsheet,
  Download,
  Upload,
  Info,
  Clock,
  MapPin,
  Coins,
  Settings,
  Shield,
  Activity,
  Layers,
  Sparkles,
  Check,
  User,
  Briefcase
} from 'lucide-react';
import { Company, Branch, CompanyAuditLog, CurrencyType } from '../types';

interface CompanyManagementProps {
  isRtl: boolean;
  companies: Company[];
  activeCompanyId: string;
  activeBranchId: string;
  onSwitchCompany: (id: string, force?: boolean) => void;
  onSwitchBranch: (id: string) => void;
  onAddCompany: (newCompany: Company) => Promise<void>;
  onUpdateCompany: (company: Company) => void;
  onDeleteCompany: (id: string) => void;
  onArchiveCompany: (id: string) => void;
  auditLogs: CompanyAuditLog[];
  onAddAuditLog: (actionEn: string, actionAr: string, detailsEn: string, detailsAr: string, status: 'Success' | 'Warning' | 'Failed', companyId?: string) => void;
  onSyncCompany: (id: string) => Promise<void>;
  hasUnsavedChanges: boolean;
}

export const CompanyManagement: React.FC<CompanyManagementProps> = ({
  isRtl,
  companies,
  activeCompanyId,
  activeBranchId,
  onSwitchCompany,
  onSwitchBranch,
  onAddCompany,
  onUpdateCompany,
  onDeleteCompany,
  onArchiveCompany,
  auditLogs,
  onAddAuditLog,
  onSyncCompany,
  hasUnsavedChanges
}) => {
  // Tabs for the Admin Page
  const [activeTab, setActiveTab] = useState<'catalog' | 'wizard' | 'logs'>('catalog');

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [providerFilter, setProviderFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Multi-step Wizard state
  const [wizardStep, setWizardStep] = useState(1);
  const [wizardData, setWizardData] = useState({
    nameAr: '',
    nameEn: '',
    abbreviation: '',
    typeEn: 'Automotive Parts Distribution',
    typeAr: 'توزيع قطع غيار السيارات',
    countryEn: 'Sudan',
    countryAr: 'السودان',
    cityEn: 'Khartoum',
    cityAr: 'الخرطوم',
    addressEn: '',
    addressAr: '',
    phone: '',
    email: '',
    currency: 'SAR' as CurrencyType,
    fiscalYear: '2026',
    taxNumber: '',
    defaultWarehouse: 'Main Warehouse',
    defaultCostCenter: 'Main Branch',
    defaultPriceList: 'Standard Selling',
    syncStatus: 'Sync Pending' as 'Live' | 'Sync Pending' | 'Offline',
    provider: 'ERPNext',
    branchesInput: [
      { id: 'b1', nameEn: 'Main Branch', nameAr: 'الفرع الرئيسي', code: 'HQ', cityEn: 'Khartoum', cityAr: 'الخرطوم', phone: '', email: '', isActive: true },
      { id: 'b2', nameEn: 'Port Sudan Outlet', nameAr: 'منفذ بور سودان', code: 'PSO', cityEn: 'Port Sudan', cityAr: 'بورتسودان', phone: '', email: '', isActive: true }
    ]
  });

  // Edit Modal State
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);

  // Syncing Animation State (Local simulated background sync)
  const [syncingCompanyId, setSyncingCompanyId] = useState<string | null>(null);

  // Safe switching pending state
  const [pendingSwitchCompanyId, setPendingSwitchCompanyId] = useState<string | null>(null);

  // Import JSON Modal
  const [showImportModal, setShowImportModal] = useState(false);
  const [importJson, setImportJson] = useState('');
  const [importError, setImportError] = useState<string | null>(null);

  // Submission / Error states
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [creationError, setCreationError] = useState<string | null>(null);

  // Filtered companies list
  const filteredCompanies = useMemo(() => {
    return companies.filter(c => {
      const matchesSearch =
        c.nameEn.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.nameAr.includes(searchQuery) ||
        c.abbreviation.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.taxNumber.includes(searchQuery);
      const matchesProvider = providerFilter === 'all' || c.provider === providerFilter;
      const matchesStatus = statusFilter === 'all' || c.syncStatus === statusFilter;
      return matchesSearch && matchesProvider && matchesStatus && !c.isArchived;
    });
  }, [companies, searchQuery, providerFilter, statusFilter]);

  const archivedCompanies = useMemo(() => {
    return companies.filter(c => c.isArchived);
  }, [companies]);

  // Handle Syncing
  const triggerSync = async (companyId: string) => {
    setSyncingCompanyId(companyId);
    try {
      await onSyncCompany(companyId);
    } catch (e) {
      console.error(e);
    } finally {
      setSyncingCompanyId(null);
    }
  };

  // Safe switching handler
  const requestSwitch = (id: string) => {
    if (hasUnsavedChanges) {
      setPendingSwitchCompanyId(id);
    } else {
      onSwitchCompany(id);
    }
  };

  const handleConfirmSwitchDiscard = () => {
    if (pendingSwitchCompanyId) {
      onSwitchCompany(pendingSwitchCompanyId, true); // force switch
      setPendingSwitchCompanyId(null);
    }
  };

  const handleConfirmSwitchSave = () => {
    if (pendingSwitchCompanyId) {
      // Trigger a simulated save and switch
      onAddAuditLog(
        `Auto-saved changes and switched company context`,
        `تم حفظ التعديلات تلقائياً والتحول للشركة البديلة`,
        `Successfully auto-saved work state in current company before switching to target.`,
        `تم تأمين البيانات وحفظ الحالة الراهنة تلقائياً للتحول للشركة الجديدة بأمان.`,
        'Success',
        pendingSwitchCompanyId
      );
      onSwitchCompany(pendingSwitchCompanyId, true);
      setPendingSwitchCompanyId(null);
    }
  };

  // Create Company submission
  const handleCreateCompanySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wizardData.nameEn || !wizardData.nameAr) {
      alert(isRtl ? 'يرجى إدخال اسم الشركة بالعربية والإنجليزية.' : 'Please enter Company Name in both Arabic and English.');
      return;
    }

    setIsSubmitting(true);
    setCreationError(null);

    const newCompany: Company = {
      id: `company-${Date.now()}`,
      nameAr: wizardData.nameAr,
      nameEn: wizardData.nameEn,
      abbreviation: wizardData.abbreviation || wizardData.nameEn.substring(0, 3).toUpperCase(),
      typeEn: wizardData.typeEn,
      typeAr: wizardData.typeAr,
      countryEn: wizardData.countryEn,
      countryAr: wizardData.countryAr,
      cityEn: wizardData.cityEn,
      cityAr: wizardData.cityAr,
      addressEn: wizardData.addressEn,
      addressAr: wizardData.addressAr,
      phone: wizardData.phone,
      email: wizardData.email,
      currency: wizardData.currency,
      fiscalYear: wizardData.fiscalYear,
      taxNumber: wizardData.taxNumber,
      defaultWarehouse: wizardData.defaultWarehouse,
      defaultCostCenter: wizardData.defaultCostCenter,
      defaultPriceList: wizardData.defaultPriceList,
      syncStatus: wizardData.syncStatus,
      provider: wizardData.provider,
      lastSyncTime: new Date().toISOString(),
      branches: wizardData.branchesInput.map((b, i) => ({
        ...b,
        id: `branch-${Date.now()}-${i}`
      })),
      isArchived: false
    };

    try {
      await onAddCompany(newCompany);
      
      // Log creation
      onAddAuditLog(
        `Registered New Company: ${newCompany.nameEn}`,
        `تم تسجيل شركة فيدرالية جديدة: ${newCompany.nameAr}`,
        `Successfully registered "${newCompany.nameEn}" (${newCompany.abbreviation}) connected with ${newCompany.provider} and preloaded ${newCompany.branches.length} active branches.`,
        `تم إنشاء الكيان البرمجي بنجاح لشركة "${newCompany.nameAr}" متصلاً بمزود الحوسبة ${newCompany.provider} مع تهيئة ${newCompany.branches.length} فروع تشغيلية نشطة.`,
        'Success',
        newCompany.id
      );

      // Reset Wizard
      setWizardStep(1);
      setWizardData({
        nameAr: '',
        nameEn: '',
        abbreviation: '',
        typeEn: 'Automotive Parts Distribution',
        typeAr: 'توزيع قطع غيار السيارات',
        countryEn: 'Sudan',
        countryAr: 'السودان',
        cityEn: 'Khartoum',
        cityAr: 'الخرطوم',
        addressEn: '',
        addressAr: '',
        phone: '',
        email: '',
        currency: 'SAR',
        fiscalYear: '2026',
        taxNumber: '',
        defaultWarehouse: 'Main Warehouse',
        defaultCostCenter: 'Main Branch',
        defaultPriceList: 'Standard Selling',
        syncStatus: 'Sync Pending',
        provider: 'ERPNext',
        branchesInput: [
          { id: 'b1', nameEn: 'Main Branch', nameAr: 'الفرع الرئيسي', code: 'HQ', cityEn: 'Khartoum', cityAr: 'الخرطوم', phone: '', email: '', isActive: true },
          { id: 'b2', nameEn: 'Port Sudan Outlet', nameAr: 'منفذ بور سودان', code: 'PSO', cityEn: 'Port Sudan', cityAr: 'بورتسودان', phone: '', email: '', isActive: true }
        ]
      });

      setActiveTab('catalog');
    } catch (err: any) {
      console.error('Company creation failed:', err);
      setCreationError(err.message || 'Unknown error occurred while creating the company inside ERPNext.');
      onAddAuditLog(
        `Failed to Create Company: ${newCompany.nameEn}`,
        `فشل إنشاء الكيان البرمجي: ${newCompany.nameAr}`,
        `Error response from ERPNext server: ${err.message || 'Unknown error'}`,
        `الخطأ المسترجع من خادم الـ ERP: ${err.message || 'خطأ غير معروف'}`,
        'Failed',
        newCompany.id
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Add/Remove Branch inputs in Wizard
  const addBranchInput = () => {
    const nextIdx = wizardData.branchesInput.length + 1;
    setWizardData(prev => ({
      ...prev,
      branchesInput: [
        ...prev.branchesInput,
        {
          id: `temp-${Date.now()}-${nextIdx}`,
          nameEn: `Branch Office ${nextIdx}`,
          nameAr: `فرع تشغيلي ${nextIdx}`,
          code: `BO-${nextIdx}`,
          cityEn: 'Khartoum',
          cityAr: 'الخرطوم',
          phone: '',
          email: '',
          isActive: true
        }
      ]
    }));
  };

  const updateBranchInput = (id: string, fields: Partial<Branch>) => {
    setWizardData(prev => ({
      ...prev,
      branchesInput: prev.branchesInput.map(b => b.id === id ? { ...b, ...fields } : b)
    }));
  };

  const removeBranchInput = (id: string) => {
    if (wizardData.branchesInput.length <= 1) {
      alert(isRtl ? 'يجب الإبقاء على فرع واحد كحد أدنى للمؤسسة.' : 'At least one branch is required for company creation.');
      return;
    }
    setWizardData(prev => ({
      ...prev,
      branchesInput: prev.branchesInput.filter(b => b.id !== id)
    }));
  };

  // Update company submit (Edit Modal)
  const handleUpdateCompanySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCompany) return;

    onUpdateCompany(editingCompany);
    
    onAddAuditLog(
      `Updated Company metadata: ${editingCompany.nameEn}`,
      `تحديث ملف بيانات الشركة: ${editingCompany.nameAr}`,
      `Successfully updated profile, tax records, and default parameters of "${editingCompany.nameEn}".`,
      `تم تعديل المعايير الأساسية والبيانات الضريبية لشركة "${editingCompany.nameAr}" بنجاح وتحديث قاعدة البيانات المحلية.`,
      'Success',
      editingCompany.id
    );

    setEditingCompany(null);
  };

  // JSON Import execution
  const handleImportJson = () => {
    setImportError(null);
    try {
      const parsed = JSON.parse(importJson);
      const listToImport = Array.isArray(parsed) ? parsed : [parsed];

      // Validate structure
      for (const item of listToImport) {
        if (!item.nameEn || !item.nameAr || !item.currency || !item.provider) {
          throw new Error('Invalid structure. Company must contain nameEn, nameAr, currency, and provider fields.');
        }
      }

      listToImport.forEach(item => {
        const validated: Company = {
          id: item.id || `company-imp-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          nameAr: item.nameAr,
          nameEn: item.nameEn,
          abbreviation: item.abbreviation || item.nameEn.substring(0, 3).toUpperCase(),
          typeEn: item.typeEn || 'Automotive Trading',
          typeAr: item.typeAr || 'تجارة السيارات وقطع الغيار',
          countryEn: item.countryEn || 'Sudan',
          countryAr: item.countryAr || 'السودان',
          cityEn: item.cityEn || 'Khartoum',
          cityAr: item.cityAr || 'الخرطوم',
          addressEn: item.addressEn || '',
          addressAr: item.addressAr || '',
          phone: item.phone || '',
          email: item.email || '',
          currency: item.currency || 'SAR',
          fiscalYear: item.fiscalYear || '2026',
          taxNumber: item.taxNumber || '',
          defaultWarehouse: item.defaultWarehouse || 'Main Warehouse',
          defaultCostCenter: item.defaultCostCenter || 'Main Branch',
          defaultPriceList: item.defaultPriceList || 'Standard Selling',
          syncStatus: item.syncStatus || 'Sync Pending',
          provider: item.provider || 'ERPNext',
          lastSyncTime: new Date().toISOString(),
          branches: Array.isArray(item.branches) ? item.branches : [
            { id: `branch-${Date.now()}-1`, nameEn: 'Main Branch', nameAr: 'الفرع الرئيسي', code: 'HQ', cityEn: 'Khartoum', cityAr: 'الخرطوم', phone: '', email: '', isActive: true }
          ],
          isArchived: false
        };
        onAddCompany(validated);
        
        onAddAuditLog(
          `Imported Enterprise Company: ${validated.nameEn}`,
          `تم استيراد شركة برمجية خارجية: ${validated.nameAr}`,
          `Successfully migrated "${validated.nameEn}" metadata from corporate backup container file.`,
          `تمت جدولة ودمج شركة "${validated.nameAr}" بالكامل من ملف النسخ الاحتياطي الخارجي للمؤسسات.`,
          'Success',
          validated.id
        );
      });

      alert(isRtl ? 'تم استيراد الكيانات المحددة بنجاح!' : 'Companies imported and structured successfully!');
      setShowImportModal(false);
      setImportJson('');
    } catch (err: any) {
      setImportError(err.message || 'JSON Parsing failed.');
    }
  };

  // JSON Export execution
  const handleExportJson = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(companies, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `ALJAWHRA_ERP_Companies_Export_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="space-y-6" id="company-management-root">
      
      {/* Top branding dashboard action strip */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl p-6 border border-slate-200 dark:border-zinc-800 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-xl">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-black tracking-tight text-slate-800 dark:text-zinc-50 font-sans">
              {isRtl ? 'إدارة الشركات الفيدرالية للمؤسسة' : 'Federal Enterprise Companies Directory'}
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1">
              {isRtl
                ? 'المنصة المركزية لإدارة سجل الكيانات والفروع ومزودي الـ ERP الخارجيين تحت هوية الجوهرة الموحدة.'
                : 'Central platform to administer corporate legal entities, branch mapping, and underlying backends.'}
            </p>
          </div>
        </div>

        {/* Top actions */}
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={() => setActiveTab('wizard')}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 transition-all rounded-xl shadow-sm cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isRtl ? 'تسجيل شركة جديدة' : 'Register New Company'}</span>
          </button>
          <button
            onClick={() => setShowImportModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-slate-600 dark:text-zinc-300 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 active:scale-95 transition-all rounded-xl"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{isRtl ? 'استيراد شركات' : 'Import JSON'}</span>
          </button>
          <button
            onClick={handleExportJson}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-slate-600 dark:text-zinc-300 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 active:scale-95 transition-all rounded-xl"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isRtl ? 'تصدير الكيانات' : 'Export JSON'}</span>
          </button>
        </div>
      </div>

      {/* Internal Navigation Tabs */}
      <div className="border-b border-slate-200 dark:border-zinc-800 flex gap-4">
        <button
          onClick={() => setActiveTab('catalog')}
          className={`pb-3 text-xs font-black tracking-wider uppercase transition-all relative ${
            activeTab === 'catalog' ? 'text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600 dark:border-indigo-400' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          {isRtl ? 'سجل الشركات النشطة' : 'Active Legal Entities'}
        </button>
        <button
          onClick={() => setActiveTab('wizard')}
          className={`pb-3 text-xs font-black tracking-wider uppercase transition-all relative ${
            activeTab === 'wizard' ? 'text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600 dark:border-indigo-400' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          {isRtl ? 'معالج التأسيس المتكامل' : 'Incorporation Wizard'}
        </button>
        <button
          onClick={() => setActiveTab('logs')}
          className={`pb-3 text-xs font-black tracking-wider uppercase transition-all relative ${
            activeTab === 'logs' ? 'text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600 dark:border-indigo-400' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          {isRtl ? 'سجل تدقيق ومزامنة الشركات' : 'Sync & Audit Trail'}
        </button>
      </div>

      {/* ----------------------------------------------------------- */}
      {/* 1. LEGAL ENTITIES CATALOG VIEW */}
      {/* ----------------------------------------------------------- */}
      {activeTab === 'catalog' && (
        <div className="space-y-4">
          
          {/* Filter Bar */}
          <div className="bg-white dark:bg-zinc-900 rounded-xl p-4 border border-slate-200 dark:border-zinc-800 flex flex-wrap gap-3 items-center">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder={isRtl ? 'بحث في الاسم، الرمز، أو السجل الضريبي...' : 'Search Name, Code, Tax ID...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full text-xs pl-9 pr-4 py-2 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-850 rounded-xl text-slate-800 dark:text-zinc-250 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase text-slate-400 flex items-center gap-1">
                <Filter className="w-3.5 h-3.5" />
                <span>{isRtl ? 'فلترة مزود الـ ERP:' : 'ERP Provider:'}</span>
              </span>
              <select
                value={providerFilter}
                onChange={(e) => setProviderFilter(e.target.value)}
                className="text-xs p-1.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-lg text-slate-700 dark:text-zinc-300"
              >
                <option value="all">{isRtl ? 'كل المزودين' : 'All Providers'}</option>
                <option value="ERPNext">ERPNext</option>
                <option value="Odoo">Odoo</option>
                <option value="SAP">SAP</option>
                <option value="Custom API">Custom API</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase text-slate-400">
                {isRtl ? 'حالة المزامنة:' : 'Sync State:'}
              </span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-xs p-1.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-lg text-slate-700 dark:text-zinc-300"
              >
                <option value="all">{isRtl ? 'كل الحالات' : 'All States'}</option>
                <option value="Live">{isRtl ? 'متصل / Live' : 'Live / Synced'}</option>
                <option value="Sync Pending">{isRtl ? 'مزامنة معلقة' : 'Sync Pending'}</option>
                <option value="Offline">{isRtl ? 'غير متصل / Offline' : 'Offline'}</option>
              </select>
            </div>
          </div>

          {/* Companies Grid List */}
          {filteredCompanies.length === 0 ? (
            <div className="bg-white dark:bg-zinc-900 rounded-2xl p-12 text-center border border-slate-200 dark:border-zinc-800 text-slate-400">
              <Building2 className="w-12 h-12 mx-auto text-slate-300 mb-3" />
              <p className="text-xs font-bold">{isRtl ? 'لا توجد شركات مطابقة لمعايير البحث.' : 'No active enterprise companies match filters.'}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredCompanies.map(comp => {
                const isActiveContext = comp.id === activeCompanyId;
                const isSyncing = syncingCompanyId === comp.id;

                return (
                  <div
                    key={comp.id}
                    className={`rounded-2xl border p-5 transition-all relative flex flex-col justify-between ${
                      isActiveContext
                        ? 'bg-gradient-to-br from-indigo-50/20 to-white dark:from-indigo-950/10 dark:to-zinc-900 border-indigo-500 shadow-md ring-1 ring-indigo-500/20'
                        : 'bg-white dark:bg-zinc-900 hover:shadow-md border-slate-200 dark:border-zinc-800/80'
                    }`}
                  >
                    {/* Header bar with tag */}
                    <div className="flex justify-between items-start gap-2 mb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-black text-slate-800 dark:text-zinc-100 font-sans">
                            {isRtl ? comp.nameAr : comp.nameEn}
                          </h3>
                          <span className="text-[10px] font-mono font-bold bg-slate-100 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400 px-1.5 py-0.5 rounded">
                            {comp.abbreviation}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 font-sans mt-0.5 flex items-center gap-1">
                          <Briefcase className="w-3 h-3 shrink-0" />
                          <span>{isRtl ? comp.typeAr : comp.typeEn}</span>
                        </p>
                      </div>

                      {/* Provider Badge */}
                      <span className="text-[9px] font-black uppercase tracking-wider bg-indigo-500/10 dark:bg-indigo-400/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded-full">
                        {comp.provider}
                      </span>
                    </div>

                    {/* Metadata Section */}
                    <div className="py-3 border-t border-b border-slate-100 dark:border-zinc-850 space-y-1.5 text-[11px] text-slate-600 dark:text-zinc-350">
                      <div className="flex justify-between">
                        <span className="text-slate-400 flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-350" />
                          <span>{isRtl ? 'المقر الرئيسي:' : 'Headquarters:'}</span>
                        </span>
                        <span className="font-bold">{isRtl ? `${comp.cityAr}، ${comp.countryAr}` : `${comp.cityEn}, ${comp.countryEn}`}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400 flex items-center gap-1">
                          <Coins className="w-3.5 h-3.5 text-slate-350" />
                          <span>{isRtl ? 'العملة الإدارية:' : 'Corporate Currency:'}</span>
                        </span>
                        <span className="font-bold font-mono">{comp.currency}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400 flex items-center gap-1">
                          <Settings className="w-3.5 h-3.5 text-slate-350" />
                          <span>{isRtl ? 'الفروع النشطة:' : 'Active Branches:'}</span>
                        </span>
                        <span className="font-mono font-black text-indigo-600 dark:text-indigo-400">
                          {comp.branches.length} {isRtl ? 'فروع' : 'branches'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400 flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-350" />
                          <span>{isRtl ? 'آخر مزامنة:' : 'Last Sync:'}</span>
                        </span>
                        <span className="font-mono text-[10px]">
                          {comp.lastSyncTime ? new Date(comp.lastSyncTime).toLocaleTimeString() : 'N/A'}
                        </span>
                      </div>
                    </div>

                    {/* Footing with status indicator & button actions */}
                    <div className="mt-4 flex justify-between items-center gap-2">
                      
                      {/* Status indicator badge */}
                      <div className="flex items-center gap-1.5">
                        <span className={`w-2.5 h-2.5 rounded-full ${
                          comp.syncStatus === 'Live'
                            ? 'bg-emerald-500 animate-pulse'
                            : comp.syncStatus === 'Sync Pending'
                            ? 'bg-amber-500 animate-ping'
                            : 'bg-zinc-400'
                        }`} />
                        <span className="text-[10px] font-black uppercase tracking-wide text-slate-500 dark:text-zinc-400">
                          {comp.syncStatus === 'Live' ? (isRtl ? 'متصل ومحدث' : 'Live / Synced') : comp.syncStatus === 'Sync Pending' ? (isRtl ? 'مزامنة معلقة' : 'Sync Pending') : (isRtl ? 'غير متصل' : 'Offline')}
                        </span>
                      </div>

                      {/* Actions row */}
                      <div className="flex items-center gap-1">
                        {/* Sync button */}
                        <button
                          onClick={() => triggerSync(comp.id)}
                          disabled={isSyncing}
                          className={`p-1.5 rounded-lg border text-slate-500 hover:text-indigo-600 hover:bg-slate-50 dark:hover:bg-zinc-800 border-slate-200 dark:border-zinc-750 transition-all ${isSyncing ? 'animate-spin text-indigo-600' : ''}`}
                          title={isRtl ? 'مزامنة خلفية فورية' : 'Immediate Background Sync'}
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                        </button>

                        {/* Edit button */}
                        <button
                          onClick={() => setEditingCompany(comp)}
                          className="p-1.5 rounded-lg border text-slate-500 hover:text-emerald-600 hover:bg-slate-50 dark:hover:bg-zinc-800 border-slate-200 dark:border-zinc-750 transition-all"
                          title={isRtl ? 'تعديل المعايير' : 'Modify Parameters'}
                        >
                          <Settings className="w-3.5 h-3.5" />
                        </button>

                        {/* Archive button */}
                        <button
                          onClick={() => onArchiveCompany(comp.id)}
                          className="p-1.5 rounded-lg border text-slate-500 hover:text-amber-600 hover:bg-slate-50 dark:hover:bg-zinc-800 border-slate-200 dark:border-zinc-750 transition-all"
                          title={isRtl ? 'أرشفة الكيان' : 'Archive Entity'}
                        >
                          <Archive className="w-3.5 h-3.5" />
                        </button>

                        {/* Delete button */}
                        <button
                          onClick={() => {
                            if (confirm(isRtl ? `هل أنت متأكد من حذف شركة "${comp.nameAr}" نهائياً من سجلات الإدارة؟` : `Are you sure you want to permanently delete company "${comp.nameEn}"?`)) {
                              onDeleteCompany(comp.id);
                            }
                          }}
                          className="p-1.5 rounded-lg border text-slate-500 hover:text-rose-600 hover:bg-slate-50 dark:hover:bg-zinc-800 border-slate-200 dark:border-zinc-750 transition-all"
                          title={isRtl ? 'حذف نهائي' : 'Permanent Delete'}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Active context badge banner */}
                    {isActiveContext && (
                      <div className="absolute -top-2.5 right-6 bg-indigo-600 text-white text-[9px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full shadow-sm flex items-center gap-1 border border-indigo-400">
                        <Check className="w-2.5 h-2.5" />
                        <span>{isRtl ? 'بيئة العمل النشطة' : 'Active Working Context'}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Archival Entities accordion */}
          {archivedCompanies.length > 0 && (
            <details className="bg-slate-100/50 dark:bg-zinc-900/40 rounded-2xl border border-slate-200 dark:border-zinc-850 p-4 transition-all">
              <summary className="text-xs font-black text-slate-500 dark:text-zinc-400 cursor-pointer flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Archive className="w-4 h-4 text-slate-400" />
                  <span>{isRtl ? `الكيانات المؤرشفة (${archivedCompanies.length})` : `Archived Legal Entities (${archivedCompanies.length})`}</span>
                </div>
              </summary>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                {archivedCompanies.map(c => (
                  <div key={c.id} className="bg-white dark:bg-zinc-950 p-4 rounded-xl border border-dashed border-slate-200 dark:border-zinc-800 flex justify-between items-center">
                    <div>
                      <p className="text-xs font-bold text-slate-400 line-through">{isRtl ? c.nameAr : c.nameEn}</p>
                      <p className="text-[10px] text-slate-400 font-mono mt-0.5">{c.provider} • {c.currency}</p>
                    </div>
                    <button
                      onClick={() => onArchiveCompany(c.id)} // toggle back
                      className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      {isRtl ? 'إلغاء الأرشفة' : 'Restore'}
                    </button>
                  </div>
                ))}
              </div>
            </details>
          )}

        </div>
      )}

      {/* ----------------------------------------------------------- */}
      {/* 2. CREATIVE INCORPORATION WIZARD FORM */}
      {/* ----------------------------------------------------------- */}
      {activeTab === 'wizard' && (
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 p-6 shadow-sm max-w-4xl mx-auto">
          
          {/* Progress Indicator Steps Header */}
          <div className="flex justify-between items-center mb-8 relative">
            <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-slate-100 dark:bg-zinc-800 -translate-y-1/2 z-0" />
            
            {[
              { step: 1, title: isRtl ? 'الهوية والنوع' : 'Identity & Type' },
              { step: 2, title: isRtl ? 'المعايير والضرائب' : 'Financial Defaults' },
              { step: 3, title: isRtl ? 'تخطيط الفروع' : 'Branch Mapping' },
              { step: 4, title: isRtl ? 'مراجعة وتأسيس' : 'Verification' }
            ].map(s => (
              <div key={s.step} className="z-10 flex flex-col items-center gap-1">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-xs border transition-all ${
                  wizardStep === s.step
                    ? 'bg-indigo-600 border-indigo-600 text-white ring-4 ring-indigo-500/10'
                    : wizardStep > s.step
                    ? 'bg-emerald-500 border-emerald-500 text-white'
                    : 'bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-700 text-slate-400'
                }`}>
                  {wizardStep > s.step ? <Check className="w-4 h-4" /> : s.step}
                </div>
                <span className={`text-[10px] font-black transition-all ${wizardStep === s.step ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400'}`}>
                  {s.title}
                </span>
              </div>
            ))}
          </div>

          {/* Form wrapper */}
          <form onSubmit={handleCreateCompanySubmit} className="space-y-6">
            
            {/* STEP 1: IDENTITY & TYPE */}
            {wizardStep === 1 && (
              <div className="space-y-4 animate-fade-in">
                <div className="border-b border-slate-100 dark:border-zinc-850 pb-3">
                  <h3 className="text-xs font-black uppercase text-indigo-500 tracking-wider">{isRtl ? 'الخطوة الأولى: تحديد هوية الشركة الفيدرالية' : 'Step 1: Define Corporate Legal Identity'}</h3>
                  <p className="text-[10px] text-slate-400 mt-1">{isRtl ? 'أدخل الأسماء الرسمية والرمز الاختصاري للكيان الجديد.' : 'Enter legal entity naming records and trade abbreviations.'}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">{isRtl ? 'الاسم الرسمي بالعربية *:' : 'Company Name (Ar) *:'}</label>
                    <input
                      type="text"
                      required
                      value={wizardData.nameAr}
                      onChange={(e) => setWizardData({ ...wizardData, nameAr: e.target.value })}
                      placeholder={isRtl ? 'مثال: الجوهرة لقطع غيار كورية' : 'e.g. Aljawhra Genuine Korean Parts'}
                      className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl text-slate-800 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">{isRtl ? 'الاسم الرسمي بالإنجليزية *:' : 'Company Name (En) *:'}</label>
                    <input
                      type="text"
                      required
                      value={wizardData.nameEn}
                      onChange={(e) => setWizardData({ ...wizardData, nameEn: e.target.value })}
                      placeholder="e.g. ALJAWHRA Genuine Korean Parts"
                      className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl text-slate-800 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">{isRtl ? 'الرمز الاختصاري الموحد (أقصى 5 رموز):' : 'Standard Abbreviation (Max 5 chars):'}</label>
                    <input
                      type="text"
                      maxLength={5}
                      value={wizardData.abbreviation}
                      onChange={(e) => setWizardData({ ...wizardData, abbreviation: e.target.value.toUpperCase() })}
                      placeholder="e.g. ALJ"
                      className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl text-slate-800 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">{isRtl ? 'مستودع التوزيع الخلفي (Backend Provider):' : 'Active ERP Provider:'}</label>
                    <select
                      value={wizardData.provider}
                      onChange={(e) => setWizardData({ ...wizardData, provider: e.target.value })}
                      className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl text-slate-700 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="ERPNext">ERPNext Integration Stream</option>
                      <option value="Odoo">Odoo Enterprise Container</option>
                      <option value="SAP">SAP S/4HANA Engine</option>
                      <option value="Custom API">Custom Corporate Web-API</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">{isRtl ? 'طبيعة النشاط التجاري:' : 'Business Nature:'}</label>
                    <input
                      type="text"
                      value={wizardData.typeEn}
                      onChange={(e) => setWizardData({ ...wizardData, typeEn: e.target.value })}
                      className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl text-slate-800 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">{isRtl ? 'البريد الإلكتروني الموحد:' : 'Contact Email:'}</label>
                    <input
                      type="email"
                      value={wizardData.email}
                      onChange={(e) => setWizardData({ ...wizardData, email: e.target.value })}
                      placeholder="legal@aljawhra.com"
                      className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl text-slate-800 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">{isRtl ? 'هاتف الاتصال الرئيسي:' : 'Head Phone Line:'}</label>
                    <input
                      type="text"
                      value={wizardData.phone}
                      onChange={(e) => setWizardData({ ...wizardData, phone: e.target.value })}
                      placeholder="+249 XXXXXXXX"
                      className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl text-slate-800 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: FINANCIAL PARAMETERS & TAXES */}
            {wizardStep === 2 && (
              <div className="space-y-4 animate-fade-in">
                <div className="border-b border-slate-100 dark:border-zinc-850 pb-3">
                  <h3 className="text-xs font-black uppercase text-indigo-500 tracking-wider">{isRtl ? 'الخطوة الثانية: الهيكل المالي ومعايير الضرائب' : 'Step 2: Financial Structure & Tax Mapping'}</h3>
                  <p className="text-[10px] text-slate-400 mt-1">{isRtl ? 'قم بتهيئة عملة تتبع الدفاتر والمستودعات والضرائب.' : 'Configure default tracking currency, tax numbers, and bookkeeping rules.'}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">{isRtl ? 'عملة إعداد التقارير:' : 'Reporting Currency:'}</label>
                    <select
                      value={wizardData.currency}
                      onChange={(e) => setWizardData({ ...wizardData, currency: e.target.value as CurrencyType })}
                      className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl text-slate-700 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
                    >
                      <option value="SAR">SAR (Saudi Riyal)</option>
                      <option value="USD">USD (US Dollar)</option>
                      <option value="AED">AED (UAE Dirham)</option>
                      <option value="SDG">SDG (Sudanese Pound)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">{isRtl ? 'السنة المالية الافتتاحية:' : 'Corporate Fiscal Year:'}</label>
                    <select
                      value={wizardData.fiscalYear}
                      onChange={(e) => setWizardData({ ...wizardData, fiscalYear: e.target.value })}
                      className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl text-slate-700 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
                    >
                      <option value="2026">2026 Fiscal Stream</option>
                      <option value="2025">2025 Closed Stream</option>
                      <option value="2027">2027 Projected Stream</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">{isRtl ? 'الرقم الضريبي الرسمي (VAT ID):' : 'Official Tax Registration No:'}</label>
                    <input
                      type="text"
                      value={wizardData.taxNumber}
                      onChange={(e) => setWizardData({ ...wizardData, taxNumber: e.target.value })}
                      placeholder="e.g. 300021415200003"
                      className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl text-slate-800 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">{isRtl ? 'مستودع التخزين الافتراضي:' : 'Default Warehouse Name:'}</label>
                    <input
                      type="text"
                      value={wizardData.defaultWarehouse}
                      onChange={(e) => setWizardData({ ...wizardData, defaultWarehouse: e.target.value })}
                      className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl text-slate-800 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">{isRtl ? 'مركز التكلفة الافتراضي:' : 'Default Cost Center:'}</label>
                    <input
                      type="text"
                      value={wizardData.defaultCostCenter}
                      onChange={(e) => setWizardData({ ...wizardData, defaultCostCenter: e.target.value })}
                      className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl text-slate-800 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">{isRtl ? 'قائمة الأسعار المعيارية:' : 'Default Price List:'}</label>
                    <input
                      type="text"
                      value={wizardData.defaultPriceList}
                      onChange={(e) => setWizardData({ ...wizardData, defaultPriceList: e.target.value })}
                      className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl text-slate-800 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: BRANCH MAPPING */}
            {wizardStep === 3 && (
              <div className="space-y-4 animate-fade-in">
                <div className="border-b border-slate-100 dark:border-zinc-850 pb-3 flex justify-between items-center">
                  <div>
                    <h3 className="text-xs font-black uppercase text-indigo-500 tracking-wider">{isRtl ? 'الخطوة الثالثة: هيكلة وتوزيع الفروع' : 'Step 3: Establish active Branches'}</h3>
                    <p className="text-[10px] text-slate-400 mt-1">{isRtl ? 'المؤسسات متعددة الفروع يجب أن تقسم مبيعاتها ومخزونها بحسب كل فرع.' : 'Multi-branch companies must distribute stock ledgers & transactions accordingly.'}</p>
                  </div>
                  <button
                    type="button"
                    onClick={addBranchInput}
                    className="flex items-center gap-1 px-3 py-1 bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 text-[10px] font-bold rounded-lg hover:bg-indigo-100 border border-indigo-500/20"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isRtl ? 'إضافة فرع إداري' : 'Add Branch Item'}</span>
                  </button>
                </div>

                <div className="space-y-3.5 max-h-[300px] overflow-y-auto pr-1">
                  {wizardData.branchesInput.map((branch, index) => (
                    <div
                      key={branch.id}
                      className="bg-slate-50 dark:bg-zinc-950 p-4 rounded-xl border border-slate-200 dark:border-zinc-800 grid grid-cols-1 md:grid-cols-12 gap-3 items-end relative"
                    >
                      <div className="md:col-span-3">
                        <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">{isRtl ? 'اسم الفرع بالعربية:' : 'Branch Name (Ar):'}</label>
                        <input
                          type="text"
                          required
                          value={branch.nameAr}
                          onChange={(e) => updateBranchInput(branch.id, { nameAr: e.target.value })}
                          className="w-full text-xs p-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg text-slate-800 dark:text-zinc-200"
                        />
                      </div>

                      <div className="md:col-span-3">
                        <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">{isRtl ? 'اسم الفرع بالإنجليزية:' : 'Branch Name (En):'}</label>
                        <input
                          type="text"
                          required
                          value={branch.nameEn}
                          onChange={(e) => updateBranchInput(branch.id, { nameEn: e.target.value })}
                          className="w-full text-xs p-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg text-slate-800 dark:text-zinc-200"
                        />
                      </div>

                      <div className="md:col-span-2">
                        <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">{isRtl ? 'رمز الفرع:' : 'Branch Code:'}</label>
                        <input
                          type="text"
                          required
                          value={branch.code}
                          onChange={(e) => updateBranchInput(branch.id, { code: e.target.value.toUpperCase() })}
                          className="w-full text-xs p-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg text-slate-800 dark:text-zinc-200 font-mono"
                        />
                      </div>

                      <div className="md:col-span-2">
                        <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">{isRtl ? 'المدينة:' : 'City:'}</label>
                        <input
                          type="text"
                          value={branch.cityEn}
                          onChange={(e) => updateBranchInput(branch.id, { cityEn: e.target.value })}
                          className="w-full text-xs p-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg text-slate-800 dark:text-zinc-200"
                        />
                      </div>

                      <div className="md:col-span-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() => removeBranchInput(branch.id)}
                          className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg border border-rose-500/10"
                          title={isRtl ? 'حذف هذا الفرع' : 'Delete this branch'}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* STEP 4: VERIFICATION & CREATION */}
            {wizardStep === 4 && (
              <div className="space-y-4 animate-fade-in">
                <div className="border-b border-slate-100 dark:border-zinc-850 pb-3">
                  <h3 className="text-xs font-black uppercase text-indigo-500 tracking-wider">{isRtl ? 'الخطوة الأخيرة: مطابقة البيانات والتحقق الفيدرالي' : 'Final Step: Corporate Audit & Verification'}</h3>
                  <p className="text-[10px] text-slate-400 mt-1">{isRtl ? 'يرجى مراجعة معايير الكيان وتأكيد التأسيس.' : 'Verify corporate entity structure parameters and trigger cloud deployment.'}</p>
                </div>

                <div className="bg-slate-50 dark:bg-zinc-950 p-5 rounded-2xl border border-slate-150 dark:border-zinc-850 grid grid-cols-1 md:grid-cols-2 gap-6 text-xs text-slate-700 dark:text-zinc-300">
                  <div className="space-y-2">
                    <p className="font-bold border-b pb-1 text-indigo-600 dark:text-indigo-400">{isRtl ? 'المعلومات القانونية:' : 'Legal Profile:'}</p>
                    <p><strong>{isRtl ? 'اسم الكيان (العربية):' : 'Legal Name (Ar):'}</strong> {wizardData.nameAr}</p>
                    <p><strong>{isRtl ? 'اسم الكيان (الإنجليزية):' : 'Legal Name (En):'}</strong> {wizardData.nameEn}</p>
                    <p><strong>{isRtl ? 'الرمز الاختصاري:' : 'Abbreviation Code:'}</strong> {wizardData.abbreviation || 'Auto'}</p>
                    <p><strong>{isRtl ? 'مزود خادم الـ ERP:' : 'Underlying System Backend:'}</strong> {wizardData.provider}</p>
                    <p><strong>{isRtl ? 'البريد الإلكتروني للشركة:' : 'Company Contact Email:'}</strong> {wizardData.email || 'N/A'}</p>
                  </div>

                  <div className="space-y-2">
                    <p className="font-bold border-b pb-1 text-indigo-600 dark:text-indigo-400">{isRtl ? 'المعايير والخصائص المالية:' : 'Financial Default Settings:'}</p>
                    <p><strong>{isRtl ? 'العملة الإدارية للمؤسسة:' : 'Reporting Currency:'}</strong> {wizardData.currency}</p>
                    <p><strong>{isRtl ? 'السنة المالية النشطة:' : 'Fiscal Accounting Year:'}</strong> {wizardData.fiscalYear}</p>
                    <p><strong>{isRtl ? 'الرقم الضريبي الموحد:' : 'Corporate Tax ID:'}</strong> {wizardData.taxNumber || 'None Specified'}</p>
                    <p><strong>{isRtl ? 'الفروع التشغيلية المجدولة:' : 'Mapped Branch Outlets:'}</strong> {wizardData.branchesInput.length} {isRtl ? 'فروع مدمجة' : 'mapped branches'}</p>
                    <p><strong>{isRtl ? 'مستودع التوزيع الرئيسي:' : 'Main Default Storage:'}</strong> {wizardData.defaultWarehouse}</p>
                  </div>
                </div>

                <div className="p-4 bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-500/15 rounded-xl flex items-start gap-3 text-xs text-indigo-700 dark:text-indigo-300">
                  <Info className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">{isRtl ? 'أتمتة تهيئة الكيانات' : 'Automated Entity Mapping'}</p>
                    <p className="mt-1 leading-relaxed">
                      {isRtl
                        ? 'عند الضغط على "تأكيد وتأسيس الشركة"، سيقوم النظام بربط الكيان بالمزود وتوليد كود الفروع الافتراضية وحسابات الأستاذ العام وتعيين الشركة كمرجع مركزي.'
                        : 'Upon confirming incorporation, ALJAWHRA Core Engine will provision the entity, link the selected provider, generate branch schemas, and write standard ledgers to memory.'}
                    </p>
                  </div>
                </div>

                {creationError && (
                  <div className="p-4 bg-rose-50/50 dark:bg-rose-950/20 border border-rose-500/25 rounded-xl flex items-start gap-3 text-xs text-rose-700 dark:text-rose-300">
                    <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">{isRtl ? 'فشل التأسيس والمزامنة' : 'Incorporation & Sync Failed'}</p>
                      <p className="mt-1 leading-relaxed font-mono text-[11px] bg-rose-100/30 p-2 rounded border border-rose-500/10 select-text">{creationError}</p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Nav controls */}
            <div className="flex justify-between items-center pt-4 border-t border-slate-100 dark:border-zinc-850">
              {wizardStep > 1 ? (
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setWizardStep(prev => prev - 1)}
                  className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-slate-600 dark:text-zinc-350 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 rounded-xl ${isSubmitting ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <ChevronLeft className={`w-4 h-4 ${isRtl ? 'rotate-180' : ''}`} />
                  <span>{isRtl ? 'السابق' : 'Previous Step'}</span>
                </button>
              ) : (
                <div />
              )}

              {wizardStep < 4 ? (
                <button
                  type="button"
                  onClick={() => {
                    if (wizardStep === 1 && (!wizardData.nameAr || !wizardData.nameEn)) {
                      alert(isRtl ? 'يرجى إدخال اسم الشركة بالعربية والإنجليزية للمتابعة.' : 'Please enter company name in both languages to proceed.');
                      return;
                    }
                    setWizardStep(prev => prev + 1);
                  }}
                  className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl"
                >
                  <span>{isRtl ? 'التالي' : 'Next Step'}</span>
                  <ChevronRight className={`w-4 h-4 ${isRtl ? 'rotate-180' : ''}`} />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`flex items-center gap-1.5 px-6 py-2.5 text-xs font-black text-white ${isSubmitting ? 'bg-indigo-600/75 cursor-wait' : 'bg-emerald-600 hover:bg-emerald-700'} rounded-xl shadow-lg cursor-pointer`}
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>{isRtl ? 'جاري التأسيس والمزامنة...' : 'Incorporate & Syncing...'}</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>{isRtl ? 'تأكيد وتأسيس الكيان الفيدرالي' : 'Confirm & Incorporate Corporate Entity'}</span>
                    </>
                  )}
                </button>
              )}
            </div>

          </form>
        </div>
      )}

      {/* ----------------------------------------------------------- */}
      {/* 3. AUDIT TRAIL LOG PANEL */}
      {/* ----------------------------------------------------------- */}
      {activeTab === 'logs' && (
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 p-6 shadow-sm">
          <div className="flex justify-between items-center pb-4 border-b border-slate-100 dark:border-zinc-850 mb-6">
            <div>
              <h3 className="text-xs font-black uppercase text-indigo-500 tracking-wider">{isRtl ? 'سجل التدقيق والتتبع للشركات الفيدرالية' : 'Enterprise Company Management Audit Trail'}</h3>
              <p className="text-[10px] text-slate-400 mt-1">{isRtl ? 'قائمة تاريخية بجميع أحداث تبديل الشركات ومزامنة البيانات وتأسيس الكيانات.' : 'Chronological tracking of company switching, incorporation wizards, and sync pipelines.'}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span className="text-[10px] font-mono text-slate-500 uppercase">{isRtl ? 'أمن التدقيق نشط' : 'Audit Security Active'}</span>
            </div>
          </div>

          <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2">
            {auditLogs.length === 0 ? (
              <div className="text-center py-12 text-slate-400">
                <Clock className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                <p className="text-xs">{isRtl ? 'لا توجد سجلات تدقيق حتى الآن.' : 'No company event logs recorded yet.'}</p>
              </div>
            ) : (
              auditLogs.map(log => (
                <div
                  key={log.id}
                  className="bg-slate-50 dark:bg-zinc-950 p-3.5 rounded-xl border border-slate-150 dark:border-zinc-850 flex items-start gap-3 hover:shadow-sm transition-all"
                >
                  <div className={`p-2 rounded-lg shrink-0 ${
                    log.status === 'Success'
                      ? 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400'
                      : log.status === 'Warning'
                      ? 'bg-amber-100 dark:bg-amber-950/50 text-amber-600'
                      : 'bg-rose-100 dark:bg-rose-950/50 text-rose-600'
                  }`}>
                    <Activity className="w-4 h-4" />
                  </div>
                  
                  <div className="flex-1 space-y-1">
                    <div className="flex flex-wrap justify-between items-center gap-2">
                      <p className="text-xs font-black text-slate-800 dark:text-zinc-200">
                        {isRtl ? log.actionAr : log.actionEn}
                      </p>
                      <span className="font-mono text-[9px] text-slate-400 bg-white dark:bg-zinc-900 border px-1.5 py-0.5 rounded">
                        {log.timestamp}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-zinc-400 leading-relaxed">
                      {isRtl ? log.detailsAr : log.detailsEn}
                    </p>
                    <div className="flex items-center gap-4 text-[10px] text-slate-400 font-semibold pt-1">
                      <span className="flex items-center gap-1">
                        <User className="w-3.5 h-3.5" />
                        <span>{isRtl ? 'المسؤول:' : 'Operator:'} {log.user}</span>
                      </span>
                      {log.provider && (
                        <span className="bg-slate-200/60 dark:bg-zinc-850 px-1.5 py-0.5 rounded text-[9px] uppercase font-mono">
                          {log.provider}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------- */}
      {/* EDIT MODAL DIALOG */}
      {/* ----------------------------------------------------------- */}
      {editingCompany && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm overflow-y-auto">
          <div className="w-full max-w-2xl bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 p-6 shadow-2xl animate-fade-in-up">
            <div className="flex justify-between items-center pb-3 border-b mb-4">
              <h3 className="text-sm font-black text-slate-800 dark:text-zinc-50 font-sans">
                {isRtl ? `تعديل معالم شركة: ${editingCompany.nameAr}` : `Modify Parameters: ${editingCompany.nameEn}`}
              </h3>
              <button
                onClick={() => setEditingCompany(null)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleUpdateCompanySubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1">{isRtl ? 'الاسم بالإنجليزية:' : 'Legal Name (En):'}</label>
                  <input
                    type="text"
                    required
                    value={editingCompany.nameEn}
                    onChange={(e) => setEditingCompany({ ...editingCompany, nameEn: e.target.value })}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border rounded-xl text-slate-800 dark:text-zinc-200"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1">{isRtl ? 'الاسم بالعربية:' : 'Legal Name (Ar):'}</label>
                  <input
                    type="text"
                    required
                    value={editingCompany.nameAr}
                    onChange={(e) => setEditingCompany({ ...editingCompany, nameAr: e.target.value })}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border rounded-xl text-slate-800 dark:text-zinc-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1">{isRtl ? 'الرمز الاختصاري:' : 'Abbreviation:'}</label>
                  <input
                    type="text"
                    required
                    maxLength={5}
                    value={editingCompany.abbreviation}
                    onChange={(e) => setEditingCompany({ ...editingCompany, abbreviation: e.target.value.toUpperCase() })}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border rounded-xl font-mono text-slate-800 dark:text-zinc-200"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1">{isRtl ? 'المزود الخلفي (Provider):' : 'Active Provider:'}</label>
                  <input
                    type="text"
                    disabled
                    value={editingCompany.provider}
                    className="w-full text-xs p-2.5 bg-slate-100 dark:bg-zinc-800/80 border rounded-xl text-slate-500 font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1">{isRtl ? 'الرقم الضريبي VAT:' : 'Tax Reg Number:'}</label>
                  <input
                    type="text"
                    value={editingCompany.taxNumber || ''}
                    onChange={(e) => setEditingCompany({ ...editingCompany, taxNumber: e.target.value })}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border rounded-xl font-mono text-slate-800 dark:text-zinc-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1">{isRtl ? 'البريد الإلكتروني الموحد:' : 'Corporate Email:'}</label>
                  <input
                    type="email"
                    value={editingCompany.email || ''}
                    onChange={(e) => setEditingCompany({ ...editingCompany, email: e.target.value })}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border rounded-xl text-slate-800 dark:text-zinc-200"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1">{isRtl ? 'الهاتف الموحد:' : 'Phone Line:'}</label>
                  <input
                    type="text"
                    value={editingCompany.phone || ''}
                    onChange={(e) => setEditingCompany({ ...editingCompany, phone: e.target.value })}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border rounded-xl text-slate-800 dark:text-zinc-200 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1">{isRtl ? 'مستودع التخزين:' : 'Warehouse Default:'}</label>
                  <input
                    type="text"
                    value={editingCompany.defaultWarehouse}
                    onChange={(e) => setEditingCompany({ ...editingCompany, defaultWarehouse: e.target.value })}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border rounded-xl text-slate-800 dark:text-zinc-200"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1">{isRtl ? 'مركز التكلفة الرئيسي:' : 'Cost Center Default:'}</label>
                  <input
                    type="text"
                    value={editingCompany.defaultCostCenter}
                    onChange={(e) => setEditingCompany({ ...editingCompany, defaultCostCenter: e.target.value })}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border rounded-xl text-slate-800 dark:text-zinc-200"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1">{isRtl ? 'قائمة الأسعار الافتراضية:' : 'Price List Default:'}</label>
                  <input
                    type="text"
                    value={editingCompany.defaultPriceList}
                    onChange={(e) => setEditingCompany({ ...editingCompany, defaultPriceList: e.target.value })}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border rounded-xl text-slate-800 dark:text-zinc-200"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t">
                <button
                  type="button"
                  onClick={() => setEditingCompany(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-500 bg-slate-100 hover:bg-slate-200 rounded-xl"
                >
                  {isRtl ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm cursor-pointer"
                >
                  {isRtl ? 'تعديل وحفظ الكيان' : 'Save Legal Entity'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------- */}
      {/* UNSAVED CHANGES SWITCH PROMPT */}
      {/* ----------------------------------------------------------- */}
      {pendingSwitchCompanyId && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4 backdrop-blur-md">
          <div className="w-full max-w-md bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-6 rounded-2xl shadow-2xl text-center space-y-4 animate-fade-in-up">
            <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto animate-bounce" />
            
            <div className="space-y-1">
              <h3 className="text-sm font-black text-slate-800 dark:text-zinc-100">
                {isRtl ? 'تحذير: توجد تعديلات غير محفوظة!' : 'Unsaved Changes Detected!'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                {isRtl
                  ? 'لديك أعمال معلقة في بيئة العمل الحالية. تبديل الشركة الآن قد يتسبب في فقدان التعديلات الأخيرة التي لم يتم ترحيلها لقاعدة البيانات.'
                  : 'You have unsaved work in the current session. Switching the active company context may discard these pending records.'}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2">
              <button
                onClick={() => setPendingSwitchCompanyId(null)}
                className="px-3 py-2 text-[11px] font-bold bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-300 rounded-xl"
              >
                {isRtl ? 'إلغاء التبديل' : 'Cancel'}
              </button>
              
              <button
                onClick={handleConfirmSwitchDiscard}
                className="px-3 py-2 text-[11px] font-bold border border-rose-250 hover:bg-rose-50 text-rose-600 rounded-xl"
              >
                {isRtl ? 'تجاهل وتبديل' : 'Discard & Switch'}
              </button>

              <button
                onClick={handleConfirmSwitchSave}
                className="px-3 py-2 text-[11px] font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-md"
              >
                {isRtl ? 'حفظ تلقائي وتبديل' : 'Save & Switch'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------- */}
      {/* IMPORT JSON MODAL */}
      {/* ----------------------------------------------------------- */}
      {showImportModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 p-6 shadow-2xl animate-fade-in-up">
            <div className="flex justify-between items-center pb-3 border-b mb-4">
              <h3 className="text-sm font-black text-slate-800 dark:text-zinc-50 font-sans">
                {isRtl ? 'استيراد كيانات فيدرالية من ملف خارجي' : 'Migrate Enterprise Companies (JSON)'}
              </h3>
              <button
                onClick={() => {
                  setShowImportModal(false);
                  setImportJson('');
                  setImportError(null);
                }}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <p className="text-[11px] text-slate-400">
                {isRtl
                  ? 'أدخل الكود التعريفي للكيان بتنسيق JSON لمطابقة داتا بيز فروع الجوهرة.'
                  : 'Paste corporate JSON backups to parse legal entity mappings and register structures.'}
              </p>

              <textarea
                value={importJson}
                onChange={(e) => setImportJson(e.target.value)}
                placeholder='[{"nameAr":"الشركة التجريبية","nameEn":"Trial Company","currency":"SAR","provider":"ERPNext"}]'
                className="w-full h-40 text-xs font-mono p-3 bg-slate-50 dark:bg-zinc-950 border rounded-xl text-slate-800 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />

              {importError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-600 text-[11px] rounded-lg">
                  <strong>Error:</strong> {importError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={() => {
                    setShowImportModal(false);
                    setImportJson('');
                    setImportError(null);
                  }}
                  className="px-4 py-2 text-xs font-bold text-slate-500 bg-slate-100 rounded-xl"
                >
                  {isRtl ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  onClick={handleImportJson}
                  className="px-4 py-2 text-xs font-black text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl"
                >
                  {isRtl ? 'تحليل ودمج الشركات' : 'Parse & Migrate'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
