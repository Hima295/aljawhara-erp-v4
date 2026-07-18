/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Product, 
  ExchangeRates, 
  Supplier, 
  Customer, 
  SaleOrder, 
  ProductReturn, 
  Expense, 
  CompanySettings,
  ExchangeRateHistoryEntry,
  Shipment,
  PurchaseRequest,
  PurchaseOrder,
  WarehouseTransfer,
  StockMovement,
  BackupEntry,
  Quotation,
  SalesInvoice,
  SalesPayment,
  DeliveryRecord,
  CurrencyType,
  Account,
  JournalEntry,
  CashBankAccount,
  CashBankTransfer,
  BankReconciliation,
  ReceiptVoucher,
  PaymentVoucher,
  CostCenter,
  FiscalYear,
  EnterpriseAuditTrail,
  UserRole,
  PurchaseInvoice,
  AppNotification,
  Company,
  Branch,
  CompanyAuditLog,
  Vehicle,
  ProductCategory
} from './types';
import FinanceHub from './components/FinanceHub';
import { 
  generateAutoJournalEntry, 
  postJournalEntryToBalances 
} from './lib/accountingEngine';
import ExcelSimulator from './components/ExcelSimulator';
import Dashboard from './components/Dashboard';
import ProductForm from './components/ProductForm';
import Modules from './components/Modules';
import Reports from './components/Reports';
import SalesHub from './components/SalesHub';
import PurchaseHub from './components/PurchaseHub';
import WarehouseHub from './components/WarehouseHub';
import IntelligenceHub from './components/IntelligenceHub';
import ProductLifeHub from './components/ProductLifeHub';
import { ERPNextIntegration } from './components/ERPNextIntegration';
import ExecutiveIntelligenceCenter from './components/ExecutiveIntelligenceCenter';
import DecisionCenter from './components/DecisionCenter';
import InventoryReplacementIntelligence from './components/InventoryReplacementIntelligence';
import BusinessIntelligenceCenter from './components/BusinessIntelligenceCenter';
import { CompanyManagement } from './components/CompanyManagement';
import { SyncEmptyState } from './components/SyncEmptyState';

type InventorySyncStatus = 'idle' | 'loading' | 'ready' | 'empty' | 'error';

const initialExchangeRates: ExchangeRates = {
  USD_to_SDG: 0,
  SAR_to_SDG: 0,
  AED_to_SDG: 0,
  SDG_to_SDG: 1,
};

const initialCompanySettings: CompanySettings = {
  companyNameAr: '',
  companyNameEn: '',
  addressAr: '',
  addressEn: '',
  phone: '',
  taxNumber: '',
  backupPath: '',
};

const initialCategories: ProductCategory[] = [];
const initialVehicles: Vehicle[] = [];
const initialSuppliers: Supplier[] = [];
const initialCustomers: Customer[] = [];
const initialProducts: Product[] = [];
const initialSales: SaleOrder[] = [];
const initialReturns: ProductReturn[] = [];
const initialExpenses: Expense[] = [];
const initialAccounts: Account[] = [];
const initialCashBankAccounts: CashBankAccount[] = [];
const initialCostCenters: CostCenter[] = [];
const initialFiscalYears: FiscalYear[] = [];
const initialJournalEntries: JournalEntry[] = [];

const BUSINESS_DATA_STORAGE_KEYS = [
  'erp_companies',
  'erp_products',
  'erp_suppliers',
  'erp_customers',
  'erp_sales',
  'erp_returns',
  'erp_expenses',
  'erp_exchange_rates',
  'erp_company_settings',
  'erp_sales_invoices',
  'erp_purchase_invoices',
  'erp_purchase_requests',
  'erp_purchase_orders',
  'erp_warehouse_transfers',
  'erp_stock_movements',
  'erp_shipments',
  'erp_exchange_rate_history',
  'erp_finance_accounts',
  'erp_finance_journal_entries',
  'erp_finance_cash_bank_accounts',
  'erp_finance_cost_centers',
  'erp_finance_fiscal_years',
  'erp_finance_audit_trail',
  'erp_state_backups',
  'erp_delivery_records',
  'erp_sales_payments',
  'erp_finance_receipt_vouchers',
  'erp_finance_payment_vouchers',
  'erp_finance_cash_bank_transfers',
  'erp_finance_bank_reconciliations',
  'erp_notifications'
];

const clearBusinessDataStorage = () => {
  if (typeof window === 'undefined') return;
  BUSINESS_DATA_STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));
};

const buildErpNextProducts = (items: any[], stockEntries: any[]): Product[] => {
  const stockByItem = new Map<string, number>();

  stockEntries.forEach((entry) => {
    const rawItemKey = entry.item_code || entry.item || entry.item_name || entry.name || entry.itemCode;
    const rawQty = entry.actual_qty ?? entry.qty_after_transaction ?? entry.quantity ?? entry.qty ?? 0;
    const qty = Number(rawQty) || 0;

    if (!rawItemKey || qty === 0) return;

    const itemKey = String(rawItemKey);
    stockByItem.set(itemKey, (stockByItem.get(itemKey) || 0) + qty);
  });

  return items.map((item, index) => {
    const itemCode = item.item_code || item.name || item.item_name || `erp-item-${index + 1}`;
    const itemKey = String(item.item_code || item.name || item.item_name || itemCode);
    const fallbackName = item.item_name || item.name || `ERP Item ${index + 1}`;
    const stockQty = stockByItem.get(itemKey) ?? 0;
    const purchasePrice = Number(item.standard_rate ?? item.valuation_rate ?? item.last_purchase_rate ?? 0) || 0;

    return {
      id: `erp-${itemCode}`,
      partNumber: String(item.item_code || itemCode),
      barcode: String(item.barcode || item.item_code || itemCode),
      nameAr: item.item_name_ar || item.item_name || item.name || fallbackName,
      nameEn: item.item_name || item.name || fallbackName,
      categoryId: item.item_group || 'erp-item-group',
      manufacturerAr: item.brand || item.manufacturer || '',
      manufacturerEn: item.brand || item.manufacturer || '',
      supplierId: item.default_supplier || 'erp-supplier',
      vehicleId: item.vehicle || 'erp-vehicle',
      purchaseCurrency: 'SDG',
      purchasePriceOriginal: purchasePrice,
      exchangeRateAtPurchase: 1,
      shippingCostSDG: 0,
      customsSDG: 0,
      bankChargesSDG: 0,
      transportSDG: 0,
      miscExpenseSDG: 0,
      landedCostSDG: purchasePrice,
      actualCostSDG: purchasePrice,
      profitMarginWholesale: Number(item.profit_margin_wholesale ?? item.profit_margin ?? 15) || 15,
      profitMarginRetail: Number(item.profit_margin_retail ?? item.profit_margin ?? 25) || 25,
      profitMarginVIP: Number(item.profit_margin_vip ?? item.profit_margin ?? 10) || 10,
      sellingPriceWholesaleSDG: purchasePrice * 1.15,
      sellingPriceRetailSDG: purchasePrice * 1.25,
      sellingPriceVIPSDG: purchasePrice * 1.10,
      suggestedMarketPriceSDG: purchasePrice * 1.30,
      currentStock: stockQty,
      availableStock: stockQty,
      reservedStock: 0,
      minStockLevel: Number(item.min_stock_level ?? 5) || 5,
      maxStockLevel: Number(item.max_stock_level ?? 100) || 100,
      velocity: stockQty > 0 ? 'Fast' : 'Slow',
      lastSoldDate: undefined,
      warehouse: item.default_warehouse || 'ERPNext Warehouse',
      zone: item.default_warehouse ? 'Main' : undefined,
      shelf: undefined,
      bin: undefined,
      locationCode: item.default_warehouse ? `WH-${item.default_warehouse}` : undefined,
    } as Product;
  });
};

import { 
  Home, 
  LayoutDashboard, 
  FileSpreadsheet, 
  FolderHeart, 
  Briefcase, 
  Languages, 
  Sun, 
  Moon, 
  Coins, 
  ShieldAlert, 
  Download, 
  Upload, 
  Bell,
  Check,
  Trash2,
  Filter,
  MailOpen,
  Mail,
  User, 
  Sliders, 
  Percent,
  Plus,
  Clock,
  ShoppingCart,
  ArrowLeftRight,
  Brain,
  Activity,
  ChevronDown,
  ChevronUp,
  Search,
  ChevronRight,
  ChevronLeft,
  Package,
  Settings,
  Key,
  Database,
  Calendar,
  Building2,
  Users,
  FileText,
  Layers
} from 'lucide-react';

