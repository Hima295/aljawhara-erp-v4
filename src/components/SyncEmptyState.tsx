import React from 'react';
import { 
  Database, 
  RefreshCw, 
  CloudOff, 
  Package, 
  Users, 
  Coins, 
  Briefcase, 
  ShoppingCart, 
  Percent, 
  Clock, 
  Brain,
  LayoutDashboard
} from 'lucide-react';
import { Company } from '../types';

interface SyncEmptyStateProps {
  tab: 'dashboard' | 'inventory' | 'customers' | 'sales' | 'purchases' | 'accounting' | 'reports' | 'timeline' | 'intelligence';
  isRtl: boolean;
  activeCompany: Company;
}

export const SyncEmptyState: React.FC<SyncEmptyStateProps> = ({ tab, isRtl, activeCompany }) => {
  // Determine appropriate icon and texts based on the tab
  const config = React.useMemo(() => {
    switch (tab) {
      case 'dashboard':
        return {
          icon: LayoutDashboard,
          titleEn: "Dashboard Analytics Offline",
          titleAr: "تحليلات لوحة القيادة غير متزامنة",
          descEn: `The live company "${activeCompany.nameEn}" is connected to ERPNext, but active dashboard analytics synchronization has not been completed yet. Live transaction metrics will appear once central database triggers are mapped.`,
          descAr: `الشركة النشطة "${activeCompany.nameAr}" متصلة بنظام ERPNext، ولكن لم تكتمل عملية مزامنة لوحة التحكم التفاعلية بعد. ستظهر مؤشرات الأداء الفورية بمجرد تهيئة ربط البيانات المباشر.`,
        };
      case 'inventory':
        return {
          icon: Package,
          titleEn: "Inventory Synchronization Pending",
          titleAr: "مزامنة المخزون قيد الانتظار",
          descEn: `Inventory synchronization with the ERP Provider has not been completed yet for "${activeCompany.nameEn}". Live physical stock ledgers, warehouse bin locations, and pricing schedules are currently offline.`,
          descAr: `مزامنة المخزون مع نظام الـ ERP لم تكتمل بعد لشركة "${activeCompany.nameAr}". جاري حالياً تهيئة دفاتر المخزون الفعلي، مواقع المستودعات، وجداول تسعير المنتجات المباشرة.`,
        };
      case 'customers':
        return {
          icon: Users,
          titleEn: "Business Partners Catalog Offline",
          titleAr: "سجل شركاء الأعمال غير متزامن",
          descEn: `The Suppliers and Customers register has not been synchronized with the ERP Provider. Waiting for API replication to load live corporate account balances for "${activeCompany.nameEn}".`,
          descAr: `لم يتم مزامنة سجل الموردين والعملاء مع نظام الـ ERP المركزي بعد لشركة "${activeCompany.nameAr}". في انتظار بدء مطابقة دليل العناوين والحسابات لجلب أرصدة الحسابات التشغيلية المباشرة.`,
        };
      case 'sales':
        return {
          icon: ShoppingCart,
          titleEn: "Sales Workflow Integration Pending",
          titleAr: "تكامل دورة المبيعات قيد الانتظار",
          descEn: `The Sales Module is not connected to the live ERP Provider. Live quotations, customer invoices, and delivery notes for "${activeCompany.nameEn}" will populate once integration pipelines are finalized.`,
          descAr: `وحدة المبيعات غير متصلة بخادم الـ ERP المباشر حالياً لشركة "${activeCompany.nameAr}". ستظهر عروض الأسعار، فواتير العملاء، وسندات التسليم فور اكتمال تهيئة مسارات الربط المباشر.`,
        };
      case 'purchases':
        return {
          icon: Briefcase,
          titleEn: "Purchasing & Imports Offline",
          titleAr: "دورة المشتريات والاستيراد معطلة",
          descEn: `Live purchasing workflows, landing cost estimations, and supplier purchase orders for "${activeCompany.nameEn}" are awaiting central ERPNext synchronization.`,
          descAr: `عمليات المشتريات المباشرة، تقدير تكاليف الشحن وتخليص الجمارك، وأوامر الشراء الرسمية لشركة "${activeCompany.nameAr}" في انتظار المزامنة والربط المباشر مع خادم ERPNext.`,
        };
      case 'accounting':
        return {
          icon: Coins,
          titleEn: "General Ledger Out of Sync",
          titleAr: "الأستاذ العام غير متزامن",
          descEn: `Enterprise double-entry accounting and charts of accounts are locked. Ledger entries, bank balances, and financial control routes for "${activeCompany.nameEn}" will sync upon database authorization.`,
          descAr: `نظام القيود المزدوجة وشجرة الحسابات التشغيلية لشركة "${activeCompany.nameAr}" مقفلة حالياً. ستتم مزامنة دفاتر الأستاذ وأرصدة الخزائن فور تأمين صلاحيات الوصول الآمنة لكامل الحسابات.`,
        };
      case 'reports':
        return {
          icon: Percent,
          titleEn: "Financial Reports Unavailable",
          titleAr: "التقارير المالية والتشغيلية غير متوفرة",
          descEn: `GAAP compliance worksheets, profit & loss reports, and dead stock analytics for "${activeCompany.nameEn}" cannot be compiled until historical transaction logs are synced from ERPNext.`,
          descAr: `لا يمكن إنشاء قوائم الحسابات الختامية، تقارير الأرباح والخسائر، وتحليلات الرواكد لشركة "${activeCompany.nameAr}" حتى يتم سحب سجل العمليات التاريخية من خادم ERPNext المركزي.`,
        };
      case 'timeline':
        return {
          icon: Clock,
          titleEn: "Traceability Timeline Offline",
          titleAr: "مخطط التتبع الزمني معلق",
          descEn: `The active spare parts tracking lifecycle, bin card logs, and serial audit trails for "${activeCompany.nameEn}" are pending central ERP synchronization.`,
          descAr: `دورة حياة تتبع قطع غيار السيارات، بطاقات الأصناف التاريخية، وسجلات الرقابة لشركة "${activeCompany.nameAr}" معلقة حالياً في انتظار المزامنة الفورية.`,
        };
      case 'intelligence':
        return {
          icon: Brain,
          titleEn: "AI Intelligence Center Offline",
          titleAr: "مركز الذكاء الاصطناعي معطل",
          descEn: `Smart replacement suggestion algorithms and business forecasting models for "${activeCompany.nameEn}" are suspended. Waiting for live ERP data connection to feed learning layers.`,
          descAr: `خوارزميات التنبؤ واقتراح البدائل الذكية لشركة "${activeCompany.nameAr}" معطلة حالياً. في انتظار ربط البيانات الفعلي لتغذية طبقات الذكاء التشغيلي المخصصة.`,
        };
      default:
        return {
          icon: Database,
          titleEn: "Module Offline",
          titleAr: "الوحدة التشغيلية معطلة",
          descEn: "Waiting for ERP synchronization.",
          descAr: "في انتظار المزامنة والربط المباشر مع نظام الـ ERP المركزي.",
        };
    }
  }, [tab, activeCompany]);

  const IconComponent = config.icon;

  return (
    <div id={`sync-empty-state-${tab}`} className="w-full flex items-center justify-center min-h-[420px] p-8 no-print animate-fadeIn">
      <div className="w-full max-w-2xl bg-gradient-to-br from-slate-50/50 to-white dark:from-zinc-900 dark:to-zinc-950 border border-slate-150 dark:border-zinc-800 rounded-3xl p-10 text-center shadow-lg relative overflow-hidden group">
        {/* Subtle decorative background pattern */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:14px_24px] pointer-events-none" />
        
        <div className="relative z-10 space-y-6">
          {/* Animated pulsing icon cluster */}
          <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
            <div className="absolute inset-0 bg-indigo-500/10 dark:bg-indigo-400/5 rounded-full animate-ping duration-[3s]" />
            <div className="absolute inset-2 bg-indigo-500/5 dark:bg-indigo-400/10 rounded-full animate-pulse" />
            <div className="relative w-16 h-16 bg-white dark:bg-zinc-900 border border-slate-150 dark:border-zinc-800 rounded-2xl flex items-center justify-center shadow-md">
              <IconComponent className="w-8 h-8 text-indigo-600 dark:text-indigo-400" />
            </div>
            
            {/* Sync connection status dot */}
            <div className="absolute -bottom-1 -right-1 bg-amber-500 text-white rounded-full p-1 border-2 border-white dark:border-zinc-900 flex items-center justify-center animate-bounce">
              <RefreshCw className="w-3.5 h-3.5 animate-spin" style={{ animationDuration: '4s' }} />
            </div>
          </div>

          {/* Typography headers */}
          <div className="space-y-2">
            <h3 className="text-lg font-black text-slate-800 dark:text-zinc-100 tracking-tight">
              {isRtl ? config.titleAr : config.titleEn}
            </h3>
            
            {/* Active connection metadata badge */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400 text-[10px] font-mono font-bold uppercase tracking-wider rounded-full border border-amber-100 dark:border-amber-900/50">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
              <span>
                {isRtl 
                  ? `الاتصال نشط: ${activeCompany.provider} (${activeCompany.nameAr})`
                  : `Active connection: ${activeCompany.provider} (${activeCompany.nameEn})`
                }
              </span>
            </div>
          </div>

          {/* Informative description */}
          <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed max-w-lg mx-auto">
            {isRtl ? config.descAr : config.descEn}
          </p>

          {/* Action guidance */}
          <div className="pt-4 border-t border-slate-100 dark:border-zinc-800 max-w-sm mx-auto flex flex-col sm:flex-row items-center justify-center gap-3">
            <div className="text-[11px] font-medium text-slate-400 flex items-center gap-1.5 justify-center">
              <CloudOff className="w-4 h-4 text-slate-350" />
              <span>{isRtl ? 'بانتظار تفعيل المزامنة للموديول' : 'Waiting for module synchronization'}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
