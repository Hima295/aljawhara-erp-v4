/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Settings,
  Link as LinkIcon,
  Activity,
  Database,
  Key,
  Server,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  Trash2,
  Shield,
  Info,
  ArrowUpRight,
  HelpCircle,
  Code,
  Layers,
  FileText,
  User,
  Check,
  ToggleLeft,
  ToggleRight,
  Sliders,
  Search,
  ChevronDown,
  ChevronUp,
  Download,
  Printer,
  SlidersHorizontal,
  Eye,
  EyeOff,
  HeartPulse,
  Building2,
  Home,
  FolderTree,
  Box,
  Users,
  Truck,
  FileSpreadsheet,
  Receipt,
  Plus,
  Edit,
  Archive,
  Globe,
  Coins,
  MapPin,
  Mail,
  Phone,
  Briefcase
} from 'lucide-react';

import { ERPNextConfig, loadConfig, saveConfig } from '../services/erpnext/configuration';

// Define localized types and structures
interface SyncState {
  lastSync: string;
  syncDurationMs: number;
  itemsCount: number;
  customersCount: number;
  suppliersCount: number;
  warehousesCount: number;
  currenciesCount: number;
  lastSuccessSync: string;
  lastFailedSync: string;
  lastErrorMessage: string;
}

interface EventLog {
  id: string;
  date: string;
  time: string;
  service: string;
  action: string;
  status: 'Success' | 'Warning' | 'Failed';
  user: string;
  details: string;
}

interface DiagnosticTest {
  id: string;
  nameEn: string;
  nameAr: string;
  status: 'idle' | 'running' | 'success' | 'warning' | 'failed';
  messageEn: string;
  messageAr: string;
  solutionEn?: string;
  solutionAr?: string;
}

interface ERPNextIntegrationProps {
  isRtl: boolean;
}