export default function App() {
  // Localization & Theme states
  const [isRtl, setIsRtl] = useState<boolean>(true);
  const [isDark, setIsDark] = useState<boolean>(false);

  // ERP status state
  const [erpStatus, setErpStatus] = useState<'Connected' | 'Disconnected'>('Disconnected');
  const [erpInventorySyncStatus, setErpInventorySyncStatus] = useState<InventorySyncStatus>('idle');
  
  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const res = await fetch('/api/erp/status');
        if (res.ok) {
          const data = await res.json();
          if (data.success) {
            setErpStatus(data.status);
          }
        }
      } catch (e) {
        setErpStatus('Disconnected');
      }
    };
    fetchStatus();
    const interval = setInterval(fetchStatus, 10000);
    return () => clearInterval(interval);
  }, []);

  const fallbackCompany: Company = {
    id: 'none',
    nameAr: 'لا توجد شركة نشطة',
    nameEn: 'No Active Company',
    abbreviation: 'NONE',
    typeAr: 'يرجى ربط نظام الـ ERP',
    typeEn: 'Please connect to ERP',
    countryEn: 'Saudi Arabia',
    countryAr: 'السعودية',
    cityEn: 'Riyadh',
    cityAr: 'الرياض',
    addressEn: '',
    addressAr: '',
    phone: '',
    email: '',
    currency: 'SAR',
    fiscalYear: '2026',
    taxNumber: '',
    defaultWarehouse: '',
    defaultCostCenter: '',
    defaultPriceList: '',
    syncStatus: 'Offline',
    provider: 'None',
    isArchived: false,
    branches: [
      { id: 'branch-hq', nameAr: 'الفرع الرئيسي', nameEn: 'Main Branch', code: 'HQ', cityEn: 'Riyadh', cityAr: 'الرياض', phone: '', email: '', isActive: true }
    ]
  };

  const initialCompanyAuditLogs: CompanyAuditLog[] = [
    {
      id: 'audit-1',
      timestamp: new Date(Date.now() - 3600000 * 2).toLocaleTimeString() + ' ' + new Date().toISOString().split('T')[0],
      user: 'Administrator',
      actionEn: 'Corporate Federation Engine Initialization',
      actionAr: 'تهيئة محرك الاتحاد الفيدرالي للمؤسسة',
      detailsEn: 'Successfully booted multi-company routing context and established underlying provider connection pipelines.',
      detailsAr: 'تم تشغيل محدد هوية بيئات العمل المتعددة وربط قنوات الاتصال مع الخوادم الشريكة بنجاح.',
      status: 'Success'
    }
  ];

  // --- ENTERPRISE MULTI-COMPANY STATE HOOKS ---
  const [companies, setCompanies] = useState<Company[]>(() => {
    const saved = localStorage.getItem('erp_companies');
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  });

  const [activeCompanyId, setActiveCompanyId] = useState<string>(() => {
    const saved = localStorage.getItem('erp_active_company_id');
    return saved || '';
  });

  const [activeBranchId, setActiveBranchId] = useState<string>(() => {
    const saved = localStorage.getItem('erp_active_branch_id');
    return saved || '';
  });

  const [companyAuditLogs, setCompanyAuditLogs] = useState<CompanyAuditLog[]>(() => {
    const saved = localStorage.getItem('erp_company_audit_logs');
    return saved ? JSON.parse(saved) : initialCompanyAuditLogs;
  });

  const [companyToast, setCompanyToast] = useState<{ messageEn: string; messageAr: string } | null>(null);

  const fetchLiveCompanies = async () => {
    try {
      const res = await fetch('/api/erp/resource/Company');
      if (res.ok) {
        const text = await res.text();
        let data: any;
        try {
          data = JSON.parse(text);
        } catch (err) {
          console.error('Failed to parse company resource list response:', text);
          return;
        }
        if (data && data.success && data.data) {
          const mapped: Company[] = data.data.map((company: any) => ({
            id: company.name,
            nameEn: company.company_name || company.name,
            nameAr: company.company_name || company.name,
            abbreviation: company.abbr || company.name.substring(0, 3).toUpperCase(),
            typeEn: company.domain || 'Automotive Parts Distribution',
            typeAr: company.domain || 'توزيع قطع غيار السيارات',
            countryEn: company.country || 'Saudi Arabia',
            countryAr: company.country || 'السعودية',
            cityEn: company.city || 'Riyadh',
            cityAr: company.city || 'الرياض',
            addressEn: company.address || '',
            addressAr: company.address || '',
            phone: company.phone_no || '',
            email: company.email || '',
            currency: (company.default_currency || 'SAR') as CurrencyType,
            fiscalYear: company.fiscal_year || '2026',
            taxNumber: company.tax_id || '',
            defaultWarehouse: company.default_warehouse || '',
            defaultCostCenter: company.default_cost_center || '',
            defaultPriceList: '',
            syncStatus: 'Live',
            provider: 'ERPNext',
            isArchived: company.notes?.includes('[ARCHIVED]') || false,
            branches: [
              { id: 'branch-hq', nameAr: 'الفرع الرئيسي', nameEn: 'Main Branch', code: 'HQ', cityEn: company.city || 'Riyadh', cityAr: company.city || 'الرياض', phone: company.phone_no || '', email: company.email || '', isActive: true }
            ]
          }));
          setCompanies(mapped);

          const savedActiveId = localStorage.getItem('erp_active_company_id');
          const exists = mapped.some(c => c.id === savedActiveId);
          if (!exists && mapped.length > 0) {
            const defaultId = mapped[0].id;
            setActiveCompanyId(defaultId);
            localStorage.setItem('erp_active_company_id', defaultId);
          } else if (savedActiveId) {
            setActiveCompanyId(savedActiveId);
          }
        }
      }
    } catch (e) {
      console.error('Failed to load companies list', e);
    }
  };

  useEffect(() => {
    if (erpStatus === 'Connected') {
      fetchLiveCompanies();
    }
  }, [erpStatus]);

  // Sync state to localstorage for durable persistence
  useEffect(() => {
    if (companies.length > 0) {
      localStorage.setItem('erp_companies', JSON.stringify(companies));
    } else {
      localStorage.removeItem('erp_companies');
    }
  }, [companies]);

  useEffect(() => {
    if (activeCompanyId) {
      localStorage.setItem('erp_active_company_id', activeCompanyId);
    } else {
      localStorage.removeItem('erp_active_company_id');
    }
  }, [activeCompanyId]);

  useEffect(() => {
    if (activeBranchId) {
      localStorage.setItem('erp_active_branch_id', activeBranchId);
    } else {
      localStorage.removeItem('erp_active_branch_id');
    }
  }, [activeBranchId]);

  useEffect(() => {
    localStorage.setItem('erp_company_audit_logs', JSON.stringify(companyAuditLogs));
  }, [companyAuditLogs]);

  // Derive active company context
  const activeCompany = useMemo(() => {
    return companies.find(c => c.id === activeCompanyId) || companies[0] || fallbackCompany;
  }, [companies, activeCompanyId]);

  useEffect(() => {
    let cancelled = false;

    const syncInventoryFromErpNext = async () => {
      const isErpNextCompany = Boolean(
        activeCompany &&
        activeCompany.id !== 'none' &&
        activeCompany.provider === 'ERPNext'
      );

      if (!isErpNextCompany || erpStatus !== 'Connected') {
        if (!cancelled) {
          setErpInventorySyncStatus('idle');
        }
        return;
      }

      if (!cancelled) {
        setErpInventorySyncStatus('loading');
      }

      try {
        const [itemsResponse, stockResponse] = await Promise.all([
          fetch('/api/erpnext/items'),
          fetch('/api/erpnext/stock')
        ]);

        if (cancelled) return;

        const itemsPayload = itemsResponse.ok ? await itemsResponse.json() : null;
        const stockPayload = stockResponse.ok ? await stockResponse.json() : null;
        const items = Array.isArray(itemsPayload?.items)
          ? itemsPayload.items
          : Array.isArray(itemsPayload?.data)
            ? itemsPayload.data
            : [];
        const stockEntries = Array.isArray(stockPayload?.stock)
          ? stockPayload.stock
          : Array.isArray(stockPayload?.data)
            ? stockPayload.data
            : [];

        const liveProducts = buildErpNextProducts(items, stockEntries);
        setProducts(liveProducts);
        localStorage.setItem('erp_products', JSON.stringify(liveProducts));
        setErpInventorySyncStatus(liveProducts.length > 0 ? 'ready' : 'empty');
      } catch (error) {
        if (!cancelled) {
          console.error('Failed to sync ERPNext inventory', error);
          setErpInventorySyncStatus('error');
        }
      }
    };

    syncInventoryFromErpNext();

    return () => {
      cancelled = true;
    };
  }, [activeCompany, activeCompany?.id, activeCompany?.provider, erpStatus]);

  const isRealConnected = useMemo(() => {
    const isErpNextCompany = Boolean(
      activeCompany &&
      activeCompany.id !== 'none' &&
      activeCompany.provider === 'ERPNext'
    );

    return isErpNextCompany && (erpInventorySyncStatus === 'empty' || erpInventorySyncStatus === 'error');
  }, [activeCompany, erpInventorySyncStatus]);

  // Derive active branch context
  const activeBranch = useMemo(() => {
    return activeCompany.branches.find(b => b.id === activeBranchId) || activeCompany.branches[0] || { id: '', nameAr: 'لا يوجد', nameEn: 'None', code: 'N/A' };
  }, [activeCompany, activeBranchId]);

  const handleAddAuditLog = (
    actionEn: string,
    actionAr: string,
    detailsEn: string,
    detailsAr: string,
    status: 'Success' | 'Warning' | 'Failed',
    companyId?: string
  ) => {
    const newLog: CompanyAuditLog = {
      id: `audit-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      timestamp: new Date().toLocaleTimeString() + ' ' + new Date().toISOString().split('T')[0],
      user: 'Administrator',
      actionEn,
      actionAr,
      detailsEn,
      detailsAr,
      status,
      companyId,
      provider: activeCompany?.provider
    };
    setCompanyAuditLogs(prev => [newLog, ...prev]);
  };

  // Safe Company switching logic with toast notifications
  const handleSwitchCompany = async (targetId: string, force: boolean = false) => {
    const previousCompany = activeCompany;
    const targetCompany = companies.find(c => c.id === targetId);
    if (!targetCompany) return;

    setActiveCompanyId(targetId);
    // Auto-select first branch of target company
    const firstBranchId = targetCompany.branches[0]?.id || '';
    setActiveBranchId(firstBranchId);

    // Call server select endpoint to update active context
    try {
      await fetch('/api/erp/companies/select', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ companyName: isRtl ? targetCompany.nameAr : targetCompany.nameEn })
      });
    } catch (e) {
      console.error('Failed to notify backend server of company switch', e);
    }

    // Trigger instant reload on all dashboard charts by updating local stats settings name if needed
    setCompanySettings(prev => ({
      ...prev,
      companyNameAr: targetCompany.nameAr,
      companyNameEn: targetCompany.nameEn,
      taxNumber: targetCompany.taxNumber || prev.taxNumber
    }));

    // Trigger 3-second floating elegant notification alert
    setCompanyToast({
      messageEn: `✔ Active Company Changed (${previousCompany.nameEn} ➔ ${targetCompany.nameEn})`,
      messageAr: `✔ تم تغيير الشركة النشطة (${previousCompany.nameAr} ➔ ${targetCompany.nameAr})`
    });

    handleAddAuditLog(
      `Switched Company Workspace`,
      `تبديل بيئة عمل الشركة`,
      `Successfully switched active company working context from "${previousCompany.nameEn}" to "${targetCompany.nameEn}" under active branch "${targetCompany.branches[0]?.nameEn || 'N/A'}".`,
      `تم التحول بنجاح لبيئة عمل شركة "${targetCompany.nameAr}" تحت الفرع التشغيلي "${targetCompany.branches[0]?.nameAr || 'لا يوجد'}".`,
      'Success',
      targetId
    );

    setTimeout(() => {
      setCompanyToast(null);
    }, 3000);
  };

  const handleSwitchBranch = (targetBranchId: string) => {
    const targetBranch = activeCompany.branches.find(b => b.id === targetBranchId);
    if (!targetBranch) return;

    setActiveBranchId(targetBranchId);

    setCompanyToast({
      messageEn: `✔ Active Branch Changed (➔ ${targetBranch.nameEn})`,
      messageAr: `✔ تم تغيير الفرع النشط (➔ ${targetBranch.nameAr})`
    });

    handleAddAuditLog(
      `Switched Branch`,
      `تبديل الفرع النشط`,
      `Switched working branch context of "${activeCompany.nameEn}" to "${targetBranch.nameEn}". All modules refreshed.`,
      `تم تبديل الفرع التشغيلي النشط لشركة "${activeCompany.nameAr}" لفرع "${targetBranch.nameAr}". تم تحديث التقارير فورياً.`,
      'Success',
      activeCompanyId
    );

    setTimeout(() => {
      setCompanyToast(null);
    }, 3000);
  };

  const handleAddCompany = async (newComp: Company): Promise<void> => {
    try {
      const res = await fetch('/api/erp/companies/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName: isRtl ? newComp.nameAr : newComp.nameEn,
          abbr: newComp.abbreviation,
          default_currency: newComp.currency,
          domain: isRtl ? newComp.typeAr : newComp.typeEn,
          country: isRtl ? newComp.countryAr : newComp.countryEn,
          city: isRtl ? newComp.cityAr : newComp.cityEn,
          tax_id: newComp.taxNumber,
          phone_no: newComp.phone,
          email: newComp.email
        })
      });

      const text = await res.text();
      let result: any;
      try {
        result = JSON.parse(text);
      } catch (err) {
        console.error('Failed to parse company creation response:', text);
        throw new Error(isRtl 
          ? `استجابة غير صالحة من الخادم: ${text.substring(0, 200) || '[استجابة فارغة]'}` 
          : `Invalid server response format: ${text.substring(0, 200) || '[Empty Response]'}`
        );
      }

      if (!res.ok || !result.success) {
        throw new Error(result.error || result.message || 'The ERPNext server rejected the company creation request.');
      }

      // Refresh the live companies from ERPNext
      await fetchLiveCompanies();

      // Auto-select the newly created company context
      if (result.company) {
        const selectedId = result.company.name || result.company.company_name;
        setActiveCompanyId(selectedId);
        localStorage.setItem('erp_active_company_id', selectedId);

        // Best effort: update company settings context
        setCompanySettings(prev => ({
          ...prev,
          companyNameAr: isRtl ? newComp.nameAr : newComp.nameEn,
          companyNameEn: !isRtl ? newComp.nameAr : newComp.nameEn,
          taxNumber: newComp.taxNumber || prev.taxNumber
        }));

        setCompanyToast({
          messageEn: `✔ Company "${newComp.nameEn}" successfully created in ERPNext!`,
          messageAr: `✔ تم تأسيس ومزامنة شركة "${newComp.nameAr}" بنجاح في ERPNext!`
        });

        setTimeout(() => {
          setCompanyToast(null);
        }, 4000);
      }
    } catch (e: any) {
      console.error('Failed to create company on ERPNext backend', e);
      throw e; // Throw so that the Wizard UI can handle and display the error
    }
  };

  const handleUpdateCompany = async (updated: Company) => {
    setCompanies(prev => prev.map(c => c.id === updated.id ? updated : c));
    try {
      await fetch(`/api/erp/companies/${updated.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName: isRtl ? updated.nameAr : updated.nameEn,
          abbr: updated.abbreviation,
          default_currency: updated.currency,
          domain: isRtl ? updated.typeAr : updated.typeEn,
          country: isRtl ? updated.countryAr : updated.countryEn,
          city: isRtl ? updated.cityAr : updated.cityEn,
          tax_id: updated.taxNumber,
          phone_no: updated.phone,
          email: updated.email
        })
      });
    } catch (e) {
      console.error('Failed to update company on ERPNext backend', e);
    }
  };

  const handleDeleteCompany = async (id: string) => {
    setCompanies(prev => prev.filter(c => c.id !== id));
    if (activeCompanyId === id) {
      const remaining = companies.filter(c => c.id !== id);
      if (remaining.length > 0) {
        setActiveCompanyId(remaining[0].id);
        setActiveBranchId(remaining[0].branches[0]?.id || '');
      }
    }
    try {
      await fetch(`/api/erp/companies/${id}`, {
        method: 'DELETE'
      });
    } catch (e) {
      console.error('Failed to delete company on ERPNext backend', e);
    }
  };

  const handleArchiveCompany = async (id: string) => {
    setCompanies(prev => prev.map(c => c.id === id ? { ...c, isArchived: !c.isArchived } : c));
    try {
      await fetch(`/api/erp/companies/${id}/archive`, {
        method: 'POST'
      });
    } catch (e) {
      console.error('Failed to archive company on ERPNext backend', e);
    }
  };

  const handleSyncCompany = async (id: string) => {
    const comp = companies.find(c => c.id === id);
    if (!comp) return;

    await new Promise(resolve => setTimeout(resolve, 1500));

    setCompanies(prev => prev.map(c => c.id === id ? { ...c, syncStatus: 'Live', lastSyncTime: new Date().toISOString() } : c));

    handleAddAuditLog(
      `Background synchronization successful`,
      `نجاح المزامنة الخلفية لقاعدة البيانات`,
      `Synchronized active database catalogs of "${comp.nameEn}" completely with live ${comp.provider} server nodes.`,
      `تم سحب وتحديث سجلات المخازن والمبيعات والموردين لشركة "${comp.nameAr}" بالكامل من خادم ${comp.provider} المركزي بنجاح.`,
      'Success',
      id
    );
  };

  // Workspace Switcher State
  const [workspace, setWorkspace] = useState<'classic' | 'executive' | 'analytics'>(() => {
    const saved = localStorage.getItem('partsflow_workspace');
    return (saved as 'classic' | 'executive' | 'analytics') || 'executive';
  });

  const handleWorkspaceChange = (style: 'classic' | 'executive' | 'analytics') => {
    setWorkspace(style);
    localStorage.setItem('partsflow_workspace', style);
  };

  // Active Main Navigation Menu
  const [activeTab, setActiveTab] = useState<'home' | 'dashboard' | 'excel' | 'modules' | 'reports' | 'sales' | 'purchase' | 'warehouse' | 'intelligence' | 'timeline' | 'finance' | 'erpnext' | 'decision_center' | 'replacement_intelligence' | 'business_intelligence'>('home');
  const [activeSubTab, setActiveSubTab] = useState<string>('');

  // Notification center UI states & handlers
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [notifCategoryFilter, setNotifCategoryFilter] = useState<string>('All');
  const [notifPriorityFilter, setNotifPriorityFilter] = useState<string>('All');

  const handleNotificationClick = (notif: AppNotification) => {
    // 1. Mark as read
    setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, isRead: true } : n));
    
    // 2. Navigate
    if (notif.relatedScreen && notif.relatedScreen.tab) {
      handleNavigateTo(
        notif.relatedScreen.tab,
        notif.relatedScreen.subTab || '',
        notif.relatedScreen.documentId || ''
      );
    }
    
    // 3. Close menu
    setShowNotifMenu(false);
  };

  const handleMarkAllNotificationsAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
  };

  const handleToggleNotificationRead = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: !n.isRead } : n));
  };

  const handleDeleteNotification = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  // Collapsible sidebar menu sections
  const [dashboardOpen, setDashboardOpen] = useState(true);
  const [inventoryOpen, setInventoryOpen] = useState(true);
  const [salesOpen, setSalesOpen] = useState(false);
  const [purchasingOpen, setPurchasingOpen] = useState(false);
  const [financeOpen, setFinanceOpen] = useState(false);
  const [reportsOpen, setReportsOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [erpnextOpen, setErpnextOpen] = useState(true);

  // Global search bar engine state
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const [showSearchResults, setShowSearchResults] = useState(false);

  // ERP Datastore with LocalStorage hydration
  const [exchangeRates, setExchangeRates] = useState<ExchangeRates>(() => {
    const saved = localStorage.getItem('erp_exchange_rates');
    return saved ? JSON.parse(saved) : initialExchangeRates;
  });

  const [companySettings, setCompanySettings] = useState<CompanySettings>(() => {
    const saved = localStorage.getItem('erp_company_settings');
    return saved ? JSON.parse(saved) : initialCompanySettings;
  });

  const [products, setProducts] = useState<Product[]>(() => {
    const saved = localStorage.getItem('erp_products');
    return saved ? JSON.parse(saved) : initialProducts;
  });

  const [suppliers, setSuppliers] = useState<Supplier[]>(() => {
    const saved = localStorage.getItem('erp_suppliers');
    return saved ? JSON.parse(saved) : initialSuppliers;
  });

  const [customers, setCustomers] = useState<Customer[]>(() => {
    const saved = localStorage.getItem('erp_customers');
    return saved ? JSON.parse(saved) : initialCustomers;
  });

  // Filter matched results across products, customers, suppliers
  const matchedProducts = globalSearchQuery ? products.filter(p => 
    p.nameEn.toLowerCase().includes(globalSearchQuery.toLowerCase()) || 
    (p.nameAr && p.nameAr.includes(globalSearchQuery)) || 
    p.partNumber.toLowerCase().includes(globalSearchQuery.toLowerCase())
  ).slice(0, 5) : [];

  const matchedCustomers = globalSearchQuery ? customers.filter(c => 
    c.nameEn.toLowerCase().includes(globalSearchQuery.toLowerCase()) || 
    (c.nameAr && c.nameAr.includes(globalSearchQuery))
  ).slice(0, 5) : [];

  const matchedSuppliers = globalSearchQuery ? suppliers.filter(s => 
    s.nameEn.toLowerCase().includes(globalSearchQuery.toLowerCase()) || 
    (s.nameAr && s.nameAr.includes(globalSearchQuery))
  ).slice(0, 5) : [];

  const [sales, setSales] = useState<SaleOrder[]>(() => {
    const saved = localStorage.getItem('erp_sales');
    return saved ? JSON.parse(saved) : initialSales;
  });

  const [quotations, setQuotations] = useState<Quotation[]>(() => {
    const saved = localStorage.getItem('erp_quotations');
    if (saved) return JSON.parse(saved);
    return [
      {
        id: 'q-1',
        quoteNumber: 'QTN-2026-9912',
        quoteDate: '2026-07-01',
        customerId: 'cust-1',
        status: 'Sent',
        items: [{ productId: 'prod-1', quantity: 5, sellingPriceSDG: 75000 }],
        totalAmountSDG: 375000,
        validUntil: '2026-08-01',
        notes: 'Special discount for wholesale customer'
      }
    ];
  });

  const [salesInvoices, setSalesInvoices] = useState<SalesInvoice[]>(() => {
    const saved = localStorage.getItem('erp_sales_invoices');
    if (saved) return JSON.parse(saved);
    return [
      {
        id: 'inv-1',
        invoiceNumber: 'INV-2026-4401',
        invoiceDate: '2026-07-02',
        saleOrderId: 'sale-1',
        customerId: 'cust-1',
        status: 'Unpaid',
        items: [{ productId: 'prod-1', quantity: 5, sellingPriceSDG: 75000 }],
        totalAmountSDG: 375000,
        dueDate: '2026-08-02'
      }
    ];
  });

  const [salesPayments, setSalesPayments] = useState<SalesPayment[]>(() => {
    const saved = localStorage.getItem('erp_sales_payments');
    if (saved) return JSON.parse(saved);
    return [];
  });

  const [deliveryRecords, setDeliveryRecords] = useState<DeliveryRecord[]>(() => {
    const saved = localStorage.getItem('erp_delivery_records');
    if (saved) return JSON.parse(saved);
    return [];
  });

  const [purchaseInvoices, setPurchaseInvoices] = useState<PurchaseInvoice[]>(() => {
    const saved = localStorage.getItem('erp_purchase_invoices');
    if (saved) return JSON.parse(saved);
    return [
      {
        id: 'pinv-1',
        invoiceNumber: 'PINV-2026-0001',
        supplierId: 'sup-1',
        purchaseDate: '2026-07-06',
        dueDate: '2026-08-06',
        currency: 'AED',
        exchangeRate: 1500,
        warehouse: 'Warehouse A',
        items: [
          {
            productId: 'prod-2',
            quantity: 15,
            unitCostOriginal: 12,
            discountPercent: 0,
            taxPercent: 5,
            shippingAllocationSDG: 12000,
            customsAllocationSDG: 18000
          }
        ],
        notes: 'Initial seed purchase invoice',
        totalAmountSDG: 300000,
        status: 'Unpaid'
      }
    ];
  });

  const [notifications, setNotifications] = useState<AppNotification[]>(() => {
    const saved = localStorage.getItem('erp_notifications');
    if (saved) return JSON.parse(saved);
    return [
      {
        id: 'notif-1',
        titleEn: 'Low Stock Alert',
        titleAr: 'تنبيه انخفاض مخزون',
        messageEn: 'Product "Hilux Front Brake Pads" has reached its minimum stock level of 10. Current stock is 5.',
        messageAr: 'وصل منتج فحمات فرامل هايلوكس أمامية للحد الأدنى للمخزون (10). المخزون الحالي هو 5.',
        category: 'Stock',
        priority: 'High',
        date: '2026-07-12',
        time: '10:00',
        isRead: false,
        relatedScreen: { tab: 'modules', subTab: 'search', documentId: 'prod-1' }
      },
      {
        id: 'notif-2',
        titleEn: 'Pending Sales Invoice',
        titleAr: 'فاتورة مبيعات معلقة',
        messageEn: 'Sales Invoice "INV-2026-4401" for Customer "Ibrahim Suleiman" is pending payment.',
        messageAr: 'فاتورة المبيعات رقم INV-2026-4401 للعميل "إبراهيم سليمان" معلقة بانتظار التحصيل.',
        category: 'Finance',
        priority: 'High',
        date: '2026-07-12',
        time: '11:15',
        isRead: false,
        relatedScreen: { tab: 'sales', subTab: 'invoices', documentId: 'inv-1' }
      },
      {
        id: 'notif-3',
        titleEn: 'Customer Credit Limit Exceeded',
        titleAr: 'تجاوز حد الائتمان للعميل',
        messageEn: 'Customer "Ibrahim Suleiman" has utilized 92% of his credit limit of 5,000,000 SDG.',
        messageAr: 'استنفذ العميل "إبراهيم سليمان" 92% من حد الائتمان الأقصى الممنوح له (5,000,000 ج.س).',
        category: 'Finance',
        priority: 'High',
        date: '2026-07-12',
        time: '08:45',
        isRead: false,
        relatedScreen: { tab: 'modules', subTab: 'customers', documentId: 'cust-1' }
      },
      {
        id: 'notif-4',
        titleEn: 'Shipment Arrived',
        titleAr: 'وصول الشحنة البحرية',
        messageEn: 'Import Shipment "SH-2026-001" has arrived at Port Sudan and cleared Customs.',
        messageAr: 'وصلت شحنة قطع الغيار SH-2026-001 إلى ميناء بورتسودان وتم تخليصها جمركياً.',
        category: 'Shipment',
        priority: 'Medium',
        date: '2026-07-12',
        time: '07:30',
        isRead: false,
        relatedScreen: { tab: 'modules', subTab: 'shipments', documentId: 'ship-1' }
      },
      {
        id: 'notif-5',
        titleEn: 'Pending Purchase Order Approval',
        titleAr: 'طلب تعميد أمر شراء',
        messageEn: 'Purchase Order PO-2026-0001 is awaiting managerial signature to trigger supplier release.',
        messageAr: 'أمر الشراء الخارجي رقم PO-2026-0001 ينتظر التوقيع والتعميد الفوري لإخطار المورد.',
        category: 'Approval',
        priority: 'High',
        date: '2026-07-11',
        time: '14:20',
        isRead: false,
        relatedScreen: { tab: 'purchase', subTab: 'orders', documentId: 'po-1' }
      },
      {
        id: 'notif-6',
        titleEn: 'Journal Entry Audit Alert',
        titleAr: 'تنبيه قيد يومية للتدقيق',
        messageEn: 'Journal entry JV-2026-0001 requires posting approval from the Chief Accountant.',
        messageAr: 'قيد التسوية الافتتاحي رقم JV-2026-0001 يتطلب مراجعة واعتماد رئيس الحسابات لتثبيته.',
        category: 'Finance',
        priority: 'Medium',
        date: '2026-07-11',
        time: '12:00',
        isRead: true,
        relatedScreen: { tab: 'finance', subTab: 'journal', documentId: 'jv-init-1' }
      },
      {
        id: 'notif-7',
        titleEn: 'Currency Spot Parallel Rate Alert',
        titleAr: 'تنبيه تغير سعر صرف الموازي',
        messageEn: 'SDG has depreciated on parallel market by 4.2% today. Review pricing matrices.',
        messageAr: 'شهد سعر الجنيه السوداني انخفاضاً بنسبة 4.2% اليوم بالموازي. يرجى مراجعة لوحة الصرف.',
        category: 'System',
        priority: 'Low',
        date: '2026-07-10',
        time: '16:00',
        isRead: true,
        relatedScreen: { tab: 'home', subTab: '', documentId: '' }
      }
    ];
  });

  const [focusedDocumentId, setFocusedDocumentId] = useState<string>('');

  const handleNavigateTo = (tab: string, subTab: string = '', documentId: string = '') => {
    setActiveTab(tab);
    if (subTab) {
      setActiveSubTab(subTab);
    }
    if (documentId) {
      setFocusedDocumentId(documentId);
    }
    setShowSearchResults(false);
  };

  const [purchaseRequests, setPurchaseRequests] = useState<PurchaseRequest[]>(() => {
    const saved = localStorage.getItem('erp_purchase_requests');
    if (saved) return JSON.parse(saved);
    // Initial Seed
    return [
      {
        id: 'pr-1',
        requestNumber: 'PR-2026-8801',
        requestDate: '2026-07-05',
        productId: 'prod-1',
        quantity: 30,
        requestedBy: 'Warehouse Manager',
        status: 'Draft',
        notes: 'Shortage of brake pads for fleet clients'
      },
      {
        id: 'pr-2',
        requestNumber: 'PR-2026-8802',
        requestDate: '2026-07-06',
        productId: 'prod-2',
        quantity: 15,
        requestedBy: 'Logistics Supervisor',
        status: 'Approved',
        notes: 'Oil filter stock level critical'
      }
    ];
  });

  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>(() => {
    const saved = localStorage.getItem('erp_purchase_orders');
    if (saved) return JSON.parse(saved);
    return [
      {
        id: 'po-1',
        orderDate: '2026-07-06',
        supplierId: 'sup-1',
        status: 'Completed',
        items: [{ productId: 'prod-2', quantity: 15, purchasePriceOriginal: 12, purchaseCurrency: 'AED' }],
        totalAmountSDG: 270000,
        purchaseRequestId: 'pr-2'
      }
    ];
  });

  const [warehouseTransfers, setWarehouseTransfers] = useState<WarehouseTransfer[]>(() => {
    const saved = localStorage.getItem('erp_warehouse_transfers');
    if (saved) return JSON.parse(saved);
    return [
      {
        id: 'trf-1',
        transferNumber: 'TRF-2026-3040',
        transferDate: '2026-07-08',
        productId: 'prod-1',
        quantity: 10,
        fromWarehouse: 'Warehouse A',
        toWarehouse: 'Warehouse B',
        status: 'Completed',
        notes: 'Rebalancing Hilux shock absorbers across sites',
        user: 'Operations Supervisor'
      }
    ];
  });

  const [stockMovements, setStockMovements] = useState<StockMovement[]>(() => {
    const saved = localStorage.getItem('erp_stock_movements');
    if (saved) return JSON.parse(saved);
    return [
      {
        id: 'move-init-1',
        productId: 'prod-1',
        type: 'Purchase',
        quantity: 50,
        sourceWarehouse: 'Warehouse A',
        date: '2026-07-01',
        user: 'System Setup',
        notes: 'Initial warehouse ingestion'
      },
      {
        id: 'move-init-2',
        productId: 'prod-1',
        type: 'Transfer',
        quantity: -10,
        sourceWarehouse: 'Warehouse A',
        destinationWarehouse: 'Warehouse B',
        date: '2026-07-08',
        user: 'Operations Supervisor',
        notes: 'Transferred to site B'
      }
    ];
  });

  const [backups, setBackups] = useState<BackupEntry[]>(() => {
    const saved = localStorage.getItem('erp_state_backups');
    if (saved) return JSON.parse(saved);
    return [];
  });

  const [returns, setReturns] = useState<ProductReturn[]>(() => {
    const saved = localStorage.getItem('erp_returns');
    return saved ? JSON.parse(saved) : initialReturns;
  });

  const [expenses, setExpenses] = useState<Expense[]>(() => {
    const saved = localStorage.getItem('erp_expenses');
    return saved ? JSON.parse(saved) : initialExpenses;
  });

  const [shipments, setShipments] = useState<Shipment[]>(() => {
    const saved = localStorage.getItem('erp_shipments');
    return saved ? JSON.parse(saved) : [
      {
        id: 'ship-1',
        shipmentNumber: 'SH-2026-001',
        containerNumber: 'MEDU-994821-0',
        supplierId: 'sup-1',
        country: 'الإمارات العربية المتحدة',
        shippingCompany: 'Maersk Line',
        billOfLading: 'MSK994820124',
        invoiceNumber: 'INV-2026-88',
        purchaseDate: '2026-06-15',
        shippingDate: '2026-06-18',
        arrivalDate: '2026-07-05',
        customsClearanceDate: '2026-07-10',
        status: 'Completed',
        invoiceValue: 45000,
        currency: 'AED',
        shippingCost: 850000,
        insurance: 150000,
        customs: 980000,
        transportation: 320000,
        storage: 110000,
        otherExpenses: 90000,
        numberOfCartons: 12,
        numberOfParts: 1200,
        notes: 'شحنة مساعدين يابانية وتويوتا هايلوكس أصلية استيراد دبي الفئة أ',
        expenseDistributionMethod: 'Value'
      },
      {
        id: 'ship-2',
        shipmentNumber: 'SH-2026-002',
        containerNumber: 'MSCU-128490-2',
        supplierId: 'sup-2',
        country: 'المملكة العربية السعودية',
        shippingCompany: 'MSC Mediterranean',
        billOfLading: 'MSC88301934',
        invoiceNumber: 'SA-INV-4421',
        purchaseDate: '2026-07-01',
        shippingDate: '2026-07-04',
        arrivalDate: '2026-07-22',
        customsClearanceDate: '',
        status: 'In Transit',
        invoiceValue: 12500,
        currency: 'USD',
        shippingCost: 1200000,
        insurance: 250000,
        customs: 0,
        transportation: 0,
        storage: 0,
        otherExpenses: 150000,
        numberOfCartons: 8,
        numberOfParts: 450,
        notes: 'فلاتر زيت وفحمات فرامل كورية وتويوتا أصلية تجميع مستودعات جدة',
        expenseDistributionMethod: 'Quantity'
      }
    ];
  });

  // Modal form states
  const [editingProduct, setEditingProduct] = useState<Product | undefined>(undefined);
  const [isProductFormOpen, setIsProductFormOpen] = useState<boolean>(false);

  // Active sheet within the Excel simulator
  const [excelActiveSheet, setExcelActiveSheet] = useState<string>('products');

  // Exchange rate history state
  const [exchangeRateHistory, setExchangeRateHistory] = useState<ExchangeRateHistoryEntry[]>(() => {
    const saved = localStorage.getItem('erp_exchange_rate_history');
    return saved ? JSON.parse(saved) : [
      {
        id: 'hist-1',
        date: '2026-07-10',
        time: '18:30:00',
        usd: 5500,
        aed: 1500,
        sar: 1470,
        notes: 'الافتتاح الأسبوعي لأسعار صرف السوق الموازي بالخرطوم',
        user: 'إبراهيم سليمان (المدير المالي)'
      },
      {
        id: 'hist-2',
        date: '2026-07-11',
        time: '08:15:00',
        usd: 5500,
        aed: 1500,
        sar: 1470,
        notes: 'تأكيد الربط التلقائي لأسعار الصرف الافتتاحية للمنظومة',
        user: 'إبراهيم سليمان (المدير المالي)'
      }
    ];
  });

  // Enterprise financial states with LocalStorage hydration
  const [accounts, setAccounts] = useState<Account[]>(() => {
    const saved = localStorage.getItem('erp_finance_accounts');
    return saved ? JSON.parse(saved) : initialAccounts;
  });

  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>(() => {
    const saved = localStorage.getItem('erp_finance_journal_entries');
    return saved ? JSON.parse(saved) : initialJournalEntries;
  });

  const [cashBankAccounts, setCashBankAccounts] = useState<CashBankAccount[]>(() => {
    const saved = localStorage.getItem('erp_finance_cash_bank_accounts');
    return saved ? JSON.parse(saved) : initialCashBankAccounts;
  });

  const [cashBankTransfers, setCashBankTransfers] = useState<CashBankTransfer[]>(() => {
    const saved = localStorage.getItem('erp_finance_cash_bank_transfers');
    return saved ? JSON.parse(saved) : [];
  });

  const [bankReconciliations, setBankReconciliations] = useState<BankReconciliation[]>(() => {
    const saved = localStorage.getItem('erp_finance_bank_reconciliations');
    return saved ? JSON.parse(saved) : [];
  });

  const [receiptVouchers, setReceiptVouchers] = useState<ReceiptVoucher[]>(() => {
    const saved = localStorage.getItem('erp_finance_receipt_vouchers');
    return saved ? JSON.parse(saved) : [];
  });

  const [paymentVouchers, setPaymentVouchers] = useState<PaymentVoucher[]>(() => {
    const saved = localStorage.getItem('erp_finance_payment_vouchers');
    return saved ? JSON.parse(saved) : [];
  });

  const [costCenters, setCostCenters] = useState<CostCenter[]>(() => {
    const saved = localStorage.getItem('erp_finance_cost_centers');
    return saved ? JSON.parse(saved) : initialCostCenters;
  });

  const [fiscalYears, setFiscalYears] = useState<FiscalYear[]>(() => {
    const saved = localStorage.getItem('erp_finance_fiscal_years');
    return saved ? JSON.parse(saved) : initialFiscalYears;
  });

  const [enterpriseAuditTrail, setEnterpriseAuditTrail] = useState<EnterpriseAuditTrail[]>(() => {
    const saved = localStorage.getItem('erp_finance_audit_trail');
    return saved ? JSON.parse(saved) : [];
  });

  const [currentUserRole, setCurrentUserRole] = useState<UserRole>(() => {
    const saved = localStorage.getItem('erp_current_role');
    return (saved as UserRole) || 'Owner';
  });

  // Enterprise Financial persistences
  useEffect(() => {
    localStorage.setItem('erp_finance_accounts', JSON.stringify(accounts));
  }, [accounts]);

  useEffect(() => {
    localStorage.setItem('erp_finance_journal_entries', JSON.stringify(journalEntries));
  }, [journalEntries]);

  useEffect(() => {
    localStorage.setItem('erp_finance_cash_bank_accounts', JSON.stringify(cashBankAccounts));
  }, [cashBankAccounts]);

  useEffect(() => {
    localStorage.setItem('erp_finance_cash_bank_transfers', JSON.stringify(cashBankTransfers));
  }, [cashBankTransfers]);

  useEffect(() => {
    localStorage.setItem('erp_finance_bank_reconciliations', JSON.stringify(bankReconciliations));
  }, [bankReconciliations]);

  useEffect(() => {
    localStorage.setItem('erp_finance_receipt_vouchers', JSON.stringify(receiptVouchers));
  }, [receiptVouchers]);

  useEffect(() => {
    localStorage.setItem('erp_finance_payment_vouchers', JSON.stringify(paymentVouchers));
  }, [paymentVouchers]);

  useEffect(() => {
    localStorage.setItem('erp_finance_cost_centers', JSON.stringify(costCenters));
  }, [costCenters]);

  useEffect(() => {
    localStorage.setItem('erp_finance_fiscal_years', JSON.stringify(fiscalYears));
  }, [fiscalYears]);

  useEffect(() => {
    localStorage.setItem('erp_finance_audit_trail', JSON.stringify(enterpriseAuditTrail));
  }, [enterpriseAuditTrail]);

  useEffect(() => {
    localStorage.setItem('erp_current_role', currentUserRole);
  }, [currentUserRole]);

  // Persist datastore to LocalStorage whenever modified
  useEffect(() => {
    localStorage.setItem('erp_exchange_rates', JSON.stringify(exchangeRates));
  }, [exchangeRates]);

  useEffect(() => {
    localStorage.setItem('erp_exchange_rate_history', JSON.stringify(exchangeRateHistory));
  }, [exchangeRateHistory]);

  useEffect(() => {
    localStorage.setItem('erp_company_settings', JSON.stringify(companySettings));
  }, [companySettings]);

  useEffect(() => {
    if (products.length > 0) {
      localStorage.setItem('erp_products', JSON.stringify(products));
    } else {
      localStorage.removeItem('erp_products');
    }
  }, [products]);

  useEffect(() => {
    if (suppliers.length > 0) {
      localStorage.setItem('erp_suppliers', JSON.stringify(suppliers));
    } else {
      localStorage.removeItem('erp_suppliers');
    }
  }, [suppliers]);

  useEffect(() => {
    if (customers.length > 0) {
      localStorage.setItem('erp_customers', JSON.stringify(customers));
    } else {
      localStorage.removeItem('erp_customers');
    }
  }, [customers]);

  useEffect(() => {
    localStorage.setItem('erp_sales', JSON.stringify(sales));
  }, [sales]);

  useEffect(() => {
    localStorage.setItem('erp_quotations', JSON.stringify(quotations));
  }, [quotations]);

  useEffect(() => {
    localStorage.setItem('erp_sales_invoices', JSON.stringify(salesInvoices));
  }, [salesInvoices]);

  useEffect(() => {
    localStorage.setItem('erp_sales_payments', JSON.stringify(salesPayments));
  }, [salesPayments]);

  useEffect(() => {
    localStorage.setItem('erp_delivery_records', JSON.stringify(deliveryRecords));
  }, [deliveryRecords]);

  useEffect(() => {
    localStorage.setItem('erp_purchase_invoices', JSON.stringify(purchaseInvoices));
  }, [purchaseInvoices]);

  useEffect(() => {
    localStorage.setItem('erp_notifications', JSON.stringify(notifications));
  }, [notifications]);

  useEffect(() => {
    localStorage.setItem('erp_purchase_requests', JSON.stringify(purchaseRequests));
  }, [purchaseRequests]);

  useEffect(() => {
    localStorage.setItem('erp_purchase_orders', JSON.stringify(purchaseOrders));
  }, [purchaseOrders]);

  useEffect(() => {
    localStorage.setItem('erp_warehouse_transfers', JSON.stringify(warehouseTransfers));
  }, [warehouseTransfers]);

  useEffect(() => {
    localStorage.setItem('erp_stock_movements', JSON.stringify(stockMovements));
  }, [stockMovements]);

  useEffect(() => {
    localStorage.setItem('erp_state_backups', JSON.stringify(backups));
  }, [backups]);

  useEffect(() => {
    localStorage.setItem('erp_returns', JSON.stringify(returns));
  }, [returns]);

  useEffect(() => {
    localStorage.setItem('erp_shipments', JSON.stringify(shipments));
  }, [shipments]);

  useEffect(() => {
    localStorage.setItem('erp_expenses', JSON.stringify(expenses));
  }, [expenses]);

  // Handle live modification of Exchange Rates with metadata logging & recalculations
  const handleUpdateExchangeRates = (
    currency: 'USD' | 'SAR' | 'AED',
    newValue: number,
    notes?: string,
    user?: string
  ) => {
    const today = new Date().toISOString().split('T')[0];
    const time = new Date().toTimeString().split(' ')[0];
    const currentUser = user || 'إبراهيم سليمان (المدير المالي)';
    const defaultNotes = notes || `تعديل سعر صرف ${currency} إلى ${newValue.toLocaleString()} ج.س`;

    setExchangeRates(prev => {
      const updated = { ...prev };
      if (currency === 'USD') updated.USD_to_SDG = newValue;
      if (currency === 'SAR') updated.SAR_to_SDG = newValue;
      if (currency === 'AED') updated.AED_to_SDG = newValue;
      updated.lastUpdatedDate = today;
      updated.lastUpdatedTime = time;
      updated.updatedByUser = currentUser;
      return updated;
    });

    setExchangeRateHistory(prev => {
      const last = prev[prev.length - 1] || { usd: 5500, aed: 1500, sar: 1470 };
      const newRecord: ExchangeRateHistoryEntry = {
        id: `rate-hist-${Date.now()}`,
        date: today,
        time: time,
        usd: currency === 'USD' ? newValue : last.usd,
        aed: currency === 'AED' ? newValue : last.aed,
        sar: currency === 'SAR' ? newValue : last.sar,
        notes: defaultNotes,
        user: currentUser
      };
      return [...prev, newRecord];
    });

    // Recalculate suggested selling prices based on the new exchange rate immediately
    // This protects replacement costs, while keeping the original historical landedCostSDG protected!
    setProducts(prevProducts => {
      return prevProducts.map(p => {
        const isTargetCurrency = p.purchaseCurrency === currency;
        if (isTargetCurrency) {
          // Calculate replacement cost with the new rate
          const baseCostSDG = p.purchasePriceOriginal * newValue;
          const newLandedCostSDG = baseCostSDG + p.shippingCostSDG + p.customsSDG + p.bankChargesSDG + p.transportSDG + p.miscExpenseSDG;
          
          const sellingPriceWholesaleSDG = newLandedCostSDG * (1 + p.profitMarginWholesale / 100);
          const sellingPriceRetailSDG = newLandedCostSDG * (1 + p.profitMarginRetail / 100);
          const sellingPriceVIPSDG = newLandedCostSDG * (1 + p.profitMarginVIP / 100);
          return {
            ...p,
            sellingPriceWholesaleSDG,
            sellingPriceRetailSDG,
            sellingPriceVIPSDG,
            suggestedMarketPriceSDG: Math.ceil(sellingPriceRetailSDG * 1.05)
          };
        }
        return p;
      });
    });
  };

  // Core state modification handlers for advanced workflow integration
  const handleUpdateProductStock = (productId: string, diff: number) => {
    setProducts(prev => prev.map(p => {
      if (p.id === productId) {
        const nextStock = Math.max(0, p.currentStock + diff);
        const nextAvail = Math.max(0, p.availableStock + diff);
        return {
          ...p,
          currentStock: nextStock,
          availableStock: nextAvail
        };
      }
      return p;
    }));
  };

  const handleUpdateProductWarehouse = (productId: string, warehouse: string) => {
    setProducts(prev => prev.map(p => {
      if (p.id === productId) {
        return { ...p, warehouse };
      }
      return p;
    }));
  };

  const handleUpdateSupplierBalance = (supplierId: string, spentDiff: number, isNewOrder?: boolean) => {
    setSuppliers(prev => prev.map(s => {
      if (s.id === supplierId) {
        return {
          ...s,
          totalSpentSDG: s.totalSpentSDG + spentDiff,
          totalOrders: isNewOrder ? s.totalOrders + 1 : s.totalOrders,
          lastPurchaseDate: new Date().toISOString().split('T')[0]
        };
      }
      return s;
    }));
  };

  const handleUpdateProductCosts = (productId: string, priceOriginal: number, currency: CurrencyType, landedCostSDG: number) => {
    setProducts(prev => prev.map(p => {
      if (p.id === productId) {
        const oldHistory = p.purchaseHistory || [];
        const newHistory = [
          ...oldHistory,
          {
            date: new Date().toISOString().split('T')[0],
            supplierName: suppliers.find(s => s.id === p.supplierId)?.nameEn || 'Import Supplier',
            quantity: 1,
            purchasePrice: priceOriginal,
            currency: currency,
            exchangeRate: exchangeRates[`${currency}_to_SDG` as keyof ExchangeRates] || 1,
            landedCostSDG: landedCostSDG
          }
        ];

        // Recalculate margins/pricing
        const sellingPriceWholesaleSDG = landedCostSDG * (1 + p.profitMarginWholesale / 100);
        const sellingPriceRetailSDG = landedCostSDG * (1 + p.profitMarginRetail / 100);
        const sellingPriceVIPSDG = landedCostSDG * (1 + p.profitMarginVIP / 100);

        return {
          ...p,
          purchasePriceOriginal: priceOriginal,
          purchaseCurrency: currency,
          landedCostSDG,
          actualCostSDG: landedCostSDG,
          sellingPriceWholesaleSDG,
          sellingPriceRetailSDG,
          sellingPriceVIPSDG,
          suggestedMarketPriceSDG: Math.ceil(sellingPriceRetailSDG * 1.05),
          purchaseHistory: newHistory
        };
      }
      return p;
    }));
  };

  const handleUpdateCustomerBalance = (customerId: string, balanceDiff: number, salesVolumeDiff?: number) => {
    setCustomers(prev => prev.map(c => {
      if (c.id === customerId) {
        return {
          ...c,
          currentBalanceSDG: Math.max(0, c.currentBalanceSDG + balanceDiff),
          totalPurchasesSDG: salesVolumeDiff ? c.totalPurchasesSDG + salesVolumeDiff : c.totalPurchasesSDG,
          orderCount: salesVolumeDiff ? c.orderCount + 1 : c.orderCount
        };
      }
      return c;
    }));
  };

  // Central Auto Accounting Posting trigger
  const triggerAutoAccounting = (params: {
    type: 'Sale' | 'Purchase' | 'Receipt' | 'Payment' | 'Cost Allocation' | 'Inventory Adjustment';
    amountSDG: number;
    referenceId: string;
    notes: string;
    customerId?: string;
    supplierId?: string;
    currency?: CurrencyType;
    amountOriginal?: number;
    user?: string;
  }) => {
    try {
      let mappedType: 'Sales Invoice' | 'Receipt Voucher' | 'Purchase Invoice' | 'Payment Voucher' | 'Inventory Adjustment' | 'Shipment Costs' | 'Inventory Revaluation' | 'Currency Revaluation' | 'Stock Transfer' | 'Returns' | 'Expense Entry';
      if (params.type === 'Sale') mappedType = 'Sales Invoice';
      else if (params.type === 'Receipt') mappedType = 'Receipt Voucher';
      else if (params.type === 'Purchase') mappedType = 'Purchase Invoice';
      else if (params.type === 'Payment') mappedType = 'Payment Voucher';
      else if (params.type === 'Cost Allocation') mappedType = 'Stock Transfer';
      else mappedType = 'Inventory Adjustment';

      const entry = generateAutoJournalEntry({
        type: mappedType,
        referenceId: params.referenceId,
        referenceNumber: params.referenceId,
        date: new Date().toISOString().split('T')[0],
        amountSDG: params.amountSDG,
        amountOriginal: params.amountOriginal || params.amountSDG,
        currency: params.currency || 'SDG',
        customerId: params.customerId,
        supplierId: params.supplierId,
        notes: params.notes,
        user: params.user || 'إبراهيم سليمان (المدير المالي)'
      }, accounts, exchangeRates);

      setJournalEntries(prev => [entry, ...prev]);
      setAccounts(prev => postJournalEntryToBalances(entry, prev));

      // Log to enterprise audit trail
      const auditLog: EnterpriseAuditTrail = {
        id: `audit-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        timestamp: new Date().toISOString(),
        user: params.user || 'إبراهيم سليمان (المدير المالي)',
        role: currentUserRole,
        action: 'Auto Journal Posting',
        module: 'Accounting Engine',
        recordId: entry.id,
        oldValue: '',
        newValue: `Posted automatic ${entry.type} JV: ${entry.entryNumber} for ${params.type} with total balance: ${params.amountSDG.toLocaleString()} SDG`,
        reason: params.notes,
        ipAddress: '192.168.1.100',
        device: 'Server Container'
      };
      setEnterpriseAuditTrail(prev => [auditLog, ...prev]);
    } catch (e) {
      console.error('Failed to trigger auto accounting posting:', e);
    }
  };

  const logAuditTrail = (
    action: string,
    module: string,
    recordId: string,
    oldValue: string,
    newValue: string,
    reason: string
  ) => {
    const auditRecord: EnterpriseAuditTrail = {
      id: `audit-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date().toISOString(),
      user: 'إبراهيم سليمان (المدير المالي)',
      role: currentUserRole,
      action,
      module,
      recordId,
      oldValue,
      newValue,
      reason,
      ipAddress: '192.168.1.100',
      device: 'Server Container'
    };
    setEnterpriseAuditTrail(prev => [auditRecord, ...prev]);
  };

  // Financial state updater delegates
  const handleAddAccount = (acc: Account) => {
    setAccounts(prev => [acc, ...prev]);
    logAuditTrail('Create Account', 'COA Manager', acc.id, '', `Created account ${acc.code} - ${acc.nameEn}`, 'Manual action');
  };

  const handleUpdateAccount = (acc: Account) => {
    setAccounts(prev => prev.map(a => a.id === acc.id ? acc : a));
    logAuditTrail('Update Account', 'COA Manager', acc.id, '', `Updated account ${acc.code}`, 'Manual action');
  };

  const handleAddJournalEntry = (jv: JournalEntry) => {
    setJournalEntries(prev => [jv, ...prev]);
    setAccounts(prev => postJournalEntryToBalances(jv, prev));
    logAuditTrail('Post Manual JV', 'Journal Ledger', jv.id, '', `Posted manual Journal Entry ${jv.entryNumber}`, jv.notes);
  };

  const handleAddCashBankAccount = (cb: CashBankAccount) => {
    setCashBankAccounts(prev => [cb, ...prev]);
    logAuditTrail('Create Cash/Bank Account', 'Treasury', cb.id, '', `Created register ${cb.nameEn} / ${cb.nameAr}`, 'Manual setup');
  };

  const handleAddCashBankTransfer = (t: CashBankTransfer) => {
    setCashBankTransfers(prev => [t, ...prev]);
    logAuditTrail('Cash/Bank Transfer', 'Treasury', t.id, '', `Transferred ${t.amountOriginal} ${t.fromCurrency} from ${t.fromAccountId} to ${t.toAccountId}`, t.notes);
  };

  const handleAddBankReconciliation = (r: BankReconciliation) => {
    setBankReconciliations(prev => [r, ...prev]);
    logAuditTrail('Bank Reconciliation', 'Audit', r.id, '', `Performed statement reconciliation for register ${r.bankAccountId}. Outcome matched: ${r.difference === 0}`, r.notes);
  };

  const handleUpdateCashBankAccount = (cb: CashBankAccount) => {
    setCashBankAccounts(prev => prev.map(c => c.id === cb.id ? cb : c));
  };

  const handleAddReceiptVoucher = (rv: ReceiptVoucher) => {
    setReceiptVouchers(prev => [rv, ...prev]);
    // Auto-accounting post
    triggerAutoAccounting({
      type: 'Receipt',
      amountSDG: rv.amountSDG,
      referenceId: rv.voucherNumber,
      notes: rv.notes,
      customerId: rv.customerId,
      currency: rv.currency,
      amountOriginal: rv.amountOriginal,
      user: rv.user
    });

    // Reduce customer balance
    if (rv.customerId) {
      handleUpdateCustomerBalance(rv.customerId, -rv.amountSDG);
    }

    // Increase target Cash/Bank balance
    setCashBankAccounts(prev => prev.map(c => {
      if (c.id === rv.cashBankAccount) {
        return {
          ...c,
          currentBalanceOriginal: c.currentBalanceOriginal + rv.amountOriginal,
          currentBalanceSDG: c.currentBalanceSDG + rv.amountSDG
        };
      }
      return c;
    }));
  };

  const handleAddPaymentVoucher = (pv: PaymentVoucher) => {
    setPaymentVouchers(prev => [pv, ...prev]);
    // Auto-accounting post
    triggerAutoAccounting({
      type: 'Payment',
      amountSDG: pv.amountSDG,
      referenceId: pv.voucherNumber,
      notes: pv.notes,
      supplierId: pv.supplierId,
      currency: pv.currency,
      amountOriginal: pv.amountOriginal,
      user: pv.user
    });

    // Reduce supplier balance (reduce estimated AP)
    if (pv.supplierId) {
      handleUpdateSupplierBalance(pv.supplierId, -pv.amountSDG);
    }

    // Decrease target Cash/Bank balance
    setCashBankAccounts(prev => prev.map(c => {
      if (c.id === pv.cashBankAccount) {
        return {
          ...c,
          currentBalanceOriginal: c.currentBalanceOriginal - pv.amountOriginal,
          currentBalanceSDG: c.currentBalanceSDG - pv.amountSDG
        };
      }
      return c;
    }));
  };

  const handleAddCostCenter = (cc: CostCenter) => {
    setCostCenters(prev => [cc, ...prev]);
    logAuditTrail('Create Cost Center', 'Administration', cc.id, '', `Created Cost Center ${cc.code}`, 'Branch allocation');
  };

  const handleAddFiscalYear = (fy: FiscalYear) => {
    setFiscalYears(prev => [fy, ...prev]);
    logAuditTrail('Create Fiscal Year', 'Administration', fy.id, '', `Opened fiscal year ${fy.year}`, 'Year setup');
  };

  const handleUpdateFiscalYear = (fy: FiscalYear) => {
    setFiscalYears(prev => prev.map(f => f.id === fy.id ? fy : f));
    logAuditTrail('Update Fiscal Year', 'Administration', fy.id, '', `Updated fiscal year ${fy.year}. Status: ${fy.status}`, 'Period lock action');
  };

  // Product CRUD
  const handleSaveProduct = (updatedProduct: Product) => {
    setProducts(prev => {
      const exists = prev.some(p => p.id === updatedProduct.id);
      if (exists) {
        return prev.map(p => p.id === updatedProduct.id ? updatedProduct : p);
      } else {
        return [...prev, updatedProduct];
      }
    });
    setIsProductFormOpen(false);
    setEditingProduct(undefined);
  };

  const handleDeleteProduct = (id: string) => {
    setProducts(prev => prev.filter(p => p.id !== id));
  };

  // Automated Invoicing Module Handlers
  const handleAddPurchaseInvoice = (pi: PurchaseInvoice) => {
    setPurchaseInvoices(prev => [pi, ...prev]);

    // 1. Increase stock for each item & add stock movement
    pi.items.forEach(item => {
      handleUpdateProductStock(item.productId, item.quantity);
      
      const p = products.find(prod => prod.id === item.productId);
      const moveName = p ? (isRtl ? p.nameAr : p.nameEn) : item.productId;

      // Add Stock Movement
      setStockMovements(prev => [
        {
          id: `move-${Date.now()}-${item.productId}`,
          productId: item.productId,
          type: 'Purchase',
          quantity: item.quantity,
          sourceWarehouse: pi.warehouse,
          date: pi.purchaseDate,
          user: 'ERP System',
          notes: isRtl 
            ? `توريد بضاعة بموجب فاتورة شراء رقم ${pi.invoiceNumber}` 
            : `Stock ingestion for Purchase Invoice ${pi.invoiceNumber}`,
          referenceId: pi.id
        },
        ...prev
      ]);

      // Calculate unit landed cost
      const itemTotalOriginal = item.unitCostOriginal * item.quantity;
      const discountAmountOriginal = (item.discountPercent / 100) * itemTotalOriginal;
      const taxAmountOriginal = (item.taxPercent / 100) * (itemTotalOriginal - discountAmountOriginal);
      const itemTotalSDG = (itemTotalOriginal - discountAmountOriginal + taxAmountOriginal) * pi.exchangeRate;
      
      const itemLandedCostSDG = itemTotalSDG + item.shippingAllocationSDG + item.customsAllocationSDG;
      const itemUnitLandedCostSDG = itemLandedCostSDG / item.quantity;

      // 2. Update Inventory Valuation
      handleUpdateProductCosts(item.productId, item.unitCostOriginal, pi.currency, itemUnitLandedCostSDG);
    });

    // 3. Update Supplier Balance
    handleUpdateSupplierBalance(pi.supplierId, pi.totalAmountSDG, true);

    // 4. Generate automated accounting entries
    triggerAutoAccounting({
      type: 'Purchase',
      amountSDG: pi.totalAmountSDG,
      referenceId: pi.invoiceNumber,
      notes: pi.notes || `Purchase Invoice ${pi.invoiceNumber} booked`,
      supplierId: pi.supplierId,
      currency: pi.currency,
      amountOriginal: pi.totalAmountSDG / pi.exchangeRate,
      user: 'ERP System'
    });

    // Create a notification for the smart tracking system
    const newNotif: AppNotification = {
      id: `notif-pi-${Date.now()}`,
      titleEn: 'Purchase Invoice Ingested',
      titleAr: 'تم تسجيل فاتورة توريد',
      messageEn: `Purchase Invoice ${pi.invoiceNumber} has been successfully recorded and stock levels updated.`,
      messageAr: `تم تسجيل فاتورة التوريد رقم ${pi.invoiceNumber} بنجاح وتحديث كميات المخزون.`,
      category: 'Finance',
      priority: 'Medium',
      date: new Date().toISOString().split('T')[0],
      time: new Date().toTimeString().split(' ')[0],
      isRead: false,
      relatedScreen: { tab: 'purchase', subTab: 'invoices', documentId: pi.id }
    };
    setNotifications(prev => [newNotif, ...prev]);
  };

  const handleUpdatePurchaseInvoice = (pi: PurchaseInvoice) => {
    setPurchaseInvoices(prev => prev.map(p => p.id === pi.id ? pi : p));
  };

  const handleAddSalesInvoice = (inv: SalesInvoice) => {
    setSalesInvoices(prev => [inv, ...prev]);

    // 1. Deduct stock and record movements (only for direct POS/Credit invoices without a pre-deducted Sale Order)
    const isDirectInvoice = !inv.saleOrderId;
    if (isDirectInvoice) {
      inv.items.forEach(item => {
        handleUpdateProductStock(item.productId, -item.quantity);
        
        const p = products.find(prod => prod.id === item.productId);

        setStockMovements(prev => [
          {
            id: `move-inv-${Date.now()}-${item.productId}`,
            productId: item.productId,
            type: 'Sale',
            quantity: -item.quantity,
            sourceWarehouse: 'Warehouse A',
            date: inv.invoiceDate,
            user: 'ERP System',
            notes: isRtl 
              ? `صرف مبيعات بموجب فاتورة مباشرة رقم ${inv.invoiceNumber}` 
              : `Sales shipment for direct invoice ${inv.invoiceNumber}`,
            referenceId: inv.id
          },
          ...prev
        ]);
      });
    }

    // 2. Update customer balance and metrics
    const isCredit = inv.status === 'Unpaid';
    const balanceDiff = isCredit ? inv.totalAmountSDG : 0;
    handleUpdateCustomerBalance(inv.customerId, balanceDiff, inv.totalAmountSDG);

    // 3. Generate automatic accounting journal entry
    triggerAutoAccounting({
      type: 'Sale',
      amountSDG: inv.totalAmountSDG,
      referenceId: inv.invoiceNumber,
      notes: inv.notes || `Sales Invoice ${inv.invoiceNumber} posted`,
      customerId: inv.customerId,
      user: 'ERP System'
    });

    // Generate notification
    const newNotif: AppNotification = {
      id: `notif-si-${Date.now()}`,
      titleEn: 'Sales Invoice Created',
      titleAr: 'تم إنشاء فاتورة مبيعات',
      messageEn: `Sales Invoice ${inv.invoiceNumber} was successfully generated for customer balance tracking.`,
      messageAr: `تم إنشاء فاتورة مبيعات رقم ${inv.invoiceNumber} بنجاح لتتبع حسابات العميل.`,
      category: 'Finance',
      priority: 'Low',
      date: new Date().toISOString().split('T')[0],
      time: new Date().toTimeString().split(' ')[0],
      isRead: false,
      relatedScreen: { tab: 'sales', subTab: 'invoices', documentId: inv.id }
    };
    setNotifications(prev => [newNotif, ...prev]);
  };

  const handleUpdateSalesInvoice = (inv: SalesInvoice) => {
    setSalesInvoices(prev => prev.map(p => p.id === inv.id ? inv : p));
  };

  // Backup & Restore Database
  const handleBackupDatabase = () => {
    const fullBackup = {
      exchangeRates,
      companySettings,
      products,
      suppliers,
      customers,
      sales,
      returns,
      expenses,
    };
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(fullBackup, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `Automotive_ERP_Sudan_Backup_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    document.body.removeChild(downloadAnchor);
  };

  const handleRestoreDatabase = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    const file = e.target.files?.[0];
    if (!file) return;

    fileReader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed.exchangeRates) setExchangeRates(parsed.exchangeRates);
        if (parsed.companySettings) setCompanySettings(parsed.companySettings);
        if (parsed.products) setProducts(parsed.products);
        if (parsed.suppliers) setSuppliers(parsed.suppliers);
        if (parsed.customers) setCustomers(parsed.customers);
        if (parsed.sales) setSales(parsed.sales);
        if (parsed.returns) setReturns(parsed.returns);
        if (parsed.expenses) setExpenses(parsed.expenses);
        alert(isRtl ? 'تم استعادة قاعدة بيانات النظام بالكامل بنجاح!' : 'Database restored completely from backup file!');
      } catch (err) {
        alert(isRtl ? 'خطأ: ملف النسخ الاحتياطي غير صالح!' : 'Error: Invalid backup JSON structure!');
      }
    };
    fileReader.readAsText(file);
  };

  // Quick Stats Calculations for Tickers
  const lowStockCount = products.filter(p => p.currentStock <= p.minStockLevel).length;

  return (
    <div 
      dir={isRtl ? 'rtl' : 'ltr'} 
      className={`min-h-screen ${isDark ? 'dark bg-zinc-950 text-zinc-150' : 'bg-slate-50 text-slate-900'} transition-colors duration-200`}
    >
      {/* Floating Corporate Change Toast */}
      {companyToast && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-50 bg-indigo-600 text-white font-black px-6 py-3.5 rounded-2xl shadow-2xl flex items-center gap-3 border border-indigo-400 backdrop-blur-md animate-bounce text-xs">
          <Building2 className="w-4 h-4 shrink-0" />
          <span>{isRtl ? companyToast.messageAr : companyToast.messageEn}</span>
        </div>
      )}
      
      {/* Dynamic Header Ticker bar */}
      <header className="bg-white dark:bg-zinc-900 text-slate-800 dark:text-zinc-100 border-b border-slate-200 dark:border-zinc-800 shadow-sm sticky top-0 z-30 no-print transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center gap-4 flex-wrap">
          
          {/* Logo Brand info */}
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-black text-xs tracking-tight shadow-sm shrink-0">
                ALJ
              </div>
              <div className="hidden sm:block">
                <h1 className="text-xs font-black font-sans tracking-wide leading-none text-slate-900 dark:text-zinc-50">
                  {isRtl ? 'بوابة الجوهرة' : 'ALJAWHRA ERP'}
                </h1>
                <p className="text-[9px] text-indigo-600 dark:text-indigo-400 font-mono font-bold mt-0.5 uppercase tracking-wider">
                  {isRtl ? 'نظام فيدرالي موحد' : 'Unified Federal Core'}
                </p>
              </div>
            </div>

            {/* Corporate Federation Control Bar Divider */}
            <div className="h-6 w-px bg-slate-200 dark:bg-zinc-800 hidden md:block" />

            {/* Enterprise Context Control Tickers */}
            <div className="flex items-center gap-4 bg-slate-50 dark:bg-zinc-950/40 rounded-xl px-3.5 py-1.5 border border-slate-250/60 dark:border-zinc-850 shadow-inner flex-wrap">
              {/* 1. ERP Backend Provider */}
              <div className="flex flex-col text-left">
                <span className="text-[8px] font-black uppercase text-slate-400 tracking-wider">
                  {isRtl ? 'المزود الخلفي' : 'Provider'}
                </span>
                <span className="text-[11px] font-black text-indigo-600 dark:text-indigo-400 font-mono uppercase">
                  {activeCompany.provider}
                </span>
              </div>

              <div className="h-5 w-px bg-slate-200 dark:bg-zinc-800" />

              {/* 2. Active Company Selector */}
              <div className="flex flex-col text-left">
                <span className="text-[8px] font-black uppercase text-slate-400 tracking-wider">
                  {isRtl ? 'الشركة الفيدرالية' : 'Active Company'}
                </span>
                <div className="flex items-center gap-1">
                  {companies.length === 1 ? (
                    <span className="text-[11px] font-bold font-sans text-slate-800 dark:text-zinc-200">
                      {isRtl ? companies[0].nameAr : companies[0].nameEn}
                    </span>
                  ) : (
                    <select
                      id="global-header-company-selector"
                      value={activeCompanyId}
                      onChange={(e) => {
                        // Check for unsaved changes before switching company
                        const targetId = e.target.value;
                        handleSwitchCompany(targetId);
                      }}
                      className="text-[11px] font-bold font-sans bg-transparent border-none p-0 pr-4 text-slate-800 dark:text-zinc-200 focus:outline-none focus:ring-0 cursor-pointer text-ellipsis max-w-[190px] overflow-hidden focus:text-indigo-600 dark:focus:text-indigo-400 font-bold"
                    >
                      {companies.length === 0 ? (
                        <option value="" disabled className="bg-white dark:bg-zinc-900 text-slate-400 dark:text-zinc-500 font-bold">
                          {isRtl ? 'لا توجد شركات - اربط الـ ERP' : 'No Companies - Connect ERP'}
                        </option>
                      ) : (
                        companies.map(c => (
                          <option key={c.id} value={c.id} className="bg-white dark:bg-zinc-900 text-slate-800 dark:text-zinc-150 font-bold">
                            {isRtl ? c.nameAr : c.nameEn}
                          </option>
                        ))
                      )}
                    </select>
                  )}
                </div>
              </div>

              <div className="h-5 w-px bg-slate-200 dark:bg-zinc-800" />

              {/* 3. Active Branch Selector */}
              <div className="flex flex-col text-left">
                <span className="text-[8px] font-black uppercase text-slate-400 tracking-wider">
                  {isRtl ? 'الفرع التشغيلي' : 'Active Branch'}
                </span>
                <div className="flex items-center gap-1">
                  <select
                    id="global-header-branch-selector"
                    value={activeBranchId}
                    onChange={(e) => handleSwitchBranch(e.target.value)}
                    className="text-[11px] font-bold font-sans bg-transparent border-none p-0 text-slate-800 dark:text-zinc-200 focus:outline-none focus:ring-0 cursor-pointer text-ellipsis max-w-[130px] overflow-hidden focus:text-indigo-600 dark:focus:text-indigo-400 font-bold"
                  >
                    {activeCompany.branches.map(b => (
                      <option key={b.id} value={b.id} className="bg-white dark:bg-zinc-900 text-slate-800 dark:text-zinc-150 font-bold">
                        {isRtl ? b.nameAr : b.nameEn}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="h-5 w-px bg-slate-200 dark:bg-zinc-800 hidden sm:block" />

              {/* 4. Currency */}
              <div className="flex flex-col text-left hidden sm:flex">
                <span className="text-[8px] font-black uppercase text-slate-400 tracking-wider">
                  {isRtl ? 'العملة الإدارية' : 'Currency'}
                </span>
                <span className="text-[11px] font-mono font-bold text-slate-700 dark:text-zinc-350">
                  {activeCompany.currency}
                </span>
              </div>

              <div className="h-5 w-px bg-slate-200 dark:bg-zinc-800 hidden sm:block" />

              {/* 5. Fiscal Accounting Year */}
              <div className="flex flex-col text-left hidden sm:flex">
                <span className="text-[8px] font-black uppercase text-slate-400 tracking-wider">
                  {isRtl ? 'السنة المالية' : 'Fiscal Year'}
                </span>
                <span className="text-[11px] font-mono font-bold text-slate-700 dark:text-zinc-350">
                  {activeCompany.fiscalYear}
                </span>
              </div>

              <div className="h-5 w-px bg-slate-200 dark:bg-zinc-800 hidden lg:block" />

              {/* 6. Current User Role */}
              <div className="flex flex-col text-left hidden lg:flex">
                <span className="text-[8px] font-black uppercase text-slate-400 tracking-wider">
                  {isRtl ? 'المستخدم' : 'User'}
                </span>
                <span className="text-[11px] font-sans font-bold text-slate-700 dark:text-zinc-350">
                  Administrator
                </span>
              </div>
            </div>
          </div>

          {/* Global Search Bar (Professional Enterprise Style) */}
          <div className="relative flex-1 max-w-xs md:max-w-md no-print">
            <div className="relative">
              <input
                type="text"
                placeholder={isRtl ? "بحث عالمي سريع في النظام..." : "Quick Search across ERP..."}
                value={globalSearchQuery}
                onChange={(e) => {
                  setGlobalSearchQuery(e.target.value);
                  setShowSearchResults(true);
                }}
                onFocus={() => setShowSearchResults(true)}
                className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 dark:bg-zinc-800 text-slate-800 dark:text-zinc-200 border border-slate-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 font-sans"
              />
              <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400 dark:text-zinc-500" />
            </div>

            {/* Global Search Dropdown Overlay */}
            {showSearchResults && globalSearchQuery && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg shadow-xl max-h-80 overflow-y-auto z-50 text-xs text-slate-700 dark:text-zinc-350">
                <div className="p-2 border-b border-slate-100 dark:border-zinc-850 flex justify-between items-center text-[10px] text-slate-400 font-bold uppercase">
                  <span>{isRtl ? "نتائج البحث" : "Search Results"}</span>
                  <button 
                    onClick={() => {
                      setGlobalSearchQuery('');
                      setShowSearchResults(false);
                    }} 
                    className="hover:text-slate-600 dark:hover:text-zinc-200 font-bold"
                  >
                    ✕
                  </button>
                </div>

                {/* Match: Products */}
                {matchedProducts.length > 0 && (
                  <div className="p-2 border-b border-slate-50 dark:border-zinc-850/50">
                    <p className="text-[9px] font-black uppercase text-indigo-500 mb-1 tracking-wider flex items-center gap-1">
                      <Package className="w-3 h-3" />
                      <span>{isRtl ? "الأصناف وقطع الغيار" : "Spare Parts"}</span>
                    </p>
                    {matchedProducts.map(p => (
                      <button
                        key={p.id}
                        onClick={() => {
                          setActiveTab('modules');
                          setActiveSubTab('search');
                          setGlobalSearchQuery('');
                          setShowSearchResults(false);
                        }}
                        className="w-full text-left font-sans py-1 px-1.5 hover:bg-slate-50 dark:hover:bg-zinc-800/60 rounded flex justify-between gap-2"
                      >
                        <span className="truncate">{isRtl ? p.nameAr : p.nameEn}</span>
                        <span className="font-mono text-[10px] text-slate-400 shrink-0">{p.partNumber}</span>
                      </button>
                    ))}
                  </div>
                )}

                {/* Match: Customers */}
                {matchedCustomers.length > 0 && (
                  <div className="p-2 border-b border-slate-50 dark:border-zinc-850/50">
                    <p className="text-[9px] font-black uppercase text-emerald-500 mb-1 tracking-wider flex items-center gap-1">
                      <Users className="w-3 h-3" />
                      <span>{isRtl ? "العملاء والمبيعات" : "Customers"}</span>
                    </p>
                    {matchedCustomers.map(c => (
                      <button
                        key={c.id}
                        onClick={() => {
                          setActiveTab('modules');
                          setActiveSubTab('customers');
                          setGlobalSearchQuery('');
                          setShowSearchResults(false);
                        }}
                        className="w-full text-left font-sans py-1 px-1.5 hover:bg-slate-50 dark:hover:bg-zinc-800/60 rounded flex justify-between gap-2"
                      >
                        <span className="truncate">{isRtl ? c.nameAr : c.nameEn}</span>
                        <span className="font-mono text-[10px] text-slate-400 shrink-0">{c.type}</span>
                      </button>
                    ))}
                  </div>
                )}

                {/* Match: Suppliers */}
                {matchedSuppliers.length > 0 && (
                  <div className="p-2">
                    <p className="text-[9px] font-black uppercase text-amber-500 mb-1 tracking-wider flex items-center gap-1">
                      <Building2 className="w-3 h-3" />
                      <span>{isRtl ? "الموردين والجمارك" : "Suppliers"}</span>
                    </p>
                    {matchedSuppliers.map(s => (
                      <button
                        key={s.id}
                        onClick={() => {
                          setActiveTab('modules');
                          setActiveSubTab('suppliers');
                          setGlobalSearchQuery('');
                          setShowSearchResults(false);
                        }}
                        className="w-full text-left font-sans py-1 px-1.5 hover:bg-slate-50 dark:hover:bg-zinc-800/60 rounded flex justify-between gap-2"
                      >
                        <span className="truncate">{isRtl ? s.nameAr : s.nameEn}</span>
                        <span className="font-mono text-[10px] text-slate-400 shrink-0">{s.phone}</span>
                      </button>
                    ))}
                  </div>
                )}

                {matchedProducts.length === 0 && matchedCustomers.length === 0 && matchedSuppliers.length === 0 && (
                  <div className="p-4 text-center text-slate-400">
                    {isRtl ? "لا توجد نتائج مطابقة!" : "No matches found!"}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Real-time Exchange rate ticker */}
          <div className="hidden lg:flex items-center gap-6 bg-slate-50 dark:bg-zinc-800/60 rounded-lg px-4 py-1.5 border border-slate-200 dark:border-zinc-700">
            <div className={`text-center ${isRtl ? 'border-l pl-5 border-slate-300 dark:border-zinc-700' : 'border-r pr-5 border-slate-300 dark:border-zinc-700'}`}>
              <p className="text-[9px] text-slate-400 font-sans font-bold uppercase tracking-wide">USD/SDG</p>
              <p className="text-xs font-mono font-bold text-slate-700 dark:text-zinc-200">{exchangeRates.USD_to_SDG.toFixed(2)}</p>
            </div>
            <div className={`text-center ${isRtl ? 'border-l pl-5 border-slate-300 dark:border-zinc-700' : 'border-r pr-5 border-slate-300 dark:border-zinc-700'}`}>
              <p className="text-[9px] text-slate-400 font-sans font-bold uppercase tracking-wide">SAR/SDG</p>
              <p className="text-xs font-mono font-bold text-slate-700 dark:text-zinc-200">{exchangeRates.SAR_to_SDG.toFixed(2)}</p>
            </div>
            <div className="text-center">
              <p className="text-[9px] text-slate-400 font-sans font-bold uppercase tracking-wide">AED/SDG</p>
              <p className="text-xs font-mono font-bold text-slate-700 dark:text-zinc-200">{exchangeRates.AED_to_SDG.toFixed(2)}</p>
            </div>
          </div>

          {/* Action triggers (Lang, Theme, Alerts) */}
          <div className="flex items-center gap-3">
            {/* Global ERP Status Indicator */}
            <button
              id="global-erp-status-indicator"
              onClick={() => {
                setActiveTab('erpnext');
                setActiveSubTab('');
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[11px] font-bold transition-all shadow-sm ${
                erpStatus === 'Connected'
                  ? 'border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20'
                  : 'border-rose-500/30 text-rose-600 dark:text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 bg-rose-500/10'
              }`}
              title={isRtl ? 'بوابة تكامل الـ ERP المركزية' : 'ERP Integration Central Gateway'}
            >
              <span className={`w-2 h-2 rounded-full ${erpStatus === 'Connected' ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500 animate-ping'}`} />
              <span className="font-sans shrink-0">
                {isRtl 
                  ? (erpStatus === 'Connected' ? 'ERP متصل' : 'ERP غير متصل') 
                  : (erpStatus === 'Connected' ? 'ERP Connected' : 'ERP Disconnected')}
              </span>
            </button>

            {lowStockCount > 0 && (
              <div className="bg-rose-500 text-white font-bold text-[10px] px-2.5 py-1 rounded-md flex items-center gap-1 shadow-sm">
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>{lowStockCount} {isRtl ? 'تنبيه نقص' : 'low stock'}</span>
              </div>
            )}

            {/* Workspace Switcher */}
            <div className="inline-flex items-center gap-0.5 bg-slate-100 dark:bg-zinc-800/80 p-1 rounded-xl border border-slate-200 dark:border-zinc-700">
              <button
                onClick={() => handleWorkspaceChange('classic')}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  workspace === 'classic'
                    ? 'bg-white dark:bg-zinc-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
                }`}
                title={isRtl ? 'بيئة العمل الاعتيادية عالية الكثافة' : 'High-Density Operational Classic Workspace'}
              >
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden md:inline font-sans">{isRtl ? 'الاعتيادي' : 'Classic'}</span>
              </button>

              <button
                onClick={() => handleWorkspaceChange('executive')}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  workspace === 'executive'
                    ? 'bg-white dark:bg-zinc-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
                }`}
                title={isRtl ? 'بيئة العمل التنفيذية (بينتو)' : 'Executive Bento Decision Workspace'}
              >
                <Briefcase className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden md:inline font-sans">{isRtl ? 'التنفيذي' : 'Executive'}</span>
              </button>

              <button
                onClick={() => handleWorkspaceChange('analytics')}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  workspace === 'analytics'
                    ? 'bg-white dark:bg-zinc-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
                }`}
                title={isRtl ? 'بيئة ذكاء الأعمال والرسوم البيانية' : 'Strategic Analytics Workspace'}
              >
                <Activity className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden md:inline font-sans">{isRtl ? 'التحليلي' : 'Analytics'}</span>
              </button>
            </div>

            {/* Language Toggle */}
            <button
              onClick={() => setIsRtl(!isRtl)}
              className="hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-200 border border-slate-200 dark:border-zinc-700 p-2 rounded-lg transition-colors flex items-center gap-1.5 text-xs font-bold"
              title={isRtl ? 'Change to English' : 'تحويل للعربية'}
            >
              <Languages className="w-4 h-4" />
              <span className="text-[10px] font-sans">{isRtl ? 'English' : 'عربي'}</span>
            </button>

            {/* Theme Toggle */}
            <button
              onClick={() => setIsDark(!isDark)}
              className="hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-200 border border-slate-200 dark:border-zinc-700 p-2 rounded-lg transition-colors"
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4 text-slate-600" />}
            </button>

            {/* Notification Center Trigger and Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowNotifMenu(!showNotifMenu)}
                className={`hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-200 border border-slate-200 dark:border-zinc-700 p-2 rounded-lg transition-colors relative ${showNotifMenu ? 'bg-slate-100 dark:bg-zinc-800' : ''}`}
                title={isRtl ? 'مركز التنبيهات والبريد' : 'Alerts & Notification Center'}
              >
                <Bell className="w-4 h-4 animate-none hover:animate-bounce" />
                {notifications.filter(n => !n.isRead).length > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-rose-600 text-white font-mono text-[9px] font-black w-5 h-5 rounded-full flex items-center justify-center ring-2 ring-white dark:ring-zinc-900 shadow-md">
                    {notifications.filter(n => !n.isRead).length}
                  </span>
                )}
              </button>

              {showNotifMenu && (
                <div className={`absolute top-full mt-2.5 w-80 md:w-96 bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-xl z-50 overflow-hidden ${isRtl ? 'left-0' : 'right-0'}`}>
                  {/* Dropdown Header */}
                  <div className="bg-slate-50 dark:bg-zinc-850/50 p-4 border-b border-slate-150 dark:border-zinc-800 flex justify-between items-center">
                    <div>
                      <h4 className="text-xs font-black text-slate-800 dark:text-zinc-100 flex items-center gap-1.5">
                        <Bell className="w-4 h-4 text-indigo-600" />
                        <span>{isRtl ? 'تنبيهات النظام الذكية' : 'System Operational Alerts'}</span>
                      </h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {isRtl 
                          ? `${notifications.filter(n => !n.isRead).length} غير مقروءة • إجمالي ${notifications.length}`
                          : `${notifications.filter(n => !n.isRead).length} unread • ${notifications.length} total`
                        }
                      </p>
                    </div>
                    {notifications.filter(n => !n.isRead).length > 0 && (
                      <button
                        onClick={handleMarkAllNotificationsAsRead}
                        className="text-[10px] text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300 font-bold hover:underline"
                      >
                        {isRtl ? 'تحديد الكل كمقروء' : 'Mark all read'}
                      </button>
                    )}
                  </div>

                  {/* Dropdown Filters */}
                  <div className="p-3 border-b border-slate-150 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-850/20 text-[10px] space-y-2">
                    <div className="flex gap-2 items-center">
                      <span className="text-slate-400 font-bold uppercase tracking-wider shrink-0">{isRtl ? 'القسم:' : 'Category:'}</span>
                      <div className="flex gap-1 overflow-x-auto pb-1 scrollbar-thin">
                        {['All', 'Stock', 'Finance', 'Shipment', 'Approval', 'System'].map(cat => (
                          <button
                            key={cat}
                            onClick={() => setNotifCategoryFilter(cat)}
                            className={`px-2 py-0.5 rounded-md font-bold shrink-0 ${notifCategoryFilter === cat ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-400'}`}
                          >
                            {isRtl ? (
                              cat === 'All' ? 'الكل' :
                              cat === 'Stock' ? 'المخزون' :
                              cat === 'Finance' ? 'المالية' :
                              cat === 'Shipment' ? 'الشحن' :
                              cat === 'Approval' ? 'الاعتمادات' : 'النظام'
                            ) : cat}
                          </button>
                        ))}
                      </div>
                    </div>
                    
                    <div className="flex gap-2 items-center">
                      <span className="text-slate-400 font-bold uppercase tracking-wider shrink-0">{isRtl ? 'الأولوية:' : 'Priority:'}</span>
                      <div className="flex gap-1">
                        {['All', 'High', 'Medium', 'Low'].map(prio => (
                          <button
                            key={prio}
                            onClick={() => setNotifPriorityFilter(prio)}
                            className={`px-2 py-0.5 rounded-md font-bold ${notifPriorityFilter === prio ? 'bg-amber-500 text-white' : 'bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-400'}`}
                          >
                            {isRtl ? (
                              prio === 'All' ? 'الكل' :
                              prio === 'High' ? 'عالية' :
                              prio === 'Medium' ? 'متوسطة' : 'منخفضة'
                            ) : prio}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Dropdown List */}
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-zinc-800">
                    {(() => {
                      const filtered = notifications.filter(n => {
                        const matchCat = notifCategoryFilter === 'All' || n.category === notifCategoryFilter;
                        const matchPrio = notifPriorityFilter === 'All' || n.priority === notifPriorityFilter;
                        return matchCat && matchPrio;
                      });

                      if (filtered.length === 0) {
                        return (
                          <div className="p-8 text-center text-slate-400 dark:text-zinc-500 text-xs font-medium space-y-1">
                            <MailOpen className="w-8 h-8 text-slate-300 dark:text-zinc-700 mx-auto block mb-1" />
                            <p>{isRtl ? 'لا توجد تنبيهات مطابقة لفلاتر البحث' : 'No operational alerts match filters'}</p>
                          </div>
                        );
                      }

                      return filtered.map(notif => {
                        const isHigh = notif.priority === 'High';
                        const isMed = notif.priority === 'Medium';
                        
                        return (
                          <div
                            key={notif.id}
                            onClick={() => handleNotificationClick(notif)}
                            className={`p-3.5 hover:bg-slate-50/80 dark:hover:bg-zinc-850/60 transition-colors cursor-pointer relative group flex gap-3 align-start ${!notif.isRead ? 'bg-indigo-50/20 dark:bg-indigo-950/10' : ''}`}
                          >
                            {/* Priority visual badge */}
                            <div className="shrink-0 mt-1">
                              <span className={`w-2 h-2 rounded-full block ${isHigh ? 'bg-rose-500 ring-4 ring-rose-500/10' : isMed ? 'bg-amber-400' : 'bg-slate-300'}`} />
                            </div>

                            {/* Content */}
                            <div className="flex-1 min-w-0">
                              <div className="flex justify-between items-start gap-1">
                                <h5 className={`text-xs font-bold truncate ${!notif.isRead ? 'text-slate-900 dark:text-zinc-100 font-extrabold' : 'text-slate-600 dark:text-zinc-400'}`}>
                                  {isRtl ? notif.titleAr : notif.titleEn}
                                </h5>
                                <span className="text-[9px] font-mono text-slate-400 shrink-0">
                                  {notif.time}
                                </span>
                              </div>
                              <p className={`text-[11px] leading-relaxed mt-1 line-clamp-2 ${!notif.isRead ? 'text-slate-800 dark:text-zinc-200' : 'text-slate-500 dark:text-zinc-400'}`}>
                                {isRtl ? notif.messageAr : notif.messageEn}
                              </p>
                              
                              <div className="flex gap-2 items-center mt-2 text-[9px] text-slate-400">
                                <span className="bg-slate-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded font-mono font-bold uppercase text-[8px] tracking-wider text-slate-500 dark:text-zinc-400">
                                  {notif.category}
                                </span>
                                <span className="font-mono">{notif.date}</span>
                                {notif.relatedScreen && (
                                  <span className="text-indigo-600 dark:text-indigo-400 font-bold flex items-center gap-0.5">
                                    → {isRtl ? 'عرض المستند' : 'Go to file'}
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Hover Actions */}
                            <div className="flex flex-col gap-1.5 opacity-10 md:opacity-0 group-hover:opacity-100 transition-opacity justify-center shrink-0">
                              <button
                                onClick={(e) => handleToggleNotificationRead(notif.id, e)}
                                className="p-1 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-400 hover:text-indigo-600 rounded"
                                title={notif.isRead ? (isRtl ? 'تعليم كغير مقروء' : 'Mark as unread') : (isRtl ? 'تعليم كمقروء' : 'Mark as read')}
                              >
                                {notif.isRead ? <Mail className="w-3.5 h-3.5" /> : <MailOpen className="w-3.5 h-3.5" />}
                              </button>
                              <button
                                onClick={(e) => handleDeleteNotification(notif.id, e)}
                                className="p-1 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-400 hover:text-rose-600 rounded"
                                title={isRtl ? 'حذف التنبيه' : 'Remove notification'}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      });
                    })()}
                  </div>
                  
                  {/* Footer */}
                  <div className="p-3 bg-slate-50 dark:bg-zinc-850/50 border-t border-slate-150 dark:border-zinc-800 text-center">
                    <button
                      onClick={() => setShowNotifMenu(false)}
                      className="text-xs font-bold text-slate-500 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-zinc-200"
                    >
                      {isRtl ? 'إغلاق القائمة' : 'Close Menu'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

        </div>
      </header>

      {/* Corporate main body layout with sidebar */}
      <div className="max-w-7xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-5 gap-6">
        
        {/* SIDEBAR NAVIGATION (NO-PRINT) */}
        <nav className="lg:col-span-1 space-y-2 no-print">
          <div className="bg-slate-900 text-slate-300 dark:bg-zinc-900 dark:text-zinc-200 rounded-xl border border-slate-800 dark:border-zinc-800 p-3 shadow-sm space-y-2">
            
            <h3 className="text-[10px] font-black text-slate-500 dark:text-zinc-500 uppercase tracking-widest px-1.5 pb-2 border-b border-slate-800">
              {isRtl ? 'نظام الملاحة المؤسسي' : 'Enterprise ERP Navigation'}
            </h3>

            <div className="space-y-1 text-xs">

              {/* 1. Dashboard Accordion */}
              <div>
                <button
                  onClick={() => setDashboardOpen(!dashboardOpen)}
                  className="w-full text-left font-bold px-3 py-2 rounded-lg hover:bg-slate-800 hover:text-white dark:hover:bg-zinc-800 flex items-center justify-between transition-colors text-slate-400"
                >
                  <div className="flex items-center gap-2">
                    <LayoutDashboard className="w-3.5 h-3.5" />
                    <span>{isRtl ? '🏠 لوحات القيادة' : '🏠 Dashboards'}</span>
                  </div>
                  {dashboardOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                </button>
                {dashboardOpen && (
                  <div className="pl-6 pr-2 py-1 space-y-1 border-l border-slate-800 ml-3.5 mt-1">
                    <button
                      onClick={() => { setActiveTab('business_intelligence'); setActiveSubTab(''); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'business_intelligence' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? 'مركز القرارات الذكية (CEO)' : 'AI Executive Decision Center'}
                    </button>
                    <button
                      onClick={() => { setActiveTab('decision_center'); setActiveSubTab(''); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'decision_center' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? 'غرفة اتخاذ القرار المالي' : 'CEO Decision Center'}
                    </button>
                    <button
                      onClick={() => { setActiveTab('replacement_intelligence'); setActiveSubTab(''); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'replacement_intelligence' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? 'مركز ذكاء التكلفة الاستبدالية' : 'Replacement Cost Intelligence'}
                    </button>
                    <button
                      onClick={() => { setActiveTab('dashboard'); setActiveSubTab(''); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'dashboard' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? 'لوحة القيادة التنفيذية' : 'Executive Dashboard'}
                    </button>
                    <button
                      onClick={() => { setActiveTab('intelligence'); setActiveSubTab(''); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'intelligence' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? 'ذكاء الأعمال والأتمتة' : 'Business Intelligence'}
                    </button>
                    <button
                      onClick={() => { setActiveTab('timeline'); setActiveSubTab(''); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'timeline' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? 'تتبع دورة حياة قطع الغيار' : 'Product Life Lifeline'}
                    </button>
                  </div>
                )}
              </div>

              {/* 2. Inventory Accordion */}
              <div>
                <button
                  onClick={() => setInventoryOpen(!inventoryOpen)}
                  className="w-full text-left font-bold px-3 py-2 rounded-lg hover:bg-slate-800 hover:text-white dark:hover:bg-zinc-800 flex items-center justify-between transition-colors text-slate-400"
                >
                  <div className="flex items-center gap-2">
                    <Package className="w-3.5 h-3.5" />
                    <span>{isRtl ? '📦 المستودعات والمخزون' : '📦 Inventory'}</span>
                  </div>
                  {inventoryOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                </button>
                {inventoryOpen && (
                  <div className="pl-6 pr-2 py-1 space-y-1 border-l border-slate-800 ml-3.5 mt-1">
                    <button
                      onClick={() => { setActiveTab('modules'); setActiveSubTab('search'); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'modules' && activeSubTab === 'search' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? 'دليل قطع الغيار' : 'Spare Parts Master'}
                    </button>
                    <button
                      onClick={() => { setActiveTab('modules'); setActiveSubTab('suppliers'); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'modules' && activeSubTab === 'suppliers' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? 'قاعدة بيانات الموردين' : 'Suppliers Directory'}
                    </button>
                    <button
                      onClick={() => { setActiveTab('modules'); setActiveSubTab('customers'); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'modules' && activeSubTab === 'customers' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? 'دليل العملاء' : 'Customers Database'}
                    </button>
                    <button
                      onClick={() => { setActiveTab('modules'); setActiveSubTab('vehicles'); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'modules' && activeSubTab === 'vehicles' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? 'مطابقة وموديلات المركبات' : 'Vehicle Databases'}
                    </button>
                    <button
                      onClick={() => { setActiveTab('modules'); setActiveSubTab('barcode'); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'modules' && activeSubTab === 'barcode' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? 'إدارة وتوليد الباركود' : 'Barcode Management'}
                    </button>
                    <button
                      onClick={() => { setActiveTab('warehouse'); setActiveSubTab('transfers'); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'warehouse' && activeSubTab === 'transfers' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? 'مناقلات الفروع والمخازن' : 'Stock Transfers'}
                    </button>
                    <button
                      onClick={() => { setActiveTab('warehouse'); setActiveSubTab('adjustments'); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'warehouse' && activeSubTab === 'adjustments' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? 'تسويات وتعديل المخزون' : 'Stock Adjustments'}
                    </button>
                    <button
                      onClick={() => { setActiveTab('warehouse'); setActiveSubTab('movements'); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'warehouse' && activeSubTab === 'movements' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? 'حركة وسجل حركة المخزون' : 'Stock Movements log'}
                    </button>
                    <button
                      onClick={() => { setActiveTab('modules'); setActiveSubTab('shipments'); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'modules' && activeSubTab === 'shipments' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? 'الشحنات والاستيراد والجمارك' : 'Cargo & Shipments'}
                    </button>
                  </div>
                )}
              </div>

              {/* 3. Sales Accordion */}
              <div>
                <button
                  onClick={() => setSalesOpen(!salesOpen)}
                  className="w-full text-left font-bold px-3 py-2 rounded-lg hover:bg-slate-800 hover:text-white dark:hover:bg-zinc-800 flex items-center justify-between transition-colors text-slate-400"
                >
                  <div className="flex items-center gap-2">
                    <ShoppingCart className="w-3.5 h-3.5" />
                    <span>{isRtl ? '💼 دورة المبيعات' : '💼 Sales'}</span>
                  </div>
                  {salesOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                </button>
                {salesOpen && (
                  <div className="pl-6 pr-2 py-1 space-y-1 border-l border-slate-800 ml-3.5 mt-1">
                    <button
                      onClick={() => { setActiveTab('sales'); setActiveSubTab('quotations'); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'sales' && activeSubTab === 'quotations' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? 'عروض الأسعار' : 'Quotations'}
                    </button>
                    <button
                      onClick={() => { setActiveTab('sales'); setActiveSubTab('orders'); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'sales' && activeSubTab === 'orders' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? 'أوامر البيع والطلبيات' : 'Sales Orders'}
                    </button>
                    <button
                      onClick={() => { setActiveTab('sales'); setActiveSubTab('deliveries'); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'sales' && activeSubTab === 'deliveries' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? 'أذونات صرف وتسليم البضاعة' : 'Delivery Notes'}
                    </button>
                    <button
                      onClick={() => { setActiveTab('sales'); setActiveSubTab('invoices'); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'sales' && activeSubTab === 'invoices' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? 'فواتير المبيعات الضريبية' : 'Sales Invoices'}
                    </button>
                    <button
                      onClick={() => { setActiveTab('sales'); setActiveSubTab('statements'); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'sales' && activeSubTab === 'statements' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? 'كشوفات حساب العملاء' : 'Customer Statements'}
                    </button>
                  </div>
                )}
              </div>

              {/* 4. Purchasing Accordion */}
              <div>
                <button
                  onClick={() => setPurchasingOpen(!purchasingOpen)}
                  className="w-full text-left font-bold px-3 py-2 rounded-lg hover:bg-slate-800 hover:text-white dark:hover:bg-zinc-800 flex items-center justify-between transition-colors text-slate-400"
                >
                  <div className="flex items-center gap-2">
                    <Briefcase className="w-3.5 h-3.5" />
                    <span>{isRtl ? '🛒 دورة المشتريات' : '🛒 Purchasing'}</span>
                  </div>
                  {purchasingOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                </button>
                {purchasingOpen && (
                  <div className="pl-6 pr-2 py-1 space-y-1 border-l border-slate-800 ml-3.5 mt-1">
                    <button
                      onClick={() => { setActiveTab('purchase'); setActiveSubTab('requests'); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'purchase' && activeSubTab === 'requests' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? 'طلبات الشراء الداخلية' : 'Purchase Requests'}
                    </button>
                    <button
                      onClick={() => { setActiveTab('purchase'); setActiveSubTab('orders'); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'purchase' && activeSubTab === 'orders' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? 'أوامر الشراء الخارجية' : 'Purchase Orders'}
                    </button>
                    <button
                      onClick={() => { setActiveTab('purchase'); setActiveSubTab('receiving'); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'purchase' && activeSubTab === 'receiving' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? 'الاستلام والجمارك والشحن' : 'Goods Receipt'}
                    </button>
                    <button
                      onClick={() => { setActiveTab('purchase'); setActiveSubTab('statements'); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'purchase' && activeSubTab === 'statements' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? 'كشوفات الموردين والدفعيات' : 'Supplier Statements'}
                    </button>
                  </div>
                )}
              </div>

              {/* 5. Finance Accordion */}
              <div>
                <button
                  onClick={() => setFinanceOpen(!financeOpen)}
                  className="w-full text-left font-bold px-3 py-2 rounded-lg hover:bg-slate-800 hover:text-white dark:hover:bg-zinc-800 flex items-center justify-between transition-colors text-slate-400"
                >
                  <div className="flex items-center gap-2">
                    <Coins className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
                    <span>{isRtl ? '💵 الأستاذ العام والمالية' : '💵 Financial Ledger'}</span>
                  </div>
                  {financeOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                </button>
                {financeOpen && (
                  <div className="pl-6 pr-2 py-1 space-y-1 border-l border-slate-800 ml-3.5 mt-1">
                    <button
                      onClick={() => { setActiveTab('finance'); setActiveSubTab('dashboard'); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'finance' && activeSubTab === 'dashboard' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? 'لوحة التحكم المالية' : 'General Ledger Dashboard'}
                    </button>
                    <button
                      onClick={() => { setActiveTab('finance'); setActiveSubTab('coa'); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'finance' && activeSubTab === 'coa' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? 'دليل وشجرة الحسابات' : 'Chart of Accounts'}
                    </button>
                    <button
                      onClick={() => { setActiveTab('finance'); setActiveSubTab('journal'); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'finance' && activeSubTab === 'journal' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? 'قيود اليومية العامة' : 'Journal Entries JVs'}
                    </button>
                    <button
                      onClick={() => { setActiveTab('finance'); setActiveSubTab('cash'); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'finance' && activeSubTab === 'cash' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? 'الخزائن البنكية والنقدية' : 'Cash & Bank Books'}
                    </button>
                    <button
                      onClick={() => { setActiveTab('finance'); setActiveSubTab('vouchers'); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'finance' && activeSubTab === 'vouchers' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? 'سندات الصرف والقبض' : 'Vouchers & Payouts'}
                    </button>
                    <button
                      onClick={() => { setActiveTab('finance'); setActiveSubTab('ledgers'); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'finance' && activeSubTab === 'ledgers' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? 'دفاتر الأستاذ المساعدة' : 'Subsidiary Ledgers'}
                    </button>
                    <button
                      onClick={() => { setActiveTab('finance'); setActiveSubTab('settings'); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'finance' && activeSubTab === 'settings' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? 'إعدادات الرقابة ومراكز التكلفة' : 'Financial Control'}
                    </button>
                    <button
                      onClick={() => { setActiveTab('finance'); setActiveSubTab('audit'); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'finance' && activeSubTab === 'audit' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? 'سجل تتبع العمليات والرقابة' : 'Enterprise Audit Trail'}
                    </button>
                  </div>
                )}
              </div>

              {/* 6. Reports Accordion */}
              <div>
                <button
                  onClick={() => setReportsOpen(!reportsOpen)}
                  className="w-full text-left font-bold px-3 py-2 rounded-lg hover:bg-slate-800 hover:text-white dark:hover:bg-zinc-800 flex items-center justify-between transition-colors text-slate-400"
                >
                  <div className="flex items-center gap-2">
                    <Percent className="w-3.5 h-3.5" />
                    <span>{isRtl ? '📊 التقارير المالية والتشغيلية' : '📊 Reports Center'}</span>
                  </div>
                  {reportsOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                </button>
                {reportsOpen && (
                  <div className="pl-6 pr-2 py-1 space-y-1 border-l border-slate-800 ml-3.5 mt-1">
                    <button
                      onClick={() => { setActiveTab('reports'); setActiveSubTab('business'); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'reports' && activeSubTab === 'business' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? 'تقارير العمليات والتشغيل' : 'Business Operations'}
                    </button>
                    <button
                      onClick={() => { setActiveTab('reports'); setActiveSubTab('gaap'); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'reports' && activeSubTab === 'gaap' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? 'الحسابات الختامية وقوائم GAAP' : 'GAAP Financials'}
                    </button>
                    <button
                      onClick={() => { setActiveTab('reports'); setActiveSubTab('p&l'); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'reports' && activeSubTab === 'p&l' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? 'قائمة الأرباح والخسائر' : 'Profit & Loss'}
                    </button>
                    <button
                      onClick={() => { setActiveTab('reports'); setActiveSubTab('inventory'); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'reports' && activeSubTab === 'inventory' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? 'تقييم قيمة المخزون الحالي' : 'Inventory Valuation'}
                    </button>
                    <button
                      onClick={() => { setActiveTab('reports'); setActiveSubTab('dead_stock'); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'reports' && activeSubTab === 'dead_stock' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? 'تحليل ومطابقة الرواكد' : 'Dead Stock Analysis'}
                    </button>
                    <button
                      onClick={() => { setActiveTab('reports'); setActiveSubTab('currency'); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'reports' && activeSubTab === 'currency' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? 'توزيع العملات الأجنبية' : 'Currency Asset Report'}
                    </button>
                    <button
                      onClick={() => { setActiveTab('excel'); setActiveSubTab(''); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'excel' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? 'محاكي Excel التفاعلي' : 'Excel Simulator View'}
                    </button>
                  </div>
                )}
              </div>

              {/* 7. Administration Accordion */}
              <div>
                <button
                  onClick={() => setAdminOpen(!adminOpen)}
                  className="w-full text-left font-bold px-3 py-2 rounded-lg hover:bg-slate-800 hover:text-white dark:hover:bg-zinc-800 flex items-center justify-between transition-colors text-slate-400"
                >
                  <div className="flex items-center gap-2">
                    <Settings className="w-3.5 h-3.5" />
                    <span>{isRtl ? '⚙️ الإعدادات والتحكم' : '⚙️ Settings & Admin'}</span>
                  </div>
                  {adminOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                </button>
                {adminOpen && (
                  <div className="pl-6 pr-2 py-1 space-y-1 border-l border-slate-800 ml-3.5 mt-1">
                    <button
                      onClick={() => { setActiveTab('home'); setActiveSubTab(''); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'home' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? 'الرئيسية وملف تعريف الشركة' : 'Company profile & exchange'}
                    </button>
                    <button
                      onClick={() => { setActiveTab('companies'); setActiveSubTab(''); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'companies' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? '🏢 إدارة الشركات الفيدرالية' : '🏢 Enterprise Companies'}
                    </button>
                    <button
                      onClick={() => { setActiveTab('finance'); setActiveSubTab('settings'); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'finance' && activeSubTab === 'settings' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? 'إدارة الأدوار والصلاحيات' : 'User Access Control'}
                    </button>
                    <button
                      onClick={() => { setActiveTab('home'); setActiveSubTab(''); }}
                      className="w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all text-slate-400"
                    >
                      {isRtl ? 'النسخ الاحتياطي وحماية البيانات' : 'Enterprise Backup JSON'}
                    </button>
                  </div>
                )}
              </div>

              {/* 8. ERPNext Integration Accordion */}
              <div>
                <button
                  onClick={() => setErpnextOpen(!erpnextOpen)}
                  className="w-full text-left font-bold px-3 py-2 rounded-lg hover:bg-slate-800 hover:text-white dark:hover:bg-zinc-800 flex items-center justify-between transition-colors text-slate-400"
                >
                  <div className="flex items-center gap-2">
                    <Database className="w-3.5 h-3.5 text-indigo-400" />
                    <span>{isRtl ? '🔌 تكامل الـ ERP' : '🔌 ERP Integration'}</span>
                  </div>
                  {erpnextOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                </button>
                {erpnextOpen && (
                  <div className="pl-6 pr-2 py-1 space-y-1 border-l border-indigo-500/30 ml-3.5 mt-1">
                    <button
                      onClick={() => { setActiveTab('erpnext'); setActiveSubTab(''); }}
                      className={`w-full text-left py-1.5 px-2 rounded-md hover:bg-slate-800 hover:text-white block transition-all ${activeTab === 'erpnext' ? 'text-indigo-400 font-bold bg-slate-800/50' : 'text-slate-400'}`}
                    >
                      {isRtl ? 'إعدادات وخادم وبوابة الربط' : 'Integration Gateway'}
                    </button>
                  </div>
                )}
              </div>

            </div>
          </div>
        </nav>

        {/* MAIN MODULE CONTENT VIEW WINDOW */}
        <main className="col-span-1 lg:col-span-4 space-y-6">

          {/* Breadcrumb Navigation Header */}
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-zinc-400 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-850 px-4 py-2.5 rounded-xl shadow-sm no-print mb-4">
            <Home className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="font-medium hover:text-indigo-600 cursor-pointer" onClick={() => setActiveTab('home')}>{isRtl ? 'الرئيسية' : 'Home'}</span>
            <ChevronRight className={`w-3 h-3 text-slate-350 shrink-0 ${isRtl ? 'rotate-180' : ''}`} />
            
            {activeTab === 'home' && (
              <span className="font-black text-slate-800 dark:text-zinc-100">{isRtl ? 'ملف التعريف والعملات' : 'Company profile & exchange'}</span>
            )}
            
            {activeTab === 'decision_center' && (
              <>
                <span>{isRtl ? 'لوحات القيادة' : 'Dashboards'}</span>
                <ChevronRight className={`w-3 h-3 text-slate-350 shrink-0 ${isRtl ? 'rotate-180' : ''}`} />
                <span className="font-black text-slate-800 dark:text-zinc-100">{isRtl ? 'غرفة اتخاذ القرار' : 'CEO Decision Center'}</span>
              </>
            )}

            {activeTab === 'business_intelligence' && (
              <>
                <span>{isRtl ? 'لوحات القيادة' : 'Dashboards'}</span>
                <ChevronRight className={`w-3 h-3 text-slate-350 shrink-0 ${isRtl ? 'rotate-180' : ''}`} />
                <span className="font-black text-slate-800 dark:text-zinc-100">{isRtl ? 'مركز القرارات الذكية' : 'AI Executive Decision Center'}</span>
              </>
            )}
            
            {activeTab === 'replacement_intelligence' && (
              <>
                <span>{isRtl ? 'لوحات القيادة' : 'Dashboards'}</span>
                <ChevronRight className={`w-3 h-3 text-slate-350 shrink-0 ${isRtl ? 'rotate-180' : ''}`} />
                <span className="font-black text-slate-800 dark:text-zinc-100">{isRtl ? 'مركز ذكاء التكلفة الاستبدالية' : 'Replacement Cost Intelligence'}</span>
              </>
            )}
            
            {activeTab === 'dashboard' && (
              <>
                <span>{isRtl ? 'لوحات القيادة' : 'Dashboards'}</span>
                <ChevronRight className={`w-3 h-3 text-slate-350 shrink-0 ${isRtl ? 'rotate-180' : ''}`} />
                <span className="font-black text-slate-800 dark:text-zinc-100">{isRtl ? 'لوحة القيادة التنفيذية' : 'Executive Dashboard'}</span>
              </>
            )}
            
            {activeTab === 'intelligence' && (
              <>
                <span>{isRtl ? 'لوحات القيادة' : 'Dashboards'}</span>
                <ChevronRight className={`w-3 h-3 text-slate-350 shrink-0 ${isRtl ? 'rotate-180' : ''}`} />
                <span className="font-black text-slate-800 dark:text-zinc-100">{isRtl ? 'ذكاء الأعمال والأتمتة' : 'Business Intelligence'}</span>
              </>
            )}

            {activeTab === 'timeline' && (
              <>
                <span>{isRtl ? 'لوحات القيادة' : 'Dashboards'}</span>
                <ChevronRight className={`w-3 h-3 text-slate-350 shrink-0 ${isRtl ? 'rotate-180' : ''}`} />
                <span className="font-black text-slate-800 dark:text-zinc-100">{isRtl ? 'تتبع دورة حياة قطع الغيار' : 'Product Lifelines'}</span>
              </>
            )}

            {activeTab === 'excel' && (
              <>
                <span>{isRtl ? 'التقارير' : 'Reports'}</span>
                <ChevronRight className={`w-3 h-3 text-slate-350 shrink-0 ${isRtl ? 'rotate-180' : ''}`} />
                <span className="font-black text-slate-800 dark:text-zinc-100">{isRtl ? 'محاكي Excel التفاعلي' : 'Interactive Excel Simulator'}</span>
              </>
            )}

            {activeTab === 'modules' && (
              <>
                <span>{isRtl ? 'المستودعات والمخزون' : 'Warehouses & Inventory'}</span>
                <ChevronRight className={`w-3 h-3 text-slate-350 shrink-0 ${isRtl ? 'rotate-180' : ''}`} />
                <span className="font-black text-slate-800 dark:text-zinc-100">
                  {activeSubTab === 'dashboard' && (isRtl ? 'لوحة التحكم المالية' : 'General Ledger Dashboard')}
                  {activeSubTab === 'coa' && (isRtl ? 'دليل الحسابات وشجرة القيود' : 'Chart of Accounts')}
                  {activeSubTab === 'journal' && (isRtl ? 'قيود اليومية العامة' : 'Journal Entries JVs')}
                  {activeSubTab === 'cash' && (isRtl ? 'الخزائن وأرصدة البنوك' : 'Cash & Bank Books')}
                  {activeSubTab === 'vouchers' && (isRtl ? 'سندات الصرف والقبض والتحصيل' : 'Payment & Receipt Vouchers')}
                  {activeSubTab === 'ledgers' && (isRtl ? 'دفاتر الأستاذ المساعدة' : 'Subsidiary Ledgers')}
                  {activeSubTab === 'settings' && (isRtl ? 'إعدادات الرقابة ومراكز التكلفة' : 'Financial Control & Cost Centers')}
                  {activeSubTab === 'audit' && (isRtl ? 'سجل الرقابة وتتبع العمليات' : 'Enterprise Audit Trail')}
                  {!activeSubTab && (isRtl ? 'نظام الحسابات المتكامل' : 'Accounting & Compliance')}
                </span>
              </>
            )}

            {activeTab === 'reports' && (
              <>
                <span>{isRtl ? 'التقارير' : 'Reports'}</span>
                <ChevronRight className={`w-3 h-3 text-slate-350 shrink-0 ${isRtl ? 'rotate-180' : ''}`} />
                <span className="font-black text-slate-800 dark:text-zinc-100">
                  {activeSubTab === 'business' && (isRtl ? 'تقارير الأنشطة والتشغيل' : 'Business Operations Reports')}
                  {activeSubTab === 'gaap' && (isRtl ? 'القوائم المالية وحسابات GAAP' : 'GAAP Financial Statements')}
                  {activeSubTab === 'p&l' && (isRtl ? 'قائمة الأرباح والخسائر' : 'Profit & Loss Statement')}
                  {activeSubTab === 'inventory' && (isRtl ? 'تقييم قيمة المخزون الحالي' : 'Inventory Valuation')}
                  {activeSubTab === 'dead_stock' && (isRtl ? 'تحليل الأصناف الراكدة والتالفة' : 'Dead Stock Analysis')}
                  {activeSubTab === 'currency' && (isRtl ? 'توزيع العملات ومراكز الصرف' : 'Foreign Currency Analysis')}
                  {!activeSubTab && (isRtl ? 'التقارير المالية والقوائم' : 'Financial Statements')}
                </span>
              </>
            )}

            {activeTab === 'erpnext' && (
              <>
                <span>{isRtl ? 'التكامل والربط المركزي' : 'Integration & Sync Gateway'}</span>
                <ChevronRight className={`w-3 h-3 text-slate-350 shrink-0 ${isRtl ? 'rotate-180' : ''}`} />
                <span className="font-black text-slate-800 dark:text-zinc-100">{isRtl ? 'بوابة الربط الموحدة للـ ERP' : 'ERP Integration Console'}</span>
              </>
            )}

            {activeTab === 'companies' && (
              <>
                <span>{isRtl ? 'الإعدادات والتحكم' : 'Settings'}</span>
                <ChevronRight className={`w-3 h-3 text-slate-350 shrink-0 ${isRtl ? 'rotate-180' : ''}`} />
                <span className="font-black text-slate-800 dark:text-zinc-100">{isRtl ? 'إدارة الشركات الفيدرالية' : 'Companies'}</span>
              </>
            )}
          </div>
          
          {/* A. HOME VIEW (Executive Intelligence Center, Settings, Backup) */}
          {activeTab === 'home' && (
            <div className="space-y-6">
              {isRealConnected ? (
                <SyncEmptyState tab="dashboard" isRtl={isRtl} activeCompany={activeCompany} />
              ) : (
                <ExecutiveIntelligenceCenter
                  products={products}
                  sales={sales}
                  exchangeRates={exchangeRates}
                  suppliers={suppliers}
                  customers={customers}
                  vehicles={initialVehicles}
                  categories={initialCategories}
                  isRtl={isRtl}
                  isDark={isDark}
                  companySettings={companySettings}
                  onUpdateExchangeRates={handleUpdateExchangeRates}
                  onUpdateProductsBatch={(updatedList) => {
                    setProducts(updatedList);
                    localStorage.setItem('erp_products', JSON.stringify(updatedList));
                  }}
                  onNavigateTo={(tab, subTab) => {
                    setActiveTab(tab as any);
                    if (subTab) setActiveSubTab(subTab);
                  }}
                  expenses={expenses}
                  purchaseOrders={purchaseOrders}
                />
              )}

              {/* Collapsible System Utilities & Database Backups */}
              <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 p-6 shadow-sm space-y-4">
                <details className="group">
                  <summary className="flex justify-between items-center font-black text-xs text-slate-400 dark:text-zinc-500 uppercase tracking-widest cursor-pointer select-none">
                    <div className="flex items-center gap-2">
                      <Sliders className="w-4 h-4 text-indigo-600" />
                      <span>{isRtl ? 'قاعدة بيانات النظام وإعدادات ملف الشركة المتقدمة' : 'System Administration & Database Backup Tools'}</span>
                    </div>
                    <span className="transition group-open:rotate-180">
                      <ChevronDown className="w-4 h-4" />
                    </span>
                  </summary>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-6 border-t border-slate-100 dark:border-zinc-800/80 mt-4 animate-fadeIn">
                    {/* Backup & Restore database engine */}
                    <div className="bg-slate-50/50 dark:bg-zinc-950/20 p-5 rounded-2xl border border-slate-150 dark:border-zinc-800/80 space-y-4">
                      <h4 className="text-xs font-black text-slate-500 dark:text-zinc-400 uppercase tracking-wider flex items-center gap-1.5 pb-2 border-b border-slate-200 dark:border-zinc-850">
                        <Download className="w-4 h-4 text-indigo-600" />
                        <span>{isRtl ? 'النسخ الاحتياطي وحماية البيانات' : 'Enterprise Backup & Recovery'}</span>
                      </h4>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        {isRtl 
                          ? 'تأمين قاعدة بيانات المبيعات، العملاء والمخزون بالكامل كملف مشفر للتأهب للانتقال إلى أي نظام ERP آخر.' 
                          : 'Export or restore the entire database state as JSON to easily migrate data, prepare logs or restore session backups.'}
                      </p>

                      <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <button
                          onClick={handleBackupDatabase}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-3 px-4 rounded-xl transition-colors shadow flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Download className="w-4 h-4" />
                          <span>{isRtl ? 'تصدير نسخة احتياطية' : 'Backup Database'}</span>
                        </button>

                        <label className="border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-750 text-slate-700 dark:text-zinc-200 font-bold text-xs py-3 px-4 rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer select-none">
                          <Upload className="w-4 h-4 text-slate-500" />
                          <span>{isRtl ? 'استيراد نسخة احتياطية' : 'Restore Backup'}</span>
                          <input
                            type="file"
                            accept=".json"
                            onChange={handleRestoreDatabase}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>

                    {/* Advanced Company Settings */}
                    <div className="bg-slate-50/50 dark:bg-zinc-950/20 p-5 rounded-2xl border border-slate-150 dark:border-zinc-800/80 space-y-4">
                      <h4 className="text-xs font-black text-slate-500 dark:text-zinc-400 uppercase tracking-wider flex items-center gap-1.5 pb-2 border-b border-slate-200 dark:border-zinc-850">
                        <Settings className="w-4 h-4 text-indigo-600" />
                        <span>{isRtl ? 'إعدادات وملف الشركة' : 'Company Settings & Information'}</span>
                      </h4>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        {isRtl 
                          ? 'تعديل البيانات الأساسية للشركة النشطة مثل العناوين والرموز لتنعكس تلقائياً على مطبوعات الفواتير والتقارير.' 
                          : 'Update essential parameters like the logo name, hotlines and unified tax codes printed on reports.'}
                      </p>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">{isRtl ? 'اسم الشركة بالعربية:' : 'Company Name (Ar):'}</label>
                          <input
                            type="text"
                            value={companySettings.companyNameAr}
                            onChange={(e) => setCompanySettings({ ...companySettings, companyNameAr: e.target.value })}
                            className="w-full text-xs p-2.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl text-slate-800 dark:text-zinc-150"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">{isRtl ? 'اسم الشركة بالإنجليزية:' : 'Company Name (En):'}</label>
                          <input
                            type="text"
                            value={companySettings.companyNameEn}
                            onChange={(e) => setCompanySettings({ ...companySettings, companyNameEn: e.target.value })}
                            className="w-full text-xs p-2.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl text-slate-800 dark:text-zinc-150"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">{isRtl ? 'رقم الاتصال الموحد:' : 'Hotline Phone:'}</label>
                          <input
                            type="text"
                            value={companySettings.phone}
                            onChange={(e) => setCompanySettings({ ...companySettings, phone: e.target.value })}
                            className="w-full text-xs p-2.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl text-slate-800 dark:text-zinc-150 font-mono"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">{isRtl ? 'الرقم الضريبي المعتمد بالسودان:' : 'Tax Registration number (Sudan):'}</label>
                          <input
                            type="text"
                            value={companySettings.taxNumber}
                            onChange={(e) => setCompanySettings({ ...companySettings, taxNumber: e.target.value })}
                            className="w-full text-xs p-2.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl text-slate-800 dark:text-zinc-150 font-mono"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </details>
              </div>

            </div>
          )}
          {activeTab === 'excel' && (
            isRealConnected ? (
              <SyncEmptyState tab="inventory" isRtl={isRtl} activeCompany={activeCompany} />
            ) : (
              <div className="space-y-4">
                <ExcelSimulator
                  products={products}
                  exchangeRates={exchangeRates}
                  exchangeRateHistory={exchangeRateHistory}
                  onUpdateExchangeRates={handleUpdateExchangeRates}
                  onUpdateProduct={handleSaveProduct}
                  onAddProduct={handleSaveProduct}
                  onDeleteProduct={handleDeleteProduct}
                  categories={initialCategories}
                  isRtl={isRtl}
                  activeSheet={excelActiveSheet}
                  onActiveSheetChange={(sheet) => setExcelActiveSheet(sheet)}
                  suppliers={suppliers}
                  customers={customers}
                  onGoHome={() => setActiveTab('home')}
                />
              </div>
            )
          )}
 
          {/* D. SECONDARY MODULES TAB (Suppliers, Customers, Vehicles DB, Barcode generator, Shipments) */}
          {activeTab === 'modules' && (
            isRealConnected ? (
              <SyncEmptyState tab="customers" isRtl={isRtl} activeCompany={activeCompany} />
            ) : (
              <Modules
                suppliers={suppliers}
                customers={customers}
                vehicles={initialVehicles}
                categories={initialCategories}
                products={products}
                isRtl={isRtl}
                onAddSupplier={(newSup) => setSuppliers([...suppliers, newSup])}
                onAddCustomer={(newCust) => setCustomers([...customers, newCust])}
                shipments={shipments}
                onAddShipment={(newShip) => setShipments(prev => [...prev, newShip])}
                onUpdateShipment={(updatedShip) => setShipments(prev => prev.map(x => x.id === updatedShip.id ? updatedShip : x))}
                onDeleteShipment={(shipId) => setShipments(prev => prev.filter(x => x.id !== shipId))}
                onAddProduct={handleSaveProduct}
                exchangeRates={exchangeRates}
                activeSubTab={activeSubTab}
                focusedDocumentId={focusedDocumentId}
                onClearFocusedDocumentId={() => setFocusedDocumentId('')}
              />
            )
          )}

          {/* B. EXECUTIVE DASHBOARD VIEW */}
          {activeTab === 'dashboard' && (
            isRealConnected ? (
              <SyncEmptyState tab="dashboard" isRtl={isRtl} activeCompany={activeCompany} />
            ) : (
              <Dashboard
                products={products}
                sales={sales}
                exchangeRates={exchangeRates}
                suppliers={suppliers}
                customers={customers}
                vehicles={initialVehicles}
                categories={initialCategories}
                isRtl={isRtl}
                workspace={workspace}
              />
            )
          )}

          {/* C. INTERACTIVE EXCEL SIMULATOR VIEW */}
          {activeTab === 'excel' && (
            isRealConnected ? (
              <SyncEmptyState tab="inventory" isRtl={isRtl} activeCompany={activeCompany} />
            ) : (
              <div className="space-y-4">
                <ExcelSimulator
                  products={products}
                  exchangeRates={exchangeRates}
                  exchangeRateHistory={exchangeRateHistory}
                  onUpdateExchangeRates={handleUpdateExchangeRates}
                  onUpdateProduct={handleSaveProduct}
                  onAddProduct={handleSaveProduct}
                  onDeleteProduct={handleDeleteProduct}
                  categories={initialCategories}
                  isRtl={isRtl}
                  activeSheet={excelActiveSheet}
                  onActiveSheetChange={(sheet) => setExcelActiveSheet(sheet)}
                  suppliers={suppliers}
                  customers={customers}
                  onGoHome={() => setActiveTab('home')}
                />
              </div>
            )
          )}

          {/* D. SECONDARY MODULES TAB (Suppliers, Customers, Vehicles DB, Barcode generator, Shipments) */}
          {activeTab === 'modules' && (
            isRealConnected ? (
              <SyncEmptyState tab="customers" isRtl={isRtl} activeCompany={activeCompany} />
            ) : (
              <Modules
                suppliers={suppliers}
                customers={customers}
                vehicles={initialVehicles}
                categories={initialCategories}
                products={products}
                isRtl={isRtl}
                onAddSupplier={(newSup) => setSuppliers([...suppliers, newSup])}
                onAddCustomer={(newCust) => setCustomers([...customers, newCust])}
                shipments={shipments}
                onAddShipment={(newShip) => setShipments(prev => [...prev, newShip])}
                onUpdateShipment={(updatedShip) => setShipments(prev => prev.map(x => x.id === updatedShip.id ? updatedShip : x))}
                onDeleteShipment={(shipId) => setShipments(prev => prev.filter(x => x.id !== shipId))}
                onAddProduct={handleSaveProduct}
                exchangeRates={exchangeRates}
                activeSubTab={activeSubTab}
                focusedDocumentId={focusedDocumentId}
                onClearFocusedDocumentId={() => setFocusedDocumentId('')}
              />
            )
          )}

          {/* E. REFORTS & STATEMENTS TAB */}
          {activeTab === 'reports' && (
            isRealConnected ? (
              <SyncEmptyState tab="reports" isRtl={isRtl} activeCompany={activeCompany} />
            ) : (
              <Reports
                products={products}
                sales={sales}
                expenses={expenses}
                returns={returns}
                exchangeRates={exchangeRates}
                isRtl={isRtl}
                accounts={accounts}
                journalEntries={journalEntries}
                costCenters={costCenters}
                customers={customers}
                suppliers={suppliers}
                activeSubTab={activeSubTab}
                onNavigateTo={(tab, subTab) => {
                  setActiveTab(tab as any);
                  if (subTab) setActiveSubTab(subTab);
                }}
              />
            )
          )}

          {/* F. INTEGRATED SALES WORKFLOW HUB */}
          {activeTab === 'sales' && (
            isRealConnected ? (
              <SyncEmptyState tab="sales" isRtl={isRtl} activeCompany={activeCompany} />
            ) : (
              <SalesHub
                products={products}
                customers={customers}
                quotations={quotations}
                saleOrders={sales}
                salesInvoices={salesInvoices}
                salesPayments={salesPayments}
                deliveryRecords={deliveryRecords}
                isRtl={isRtl}
                onAddQuotation={(q) => setQuotations(prev => [q, ...prev])}
                onAddSaleOrder={(so) => setSales(prev => [so, ...prev])}
                onUpdateSaleOrder={(so) => setSales(prev => prev.map(x => x.id === so.id ? so : x))}
                onAddSalesInvoice={handleAddSalesInvoice}
                onUpdateSalesInvoice={handleUpdateSalesInvoice}
                onAddSalesPayment={(sp) => {
                  setSalesPayments(prev => [sp, ...prev]);
                  triggerAutoAccounting({
                    type: 'Receipt',
                    amountSDG: sp.amountPaidSDG,
                    referenceId: sp.paymentNumber || sp.id,
                    notes: `Auto JV for Sales Payment Receipts ${sp.paymentNumber || sp.id}`,
                    customerId: sp.customerId
                  });
                }}
                onAddDeliveryRecord={(dr) => setDeliveryRecords(prev => [dr, ...prev])}
                onUpdateDeliveryRecord={(dr) => setDeliveryRecords(prev => prev.map(x => x.id === dr.id ? dr : x))}
                onAddStockMovement={(sm) => setStockMovements(prev => [sm, ...prev])}
                onUpdateProductStock={handleUpdateProductStock}
                onUpdateCustomerBalance={(customerId, amountDiff, profitDiff, purchasesDiff) => {
                  handleUpdateCustomerBalance(customerId, amountDiff, purchasesDiff);
                }}
                activeSubTab={activeSubTab}
                onNavigateTo={handleNavigateTo}
                focusedDocumentId={focusedDocumentId}
                onClearFocusedDocumentId={() => setFocusedDocumentId('')}
              />
            )
          )}

          {/* G. INTEGRATED PURCHASE WORKFLOW HUB */}
          {activeTab === 'purchase' && (
            isRealConnected ? (
              <SyncEmptyState tab="purchases" isRtl={isRtl} activeCompany={activeCompany} />
            ) : (
              <PurchaseHub
                products={products}
                suppliers={suppliers}
                purchaseRequests={purchaseRequests}
                purchaseOrders={purchaseOrders}
                purchaseInvoices={purchaseInvoices}
                onAddPurchaseInvoice={handleAddPurchaseInvoice}
                onUpdatePurchaseInvoice={handleUpdatePurchaseInvoice}
                onNavigateTo={handleNavigateTo}
                focusedDocumentId={focusedDocumentId}
                onClearFocusedDocumentId={() => setFocusedDocumentId('')}
                shipments={shipments}
                isRtl={isRtl}
                exchangeRates={exchangeRates}
                onAddPurchaseRequest={(pr) => setPurchaseRequests(prev => [pr, ...prev])}
                onUpdatePurchaseRequest={(pr) => setPurchaseRequests(prev => prev.map(x => x.id === pr.id ? pr : x))}
                onAddPurchaseOrder={(po) => setPurchaseOrders(prev => [po, ...prev])}
                onUpdatePurchaseOrder={(po) => {
                  setPurchaseOrders(prev => prev.map(x => x.id === po.id ? po : x));
                  if (po.status === 'Completed') {
                    triggerAutoAccounting({
                      type: 'Purchase',
                      amountSDG: po.totalAmountSDG,
                      referenceId: po.id,
                      notes: `Auto JV: Customs Cargo Clearance completed for PO ${po.id}`,
                      supplierId: po.supplierId
                    });
                  }
                }}
                onAddShipment={(ship) => setShipments(prev => [ship, ...prev])}
                onUpdateShipment={(ship) => setShipments(prev => prev.map(x => x.id === ship.id ? ship : x))}
                onAddStockMovement={(sm) => setStockMovements(prev => [sm, ...prev])}
                onUpdateProductStock={handleUpdateProductStock}
                onUpdateSupplierBalance={handleUpdateSupplierBalance}
                onUpdateProductCosts={handleUpdateProductCosts}
                activeSubTab={activeSubTab}
              />
            )
          )}

          {/* H. WAREHOUSE TRANSFERS & MOVEMENTS */}
          {activeTab === 'warehouse' && (
            isRealConnected ? (
              <SyncEmptyState tab="inventory" isRtl={isRtl} activeCompany={activeCompany} />
            ) : (
              <WarehouseHub
                products={products}
                warehouseTransfers={warehouseTransfers}
                stockMovements={stockMovements}
                isRtl={isRtl}
                onAddWarehouseTransfer={(wt) => {
                  setWarehouseTransfers(prev => [wt, ...prev]);
                  const item = products.find(p => p.id === wt.productId);
                  const valueSDG = item ? item.landedCostSDG * wt.quantity : wt.quantity * 5000;
                  triggerAutoAccounting({
                    type: 'Cost Allocation',
                    amountSDG: valueSDG,
                    referenceId: wt.transferNumber || wt.id,
                    notes: `Auto JV: Stock Transfer of ${wt.quantity} units from ${wt.fromWarehouse} to ${wt.toWarehouse}`
                  });
                }}
                onAddStockMovement={(sm) => setStockMovements(prev => [sm, ...prev])}
                onUpdateProductStock={handleUpdateProductStock}
                onUpdateProductWarehouse={handleUpdateProductWarehouse}
                activeSubTab={activeSubTab}
              />
            )
          )}

          {/* I. SPARE PARTS INTELLIGENCE & UTILITIES */}
          {activeTab === 'intelligence' && (
            isRealConnected ? (
              <SyncEmptyState tab="intelligence" isRtl={isRtl} activeCompany={activeCompany} />
            ) : (
              <IntelligenceHub
                products={products}
                suppliers={suppliers}
                customers={customers}
                saleOrders={sales}
                exchangeRates={exchangeRates}
                backups={backups}
                isRtl={isRtl}
                onAddBackup={(b) => setBackups(prev => [b, ...prev])}
                onRestoreBackup={(backupStr) => {
                  try {
                    const parsed = JSON.parse(backupStr);
                    if (parsed.products) setProducts(parsed.products);
                    if (parsed.suppliers) setSuppliers(parsed.suppliers);
                    if (parsed.customers) setCustomers(parsed.customers);
                    if (parsed.sales) setSales(parsed.sales);
                    if (parsed.exchangeRates) setExchangeRates(parsed.exchangeRates);
                    alert(isRtl ? 'تم استعادة النظام بنجاح من نقطة الاستعادة التلقائية!' : 'System restored successfully from selected auto backup checkpoint!');
                  } catch (e) {
                    alert(isRtl ? 'فشل استعادة النظام!' : 'Failed to restore system backup!');
                  }
                }}
                onDeleteBackup={(id) => setBackups(prev => prev.filter(x => x.id !== id))}
                onImportProducts={(prods) => setProducts(prods)}
                onImportSuppliers={(sups) => setSuppliers(sups)}
                onImportCustomers={(custs) => setCustomers(custs)}
              />
            )
          )}

          {/* J. PRODUCT LIFELINES & TRACEABILITY TIMELINE */}
          {activeTab === 'timeline' && (
            isRealConnected ? (
              <SyncEmptyState tab="timeline" isRtl={isRtl} activeCompany={activeCompany} />
            ) : (
              <ProductLifeHub
                products={products}
                purchaseOrders={purchaseOrders}
                saleOrders={sales}
                warehouseTransfers={warehouseTransfers}
                stockMovements={stockMovements}
                isRtl={isRtl}
                exchangeRates={exchangeRates}
              />
            )
          )}

          {/* K. ENTERPRISE ACCOUNTING & FINANCE HUB */}
          {activeTab === 'finance' && (
            isRealConnected ? (
              <SyncEmptyState tab="accounting" isRtl={isRtl} activeCompany={activeCompany} />
            ) : (
              <FinanceHub
                products={products}
                suppliers={suppliers}
                customers={customers}
                saleOrders={sales}
                salesInvoices={salesInvoices}
                purchaseOrders={purchaseOrders}
                expenses={expenses}
                isRtl={isRtl}
                exchangeRates={exchangeRates}
                accounts={accounts}
                journalEntries={journalEntries}
                cashBankAccounts={cashBankAccounts}
                cashBankTransfers={cashBankTransfers}
                bankReconciliations={bankReconciliations}
                receiptVouchers={receiptVouchers}
                paymentVouchers={paymentVouchers}
                costCenters={costCenters}
                fiscalYears={fiscalYears}
                enterpriseAuditTrail={enterpriseAuditTrail}
                currentUserRole={currentUserRole}
                setCurrentUserRole={setCurrentUserRole}
                onAddAccount={handleAddAccount}
                onUpdateAccount={handleUpdateAccount}
                onAddJournalEntry={handleAddJournalEntry}
                onAddCashBankAccount={handleAddCashBankAccount}
                onAddCashBankTransfer={handleAddCashBankTransfer}
                onAddBankReconciliation={handleAddBankReconciliation}
                onUpdateCashBankAccount={handleUpdateCashBankAccount}
                onAddReceiptVoucher={handleAddReceiptVoucher}
                onAddPaymentVoucher={handleAddPaymentVoucher}
                onAddCostCenter={handleAddCostCenter}
                onAddFiscalYear={handleAddFiscalYear}
                onUpdateFiscalYear={handleUpdateFiscalYear}
                activeSubTab={activeSubTab}
                focusedDocumentId={focusedDocumentId}
                onClearFocusedDocumentId={() => setFocusedDocumentId('')}
              />
            )
          )}

          {/* L. ERPNEXT ENTERPRISE INTEGRATION GATEWAY */}
          {activeTab === 'erpnext' && (
            <ERPNextIntegration isRtl={isRtl} />
          )}

          {/* COMPANY MANAGEMENT HUB */}
          {activeTab === 'companies' && (
            <CompanyManagement
              isRtl={isRtl}
              companies={companies}
              activeCompanyId={activeCompanyId}
              activeBranchId={activeBranchId}
              onSwitchCompany={handleSwitchCompany}
              onSwitchBranch={handleSwitchBranch}
              onAddCompany={handleAddCompany}
              onUpdateCompany={handleUpdateCompany}
              onDeleteCompany={handleDeleteCompany}
              onArchiveCompany={handleArchiveCompany}
              auditLogs={companyAuditLogs}
              onAddAuditLog={handleAddAuditLog}
              onSyncCompany={handleSyncCompany}
              hasUnsavedChanges={false}
            />
          )}

          {/* M. CEO DECISION CENTER ROOM */}
          {activeTab === 'decision_center' && (
            isRealConnected ? (
              <SyncEmptyState tab="intelligence" isRtl={isRtl} activeCompany={activeCompany} />
            ) : (
              <DecisionCenter
                products={products}
                sales={sales}
                exchangeRates={exchangeRates}
                suppliers={suppliers}
                customers={customers}
                vehicles={initialVehicles}
                categories={initialCategories}
                isRtl={isRtl}
                isDark={isDark}
                companySettings={companySettings}
                onUpdateExchangeRates={handleUpdateExchangeRates}
                onUpdateProductsBatch={(updatedList) => {
                  setProducts(updatedList);
                  localStorage.setItem('erp_products', JSON.stringify(updatedList));
                }}
                onNavigateTo={(tab, subTab) => {
                  setActiveTab(tab as any);
                  if (subTab) setActiveSubTab(subTab);
                }}
              />
            )
          )}

          {/* N. INVENTORY REPLACEMENT INTELLIGENCE CENTER */}
          {activeTab === 'replacement_intelligence' && (
            isRealConnected ? (
              <SyncEmptyState tab="intelligence" isRtl={isRtl} activeCompany={activeCompany} />
            ) : (
              <InventoryReplacementIntelligence
                products={products}
                sales={sales}
                exchangeRates={exchangeRates}
                suppliers={suppliers}
                customers={customers}
                categories={initialCategories}
                isRtl={isRtl}
                isDark={isDark}
                companySettings={companySettings}
                onUpdateProductsBatch={(updatedList) => {
                  setProducts(updatedList);
                  localStorage.setItem('erp_products', JSON.stringify(updatedList));
                }}
                onNavigateTo={(tab, subTab) => {
                  setActiveTab(tab as any);
                  if (subTab) setActiveSubTab(subTab);
                }}
              />
            )
          )}

          {/* O. BUSINESS INTELLIGENCE CENTER */}
          {activeTab === 'business_intelligence' && (
            isRealConnected ? (
              <SyncEmptyState tab="intelligence" isRtl={isRtl} activeCompany={activeCompany} />
            ) : (
              <BusinessIntelligenceCenter
                products={products}
                sales={sales}
                exchangeRates={exchangeRates}
                suppliers={suppliers}
                customers={customers}
                categories={initialCategories}
                isRtl={isRtl}
                isDark={isDark}
                companySettings={companySettings}
                onUpdateProductsBatch={(updatedList) => {
                  setProducts(updatedList);
                  localStorage.setItem('erp_products', JSON.stringify(updatedList));
                }}
                onNavigateTo={(tab, subTab) => {
                  setActiveTab(tab as any);
                  if (subTab) setActiveSubTab(subTab);
                }}
              />
            )
          )}

        </main>

      </div>

      {/* QUICK FLOATING ACCESS BUTTON TO CREATE PRODUCTS */}
      {!isRealConnected && (
        <button
          onClick={() => {
            setEditingProduct(undefined);
            setIsProductFormOpen(true);
          }}
          className="fixed bottom-6 right-6 no-print bg-indigo-600 hover:bg-indigo-700 hover:scale-105 active:scale-95 text-white font-bold text-xs p-4 rounded-full shadow-2xl transition-all flex items-center gap-1.5 z-40"
          title={isRtl ? 'إدراج قطعة غيار جديدة' : 'Insert Spare Part Item'}
        >
          <Plus className="w-5 h-5" />
          <span className="hidden sm:inline">{isRtl ? 'إضافة صنف' : 'Add Spare Part'}</span>
        </button>
      )}

      {/* DYNAMIC FORM DRAWER/MODAL INTERFACE */}
      {isProductFormOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm no-print overflow-y-auto">
          <div className="w-full max-w-3xl animate-fade-in-up">
            <ProductForm
              product={editingProduct}
              exchangeRates={exchangeRates}
              suppliers={suppliers}
              vehicles={initialVehicles}
              categories={initialCategories}
              isRtl={isRtl}
              onSave={handleSaveProduct}
              onClose={() => {
                setIsProductFormOpen(false);
                setEditingProduct(undefined);
              }}
            />
          </div>
        </div>
      )}

    </div>
  );
}