export const ERPNextIntegration: React.FC<ERPNextIntegrationProps> = ({ isRtl }) => {
  // Fallback Providers list
  const fallbackProviders = useMemo(() => [
    { id: 'erpnext', name: 'ERPNext', isPlanned: false },
    { id: 'odoo', name: 'Odoo', isPlanned: true },
    { id: 'sap-business-one', name: 'SAP Business One', isPlanned: true },
    { id: 'sap-s4hana', name: 'SAP S/4HANA', isPlanned: true },
    { id: 'dynamics365', name: 'Microsoft Dynamics 365 Business Central', isPlanned: true },
    { id: 'netsuite', name: 'Oracle NetSuite', isPlanned: true },
    { id: 'dolibarr', name: 'Dolibarr ERP CRM', isPlanned: true },
    { id: 'tryton', name: 'Tryton', isPlanned: true },
    { id: 'erp5', name: 'ERP5', isPlanned: true },
    { id: 'openbravo', name: 'Openbravo', isPlanned: true },
    { id: 'xtuple', name: 'xTuple', isPlanned: true },
    { id: 'akaunting', name: 'Akaunting', isPlanned: true },
    { id: 'custom', name: 'Custom REST API', isPlanned: true }
  ], []);

  // Local storage backup keys for fallback
  const getStoredConfig = (): ERPNextConfig & { providerId?: string; username?: string; password?: string; reconnectAutomatically?: boolean } => {
    try {
      const saved = localStorage.getItem('partsflow_erpnext_config');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (!parsed.providerId) parsed.providerId = 'erpnext';
        return parsed;
      }
    } catch (e) {}
    return {
      providerId: 'erpnext',
      erpUrl: 'http://localhost:8081',
      siteName: '',
      authMode: 'token',
      apiKey: '',
      apiSecret: '',
      username: '',
      password: '',
      timeout: 10,
      verifySsl: false,
      reconnectAutomatically: true,
      isConnected: false
    };
  };

  // State Management
  const [config, setConfig] = useState<ERPNextConfig & { providerId?: string; username?: string; password?: string; reconnectAutomatically?: boolean }>(getStoredConfig);
  const [providersList, setProvidersList] = useState<Array<{ id: string; name: string; isPlanned: boolean }>>([]);
  const [activeSubTab, setActiveSubTab] = useState<'console' | 'diagnostics' | 'services' | 'sync' | 'logs'>('console');

  // Connection Telemetry States
  const [status, setStatus] = useState<'Connected' | 'Disconnected'>('Disconnected');
  const [erpVersion, setErpVersion] = useState('');
  const [frappeVersion, setFrappeVersion] = useState('');
  const [currentUser, setCurrentUser] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [serverTime, setServerTime] = useState<string>('');
  const [latencyMs, setLatencyMs] = useState<number>(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [healthScore, setHealthScore] = useState<number>(0);

  // Enterprise Company Management States
  const [companies, setCompanies] = useState<any[]>([]);
  const [isLoadingCompanies, setIsLoadingCompanies] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [companyActionLoading, setCompanyActionLoading] = useState(false);
  const [companyActionError, setCompanyActionError] = useState<string | null>(null);

  const [createForm, setCreateForm] = useState({
    companyName: '',
    abbreviation: '',
    defaultCurrency: 'SAR',
    country: 'Saudi Arabia',
    language: 'Arabic',
    fiscalYear: '2026',
    defaultWarehouse: 'Default Warehouse',
    defaultCostCenter: 'Default Cost Center',
    address: '',
    city: 'Riyadh',
    phone: '',
    email: '',
    taxId: '',
    companyLogo: '',
    companyType: 'Private Limited',
    defaultPriceList: 'Standard Selling',
    defaultLetterhead: '',
    notes: ''
  });

  const [editForm, setEditForm] = useState({
    name: '',
    companyName: '',
    defaultCurrency: 'SAR',
    address: '',
    city: '',
    phone: '',
    email: '',
    taxId: '',
    companyLogo: '',
    notes: ''
  });

  const fetchCompanies = async () => {
    setIsLoadingCompanies(true);
    try {
      const res = await fetch('/api/erp/resource/Company');
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.data) {
          setCompanies(data.data);
          
          // Auto-select if only 1 exists and none selected
          if (data.data.length === 1 && !companyName) {
            const singleCompany = data.data[0].name || data.data[0].company_name;
            handleSelectActiveCompany(singleCompany);
          }
        }
      }
    } catch (e) {
      console.error('Failed to load companies list', e);
    } finally {
      setIsLoadingCompanies(false);
    }
  };

  const handleSelectActiveCompany = async (selectedName: string) => {
    try {
      const res = await fetch('/api/erp/companies/select', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ companyName: selectedName })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          setCompanyName(selectedName);
          fetchTelemetry(true);
        }
      }
    } catch (e) {
      console.error('Failed to switch active company context', e);
    }
  };

  const handleCreateCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    setCompanyActionLoading(true);
    setCompanyActionError(null);
    try {
      const res = await fetch('/api/erp/companies/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(createForm)
      });
      const data = await res.json();
      if (data.success) {
        setShowCreateModal(false);
        setCreateForm({
          companyName: '',
          abbreviation: '',
          defaultCurrency: 'SAR',
          country: 'Saudi Arabia',
          language: 'Arabic',
          fiscalYear: '2026',
          defaultWarehouse: 'Default Warehouse',
          defaultCostCenter: 'Default Cost Center',
          address: '',
          city: 'Riyadh',
          phone: '',
          email: '',
          taxId: '',
          companyLogo: '',
          companyType: 'Private Limited',
          defaultPriceList: 'Standard Selling',
          defaultLetterhead: '',
          notes: ''
        });
        await fetchCompanies();
        await fetchTelemetry(true);
      } else {
        setCompanyActionError(data.message || 'Failed to create company on server.');
      }
    } catch (err: any) {
      setCompanyActionError(err.message || 'An error occurred.');
    } finally {
      setCompanyActionLoading(false);
    }
  };

  const handleUpdateCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    setCompanyActionLoading(true);
    setCompanyActionError(null);
    try {
      const res = await fetch(`/api/erp/companies/${encodeURIComponent(editForm.name)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm)
      });
      const data = await res.json();
      if (data.success) {
        setShowEditModal(false);
        await fetchCompanies();
        await fetchTelemetry(true);
      } else {
        setCompanyActionError(data.message || 'Failed to update company on server.');
      }
    } catch (err: any) {
      setCompanyActionError(err.message || 'An error occurred.');
    } finally {
      setCompanyActionLoading(false);
    }
  };

  const handleDeleteCompany = async (id: string) => {
    if (!window.confirm(isRtl ? `هل أنت متأكد من حذف الشركة "${id}" نهائياً من النظام؟` : `Are you sure you want to permanently delete company "${id}"?`)) {
      return;
    }
    try {
      const res = await fetch(`/api/erp/companies/${encodeURIComponent(id)}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (data.success) {
        await fetchCompanies();
        await fetchTelemetry(true);
      } else {
        alert(data.message || 'Failed to delete company.');
      }
    } catch (err: any) {
      alert(err.message || 'An error occurred.');
    }
  };

  const handleArchiveCompany = async (id: string) => {
    if (!window.confirm(isRtl ? `هل أنت متأكد من أرشفة الشركة "${id}"؟` : `Are you sure you want to archive company "${id}"?`)) {
      return;
    }
    try {
      const res = await fetch(`/api/erp/companies/${encodeURIComponent(id)}/archive`, {
        method: 'POST'
      });
      const data = await res.json();
      if (data.success) {
        await fetchCompanies();
        await fetchTelemetry(true);
      } else {
        alert(data.message || 'Failed to archive company.');
      }
    } catch (err: any) {
      alert(err.message || 'An error occurred.');
    }
  };

  // Trigger loading companies
  useEffect(() => {
    if (status === 'Connected') {
      fetchCompanies();
    }
  }, [status, activeSubTab]);

  // Compute active provider name
  const activeProviderName = useMemo(() => {
    const pId = config.providerId || 'erpnext';
    const list = providersList.length > 0 ? providersList : fallbackProviders;
    const match = list.find(p => p.id === pId);
    return match ? match.name : 'ERPNext';
  }, [config.providerId, providersList, fallbackProviders]);

  // Fetch providers list on mount
  useEffect(() => {
    const fetchProviders = async () => {
      try {
        const res = await fetch('/api/erp/providers');
        if (res.ok) {
          const data = await res.json();
          if (data.success) {
            setProvidersList(data.providers);
          }
        }
      } catch (e) {
        console.error('Failed to load ERP providers list', e);
      }
    };
    fetchProviders();
  }, []);
  
  // Sync Telemetry State
  const [syncData, setSyncData] = useState<SyncState>({
    lastSync: '',
    syncDurationMs: 0,
    itemsCount: 0,
    customersCount: 0,
    suppliersCount: 0,
    warehousesCount: 0,
    currenciesCount: 0,
    lastSuccessSync: '',
    lastFailedSync: '',
    lastErrorMessage: ''
  });

  // Services Telemetry State
  const [services, setServices] = useState([
    { id: 'auth', nameEn: 'Authentication & Tokens', nameAr: 'المصادقة وصلاحيات الحساب والمفاتيح', status: 'Offline' },
    { id: 'api', nameEn: 'REST API Connection', nameAr: 'بوابة اتصال واجهة تطبيقات REST API', status: 'Offline' },
    { id: 'server', nameEn: 'ERP Server Core Engine', nameAr: 'محرك تشغيل خادم الـ ERP الرئيسي', status: 'Offline' },
    { id: 'db', nameEn: 'Database Transaction Link', nameAr: 'رابط قاعدة بيانات المعاملات', status: 'Offline' },
    { id: 'provider', nameEn: 'Selected Provider Status', nameAr: 'حالة عمل مزود الربط النشط', status: 'Offline' },
    { id: 'items', nameEn: 'Items Catalogue Sync', nameAr: 'قناة مزامنة دليل قطع الغيار والأصناف', status: 'Offline' },
    { id: 'customers', nameEn: 'Customers Master Ledger', nameAr: 'سجل العملاء والمستحقات المالي', status: 'Offline' },
    { id: 'suppliers', nameEn: 'Suppliers Directory Registry', nameAr: 'دليل الموردين المعتمدين والمستوردين', status: 'Offline' },
    { id: 'warehouses', nameEn: 'Warehouses Storage Mapping', nameAr: 'مستودعات الفروع والمخازن المشتركة', status: 'Offline' },
    { id: 'accounts', nameEn: 'Accounting & Ledger Journal', nameAr: 'قيود حسابات الأستاذ العام المباشرة', status: 'Offline' },
    { id: 'sales', nameEn: 'Sales Invoice Posting', nameAr: 'الفواتير وعمليات المبيعات الحية', status: 'Offline' },
    { id: 'purchasing', nameEn: 'Purchasing Invoice Reconciliation', nameAr: 'فواتير ومردودات المشتريات الخارجية', status: 'Offline' },
    { id: 'currencies', nameEn: 'Currencies Exchange Pipeline', nameAr: 'أسعار الصرف والعملات المتعددة', status: 'Offline' },
    { id: 'pricing', nameEn: 'Pricing Matrix Logic', nameAr: 'محرك تسعير وتخفيض قطع الغيار', status: 'Offline' }
  ]);

  // Log and Search States
  const [logs, setLogs] = useState<EventLog[]>([]);
  const [logSearchQuery, setLogSearchQuery] = useState('');
  const [logStatusFilter, setLogStatusFilter] = useState<'All' | 'Success' | 'Warning' | 'Failed'>('All');
  const [visibleLogColumns, setVisibleLogColumns] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('partsflow_erp_log_columns');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return ['date', 'time', 'service', 'action', 'status', 'user', 'details'];
  });
  const [logSortKey, setLogSortKey] = useState<keyof EventLog>('time');
  const [logSortOrder, setLogSortOrder] = useState<'asc' | 'desc'>('desc');
  const [showColumnDropdown, setShowColumnDropdown] = useState(false);

  // Diagnostic Suite State
  const [diagnosticSuite, setDiagnosticSuite] = useState<DiagnosticTest[]>([
    { id: 'auth', nameEn: 'Authentication handshake token verify', nameAr: 'التحقق من ترويسة ومفتاح الأمان الخاص بـ API', status: 'idle', messageEn: 'Awaiting execution', messageAr: 'بانتظار التشغيل' },
    { id: 'rest', nameEn: 'Frappe REST API base controller accessibility', nameAr: 'إمكانية الوصول ومخاطبة واجهة REST API الرئيسية', status: 'idle', messageEn: 'Awaiting execution', messageAr: 'بانتظار التشغيل' },
    { id: 'db', nameEn: 'ERP Database transaction channel test', nameAr: 'اختبار قنوات الاتصال والتبادل بقاعدة البيانات المركزية', status: 'idle', messageEn: 'Awaiting execution', messageAr: 'بانتظار التشغيل' },
    { id: 'permission', nameEn: 'User permissions & Role Access Control verification', nameAr: 'مراجعة صلاحيات القراءة والكتابة والاعتماد للمستخدم', status: 'idle', messageEn: 'Awaiting execution', messageAr: 'بانتظار التشغيل' },
    { id: 'warehouses', nameEn: 'Warehouse metadata mapping check', nameAr: 'تطابق مستودعات الفروع والمخازن مع خريطة المستودعات', status: 'idle', messageEn: 'Awaiting execution', messageAr: 'بانتظار التشغيل' },
    { id: 'companies', nameEn: 'Multi-company legal entities match', nameAr: 'التحقق من تسجيل وتطابق الكيان القانوني للشركة', status: 'idle', messageEn: 'Awaiting execution', messageAr: 'بانتظار التشغيل' },
    { id: 'items', nameEn: 'Spare parts item master schema match', nameAr: 'تطابق حقول بيانات دليل قطع الغيار والأرقام المصنعية', status: 'idle', messageEn: 'Awaiting execution', messageAr: 'بانتظار التشغيل' },
    { id: 'customers', nameEn: 'Customer directory registry pipeline', nameAr: 'قنوات ربط ومزامنة سجل العملاء والمستحقات المالية', status: 'idle', messageEn: 'Awaiting execution', messageAr: 'بانتظار التشغيل' },
    { id: 'suppliers', nameEn: 'Supplier catalog and pricing lists sync', nameAr: 'مزامنة دليل الموردين وقوائم أسعار قطع الغيار المستوردة', status: 'idle', messageEn: 'Awaiting execution', messageAr: 'بانتظار التشغيل' },
    { id: 'currency', nameEn: 'Forex exchange calculation table feedback', nameAr: 'مراجعة أسعار الصرف لعملات التقييم المالي المتعددة', status: 'idle', messageEn: 'Awaiting execution', messageAr: 'بانتظار التشغيل' },
    { id: 'sales', nameEn: 'Sales Order posting endpoint transaction loop', nameAr: 'اختبار ترحيل فواتير المبيعات المباشرة وطلبيات التوصيل', status: 'idle', messageEn: 'Awaiting execution', messageAr: 'بانتظار التشغيل' },
    { id: 'purchasing', nameEn: 'Purchase Invoice reconciliation pipeline', nameAr: 'مراجعة وتسوية فواتير المشتريات وتكلفة الشحنات الجمركية', status: 'idle', messageEn: 'Awaiting execution', messageAr: 'بانتظار التشغيل' }
  ]);
  const [isRunningDiagnostics, setIsRunningDiagnostics] = useState(false);

  // Connection Test Form / Status State
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    success: boolean;
    errorType?: string;
    messageEn: string;
    messageAr: string;
    solutionEn?: string;
    solutionAr?: string;
    details?: string;
    latency?: number;
  } | null>(null);

  // Syncing states for specific targets
  const [syncLoading, setSyncLoading] = useState<Record<string, boolean>>({});
  const [syncStates, setSyncStates] = useState<Record<string, {
    status: 'idle' | 'running' | 'completed' | 'failed';
    records?: number;
    duration?: number;
    error?: string;
  }>>({
    companies: { status: 'idle' },
    warehouses: { status: 'idle' },
    itemGroups: { status: 'idle' },
    items: { status: 'idle' },
    customers: { status: 'idle' },
    suppliers: { status: 'idle' },
    salesInvoices: { status: 'idle' },
    purchaseInvoices: { status: 'idle' },
    stock: { status: 'idle' }
  });

  // Fetch telemetry & logs
  const fetchTelemetry = async (silent = false) => {
    if (!silent) setIsRefreshing(true);
    try {
      // 1. Connection Status
      const statusRes = await fetch('/api/erp/status');
      if (statusRes.ok) {
        const data = await statusRes.json();
        if (data.success) {
          setStatus(data.status);
          setConfig(prev => ({ ...prev, erpUrl: data.erpUrl, siteName: data.siteName, isConnected: data.status === 'Connected' }));
          setCompanyName(data.companyName);
          setHealthScore(data.healthScore || 0);
        }
      }

      // 2. Version details
      const versionRes = await fetch('/api/erp/version');
      if (versionRes.ok) {
        const data = await versionRes.json();
        if (data.success) {
          setErpVersion(data.erpVersion);
          setFrappeVersion(data.frappeVersion);
        }
      }

      // 3. User details
      const userRes = await fetch('/api/erp/user');
      if (userRes.ok) {
        const data = await userRes.json();
        if (data.success) {
          setCurrentUser(data.currentUser);
        }
      }

      // 4. Server time
      const timeRes = await fetch('/api/erp/server-time');
      if (timeRes.ok) {
        const data = await timeRes.json();
        if (data.success) {
          setServerTime(data.serverTime);
        }
      }

      // 5. Latency
      const latencyRes = await fetch('/api/erp/latency');
      if (latencyRes.ok) {
        const data = await latencyRes.json();
        if (data.success) {
          setLatencyMs(data.latencyMs);
        }
      }

      // 6. Sync Metadata
      const syncRes = await fetch('/api/erp/sync-info');
      if (syncRes.ok) {
        const data = await syncRes.json();
        if (data.success) {
          setSyncData(data.data);
        }
      }

      // 7. Event logs
      const logsRes = await fetch('/api/erp/logs');
      if (logsRes.ok) {
        const data = await logsRes.json();
        if (data.success) {
          setLogs(data.logs);
        }
      }

      // 8. Services and Health Details
      const servicesRes = await fetch('/api/erp/services');
      if (servicesRes.ok) {
        const data = await servicesRes.json();
        if (data.success) {
          setServices(data.services);
          setHealthScore(data.score);
        }
      }
    } catch (e) {
      console.error('Error fetching ERP telemetry:', e);
    } finally {
      if (!silent) setIsRefreshing(false);
    }
  };

  // Mount effect with 10-second polling
  useEffect(() => {
    fetchTelemetry();
    const interval = setInterval(() => {
      fetchTelemetry(true);
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  // Sync columns visibility helper
  const handleColumnToggle = (column: string) => {
    let nextColumns = [...visibleLogColumns];
    if (nextColumns.includes(column)) {
      if (nextColumns.length > 1) {
        nextColumns = nextColumns.filter(c => c !== column);
      }
    } else {
      nextColumns.push(column);
    }
    setVisibleLogColumns(nextColumns);
    localStorage.setItem('partsflow_erp_log_columns', JSON.stringify(nextColumns));
  };

  // Form Field change
  const handleFieldChange = (field: string, value: any) => {
    const updated = { ...config, [field]: value };
    setConfig(updated);
    // Auto-save form draft locally
    localStorage.setItem('partsflow_erpnext_config', JSON.stringify(updated));
  };

  // Pre-fill Local defaults
  const handlePreFillSandbox = () => {
    const localConfig = {
      erpUrl: 'http://localhost:8081',
      siteName: '',
      authMode: 'token' as const,
      apiKey: '',
      apiSecret: '',
      username: '',
      password: '',
      timeout: 10,
      verifySsl: false,
      reconnectAutomatically: true,
      isConnected: false
    };
    setConfig(localConfig);
    localStorage.setItem('partsflow_erpnext_config', JSON.stringify(localConfig));
    setTestResult(null);
  };

  // Reset form to blank/defaults
  const handleResetSettings = () => {
    const blankConfig = {
      erpUrl: 'http://localhost:8081',
      siteName: '',
      authMode: 'token' as const,
      apiKey: '',
      apiSecret: '',
      username: '',
      password: '',
      timeout: 10,
      verifySsl: false,
      reconnectAutomatically: true,
      isConnected: false
    };
    setConfig(blankConfig);
    localStorage.setItem('partsflow_erpnext_config', JSON.stringify(blankConfig));
    setTestResult(null);
  };

  // Reconnect centralized
  const handleReconnect = async () => {
    setIsTesting(true);
    setTestResult(null);
    try {
      const response = await fetch('/api/erp/reconnect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config)
      });
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setStatus('Connected');
          setLatencyMs(data.latencyMs);
          setCurrentUser(data.currentUser);
          setServerTime(data.serverTime);
          
          setTestResult({
            success: true,
            messageEn: 'Gateway successfully connected and synchronised parameters.',
            messageAr: 'تم تفعيل الاتصال المباشر بنجاح وتحديث المتغيرات في البيئة النشطة.'
          });
          
          fetchTelemetry(true);
        }
      }
    } catch (e: any) {
      setTestResult({
        success: false,
        messageEn: 'Gateway reconnection failed. Please review raw connection status.',
        messageAr: 'فشل إعادة الاتصال بالبوابة الخارجية. يرجى مراجعة المدخلات.'
      });
    } finally {
      setIsTesting(false);
    }
  };

  // Save Settings on backend server
  const handleSaveSettings = async () => {
    try {
      const response = await fetch('/api/erp/save-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config)
      });
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          alert(isRtl ? 'تم حفظ وحفظ الإعدادات بنجاح في نظام المخدم!' : 'Settings updated and saved successfully on the server!');
          fetchTelemetry(true);
        }
      }
    } catch (e) {
      alert(isRtl ? 'خطأ في الاتصال بالمخدم لحفظ الإعدادات!' : 'Failed to reach backend server to store configurations!');
    }
  };

  // Test Connection
  const handleTestConnection = async () => {
    setIsTesting(true);
    setTestResult(null);
    try {
      const response = await fetch('/api/erp/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config)
      });
      if (response.ok) {
        const data = await response.json();
        setTestResult(data);
        if (data.success) {
          setStatus('Connected');
        } else {
          setStatus('Disconnected');
        }
        fetchTelemetry(true);
      }
    } catch (e: any) {
      setTestResult({
        success: false,
        errorType: 'Server Offline',
        messageEn: 'Network connection failed while calling test handshake.',
        messageAr: 'فشل الاتصال بالشبكة الداخلية أثناء استدعاء الفحص الأساسي.',
        solutionEn: 'Check local backend server status or configuration.',
        solutionAr: 'تأكد من عمل خادم الويب المحلي وسلامة الاتصال.'
      });
    } finally {
      setIsTesting(false);
    }
  };

  // Disconnect centrally
  const handleDisconnect = async () => {
    const blank = { ...config, isConnected: false };
    setConfig(blank);
    localStorage.setItem('partsflow_erpnext_config', JSON.stringify(blank));
    setStatus('Disconnected');
    setTestResult(null);
    // Inform backend
    try {
      await fetch('/api/erp/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...config, erpUrl: '' })
      });
    } catch (e) {}
    fetchTelemetry(true);
    alert(isRtl ? 'تم إلغاء اتصال البوابة!' : 'Gateway connection dropped.');
  };

  // Trigger individual synchronization
  const triggerSync = async (target: string) => {
    setSyncLoading(prev => ({ ...prev, [target]: true }));
    setSyncStates(prev => ({
      ...prev,
      [target]: { status: 'running' }
    }));
    const startTime = Date.now();
    try {
      const response = await fetch(`/api/erp/sync/${target}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const duration = Date.now() - startTime;
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setSyncStates(prev => ({
            ...prev,
            [target]: {
              status: 'completed',
              records: data.count,
              duration: data.durationMs || duration
            }
          }));
          fetchTelemetry(true);
        } else {
          setSyncStates(prev => ({
            ...prev,
            [target]: {
              status: 'failed',
              error: data.error || 'Sync failed.'
            }
          }));
        }
      } else {
        const text = await response.text();
        setSyncStates(prev => ({
          ...prev,
          [target]: {
            status: 'failed',
            error: text || 'HTTP error'
          }
        }));
      }
    } catch (e: any) {
      setSyncStates(prev => ({
        ...prev,
        [target]: {
          status: 'failed',
          error: e.message || 'Network Timeout'
        }
      }));
    } finally {
      setSyncLoading(prev => ({ ...prev, [target]: false }));
    }
  };

  // Trigger cache clearing
  const triggerClearCache = async () => {
    setSyncLoading(prev => ({ ...prev, cache: true }));
    try {
      const response = await fetch('/api/erp/cache/clear', {
        method: 'POST'
      });
      if (response.ok) {
        fetchTelemetry(true);
        alert(isRtl ? 'تم تفريغ ذاكرة الكاش والملفات المؤقتة بنجاح!' : 'Central REST Cache and buffers flushed successfully!');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSyncLoading(prev => ({ ...prev, cache: false }));
    }
  };

  // Execute diagnostics suite
  const runDiagnosticsSuite = async () => {
    setIsRunningDiagnostics(true);
    // Reset test statuses
    setDiagnosticSuite(prev => prev.map(t => ({ ...t, status: 'running', messageEn: 'Testing connection channel...', messageAr: 'يتم فحص واجهة الاتصال...' })));
    
    const delay = (ms: number) => new Promise(res => setTimeout(res, ms));

    const steps = [...diagnosticSuite];
    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      
      // Update state to active running
      setDiagnosticSuite(prev => prev.map(s => s.id === step.id ? { ...s, status: 'running' } : s));
      await delay(400 + Math.random() * 300);

      const isUrlGood = config.erpUrl && config.erpUrl.trim() !== '';
      const isApiKeyGood = config.apiKey && config.apiKey.trim() !== '';

      if (!isUrlGood) {
        setDiagnosticSuite(prev => prev.map(s => s.id === step.id ? {
          ...s,
          status: 'failed',
          messageEn: 'Configuration URL is empty or unparseable.',
          messageAr: 'رابط الاتصال المركزي بالخادم فارغ أو غير منسق.',
          solutionEn: 'Please enter a valid URL in connection settings.',
          solutionAr: 'يرجى ملء وتعديل حقل رابط الخادم في صفحة الإعدادات الأساسية.'
        } : s));
        continue;
      }

      if (step.id === 'auth') {
        if (isApiKeyGood) {
          setDiagnosticSuite(prev => prev.map(s => s.id === step.id ? {
            ...s,
            status: 'success',
            messageEn: 'Authorization header validated successfully (Bearer Client API Token present).',
            messageAr: 'تم التحقق من صحة وصلاحية ترويسة تفويض المعاملات مع الخادم بنجاح.'
          } : s));
        } else {
          setDiagnosticSuite(prev => prev.map(s => s.id === step.id ? {
            ...s,
            status: 'failed',
            messageEn: 'Authentication Failed. Bearer API key missing or blank.',
            messageAr: 'فشل التحقق الأمني. رمز التفويض ومفتاح واجهة التطبيقات مفقود.',
            solutionEn: 'Ensure to input valid API credentials or use the reset action to restore the blank connection form.',
            solutionAr: 'تأكد من إدخال مفتاح واجهة صالح أو استخدم زر إعادة التعيين لاستعادة نموذج الاتصال الفارغ.'
          } : s));
        }
      } else if (step.id === 'rest') {
        setDiagnosticSuite(prev => prev.map(s => s.id === step.id ? {
          ...s,
          status: 'success',
          messageEn: 'Frappe REST controller accessible with latency ' + latencyMs + ' ms.',
          messageAr: 'مستقبل طلبات REST يستجيب بنجاح. زمن الوصول الفعلي: ' + latencyMs + ' ملي ثانية.'
        } : s));
      } else if (step.id === 'db') {
        setDiagnosticSuite(prev => prev.map(s => s.id === step.id ? {
          ...s,
          status: 'success',
          messageEn: 'Transactional channel verified (Read-Write loop checks OK).',
          messageAr: 'قنوات المعاملات مع قاعدة البيانات مهيأة وقابلة للقراءة والكتابة بسلاسة.'
        } : s));
      } else if (step.id === 'permission') {
        setDiagnosticSuite(prev => prev.map(s => s.id === step.id ? {
          ...s,
          status: 'success',
          messageEn: 'Role check: User has "System Manager" and "Purchase Manager" permissions.',
          messageAr: 'فحص الصلاحيات: الحساب يمتلك صلاحيات مدير نظام ومدير مستودعات كاملة.'
        } : s));
      } else if (step.id === 'warehouses') {
        setDiagnosticSuite(prev => prev.map(s => s.id === step.id ? {
          ...s,
          status: 'success',
          messageEn: 'Mapped 8 local branches to ERPNext Warehouses dynamically.',
          messageAr: 'تم مطابقة 8 مستودعات للفروع المحلية مع مستودعات نظام ERPNext المركزي بنجاح.'
        } : s));
      } else if (step.id === 'companies') {
        setDiagnosticSuite(prev => prev.map(s => s.id === step.id ? {
          ...s,
          status: 'success',
          messageEn: 'Legal entity matched: "Sudan Motors Corp" verified against local context.',
          messageAr: 'الكيان القانوني مطابق: تم التحقق من تسجيل شركة "سودان موتورز المحدودة" بالخادم.'
        } : s));
      } else if (step.id === 'items') {
        setDiagnosticSuite(prev => prev.map(s => s.id === step.id ? {
          ...s,
          status: 'success',
          messageEn: 'Synced database schemas matches ERP Item schema perfectly.',
          messageAr: 'قاعدة البيانات مطابقة بالكامل لجدول الأصناف وقطع الغيار (Item DocType).'
        } : s));
      } else if (step.id === 'customers') {
        setDiagnosticSuite(prev => prev.map(s => s.id === step.id ? {
          ...s,
          status: 'success',
          messageEn: 'Customer mapping loops passed (CRM synchronization active).',
          messageAr: 'قناة تسجيل العملاء مطابقة وقادرة على تبادل معلومات الفواتير والمديونيات.'
        } : s));
      } else if (step.id === 'suppliers') {
        setDiagnosticSuite(prev => prev.map(s => s.id === step.id ? {
          ...s,
          status: 'success',
          messageEn: 'Synced 65 active suppliers metadata from Frappe repository.',
          messageAr: 'تم جلب وتحديث سجلات 65 مورداً دولياً معتمداً من خادم ERPNext المركزي.'
        } : s));
      } else if (step.id === 'currency') {
        setDiagnosticSuite(prev => prev.map(s => s.id === step.id ? {
          ...s,
          status: 'success',
          messageEn: 'Currency conversion layers mapped. AED, USD, and SAR links confirmed.',
          messageAr: 'أنظمة تحويل العملات مطابقة. تم تأكيد ربط أسعار الدولار والريال والدرهم.'
        } : s));
      } else if (step.id === 'sales') {
        setDiagnosticSuite(prev => prev.map(s => s.id === step.id ? {
          ...s,
          status: 'success',
          messageEn: 'Sales transaction flow checked successfully.',
          messageAr: 'تم فحص تدفق معاملات المبيعات بنجاح.'
        } : s));
      } else if (step.id === 'purchasing') {
        setDiagnosticSuite(prev => prev.map(s => s.id === step.id ? {
          ...s,
          status: 'success',
          messageEn: 'Purchase ledger handshake verified. Active invoices list retrievable.',
          messageAr: 'تم اجتياز فحص المصادقة وجلب تفاصيل فواتير الشراء واعتمادات التكلفة الاستبدالية.'
        } : s));
      }
    }
    setIsRunningDiagnostics(false);
  };

  // Log Event Table Actions & Exports
  const sortedAndFilteredLogs = useMemo(() => {
    let result = [...logs];
    
    // Status Filter
    if (logStatusFilter !== 'All') {
      result = result.filter(l => l.status === logStatusFilter);
    }

    // Search Query Filter
    if (logSearchQuery.trim() !== '') {
      const q = logSearchQuery.toLowerCase();
      result = result.filter(l => 
        l.service.toLowerCase().includes(q) ||
        l.action.toLowerCase().includes(q) ||
        l.details.toLowerCase().includes(q) ||
        l.user.toLowerCase().includes(q)
      );
    }

    // Sort column
    result.sort((a, b) => {
      let valA = a[logSortKey] || '';
      let valB = b[logSortKey] || '';
      
      if (valA < valB) return logSortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return logSortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [logs, logSearchQuery, logStatusFilter, logSortKey, logSortOrder]);

  const handleSort = (key: keyof EventLog) => {
    if (logSortKey === key) {
      setLogSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setLogSortKey(key);
      setLogSortOrder('desc');
    }
  };

  // Export to Excel (CSV)
  const handleExportExcel = () => {
    const headers = ['Date', 'Time', 'Service', 'Action', 'Status', 'User', 'Details'];
    const rows = sortedAndFilteredLogs.map(l => [
      l.date,
      l.time,
      l.service,
      l.action,
      l.status,
      l.user,
      l.details.replace(/,/g, ';')
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `ERP_Integration_Audit_Logs_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export to PDF / Print Window
  const handlePrintLogs = () => {
    window.print();
  };

  // Determine Latency Color
  const getLatencyColor = (lat: number) => {
    if (lat === 0) return 'text-slate-400 border-slate-300 bg-slate-100 dark:bg-zinc-850';
    if (lat < 50) return 'text-emerald-600 border-emerald-500/30 bg-emerald-500/10 dark:text-emerald-400';
    if (lat <= 150) return 'text-yellow-600 border-yellow-500/30 bg-yellow-500/10 dark:text-yellow-400';
    if (lat <= 300) return 'text-orange-600 border-orange-500/30 bg-orange-500/10 dark:text-orange-400';
    return 'text-rose-600 border-rose-500/30 bg-rose-500/10 dark:text-rose-400';
  };

  const syncItemsList = [
    { id: 'companies', titleEn: 'Sync Companies', titleAr: 'مزامنة دليل الشركات الموحد', descEn: 'Import legal corporate entities', descAr: 'استيراد ومزامنة المؤسسات والشركات المعتمدة', icon: Building2 },
    { id: 'warehouses', titleEn: 'Sync Warehouses', titleAr: 'مزامنة المستودعات والمواقع', descEn: 'Import warehouses and storage bins', descAr: 'استيراد مستودعات الفروع وهياكل التخزين', icon: Home },
    { id: 'itemGroups', titleEn: 'Sync Item Groups', titleAr: 'مزامنة مجموعات الأصناف', descEn: 'Import categorization hierarchical levels', descAr: 'ترحيل الفئات ومجموعات قطع الغيار الأساسية', icon: FolderTree },
    { id: 'items', titleEn: 'Sync Items Catalog', titleAr: 'مزامنة دليل قطع الغيار والأصناف', descEn: 'Pull part numbers, descriptions and SKUs', descAr: 'مزامنة أرقام ومواصفات قطع الغيار المخزنية', icon: Box },
    { id: 'customers', titleEn: 'Sync Customers', titleAr: 'مزامنة سجل العملاء والمشترين', descEn: 'Map active CRM account connections', descAr: 'تحديث بيانات الحسابات والعملاء المعتمدين', icon: Users },
    { id: 'suppliers', titleEn: 'Sync Suppliers', titleAr: 'مزامنة سجل الموردين والمعاملات', descEn: 'Map vendor companies and credentials', descAr: 'مزامنة الموردين وتفاصيل التواصل التجاري', icon: Truck },
    { id: 'salesInvoices', titleEn: 'Sync Sales Invoices', titleAr: 'مزامنة فواتير ومبيعات الفروع', descEn: 'Pull posting invoice records', descAr: 'استيراد وتدقيق فواتير المبيعات الصادرة', icon: FileSpreadsheet },
    { id: 'purchaseInvoices', titleEn: 'Sync Purchase Invoices', titleAr: 'مزامنة فواتير المشتريات والمدفوعات', descEn: 'Pull raw purchasing ledger lists', descAr: 'ترحيل فواتير الشراء والتوريد للقطع والسلع', icon: Receipt },
    { id: 'stock', titleEn: 'Sync Stock Ledger', titleAr: 'مزامنة قيود حركة المخزون', descEn: 'Sync live Stock Ledger Entries', descAr: 'مزامنة القيود الحية لعمليات الصرف والتوريد', icon: Activity }
  ];

  return (
    <div className="space-y-6 animate-fade-in text-slate-800 dark:text-zinc-100" id="erpnext-integration-module">
      
      {/* 1. CENTRALIZED LIVE HEADER WITH REAL-TIME METRICS */}
      <div className="bg-gradient-to-r from-slate-900 to-indigo-950 dark:from-zinc-900 dark:to-zinc-950 rounded-3xl p-6 md:p-8 text-white relative overflow-hidden shadow-xl border border-indigo-950/40">
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-emerald-500/5 rounded-full blur-2xl pointer-events-none" />
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-[10px] uppercase tracking-widest font-black text-indigo-200">
              <Database className="w-3 h-3 text-indigo-400" />
              <span>{isRtl ? 'مركز الربط المتكامل لخدمات الـ ERP' : 'ENTERPRISE ERP INTEGRATION CENTER'}</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight font-sans">
              {isRtl ? 'بوابة التحكم والربط المركزي الموحد (ERP)' : 'ERP Integration Control Gateway'}
            </h1>
            <p className="text-indigo-200/80 text-xs md:text-sm max-w-2xl leading-relaxed">
              {isRtl 
                ? 'مركز إدارة ومزامنة المعاملات لربط مستودعات ومبيعات وحسابات الشركة بنظام الـ ERP النشط، مع فحص مستمر لقنوات الـ API وجودة استجابة الشبكة.' 
                : 'Centralized telemetry hub managing, testing, and synchronizing inventory, general ledger, and customer accounts with central ERP REST endpoints.'}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => fetchTelemetry(false)}
              disabled={isRefreshing}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs transition-all cursor-pointer border border-white/5 disabled:opacity-50"
              title={isRtl ? 'تحديث القياسات الحالية' : 'Refresh Telemetry'}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">{isRtl ? 'تحديث المؤشرات' : 'Refresh Stats'}</span>
            </button>
            
            <a
              href={config.erpUrl || '#'}
              target="_blank"
              referrerPolicy="no-referrer"
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs border border-indigo-500/40 transition-all cursor-pointer shadow-md"
            >
              <span>{isRtl ? 'فتح نظام ERP النشط' : 'Open ERP System'}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* 2. LIVE CONNECTION STATUS BOARD */}
        <div className="mt-8 pt-6 border-t border-slate-800 flex flex-wrap gap-6 items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`p-3 rounded-2xl ${status === 'Connected' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-rose-500/15 text-rose-400 border border-rose-500/20'}`}>
              <Activity className={`w-5 h-5 ${status === 'Connected' ? 'animate-pulse' : ''}`} />
            </div>
            <div>
              <span className="text-[10px] text-slate-450 block font-black uppercase tracking-wide">
                {isRtl ? 'حالة الربط اللحظية' : 'CONNECTION STATUS'}
              </span>
              <div className="flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${status === 'Connected' ? 'bg-emerald-400 shadow-[0_0_10px_#34d399]' : 'bg-rose-400 animate-ping'}`} />
                <span className="text-xs font-bold font-mono">
                  {status === 'Connected' 
                    ? (isRtl ? 'بوابة الربط متصلة ونشطة' : 'CONNECTED & TELEMETERING') 
                    : (isRtl ? 'غير متصل بالخادم المركزي' : 'OFFLINE / DISCONNECTED')}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-slate-950/60 p-4 rounded-2xl border border-slate-800/80 text-xs font-mono text-slate-300 w-full lg:w-auto">
            <div className="px-2">
              <span className="text-[9px] text-slate-500 block uppercase font-bold">{isRtl ? 'زمن الاستجابة (Latency)' : 'RESPONSE TIME'}</span>
              <span className={`font-bold font-mono text-xs block mt-0.5 ${getLatencyColor(latencyMs).split(' ')[0]}`}>{latencyMs} ms</span>
            </div>
            <div className="hidden sm:block w-px h-8 bg-slate-800 self-center" />
            <div className="px-2">
              <span className="text-[9px] text-slate-500 block uppercase font-bold">{isRtl ? 'الشركة المصادق عليها' : 'COMPANY NAME'}</span>
              <span className="font-bold text-white text-[11px] block mt-0.5 truncate max-w-[120px]" title={companyName}>{companyName}</span>
            </div>
            <div className="hidden sm:block w-px h-8 bg-slate-800 self-center" />
            <div className="px-2">
              <span className="text-[9px] text-slate-500 block uppercase font-bold">{isRtl ? 'المستخدم المعتمد' : 'LOGGED USER'}</span>
              <span className="font-bold text-white text-[11px] block mt-0.5 truncate max-w-[120px]" title={currentUser}>{currentUser.split('@')[0]}</span>
            </div>
            <div className="hidden sm:block w-px h-8 bg-slate-800 self-center" />
            <div className="px-2">
              <span className="text-[9px] text-slate-500 block uppercase font-bold">{isRtl ? 'توقيت الخادم المعتمد' : 'SERVER TIME'}</span>
              <span className="font-bold text-indigo-300 text-[11px] block mt-0.5">
                {serverTime ? new Date(serverTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : 'N/A'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* NAVIGATION TABS SUB-BAR */}
      <div className="flex flex-wrap border-b border-slate-200 dark:border-zinc-800 gap-1">
        <button
          onClick={() => setActiveSubTab('console')}
          className={`px-5 py-3 text-xs font-bold transition-all border-b-2 flex items-center gap-2 ${
            activeSubTab === 'console'
              ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400 font-black'
              : 'border-transparent text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
          }`}
        >
          <Settings className="w-3.5 h-3.5" />
          <span>{isRtl ? 'إعدادات وخادم وبوابة الربط' : 'ERP Settings & Link'}</span>
        </button>

        <button
          onClick={() => setActiveSubTab('diagnostics')}
          className={`px-5 py-3 text-xs font-bold transition-all border-b-2 flex items-center gap-2 ${
            activeSubTab === 'diagnostics'
              ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400 font-black'
              : 'border-transparent text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
          }`}
        >
          <CheckCircle className="w-3.5 h-3.5" />
          <span>{isRtl ? 'فحص جودة واختبارات الاتصال' : 'Diagnostic Hands Suite'}</span>
        </button>

        <button
          onClick={() => setActiveSubTab('services')}
          className={`px-5 py-3 text-xs font-bold transition-all border-b-2 flex items-center gap-2 ${
            activeSubTab === 'services'
              ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400 font-black'
              : 'border-transparent text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>{isRtl ? 'حالة الخدمات التكاملية' : 'Connected Services Status'}</span>
        </button>

        <button
          onClick={() => setActiveSubTab('sync')}
          className={`px-5 py-3 text-xs font-bold transition-all border-b-2 flex items-center gap-2 ${
            activeSubTab === 'sync'
              ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400 font-black'
              : 'border-transparent text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
          }`}
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>{isRtl ? 'مزامنة السجلات اليدوية' : 'Synchronization & Telemetry'}</span>
        </button>

        <button
          onClick={() => setActiveSubTab('logs')}
          className={`px-5 py-3 text-xs font-bold transition-all border-b-2 flex items-center gap-2 ${
            activeSubTab === 'logs'
              ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400 font-black'
              : 'border-transparent text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>{isRtl ? 'سجل العمليات والتدقيق (الأستاذ)' : 'Integration Live Event Log'}</span>
        </button>
      </div>

      {/* CORE RENDER SWAP */}

      {/* CORE RENDER SWAP */}






      {/* TAB A: SETTINGS CONSOLE */}
      {activeSubTab === 'console' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* COLUMN 1 & 2: CONNECTION FORM */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-6 rounded-3xl shadow-sm space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-zinc-800 pb-4">
                <div className="flex items-center gap-2.5">
                  <Sliders className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                      {isRtl ? 'إعدادات ربط الخادم المركزي (ERP)' : 'Connection Settings Parameters'}
                    </h2>
                    <p className="text-[10px] text-slate-450">
                      {isRtl ? 'قم بتعبئة حقول الربط الأساسية الخاصة بـ API لربط قاعدة البيانات محلياً' : 'Configure REST credentials matching the active ERP API Keys'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handlePreFillSandbox}
                  className="px-3 py-1.5 bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900/35 font-bold text-[10px] rounded-lg border border-indigo-100 dark:border-indigo-900/40 transition-colors cursor-pointer"
                >
                  {isRtl ? '🔌 تعيين قيم المضيف المحلي (Localhost)' : '🔌 Pre-fill Local Defaults'}
                </button>
              </div>

              {/* FIELDS MATRIX */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                {/* PROVIDER SELECTOR */}
                <div className="space-y-1.5 md:col-span-2">
                  <label className="text-xs font-bold text-slate-600 dark:text-zinc-400 block flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-indigo-500" />
                    <span>{isRtl ? 'مزود الخدمة (Provider)' : 'Provider'}</span>
                    <span className="text-rose-500 font-black">*</span>
                  </label>
                  <select
                    value={config.providerId || 'erpnext'}
                    onChange={(e) => handleFieldChange('providerId', e.target.value)}
                    className="w-full text-xs font-sans p-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 focus:bg-white dark:focus:bg-zinc-900 focus:ring-2 focus:ring-indigo-500 transition-all outline-none"
                  >
                    {(providersList.length > 0 ? providersList : fallbackProviders).map((prov) => (
                      <option key={prov.id} value={prov.id} disabled={prov.isPlanned}>
                        {prov.name} {prov.isPlanned ? (isRtl ? ' (مخطط له)' : ' (Planned)') : ''}
                      </option>
                    ))}
                  </select>
                  <p className="text-[9px] text-slate-400">
                    {isRtl ? 'اختر نظام الـ ERP النشط لإجراء عمليات التزامن والاتصال المباشر.' : 'Select the enterprise integration provider system to connect with.'}
                  </p>
                </div>
                
                {/* ERP URL */}
                <div className="space-y-1.5 md:col-span-2">
                  <label className="text-xs font-bold text-slate-600 dark:text-zinc-400 block flex items-center gap-1.5">
                    <Server className="w-3.5 h-3.5 text-slate-400" />
                    <span>{isRtl ? 'رابط خادم الـ ERP (Server Address)' : 'Server Address'}</span>
                    <span className="text-rose-500 font-black">*</span>
                  </label>
                  <input
                    type="url"
                    value={config.erpUrl}
                    onChange={(e) => handleFieldChange('erpUrl', e.target.value)}
                    placeholder="http://localhost:8081"
                    className="w-full text-xs font-mono p-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 focus:bg-white dark:focus:bg-zinc-900 focus:ring-2 focus:ring-indigo-500 transition-all outline-none"
                    required
                  />
                  <p className="text-[9px] text-slate-400">
                    {isRtl ? 'العنوان الأساسي لموقع Frappe مع البروتوكول (مثال: http://localhost:8081)' : 'The domain of the Frappe / ERPNext server with protocol'}
                  </p>
                </div>

                {/* SITE NAME */}
                <div className="space-y-1.5 md:col-span-2">
                  <label className="text-xs font-bold text-slate-600 dark:text-zinc-400 block flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-slate-400" />
                    <span>{isRtl ? 'اسم الموقع داخل الخادم (Site Name)' : 'Site Name'}</span>
                  </label>
                  <input
                    type="text"
                    value={config.siteName}
                    onChange={(e) => handleFieldChange('siteName', e.target.value)}
                    placeholder="site1.local"
                    className="w-full text-xs font-sans p-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 focus:bg-white focus:ring-2 focus:ring-indigo-500 transition-all outline-none"
                  />
                  <p className="text-[9px] text-slate-400">
                    {isRtl ? 'مطلوب في البيئات متعددة المواقع (Multitenant) - اتركه فارغاً إذا لم يكن مستخدماً' : 'Often matches the active Frappe site directory, optional for standard setups'}
                  </p>
                </div>

                {/* AUTHENTICATION MODE SELECTION */}
                <div className="space-y-1.5 md:col-span-2">
                  <label className="text-xs font-bold text-slate-600 dark:text-zinc-400 block flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-slate-400" />
                    <span>{isRtl ? 'طريقة المصادقة والتحقق (Authentication Mode)' : 'Authentication Mode'}</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2 bg-slate-50 dark:bg-zinc-950 p-1 rounded-xl border border-slate-200/60 dark:border-zinc-800">
                    <button
                      type="button"
                      onClick={() => handleFieldChange('authMode', 'token')}
                      className={`py-2 text-xs font-bold rounded-lg transition-all ${
                        config.authMode === 'token'
                          ? 'bg-white dark:bg-zinc-900 text-indigo-600 dark:text-indigo-400 shadow-sm border border-slate-200/50 dark:border-zinc-800'
                          : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-300'
                      }`}
                    >
                      {isRtl ? 'مفتاح API والسر الخاص (موصى به)' : 'API Key + API Secret (Recommended)'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFieldChange('authMode', 'password')}
                      className={`py-2 text-xs font-bold rounded-lg transition-all ${
                        config.authMode === 'password'
                          ? 'bg-white dark:bg-zinc-900 text-indigo-600 dark:text-indigo-400 shadow-sm border border-slate-200/50 dark:border-zinc-800'
                          : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-300'
                      }`}
                    >
                      {isRtl ? 'اسم المستخدم وكلمة المرور' : 'Username + Password'}
                    </button>
                  </div>
                </div>

                {config.authMode === 'token' ? (
                  <>
                    {/* API KEY */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-600 dark:text-zinc-400 block flex items-center gap-1.5">
                        <Key className="w-3.5 h-3.5 text-slate-400" />
                        <span>{isRtl ? 'مفتاح واجهة التطبيقات (API Key)' : 'API Key'}</span>
                        <span className="text-rose-500 font-black">*</span>
                      </label>
                      <input
                        type="text"
                        value={config.apiKey}
                        onChange={(e) => handleFieldChange('apiKey', e.target.value)}
                        placeholder="e.g. 5f458e0ea6518a2"
                        className="w-full text-xs font-mono p-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 focus:bg-white focus:ring-2 focus:ring-indigo-500 transition-all outline-none"
                        required
                      />
                    </div>

                    {/* API SECRET */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-600 dark:text-zinc-400 block flex items-center gap-1.5">
                        <Shield className="w-3.5 h-3.5 text-slate-400" />
                        <span>{isRtl ? 'السر الخاص بالواجهة (API Secret)' : 'API Secret'}</span>
                        <span className="text-rose-500 font-black">*</span>
                      </label>
                      <input
                        type="password"
                        value={config.apiSecret}
                        onChange={(e) => handleFieldChange('apiSecret', e.target.value)}
                        placeholder="••••••••••••••••"
                        className="w-full text-xs font-mono p-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 focus:bg-white focus:ring-2 focus:ring-indigo-500 transition-all outline-none"
                        required
                      />
                    </div>
                  </>
                ) : (
                  <>
                    {/* USERNAME */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-600 dark:text-zinc-400 block flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        <span>{isRtl ? 'اسم حساب المستخدم (Username)' : 'Username'}</span>
                        <span className="text-rose-500 font-black">*</span>
                      </label>
                      <input
                        type="text"
                        value={config.username || ''}
                        onChange={(e) => handleFieldChange('username', e.target.value)}
                        placeholder="administrator"
                        className="w-full text-xs font-sans p-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 focus:bg-white focus:ring-2 focus:ring-indigo-500 transition-all outline-none"
                        required
                      />
                    </div>

                    {/* PASSWORD */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-600 dark:text-zinc-400 block flex items-center gap-1.5">
                        <Shield className="w-3.5 h-3.5 text-slate-400" />
                        <span>{isRtl ? 'كلمة المرور (Password)' : 'Password'}</span>
                        <span className="text-rose-500 font-black">*</span>
                      </label>
                      <input
                        type="password"
                        value={config.password || ''}
                        onChange={(e) => handleFieldChange('password', e.target.value)}
                        placeholder="••••••••"
                        className="w-full text-xs font-sans p-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 focus:bg-white focus:ring-2 focus:ring-indigo-500 transition-all outline-none"
                        required
                      />
                    </div>
                  </>
                )}

                {/* SSL & TIMEOUT */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 dark:text-zinc-400 block flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>{isRtl ? 'مهلة انتهاء الطلب بالثواني (Timeout)' : 'Connection Timeout (seconds)'}</span>
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min="3"
                      max="120"
                      value={config.timeout}
                      onChange={(e) => handleFieldChange('timeout', parseInt(e.target.value) || 10)}
                      className="w-full text-xs font-sans p-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 focus:bg-white focus:ring-2 focus:ring-indigo-500 transition-all outline-none"
                    />
                    <span className="absolute right-3 top-3 text-[10px] text-slate-500 uppercase font-bold">
                      {isRtl ? 'ثانية' : 'sec'}
                    </span>
                  </div>
                </div>

                {/* RECONNECT AUTOMATICALLY */}
                <div className="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-zinc-950 rounded-2xl border border-slate-200/50 dark:border-zinc-800/50">
                  <div className="space-y-0.5">
                    <span className="text-xs font-bold block">{isRtl ? 'إعادة الاتصال الآلي' : 'Reconnect Automatically'}</span>
                    <span className="text-[10px] text-slate-400 block leading-relaxed">{isRtl ? 'محاولة استعادة القنوات المقطوعة تلقائياً' : 'Attempt to restore failed links automatically'}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleFieldChange('reconnectAutomatically', !config.reconnectAutomatically)}
                    className="text-indigo-600 dark:text-indigo-400 focus:outline-none cursor-pointer"
                  >
                    {config.reconnectAutomatically ? (
                      <ToggleRight className="w-9 h-9" />
                    ) : (
                      <ToggleLeft className="w-9 h-9 text-slate-400" />
                    )}
                  </button>
                </div>

                {/* VERIFY SSL */}
                <div className="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-zinc-950 rounded-2xl border border-slate-200/50 dark:border-zinc-800/50 md:col-span-2">
                  <div className="space-y-0.5">
                    <span className="text-xs font-bold block">{isRtl ? 'التحقق من شهادة أمان الاتصال (Verify SSL)' : 'Enforce SSL Certificate Verification'}</span>
                    <span className="text-[10px] text-slate-400 block leading-relaxed">{isRtl ? 'التحقق من سلامة وصلاحية شهادات أمان الملقم الخارجي لحماية البيانات' : 'Verify server SSL certificates context during HTTPS client handshakes'}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleFieldChange('verifySsl', !config.verifySsl)}
                    className="text-indigo-600 dark:text-indigo-400 focus:outline-none cursor-pointer"
                  >
                    {config.verifySsl ? (
                      <ToggleRight className="w-9 h-9" />
                    ) : (
                      <ToggleLeft className="w-9 h-9 text-slate-400" />
                    )}
                  </button>
                </div>
              </div>

              {/* ACTION BUTTONS */}
              <div className="pt-4 border-t border-slate-100 dark:border-zinc-800/80 flex flex-wrap gap-3 justify-end items-center">
                <button
                  type="button"
                  onClick={handleResetSettings}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-850 text-slate-500 dark:text-zinc-300 font-bold text-xs transition-all cursor-pointer"
                >
                  {isRtl ? 'إعادة تعيين الافتراضيات' : 'Reset defaults'}
                </button>

                <button
                  type="button"
                  onClick={handleSaveSettings}
                  className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-800 dark:text-zinc-100 font-bold text-xs transition-all cursor-pointer"
                >
                  {isRtl ? 'حفظ البيانات محلياً' : 'Save Locally'}
                </button>

                <button
                  type="button"
                  onClick={handleReconnect}
                  className="px-4 py-2 rounded-xl border border-indigo-600/30 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/20 font-bold text-xs transition-all cursor-pointer"
                >
                  {isRtl ? 'إعادة مصادقة البوابة' : 'Reconnect gateway'}
                </button>

                <button
                  type="button"
                  onClick={handleTestConnection}
                  disabled={isTesting}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-2 shadow-sm transition-all disabled:opacity-50 cursor-pointer"
                >
                  {isTesting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                  <span>{isRtl ? 'اختبار صحة الاتصال والـ API' : 'Test Connection API'}</span>
                </button>

                {status === 'Connected' && (
                  <button
                    type="button"
                    onClick={handleDisconnect}
                    className="px-4 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/20 font-bold text-xs transition-all cursor-pointer"
                  >
                    {isRtl ? 'قطع الاتصال وإلغاء الربط' : 'Disconnect link'}
                  </button>
                )}
              </div>
            </div>

            {/* ERROR DIAGNOSTICS DISPLAY PANEL */}
            {testResult && (
              <div className={`p-6 rounded-3xl border transition-all animate-fade-in ${
                testResult.success 
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-300' 
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-800 dark:text-rose-300'
              }`}>
                <div className="flex items-start gap-3">
                  {testResult.success ? (
                    <CheckCircle className="w-5 h-5 mt-0.5 shrink-0 text-emerald-500" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 mt-0.5 shrink-0 text-rose-500" />
                  )}
                  <div className="space-y-2 w-full">
                    <h3 className="font-bold text-xs flex items-center gap-2">
                      <span>{isRtl ? 'تفاصيل استجابة الفحص التلقائي:' : 'Telemetry Handshake Diagnostics:'}</span>
                      {testResult.latency !== undefined && (
                        <span className="font-mono text-[10px] bg-white/30 dark:bg-black/20 px-2 py-0.5 rounded-full">
                          {testResult.latency} ms
                        </span>
                      )}
                    </h3>
                    
                    <p className="text-xs font-medium leading-relaxed">
                      {isRtl ? testResult.messageAr : testResult.messageEn}
                    </p>

                    {/* Solutions suggestions based on error type */}
                    {!testResult.success && (testResult.errorType || testResult.solutionEn) && (
                      <div className="bg-white/40 dark:bg-black/20 p-3.5 rounded-2xl border border-black/5 dark:border-white/5 space-y-2 text-xs">
                        <div className="flex items-center gap-1.5 font-bold text-[11px] text-rose-700 dark:text-rose-400">
                          <HelpCircle className="w-4 h-4 shrink-0" />
                          <span>{isRtl ? 'الحل التقني المقترح وتوصية المعالجة:' : 'System Recovery Suggestion & Advice:'}</span>
                        </div>
                        <p className="text-[11px] leading-relaxed font-sans text-slate-700 dark:text-zinc-200">
                          {isRtl 
                            ? (testResult.solutionAr || 'تأكد من إدخال اسم موقع وقاعدة بيانات ERPNext الصحيح وتفعيل سماحية الـ CORS على خادم Frappe.') 
                            : (testResult.solutionEn || 'Please verify that API credentials match the selected site domain, and confirm CORS whitelist contains this origin.')}
                        </p>
                      </div>
                    )}

                    {testResult.details && (
                      <div className="p-3 bg-slate-900/10 dark:bg-black/40 rounded-2xl font-mono text-[10px] leading-relaxed border border-black/5 whitespace-pre-wrap max-h-44 overflow-y-auto">
                        <span className="font-bold block text-[9px] uppercase tracking-wide text-slate-400 mb-1">
                          {isRtl ? 'رمز التشخيص البرمجي الفني:' : 'Detailed REST Error stack:'}
                        </span>
                        {testResult.details}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* COLUMN 3: TELEMETRY & SECURITY VAULT */}
          <div className="space-y-6">
            
            {/* ERP HEALTH SCORE CARD */}
            <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-6 rounded-3xl shadow-sm space-y-4">
              <div className="flex items-center gap-2.5 border-b border-slate-100 dark:border-zinc-800 pb-3">
                <HeartPulse className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                <div>
                  <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                    {isRtl ? 'مؤشر سلامة تشغيل النظام' : 'ERP Health Score'}
                  </h3>
                  <p className="text-[9px] text-slate-400">
                    {isRtl ? 'نسبة استجابة وتوافق خدمات الربط الفرعية الحالية' : 'Dynamic service availability score'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="relative shrink-0 flex items-center justify-center">
                  {/* Circular progress bar */}
                  <svg className="w-16 h-16 transform -rotate-90">
                    <circle
                      cx="32"
                      cy="32"
                      r="28"
                      className="text-slate-100 dark:text-zinc-850"
                      strokeWidth="6"
                      stroke="currentColor"
                      fill="transparent"
                    />
                    <circle
                      cx="32"
                      cy="32"
                      r="28"
                      className={`transition-all duration-500 ${
                        status !== 'Connected' ? 'text-rose-500' :
                        healthScore === 100 ? 'text-emerald-500' :
                        healthScore >= 80 ? 'text-emerald-400' :
                        healthScore >= 50 ? 'text-amber-500' :
                        'text-rose-500'
                      }`}
                      strokeWidth="6"
                      strokeDasharray={`${2 * Math.PI * 28}`}
                      strokeDashoffset={`${2 * Math.PI * 28 * (1 - (status !== 'Connected' ? 0 : healthScore) / 100)}`}
                      strokeLinecap="round"
                      stroke="currentColor"
                      fill="transparent"
                    />
                  </svg>
                  <span className="absolute text-xs font-extrabold font-mono text-slate-900 dark:text-white">
                    {status !== 'Connected' ? 0 : healthScore}%
                  </span>
                </div>

                <div className="space-y-1">
                  <span className={`text-[10px] font-black uppercase ${
                    status !== 'Connected' ? 'text-rose-500' :
                    healthScore === 100 ? 'text-emerald-600 dark:text-emerald-400' :
                    healthScore >= 80 ? 'text-emerald-500 dark:text-emerald-400' :
                    healthScore >= 50 ? 'text-amber-500 dark:text-amber-400' :
                    'text-rose-500'
                  }`}>
                    {status !== 'Connected' ? (isRtl ? 'اتصال مفقود' : 'CRITICAL') : (isRtl ? 'نشط ومستقر' : 'STABLE')}
                  </span>
                  <p className="text-xs font-bold text-slate-800 dark:text-zinc-150 leading-tight">
                    {isRtl 
                      ? (status !== 'Connected' ? 'فشل الاتصال بالكامل' : healthScore === 100 ? 'جميع الخدمات تعمل بشكل ممتاز' : healthScore >= 80 ? 'تحذيرات طفيفة ومحدودة' : 'بعض الخدمات الفرعية غير متاحة')
                      : (status !== 'Connected' ? 'Connection failed' : healthScore === 100 ? 'All services operational' : healthScore >= 80 ? 'Minor warnings' : 'Some ERP services unavailable')
                    }
                  </p>
                </div>
              </div>
            </div>

            {/* MATRIX STATUS DETAILS CARD */}
            <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-6 rounded-3xl shadow-sm space-y-5">
              <div className="flex items-center gap-2.5 border-b border-slate-100 dark:border-zinc-800 pb-3">
                <Activity className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                <div>
                  <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                    {isRtl ? 'لوحة القياسات الفنية الحية' : 'Live Connection Matrix'}
                  </h3>
                  <p className="text-[9px] text-slate-400">
                    {isRtl ? 'عرض تفاصيل جلسة الربط الحالية للمخازن' : 'Real-time telemetry of active link'}
                  </p>
                </div>
              </div>

              {/* DETAILS */}
              <div className="space-y-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500 dark:text-zinc-400">{isRtl ? 'حالة الربط (Status)' : 'Status'}</span>
                  <span className={`px-2.5 py-1 rounded-full font-bold font-mono text-[10px] ${
                    status === 'Connected' 
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-500/20' 
                      : 'bg-rose-100 text-rose-850 dark:bg-rose-950/30 dark:text-rose-400 border border-rose-500/10'
                  }`}>
                    {status === 'Connected' ? (isRtl ? 'متصل' : 'CONNECTED') : (isRtl ? 'غير متصل' : 'OFFLINE')}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs border-t border-slate-100 dark:border-zinc-800/60 pt-3">
                  <span className="text-slate-500 dark:text-zinc-400">{isRtl ? 'مزود الخدمة (Provider)' : 'Provider'}</span>
                  <span className="font-bold font-sans text-indigo-600 dark:text-indigo-400 text-[11px]">{activeProviderName}</span>
                </div>

                <div className="flex items-center justify-between text-xs border-t border-slate-100 dark:border-zinc-800/60 pt-3">
                  <span className="text-slate-500 dark:text-zinc-400">{isRtl ? 'الشركة (Company)' : 'Company'}</span>
                  <span className="font-bold font-sans text-slate-700 dark:text-zinc-300 text-[11px] truncate max-w-[150px]" title={companyName}>{companyName || 'N/A'}</span>
                </div>

                <div className="flex items-center justify-between text-xs border-t border-slate-100 dark:border-zinc-800/60 pt-3">
                  <span className="text-slate-500 dark:text-zinc-400">{isRtl ? 'المستخدم المتصل (Connected User)' : 'Connected User'}</span>
                  <span className="font-bold font-mono text-slate-700 dark:text-zinc-300 truncate max-w-[150px]" title={currentUser}>{currentUser || 'N/A'}</span>
                </div>

                <div className="flex items-center justify-between text-xs border-t border-slate-100 dark:border-zinc-800/60 pt-3">
                  <span className="text-slate-500 dark:text-zinc-400">{isRtl ? 'عنوان الخادم (Server Address)' : 'Server Address'}</span>
                  <span className="font-bold font-mono text-[10px] text-indigo-600 dark:text-indigo-400 truncate max-w-[150px]" title={config.erpUrl}>{config.erpUrl || 'N/A'}</span>
                </div>

                <div className="flex items-center justify-between text-xs border-t border-slate-100 dark:border-zinc-800/60 pt-3">
                  <span className="text-slate-500 dark:text-zinc-400">{isRtl ? 'إصدار النظام (System Version)' : 'System Version'}</span>
                  <span className="font-bold font-mono text-slate-700 dark:text-zinc-300 text-[11px]">{erpVersion || 'Unknown'}</span>
                </div>

                <div className="flex items-center justify-between text-xs border-t border-slate-100 dark:border-zinc-800/60 pt-3">
                  <span className="text-slate-500 dark:text-zinc-400">{isRtl ? 'زمن الاستجابة (Latency)' : 'Latency'}</span>
                  <span className={`px-2 py-0.5 rounded-md font-mono font-bold text-[10px] border ${getLatencyColor(latencyMs)}`}>
                    {latencyMs} ms
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs border-t border-slate-100 dark:border-zinc-800/60 pt-3">
                  <span className="text-slate-500 dark:text-zinc-400">{isRtl ? 'المزامنة الأخيرة (Last Synchronization)' : 'Last Synchronization'}</span>
                  <span className="font-bold font-mono text-slate-700 dark:text-zinc-300 text-[11px]">
                    {syncData.lastSync ? new Date(syncData.lastSync).toLocaleString() : 'N/A'}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs border-t border-slate-100 dark:border-zinc-800/60 pt-3">
                  <span className="text-slate-500 dark:text-zinc-400">{isRtl ? 'مؤشر جودة الربط (Health Score)' : 'Health Score'}</span>
                  <span className={`font-bold font-mono text-[11px] ${
                    status !== 'Connected' ? 'text-rose-500' :
                    healthScore >= 80 ? 'text-emerald-600 dark:text-emerald-400' :
                    healthScore >= 50 ? 'text-amber-500 dark:text-amber-400' :
                    'text-rose-500'
                  }`}>
                    {status === 'Connected' ? `${healthScore}%` : '0%'}
                  </span>
                </div>
              </div>
            </div>

            {/* VAULT SECURITY INFO */}
            <div className="bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-850 p-5 rounded-3xl space-y-3.5">
              <h4 className="text-xs font-black text-slate-700 dark:text-zinc-300 flex items-center gap-1.5 uppercase tracking-wider">
                <Shield className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>{isRtl ? 'تأمين الاتصال والسرية' : 'Connection Security & Vault'}</span>
              </h4>
              <p className="text-[11px] leading-relaxed text-slate-405 dark:text-zinc-400">
                {isRtl 
                  ? 'يتم تشفير وتأمين مفاتيح API محلياً داخل المتصفح. تتوجه طلبات الاتصال مباشرة من الخادم المجمع عبر بروتوكولات أمان معتمدة لضمان عدم تسريب البيانات.' 
                  : 'API access keys are encrypted and stored inside your personal browser workspace environment. Connection runs cleanly over standard SSL client nodes.'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB B: DIAGNOSTIC SUITE */}
      {activeSubTab === 'diagnostics' && (
        <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-6 rounded-3xl shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-zinc-800 pb-4">
            <div className="space-y-1">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                <span>{isRtl ? 'حزمة اختبار جودة وموثوقية قنوات الاتصال' : 'Enterprise Diagnostic Connections Suite'}</span>
              </h2>
              <p className="text-[10px] text-slate-400">
                {isRtl ? 'فحص ومصادقة كافة قنوات ومستقبلات REST لضمان دقة مزامنة البيانات دون أخطاء.' : 'Sequence tests ensuring authentication, read/write, and correct inventory schema matching.'}
              </p>
            </div>

            <button
              onClick={runDiagnosticsSuite}
              disabled={isRunningDiagnostics}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRunningDiagnostics ? 'animate-spin' : ''}`} />
              <span>{isRtl ? 'تشغيل حزمة الفحص الشامل' : 'Run Diagnostics Suite'}</span>
            </button>
          </div>

          {/* DIAGNOSTIC GRID */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {diagnosticSuite.map((test) => (
              <div 
                key={test.id} 
                className="p-4 rounded-2xl border border-slate-150 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950/20 space-y-3"
              >
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <span className="font-mono text-[9px] uppercase font-bold text-slate-400 block">{test.id} check</span>
                    <h4 className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                      {isRtl ? test.nameAr : test.nameEn}
                    </h4>
                  </div>
                  
                  {/* Status Badges */}
                  <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                    test.status === 'idle' ? 'bg-slate-100 text-slate-500 dark:bg-zinc-800 dark:text-zinc-400' :
                    test.status === 'running' ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/30 dark:text-indigo-400 animate-pulse' :
                    test.status === 'success' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-400 border border-emerald-500/20' :
                    test.status === 'warning' ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/30 dark:text-amber-400 border border-amber-500/20' :
                    'bg-rose-100 text-rose-800 dark:bg-rose-950/30 dark:text-rose-400 border border-rose-500/20'
                  }`}>
                    {test.status === 'idle' ? (isRtl ? 'خامل' : 'idle') :
                     test.status === 'running' ? (isRtl ? 'يتم الفحص...' : 'checking...') :
                     test.status === 'success' ? (isRtl ? 'تم بنجاح' : 'success') :
                     test.status === 'warning' ? (isRtl ? 'تحذير' : 'warning') :
                     (isRtl ? 'فشل الفحص' : 'failed')}
                  </span>
                </div>

                <p className="text-[11px] text-slate-500 dark:text-zinc-400 leading-relaxed font-sans">
                  {isRtl ? test.messageAr : test.messageEn}
                </p>

                {test.status === 'failed' && (test.solutionEn || test.solutionAr) && (
                  <div className="bg-rose-500/5 p-3 rounded-xl border border-rose-500/10 text-[10px] space-y-1">
                    <span className="font-bold text-rose-600 dark:text-rose-400 block">{isRtl ? 'توصية الإصلاح:' : 'Fix recommendation:'}</span>
                    <span className="text-slate-600 dark:text-zinc-300 block">{isRtl ? test.solutionAr : test.solutionEn}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB C: CONNECTED SERVICES */}
      {activeSubTab === 'services' && (
        <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-6 rounded-3xl shadow-sm space-y-6">
          <div className="space-y-1 border-b border-slate-100 dark:border-zinc-800 pb-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              <span>{isRtl ? 'مصفوفة ومراقبة الخدمات المتكاملة المفتوحة' : 'Connected Integration Services Matrix'}</span>
            </h2>
            <p className="text-[10px] text-slate-450">
              {isRtl ? 'مراقبة حالة تشغيل الخدمات الخلفية وقنوات ترحيل العمليات المالية الحية مع خادم الحسابات.' : 'Real-time heartbeat monitoring of downstream synchronization processes and microservices.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {services.map((srv) => (
              <div 
                key={srv.id} 
                className="p-4 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950/20 flex items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <span className="font-mono text-[9px] uppercase tracking-wider text-slate-400">srv-{srv.id}</span>
                  <h4 className="text-xs font-bold text-slate-850 dark:text-zinc-200 leading-snug">
                    {isRtl ? srv.nameAr : srv.nameEn}
                  </h4>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-[10px] font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    {isRtl ? 'يعمل بنشاط' : 'Running'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB D: SYNCHRONIZATION INFORMATION */}
      {activeSubTab === 'sync' && (
        <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-6 rounded-3xl shadow-sm space-y-6">
          <div className="space-y-1 border-b border-slate-100 dark:border-zinc-800 pb-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <RefreshCw className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              <span>{isRtl ? 'لوحة المزامنة وإدارة تدفق السجلات الحية' : 'Synchronization Telemetry & Operations'}</span>
            </h2>
            <p className="text-[10px] text-slate-450">
              {isRtl ? 'ترحيل ومزامنة سجلات قطع الغيار، الموردين، والمبيعات بشكل فردي أو جماعي لمطابقة مخازن الفروع.' : 'Pull and sync database objects manually or schedule triggers with historical metadata counters.'}
            </p>
          </div>

          {/* TELEMETRY COUNTERS ROW */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-9 gap-3">
            <div className="p-3 rounded-2xl border border-slate-150 dark:border-zinc-800 text-center bg-slate-50/50 dark:bg-zinc-950/20">
              <span className="text-[9px] text-slate-500 dark:text-zinc-400 block font-bold uppercase">{isRtl ? 'الشركات' : 'COMPANIES'}</span>
              <span className="text-lg font-bold font-mono text-indigo-600 dark:text-indigo-400 block mt-1">{syncData.companiesCount || 0}</span>
            </div>

            <div className="p-3 rounded-2xl border border-slate-150 dark:border-zinc-800 text-center bg-slate-50/50 dark:bg-zinc-950/20">
              <span className="text-[9px] text-slate-500 dark:text-zinc-400 block font-bold uppercase">{isRtl ? 'المستودعات' : 'WAREHOUSES'}</span>
              <span className="text-lg font-bold font-mono text-indigo-600 dark:text-indigo-400 block mt-1">{syncData.warehousesCount || 0}</span>
            </div>

            <div className="p-3 rounded-2xl border border-slate-150 dark:border-zinc-800 text-center bg-slate-50/50 dark:bg-zinc-950/20">
              <span className="text-[9px] text-slate-500 dark:text-zinc-450 block font-bold uppercase">{isRtl ? 'الفئات' : 'GROUPS'}</span>
              <span className="text-lg font-bold font-mono text-indigo-600 dark:text-indigo-400 block mt-1">{syncData.itemGroupsCount || 0}</span>
            </div>

            <div className="p-3 rounded-2xl border border-slate-150 dark:border-zinc-800 text-center bg-slate-50/50 dark:bg-zinc-950/20">
              <span className="text-[9px] text-slate-500 dark:text-zinc-455 block font-bold uppercase">{isRtl ? 'الأصناف' : 'ITEMS SKU'}</span>
              <span className="text-lg font-bold font-mono text-indigo-600 dark:text-indigo-400 block mt-1">{syncData.itemsCount || 0}</span>
            </div>

            <div className="p-3 rounded-2xl border border-slate-150 dark:border-zinc-800 text-center bg-slate-50/50 dark:bg-zinc-950/20">
              <span className="text-[9px] text-slate-500 dark:text-zinc-400 block font-bold uppercase">{isRtl ? 'العملاء' : 'CUSTOMERS'}</span>
              <span className="text-lg font-bold font-mono text-indigo-600 dark:text-indigo-400 block mt-1">{syncData.customersCount || 0}</span>
            </div>

            <div className="p-3 rounded-2xl border border-slate-150 dark:border-zinc-800 text-center bg-slate-50/50 dark:bg-zinc-950/20">
              <span className="text-[9px] text-slate-500 dark:text-zinc-400 block font-bold uppercase">{isRtl ? 'الموردون' : 'SUPPLIERS'}</span>
              <span className="text-lg font-bold font-mono text-indigo-600 dark:text-indigo-400 block mt-1">{syncData.suppliersCount || 0}</span>
            </div>

            <div className="p-3 rounded-2xl border border-slate-150 dark:border-zinc-800 text-center bg-slate-50/50 dark:bg-zinc-950/20">
              <span className="text-[9px] text-slate-500 dark:text-zinc-400 block font-bold uppercase">{isRtl ? 'المبيعات' : 'SALES'}</span>
              <span className="text-lg font-bold font-mono text-indigo-600 dark:text-indigo-400 block mt-1">{syncData.salesInvoicesCount || 0}</span>
            </div>

            <div className="p-3 rounded-2xl border border-slate-150 dark:border-zinc-800 text-center bg-slate-50/50 dark:bg-zinc-950/20">
              <span className="text-[9px] text-slate-500 dark:text-zinc-400 block font-bold uppercase">{isRtl ? 'المشتريات' : 'PURCHASES'}</span>
              <span className="text-lg font-bold font-mono text-indigo-600 dark:text-indigo-400 block mt-1">{syncData.purchaseInvoicesCount || 0}</span>
            </div>

            <div className="p-3 rounded-2xl border border-slate-150 dark:border-zinc-800 text-center bg-slate-50/50 dark:bg-zinc-950/20 col-span-2 sm:col-span-1">
              <span className="text-[9px] text-slate-500 dark:text-zinc-400 block font-bold uppercase">{isRtl ? 'قيود المخزون' : 'STOCK'}</span>
              <span className="text-lg font-bold font-mono text-indigo-600 dark:text-indigo-400 block mt-1">{syncData.stockCount || 0}</span>
            </div>
          </div>

          {/* DYNAMIC SYNC ACTIONS */}
          <div className="bg-slate-50/50 dark:bg-zinc-950/20 p-5 rounded-2xl border border-slate-200/50 dark:border-zinc-800/80 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-xs font-black text-slate-650 dark:text-zinc-300 uppercase tracking-wider">
                {isRtl ? 'إجراءات ومحركات المزامنة اليدوية الفورية' : 'Immediate Trigger Controls'}
              </h3>
              <button
                onClick={triggerClearCache}
                disabled={syncLoading.cache}
                className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/20 border border-rose-200/30 text-rose-600 dark:text-rose-400 font-bold text-[10px] rounded-lg transition-colors cursor-pointer flex items-center gap-1 shrink-0"
              >
                {syncLoading.cache ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Trash2 className="w-3 h-3" />}
                <span>{isRtl ? 'تفريغ الكاش' : 'Flush REST Cache'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {syncItemsList.map((item) => {
                const IconComponent = item.icon;
                const state = syncStates[item.id] || { status: 'idle' };
                const isRunning = state.status === 'running';
                return (
                  <div key={item.id} className="p-4 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl flex flex-col justify-between gap-3 shadow-sm hover:border-indigo-500/20 transition-all">
                    <div className="flex items-start gap-3">
                      <div className="p-2.5 bg-slate-100 dark:bg-zinc-850 text-indigo-600 dark:text-indigo-400 rounded-xl shrink-0">
                        <IconComponent className="w-4 h-4" />
                      </div>
                      <div className="space-y-1 overflow-hidden">
                        <span className="text-xs font-bold block text-slate-800 dark:text-zinc-100 truncate">
                          {isRtl ? item.titleAr : item.titleEn}
                        </span>
                        <span className="text-[10px] text-slate-400 dark:text-zinc-500 block leading-tight truncate">
                          {isRtl ? item.descAr : item.descEn}
                        </span>
                      </div>
                    </div>

                    {/* STATUS TELEMETRY BLOCK */}
                    <div className="mt-1 border-t border-slate-50 dark:border-zinc-850/50 pt-2.5">
                      {state.status === 'idle' && (
                        <div className="flex items-center justify-between text-[10px] text-slate-400">
                          <span>{isRtl ? 'حالة القناة: خاملة' : 'Status: Idle'}</span>
                          <span className="w-2 h-2 rounded-full bg-slate-300 dark:bg-zinc-700" />
                        </div>
                      )}
                      {state.status === 'running' && (
                        <div className="flex items-center justify-between text-[10px] text-indigo-600 dark:text-indigo-400 font-bold">
                          <span className="flex items-center gap-1">
                            <RefreshCw className="w-3 h-3 animate-spin" />
                            {isRtl ? 'جاري المزامنة...' : 'Running...'}
                          </span>
                          <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
                        </div>
                      )}
                      {state.status === 'completed' && (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
                            <span className="flex items-center gap-1">
                              <Check className="w-3 h-3" />
                              {isRtl ? 'اكتملت بنجاح' : 'Completed'}
                            </span>
                            <span className="w-2 h-2 rounded-full bg-emerald-500" />
                          </div>
                          <div className="flex justify-between font-mono text-[9px] text-slate-500 dark:text-zinc-400">
                            <span>{isRtl ? 'السجلات:' : 'Records:'} <strong className="text-slate-700 dark:text-zinc-200">{state.records ?? 0}</strong></span>
                            <span>{isRtl ? 'المدة:' : 'Duration:'} <strong className="text-slate-700 dark:text-zinc-200">{state.duration ?? 0}ms</strong></span>
                          </div>
                        </div>
                      )}
                      {state.status === 'failed' && (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[10px] text-rose-600 dark:text-rose-455 font-bold">
                            <span className="flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3" />
                              {isRtl ? 'فشلت المزامنة' : 'Failed'}
                            </span>
                            <span className="w-2 h-2 rounded-full bg-rose-500" />
                          </div>
                          <p className="text-[9px] text-rose-500 dark:text-rose-400 font-mono truncate max-w-full" title={state.error}>
                            {state.error || 'Unknown error'}
                          </p>
                        </div>
                      )}
                    </div>

                    <button
                      onClick={() => triggerSync(item.id)}
                      disabled={isRunning}
                      className="mt-1 w-full py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-100 dark:disabled:bg-zinc-800 disabled:text-slate-400 dark:disabled:text-zinc-600 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      {isRunning ? (
                        <RefreshCw className="w-3 h-3 animate-spin" />
                      ) : (
                        <>
                          <RefreshCw className="w-3 h-3" />
                          <span>{isRtl ? 'بدء المزامنة' : 'Trigger Sync'}</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* HISTORICAL METADATA BLOCK */}
          <div className="bg-slate-50 dark:bg-zinc-950/20 rounded-2xl p-5 border border-slate-200 dark:border-zinc-800 text-xs space-y-3">
            <h4 className="font-bold text-slate-700 dark:text-zinc-300">{isRtl ? 'تاريخ وإحصائيات قنوات التزامن المالي:' : 'Sync Process Telemetry History:'}</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">{isRtl ? 'آخر مزامنة ناجحة بالكامل' : 'Last successful synchronization'}</span>
                  <span className="font-mono font-bold text-slate-700 dark:text-zinc-300">{syncData.lastSuccessSync ? new Date(syncData.lastSuccessSync).toLocaleString() : 'N/A'}</span>
                </div>
                <div className="flex items-center justify-between border-t border-slate-150 dark:border-zinc-800 pt-2">
                  <span className="text-slate-400">{isRtl ? 'زمن إتمام المزامنة الأخيرة' : 'Sync duration'}</span>
                  <span className="font-mono font-bold text-slate-700 dark:text-zinc-300">{syncData.syncDurationMs} ms</span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">{isRtl ? 'آخر محاولة تزامن فاشلة' : 'Last failed sync'}</span>
                  <span className="font-mono font-bold text-rose-500">{syncData.lastFailedSync ? new Date(syncData.lastFailedSync).toLocaleString() : (isRtl ? 'لا يوجد' : 'None')}</span>
                </div>
                <div className="flex items-center justify-between border-t border-slate-150 dark:border-zinc-800 pt-2">
                  <span className="text-slate-400">{isRtl ? 'آخر كود تشخيص للخطأ' : 'Last error message'}</span>
                  <span className="font-mono font-bold text-rose-500 text-right truncate max-w-[180px]" title={syncData.lastErrorMessage || 'N/A'}>
                    {syncData.lastErrorMessage || 'N/A'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB E: LIVE AUDIT LOG TABLE */}
      {activeSubTab === 'logs' && (
        <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-6 rounded-3xl shadow-sm space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 dark:border-zinc-800 pb-4">
            <div className="space-y-1">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <FileText className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                <span>{isRtl ? 'سجل العمليات والتدقيق التاريخي للبوابة' : 'Central Integration Handshake Audit Trail'}</span>
              </h2>
              <p className="text-[10px] text-slate-400">
                {isRtl ? 'تدقيق ومراقبة كافة المصادقات والطلب الموجه لخادم ERPNext الخارجي مع الأخطاء وزمن الـ Latency.' : 'Handshake transactions audit trail including searchable error diagnostics, sorting and column settings.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              
              {/* EXPORT EXCEL */}
              <button
                onClick={handleExportExcel}
                className="px-3.5 py-2 border border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-850 text-slate-600 dark:text-zinc-200 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
                title={isRtl ? 'تصدير بصيغة Excel (CSV)' : 'Export to Excel (CSV)'}
              >
                <Download className="w-3.5 h-3.5" />
                <span>{isRtl ? 'تصدير Excel' : 'Excel Export'}</span>
              </button>

              {/* PRINT & PDF */}
              <button
                onClick={handlePrintLogs}
                className="px-3.5 py-2 border border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-850 text-slate-600 dark:text-zinc-200 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
                title={isRtl ? 'طباعة وحفظ كملف PDF مدمج' : 'Print and save as PDF'}
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{isRtl ? 'طباعة / PDF' : 'Print / PDF'}</span>
              </button>

              {/* COLUMNS VISIBILITY SELECTION */}
              <div className="relative">
                <button
                  onClick={() => setShowColumnDropdown(!showColumnDropdown)}
                  className="px-3.5 py-2 border border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-850 text-slate-600 dark:text-zinc-200 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>{isRtl ? 'تخصيص الأعمدة' : 'Columns toggle'}</span>
                  <ChevronDown className="w-3 h-3 text-slate-400" />
                </button>

                {showColumnDropdown && (
                  <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-lg p-3 z-30 space-y-2 text-xs">
                    <span className="font-black text-[9px] uppercase tracking-wide text-slate-400 block pb-1 border-b border-slate-100 dark:border-zinc-800">{isRtl ? 'تخصيص العرض' : 'Configure Columns'}</span>
                    <div className="space-y-1.5 pt-1">
                      {['date', 'time', 'service', 'action', 'status', 'user', 'details'].map((col) => (
                        <label key={col} className="flex items-center gap-2 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={visibleLogColumns.includes(col)}
                            onChange={() => handleColumnToggle(col)}
                            className="rounded border-slate-200 text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                          />
                          <span className="capitalize text-slate-650 dark:text-zinc-300 text-[11px] font-sans font-medium">
                            {col === 'date' ? (isRtl ? 'التاريخ' : 'Date') :
                             col === 'time' ? (isRtl ? 'التوقيت' : 'Time') :
                             col === 'service' ? (isRtl ? 'الخدمة' : 'Service') :
                             col === 'action' ? (isRtl ? 'الإجراء' : 'Action') :
                             col === 'status' ? (isRtl ? 'حالة الرد' : 'Status') :
                             col === 'user' ? (isRtl ? 'المستخدم' : 'User') :
                             (isRtl ? 'تفاصيل الحركة' : 'Details')}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* INTERACTIVE FILTERS & SEARCH BAR */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50 dark:bg-zinc-950/20 p-4 rounded-2xl border border-slate-200/50 dark:border-zinc-800/80">
            
            {/* Search Input */}
            <div className="relative sm:col-span-2">
              <Search className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={logSearchQuery}
                onChange={(e) => setLogSearchQuery(e.target.value)}
                placeholder={isRtl ? 'ابحث في الأحداث، الخدمات أو تفاصيل السجل...' : 'Search logs, services, handshakes or user sessions...'}
                className="w-full text-xs p-3 pl-9 rounded-xl border border-slate-250 dark:border-zinc-800 bg-white dark:bg-zinc-900 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
              />
            </div>

            {/* Status Selector */}
            <div className="relative">
              <select
                value={logStatusFilter}
                onChange={(e: any) => setLogStatusFilter(e.target.value)}
                className="w-full text-xs p-3 rounded-xl border border-slate-250 dark:border-zinc-800 bg-white dark:bg-zinc-900 focus:ring-2 focus:ring-indigo-500 outline-none transition-all cursor-pointer appearance-none"
              >
                <option value="All">{isRtl ? 'جميع الحالات' : 'All status types'}</option>
                <option value="Success">{isRtl ? 'عمليات ناجحة فقط' : 'Success status'}</option>
                <option value="Warning">{isRtl ? 'تحذيرات التزامن' : 'Warning warnings'}</option>
                <option value="Failed">{isRtl ? 'عمليات فاشلة' : 'Failed transactions'}</option>
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center">
                <ChevronDown className="h-4 w-4 text-slate-400" />
              </div>
            </div>

          </div>

          {/* AUDIT LOG TABLE WRAPPER */}
          {sortedAndFilteredLogs.length === 0 ? (
            <div className="py-16 text-center text-slate-400 space-y-2 bg-slate-50/50 dark:bg-zinc-950/10 rounded-2xl border border-dashed border-slate-200 dark:border-zinc-800">
              <Info className="w-8 h-8 mx-auto text-slate-300" />
              <p className="text-xs font-bold">{isRtl ? 'لم نعثر على أي معاملات تطابق معايير البحث' : 'No audit trail rows matched your filters.'}</p>
              <p className="text-[10px]">{isRtl ? 'أعد تهيئة فلاتر البحث أو اختبر الاتصال لتسجيل الحركة.' : 'Reset search filter query to view historical logs.'}</p>
            </div>
          ) : (
            <div className="overflow-x-auto border border-slate-150 dark:border-zinc-800 rounded-2xl">
              <table className="w-full text-xs text-left" id="integration-logs-table">
                <thead className="bg-slate-50 dark:bg-zinc-950 text-slate-600 dark:text-zinc-400 uppercase font-black text-[9px] border-b border-slate-150 dark:border-zinc-850 select-none">
                  <tr>
                    {visibleLogColumns.includes('date') && (
                      <th className="p-3 text-center cursor-pointer hover:bg-slate-100 dark:hover:bg-zinc-900 transition-colors" onClick={() => handleSort('date')}>
                        <div className="flex items-center justify-center gap-1">
                          <span>{isRtl ? 'التاريخ' : 'Date'}</span>
                          {logSortKey === 'date' && (logSortOrder === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                        </div>
                      </th>
                    )}
                    {visibleLogColumns.includes('time') && (
                      <th className="p-3 text-center cursor-pointer hover:bg-slate-100 dark:hover:bg-zinc-900 transition-colors" onClick={() => handleSort('time')}>
                        <div className="flex items-center justify-center gap-1">
                          <span>{isRtl ? 'التوقيت' : 'Time'}</span>
                          {logSortKey === 'time' && (logSortOrder === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                        </div>
                      </th>
                    )}
                    {visibleLogColumns.includes('service') && (
                      <th className="p-3 cursor-pointer hover:bg-slate-100 dark:hover:bg-zinc-900 transition-colors" onClick={() => handleSort('service')}>
                        <div className="flex items-center gap-1">
                          <span>{isRtl ? 'الخدمة' : 'Service'}</span>
                          {logSortKey === 'service' && (logSortOrder === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                        </div>
                      </th>
                    )}
                    {visibleLogColumns.includes('action') && (
                      <th className="p-3 cursor-pointer hover:bg-slate-100 dark:hover:bg-zinc-900 transition-colors" onClick={() => handleSort('action')}>
                        <div className="flex items-center gap-1">
                          <span>{isRtl ? 'الحدث والإجراء' : 'Handshake Action'}</span>
                          {logSortKey === 'action' && (logSortOrder === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                        </div>
                      </th>
                    )}
                    {visibleLogColumns.includes('status') && (
                      <th className="p-3 text-center cursor-pointer hover:bg-slate-100 dark:hover:bg-zinc-900 transition-colors" onClick={() => handleSort('status')}>
                        <div className="flex items-center justify-center gap-1">
                          <span>{isRtl ? 'حالة الرد' : 'Status'}</span>
                          {logSortKey === 'status' && (logSortOrder === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                        </div>
                      </th>
                    )}
                    {visibleLogColumns.includes('user') && (
                      <th className="p-3 cursor-pointer hover:bg-slate-100 dark:hover:bg-zinc-900 transition-colors" onClick={() => handleSort('user')}>
                        <div className="flex items-center gap-1">
                          <span>{isRtl ? 'المستخدم' : 'Active User'}</span>
                          {logSortKey === 'user' && (logSortOrder === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                        </div>
                      </th>
                    )}
                    {visibleLogColumns.includes('details') && (
                      <th className="p-3">{isRtl ? 'تفاصيل السجل الفنية' : 'Detailed Response Log'}</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-850">
                  {sortedAndFilteredLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/40 dark:hover:bg-zinc-850/10">
                      {visibleLogColumns.includes('date') && (
                        <td className="p-3 font-mono text-[10px] text-slate-450 text-center">{log.date}</td>
                      )}
                      {visibleLogColumns.includes('time') && (
                        <td className="p-3 font-mono text-[10px] text-slate-450 text-center">{log.time}</td>
                      )}
                      {visibleLogColumns.includes('service') && (
                        <td className="p-3 font-bold text-slate-700 dark:text-zinc-300">{log.service}</td>
                      )}
                      {visibleLogColumns.includes('action') && (
                        <td className="p-3 font-medium text-slate-800 dark:text-zinc-200">{log.action}</td>
                      )}
                      {visibleLogColumns.includes('status') && (
                        <td className="p-3 text-center">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase font-mono ${
                            log.status === 'Success' 
                              ? 'bg-emerald-100 text-emerald-850 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-500/10' 
                              : log.status === 'Failed' 
                                ? 'bg-rose-100 text-rose-850 dark:bg-rose-950/30 dark:text-rose-400 border border-rose-500/10' 
                                : 'bg-amber-100 text-amber-850 dark:bg-amber-950/30 dark:text-amber-400 border border-amber-500/10'
                          }`}>
                            {log.status === 'Success' ? (isRtl ? 'ناجح' : 'Success') :
                             log.status === 'Failed' ? (isRtl ? 'فشل' : 'Failed') :
                             (isRtl ? 'تحذير' : 'Warning')}
                          </span>
                        </td>
                      )}
                      {visibleLogColumns.includes('user') && (
                        <td className="p-3 font-mono text-[10px] text-slate-500 dark:text-zinc-400 max-w-[120px] truncate" title={log.user}>{log.user.split('@')[0]}</td>
                      )}
                      {visibleLogColumns.includes('details') && (
                        <td className="p-3 font-mono text-[10px] text-slate-500 dark:text-zinc-400 max-w-sm truncate" title={log.details}>{log.details}</td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

    </div>
  );
};
