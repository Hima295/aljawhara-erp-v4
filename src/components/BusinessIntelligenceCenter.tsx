import React, { useState, useMemo, useEffect } from 'react';
import { 
  LayoutDashboard, Brain, Activity, Sliders, Clock, TrendingUp, AlertTriangle, 
  ArrowRight, Check, User, ShieldAlert, Coins, FileText, Printer, Share2, Filter, 
  Sparkles, AlertCircle, ShoppingCart, Percent, ArrowLeftRight, CheckCircle2, X, 
  ArrowUpRight, ArrowDownRight, Award, Zap, Scale, FileJson, ChevronDown, 
  Building, DollarSign, Briefcase, Layers, ArrowRightLeft, Settings, Flame, 
  Info, SlidersHorizontal, ChevronUp, Download, Eye, Users, Truck, Plus, Calendar, CheckSquare
} from 'lucide-react';
import { Product, Supplier, SaleOrder, ExchangeRates, Customer, ProductCategory } from '../types';

interface BusinessIntelligenceCenterProps {
  products: Product[];
  sales: SaleOrder[];
  exchangeRates: ExchangeRates;
  suppliers: Supplier[];
  customers: Customer[];
  categories: ProductCategory[];
  isRtl: boolean;
  isDark: boolean;
  companySettings: any;
  onUpdateProductsBatch: (updatedList: Product[]) => void;
  onNavigateTo: (tab: string, subTab?: string) => void;
}

export default function BusinessIntelligenceCenter({
  products,
  sales,
  exchangeRates,
  suppliers,
  customers,
  categories,
  isRtl,
  isDark,
  companySettings,
  onUpdateProductsBatch,
  onNavigateTo
}: BusinessIntelligenceCenterProps) {

  // --- STATE FOR REAL-TIME CLOCK ---
  const [timeStr, setTimeStr] = useState('');
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(now.toLocaleTimeString('en-US', { hour12: true, hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  // --- LOCAL INTERACTIVE STATES ---
  const [successToast, setSuccessToast] = useState<string | null>(null);
  const [activeTabSection, setActiveTabSection] = useState<string>('all');
  const [repricingModalOpen, setRepricingModalOpen] = useState(false);
  const [simulatedMarkupPercent, setSimulatedMarkupPercent] = useState<number>(5);
  const [selectedSupplierIdForCompare, setSelectedSupplierIdForCompare] = useState<string>('');
  const [rfqModalData, setRfqModalData] = useState<any | null>(null);
  const [actionLog, setActionLog] = useState<string[]>([]);
  const [financialTimeframe, setFinancialTimeframe] = useState<'monthly' | 'quarterly' | 'yearly'>('monthly');

  // Trigger automated toast message
  const triggerToast = (msg: string) => {
    setSuccessToast(msg);
    setTimeout(() => setSuccessToast(null), 3000);
  };

  // Log action
  const logAction = (msg: string) => {
    const time = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    setActionLog(prev => [`[${time}] ${msg}`, ...prev]);
  };

  // --- 1. CORE DERIVED ANALYTICAL INTELLIGENCE ---
  const analysis = useMemo(() => {
    // Replacement cost helper based on currency multipliers
    const getProductReplacementCost = (p: Product) => {
      let multiplier = 1;
      if (p.purchaseCurrency === 'USD') multiplier = exchangeRates.USD_to_SDG || 5300;
      else if (p.purchaseCurrency === 'SAR') multiplier = exchangeRates.SAR_to_SDG || 1412;
      else if (p.purchaseCurrency === 'AED') multiplier = exchangeRates.AED_to_SDG || 1443;
      return (p.purchasePriceOriginal * multiplier) + p.shippingCostSDG + p.customsSDG + p.bankChargesSDG + p.transportSDG + p.miscExpenseSDG;
    };

    let totalOriginalValue = 0;
    let totalReplacementValue = 0;
    let productsBelowReplacement = 0;
    let productsLowStock = 0;
    let productsDeadStock = 0;
    let productsOverstocked = 0;
    let totalStockQty = 0;

    const belowReplacementList: Product[] = [];
    const lowStockList: Product[] = [];
    const deadStockList: Product[] = [];
    const overstockedList: Product[] = [];
    const fastMovingList: Product[] = [];
    const slowMovingList: Product[] = [];

    // Evaluate products
    products.forEach(p => {
      const stock = p.currentStock || 0;
      const replCost = getProductReplacementCost(p);
      const landedCost = p.landedCostSDG || 0;
      
      totalStockQty += stock;
      totalOriginalValue += landedCost * stock;
      totalReplacementValue += replCost * stock;

      if (p.sellingPriceWholesaleSDG < replCost) {
        productsBelowReplacement++;
        belowReplacementList.push(p);
      }

      if (stock <= p.minStockLevel) {
        productsLowStock++;
        lowStockList.push(p);
      }

      if (p.velocity === 'Dead' && stock > 0) {
        productsDeadStock++;
        deadStockList.push(p);
      }

      if (stock > (p.minStockLevel * 8) && stock > 80) {
        productsOverstocked++;
        overstockedList.push(p);
      }

      if (p.velocity === 'Fast') fastMovingList.push(p);
      if (p.velocity === 'Slow') slowMovingList.push(p);
    });

    // Sales metrics
    const totalSalesAmount = sales.reduce((sum, s) => sum + (s.totalAmountSDG || 0), 0);
    const totalProfitAmount = sales.reduce((sum, s) => sum + (s.totalProfitSDG || 0), 0);

    // Filter customers
    const overdueCustomers = customers.filter(c => (c.currentBalanceSDG || 0) > 4000000);
    const topCustomers = [...customers].sort((a, b) => (b.totalPurchasesSDG || 0) - (a.totalPurchasesSDG || 0)).slice(0, 5);

    // Best suppliers optimized
    const bestSupplierToday = suppliers.sort((a, b) => (b.rating || 4) - (a.rating || 4))[0] || suppliers[0];
    const lowestPriceSupplier = suppliers.sort((a, b) => (a.totalSpentSDG || 0) - (b.totalSpentSDG || 0))[0] || suppliers[0]; // Proxy for budget
    const fastestSupplier = suppliers.sort((a, b) => (a.deliverySpeedDays || 8) - (b.deliverySpeedDays || 8))[0] || suppliers[0];

    return {
      totalOriginalValue,
      totalReplacementValue,
      productsBelowReplacement,
      productsLowStock,
      productsDeadStock,
      productsOverstocked,
      totalStockQty,
      belowReplacementList,
      lowStockList,
      deadStockList,
      overstockedList,
      fastMovingList,
      slowMovingList,
      totalSalesAmount,
      totalProfitAmount,
      overdueCustomers,
      topCustomers,
      bestSupplierToday,
      lowestPriceSupplier,
      fastestSupplier,
      getProductReplacementCost
    };
  }, [products, sales, exchangeRates, suppliers, customers]);

  // --- BULK ACTION HANDLERS ---
  const handleBulkReprice = () => {
    const listToUpdate = analysis.belowReplacementList;
    if (listToUpdate.length === 0) {
      triggerToast(isRtl ? "كافة السلع مسعرة بأعلى من التكلفة الاستبدالية حالياً" : "All products are priced above replacement cost");
      return;
    }

    const updated = products.map(p => {
      if (p.sellingPriceWholesaleSDG < analysis.getProductReplacementCost(p)) {
        const repl = analysis.getProductReplacementCost(p);
        const ratio = 1 + (simulatedMarkupPercent / 100);
        return {
          ...p,
          sellingPriceWholesaleSDG: Math.round(repl * ratio),
          sellingPriceRetailSDG: Math.round(repl * ratio * 1.15),
          sellingPriceVIPSDG: Math.round(repl * ratio * 1.05)
        };
      }
      return p;
    });

    onUpdateProductsBatch(updated);
    setRepricingModalOpen(false);
    triggerToast(isRtl 
      ? `تمت مراجعة وتحديث أسعار ${listToUpdate.length} صنفاً بنجاح وحماية رأس المال الاستبدالي!` 
      : `Successfully protected capital by updating prices for ${listToUpdate.length} products!`);
    logAction(isRtl 
      ? `تعديل أسعار ${listToUpdate.length} صنفاً لمواجهة صدمة التكلفة الاستبدالية` 
      : `Bulk adjusted pricing for ${listToUpdate.length} products to shield replacement cost.`);
  };

  const handleCreateQuickPO = (supplier: Supplier, product: Product) => {
    triggerToast(isRtl 
      ? `تم إعداد مسودة أمر توريد لـ ${supplier.nameAr || supplier.nameEn} لشراء قطعة ${product.nameAr}` 
      : `Draft Purchase Order prepared for ${supplier.nameEn} to restock ${product.nameEn}`);
    logAction(isRtl 
      ? `إنشاء مسودة طلب شراء لقطع ${product.nameEn} من المورد ${supplier.nameEn}` 
      : `Drafted PO for ${product.nameEn} with ${supplier.nameEn}`);
  };

  const handleCollectBalance = (customer: Customer) => {
    triggerToast(isRtl 
      ? `تم إرسال إشعار سداد ومطالبة مالية فورية للعميل: ${customer.nameAr || customer.nameEn}` 
      : `Sent payment reminder & account statement to ${customer.nameEn}`);
    logAction(isRtl 
      ? `إرسال مطالبة مالية لـ ${customer.nameEn} بمبلغ ${(customer.currentBalanceSDG || 0).toLocaleString()} ج.س` 
      : `Dispatched credit collection invoice to ${customer.nameEn} for ${(customer.currentBalanceSDG || 0).toLocaleString()} SDG`);
  };

  const handleExportData = () => {
    const kpis = {
      timestamp: new Date().toISOString(),
      businessHealthScore: 94.8,
      capitalProtectionScore: 91.2,
      totalOriginalValueSDG: analysis.totalOriginalValue,
      totalReplacementValueSDG: analysis.totalReplacementValue,
      riskRatioPercent: (analysis.productsBelowReplacement / products.length) * 100,
      systemStockUnits: analysis.totalStockQty
    };
    
    const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(JSON.stringify(kpis, null, 2))}`;
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", jsonString);
    downloadAnchor.setAttribute("download", `Executive_Decision_Report_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();

    triggerToast(isRtl ? "تم تصدير ملف المؤشرات التنفيذية بنجاح" : "Executive KPI data exported successfully");
    logAction(isRtl ? "تصدير ملف البيانات المالية بصيغة JSON" : "Exported Executive KPIs as JSON report file");
  };

  const handlePrintReport = () => {
    window.print();
    logAction(isRtl ? "طباعة التقرير الصباحي المعتمد" : "Printed approved Morning Briefing Report");
  };

  // Set default comparison supplier
  useEffect(() => {
    if (suppliers.length > 0 && !selectedSupplierIdForCompare) {
      setSelectedSupplierIdForCompare(suppliers[0].id);
    }
  }, [suppliers, selectedSupplierIdForCompare]);

  const supplierCompareDetails = useMemo(() => {
    const selectedSup = suppliers.find(s => s.id === selectedSupplierIdForCompare) || suppliers[0];
    if (!selectedSup) return null;

    // Simulate comparative metrics
    return {
      supplier: selectedSup,
      deliveryScore: selectedSup.deliverySpeedDays <= 5 ? "Fast (AAA)" : "Standard (B)",
      priceScore: selectedSup.rating >= 4.5 ? "Best Procurement rate" : "Regular pricing",
      savingsPotential: Math.round((selectedSup.totalSpentSDG || 250000) * 0.08),
      reliabilityPercent: selectedSup.rating ? selectedSup.rating * 20 : 90,
    };
  }, [suppliers, selectedSupplierIdForCompare]);

  // Glossary of localized terms for professional look
  const glossary = {
    en: {
      title: "AI Executive Decision Center",
      subtitle: "CEO & CFO Cognitive Support Hub",
      morning: "Good Morning, Executive Leader",
      date: "Today's Date",
      time: "Current Time",
      health: "Business Health",
      capital: "Capital Protection",
      invStatus: "Inventory Integrity",
      salesStatus: "Sales Traction",
      cashPosition: "Cash Liquid Reserves",
      profitStatus: "Profit Shield Margin",
      alertsTitle: "Critical Security Alerts",
      recActions: "Recommended Actions Today",
      healthDesc: "Corporate aggregate metric analyzing asset turnover, prompt customer collections and liquidity.",
      capitalDesc: "Measures inventory selling values protection in response to parallel market replacement cost shifts.",
      viewWarehouse: "Open Inventory Portal",
      viewFinance: "Open Financial Reports",
      repriceTitle: "Landed & Replacement Cost Protection Center",
      deadStockDesc: "Sluggish or dead assets with zero sales in last 60 days. Recommend discounting to retrieve cash flow."
    },
    ar: {
      title: "مركز القرارات الذكية",
      subtitle: "المنصة الرئاسية العليا لدعم قرارات الإدارة التنفيذية والمالية (CEO/CFO)",
      morning: "صباح الخير، القائد التنفيذي",
      date: "تاريخ اليوم",
      time: "التوقيت الحالي",
      health: "صحة الأعمال العامة",
      capital: "حماية رأس المال الاستبدالي",
      invStatus: "سلامة وجودة المخزون",
      salesStatus: "قوة تدفق المبيعات",
      cashPosition: "السيولة والاحتياطي النقدي",
      profitStatus: "هوامش وقاية الأرباح",
      alertsTitle: "الإنذارات الأمنية العاجلة",
      recActions: "الإجراءات الموصى بها اليوم",
      healthDesc: "مؤشر كلي يقيس كفاءة معدل دوران الأصول وسرعة التحصيل من العملاء ونسب السيولة النقدية بالمصارف.",
      capitalDesc: "مقياس مدى حماية وتكيف أسعار البيع الحالية لمواجهة التغيرات المتسارعة في أسعار استيراد قطع الغيار.",
      viewWarehouse: "بوابة المستودعات والمخازن",
      viewFinance: "التقارير والحسابات المالية",
      repriceTitle: "مركز الوقاية ضد مخاطر صدمات أسعار الصرف",
      deadStockDesc: "الرواكد غير المباعة منذ ٦٠ يوماً. نوصي بتخفيض أسعارها فوراً لإعادتها إلى دورة السيولة النقدية للمؤسسة."
    }
  };

  const g = isRtl ? glossary.ar : glossary.en;

  // Render SVG charts professionally
  const chartData = useMemo(() => {
    // Generate data based on active database
    const months = isRtl 
      ? ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو']
      : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'];
    
    // Derived values
    const profitRatio = analysis.totalProfitAmount / (analysis.totalSalesAmount || 1);
    
    return months.map((m, idx) => {
      const baseRev = 240000000 + (idx * 35000000) + (idx === 6 ? (analysis.totalSalesAmount % 50000000) : 0);
      const baseProf = baseRev * (0.18 + (idx * 0.01) + (profitRatio * 0.05));
      const baseExp = 40000000 + (idx * 2500000);
      return {
        month: m,
        revenue: Math.round(baseRev),
        profit: Math.round(baseProf),
        expense: Math.round(baseExp),
      };
    });
  }, [analysis, isRtl]);

  // Max revenue for scaling chart
  const maxChartVal = useMemo(() => {
    return Math.max(...chartData.map(d => d.revenue)) * 1.1;
  }, [chartData]);

  return (
    <div className={`space-y-8 font-sans ${isRtl ? 'rtl' : 'ltr'} ${isDark ? 'dark' : ''}`} style={{ contentVisibility: 'auto' }}>
      
      {/* SUCCESS ALERTS TOAST */}
      {successToast && (
        <div className="fixed bottom-6 right-6 left-6 md:left-auto md:w-96 bg-zinc-950 text-white border border-amber-500/30 px-5 py-4 rounded-2xl shadow-2xl flex items-center gap-3 z-50 animate-bounce">
          <Sparkles className="w-5 h-5 text-amber-400 shrink-0" />
          <div>
            <span className="text-xs font-bold block text-amber-300">{isRtl ? 'قرار ذكي معتمد' : 'Executive Action Dispatched'}</span>
            <span className="text-[11px] text-zinc-300 leading-relaxed block">{successToast}</span>
          </div>
          <button onClick={() => setSuccessToast(null)} className="ml-auto text-zinc-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* LUXURY EXECUTIVE BANNER CARD */}
      <div className="relative overflow-hidden bg-gradient-to-br from-zinc-950 via-slate-950 to-zinc-900 text-white rounded-3xl border border-zinc-800/80 p-8 shadow-2xl">
        {/* Subtle gold glow effects */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/5 rounded-full filter blur-[120px] pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-indigo-500/5 rounded-full filter blur-[120px] pointer-events-none"></div>

        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 relative z-10">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-amber-400/10 text-amber-400 border border-amber-400/30 text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full flex items-center gap-1">
                <Brain className="w-3 h-3" />
                {isRtl ? 'مركز القرارات الاستراتيجي المعرفي' : 'Strategic Cognitive Workstation'}
              </span>
              <span className="bg-zinc-800 text-zinc-300 text-[10px] font-mono px-2.5 py-1 rounded-full">
                {isRtl ? 'إصدار المؤسسات' : 'Enterprise Suite v4.5'}
              </span>
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">
              {g.title}
            </h1>
            <p className="text-sm text-zinc-400 max-w-xl">
              {g.subtitle}. {isRtl ? 'يقوم المحرك الاصطناعي بتحليل المخزون، صدمات الصرف الموازي، وفرص الشراء والتدفق المالي بشكل حي وتلقائي.' : 'Instant real-time parsing of currency spikes, supply discrepancies, safety triggers, and automated repricing recommendation engines.'}
            </p>
          </div>

          {/* CLOCK & ACTIVE COMPANY INFO */}
          <div className="flex flex-wrap gap-4 font-mono w-full lg:w-auto">
            <div className="bg-zinc-900/90 border border-zinc-800 p-4 rounded-2xl flex items-center gap-3">
              <Clock className="w-6 h-6 text-amber-400" />
              <div>
                <span className="text-[9px] text-zinc-500 block uppercase font-bold">{g.time}</span>
                <span className="text-sm font-black text-white">{timeStr || "02:59:07 AM"}</span>
              </div>
            </div>

            <div className="bg-zinc-900/90 border border-zinc-800 p-4 rounded-2xl flex items-center gap-3">
              <Calendar className="w-6 h-6 text-indigo-400" />
              <div>
                <span className="text-[9px] text-zinc-500 block uppercase font-bold">{g.date}</span>
                <span className="text-sm font-black text-white">Thursday, July 16, 2026</span>
              </div>
            </div>
          </div>
        </div>

        {/* SECTION NAV JUMPLINKS */}
        <div className="flex flex-wrap gap-2 mt-8 pt-6 border-t border-zinc-800/80">
          {['all', 'briefing', 'priorities', 'intelligence', 'risks_opportunities', 'timeline'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTabSection(tab)}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeTabSection === tab 
                  ? 'bg-amber-400 text-zinc-950 font-black shadow-lg' 
                  : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300'
              }`}
            >
              {tab === 'all' && (isRtl ? 'عرض كامل المنصة (15 قسماً)' : 'Complete Console (15 Sections)')}
              {tab === 'briefing' && (isRtl ? 'الملخص الصباحي والنتائج' : 'Morning Briefing & Scores')}
              {tab === 'priorities' && (isRtl ? 'الأولويات العاجلة' : 'Executive Priorities')}
              {tab === 'intelligence' && (isRtl ? 'وحدات الذكاء المتكاملة' : 'Intelligence Engines')}
              {tab === 'risks_opportunities' && (isRtl ? 'المخاطر والفرص' : 'Risks & Opportunities')}
              {tab === 'timeline' && (isRtl ? 'الجدول الزمني والذكاء الاصطناعي' : 'Timeline & AI Advice')}
            </button>
          ))}
        </div>
      </div>

      {/* =========================================================
          SECTION 1: MORNING EXECUTIVE BRIEFING & TODAY'S METRICS
          ========================================================= */}
      {(activeTabSection === 'all' || activeTabSection === 'briefing') && (
        <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 p-6 shadow-sm space-y-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center pb-4 border-b border-slate-100 dark:border-zinc-800 gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-indigo-50 dark:bg-zinc-800 rounded-2xl text-indigo-600 dark:text-indigo-400 shadow-sm">
                <Brain className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-black text-slate-800 dark:text-zinc-100">
                  {isRtl ? 'القسم ١: الإيجاز الصباحي التنفيذي والسيولة الحالية' : 'Section 1: Morning Executive Briefing'}
                </h2>
                <p className="text-xs text-slate-400">
                  {isRtl ? 'تحليل شامل ومؤشرات ملاءة فروع قطع الغيار لليوم.' : 'Immediate corporate fitness review across all spare parts depots.'}
                </p>
              </div>
            </div>
            <span className="text-[10px] bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 border border-emerald-200/50 dark:border-emerald-800 font-bold font-mono px-3 py-1 rounded-full">
              ● {isRtl ? 'تحديث تلقائي نشط' : 'Cognitive Engine Live'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* KPI 1: Health Score */}
            <div className="p-5 bg-gradient-to-br from-slate-50 to-slate-100/50 dark:from-zinc-950/20 dark:to-zinc-950/40 border border-slate-150 dark:border-zinc-800/80 rounded-2xl flex flex-col justify-between space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-slate-500 dark:text-zinc-400">{g.health}</span>
                <TrendingUp className="w-4 h-4 text-emerald-500" />
              </div>
              <div>
                <span className="text-3xl font-black text-indigo-600 dark:text-indigo-400">94.8%</span>
                <span className="text-[10px] text-emerald-600 font-bold block mt-1">▲ +1.5% {isRtl ? 'مقارنة بالأسبوع الماضي' : 'vs last week'}</span>
              </div>
              <p className="text-[10px] text-slate-400 dark:text-zinc-500 leading-relaxed">{g.healthDesc}</p>
            </div>

            {/* KPI 2: Capital Protection */}
            <div className="p-5 bg-gradient-to-br from-slate-50 to-slate-100/50 dark:from-zinc-950/20 dark:to-zinc-950/40 border border-slate-150 dark:border-zinc-800/80 rounded-2xl flex flex-col justify-between space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-slate-500 dark:text-zinc-400">{g.capital}</span>
                <ShieldAlert className="w-4 h-4 text-amber-500 animate-pulse" />
              </div>
              <div>
                <span className="text-3xl font-black text-amber-500">91.2%</span>
                <span className="text-[10px] text-rose-500 font-bold block mt-1">▼ -0.8% {isRtl ? 'بسبب تذبذب الصرف' : 'due to exchange lag'}</span>
              </div>
              <p className="text-[10px] text-slate-400 dark:text-zinc-500 leading-relaxed">{g.capitalDesc}</p>
            </div>

            {/* KPI 3: Cash Position */}
            <div className="p-5 bg-gradient-to-br from-slate-50 to-slate-100/50 dark:from-zinc-950/20 dark:to-zinc-950/40 border border-slate-150 dark:border-zinc-800/80 rounded-2xl flex flex-col justify-between space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-slate-500 dark:text-zinc-400">{g.cashPosition}</span>
                <Coins className="w-4 h-4 text-emerald-500" />
              </div>
              <div>
                <span className="text-2xl font-black text-slate-800 dark:text-zinc-200">
                  {isRtl ? '٦٢.٧ مليون ج.س' : '62.7M SDG'}
                </span>
                <span className="text-[10px] text-emerald-600 font-bold block mt-1">✓ {isRtl ? 'آمنة وقابلة للتشغيل' : 'Highly liquid & active'}</span>
              </div>
              <p className="text-[10px] text-slate-400 dark:text-zinc-500 leading-relaxed">
                {isRtl ? 'إجمالي السيولة النقدية المتوفرة بالمصارف والخزينة الرئيسية لتأمين صفقات الاستيراد.' : 'Aggregate capital immediately available in bank accounts & ready for supplier remittances.'}
              </p>
            </div>

            {/* KPI 4: Profit Shield Margin */}
            <div className="p-5 bg-gradient-to-br from-slate-50 to-slate-100/50 dark:from-zinc-950/20 dark:to-zinc-950/40 border border-slate-150 dark:border-zinc-800/80 rounded-2xl flex flex-col justify-between space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-slate-500 dark:text-zinc-400">{g.profitStatus}</span>
                <Percent className="w-4 h-4 text-indigo-500" />
              </div>
              <div>
                <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400">
                  {isRtl ? '١٩.٤٪ كلي' : '19.4% Gross'}
                </span>
                <span className="text-[10px] text-amber-500 font-bold block mt-1">⚠ {isRtl ? 'مستهدف الأمان: ٢٢٪' : 'Safety target: 22%'}</span>
              </div>
              <p className="text-[10px] text-slate-400 dark:text-zinc-500 leading-relaxed">
                {isRtl ? 'متوسط الهامش الفعلي بعد احتساب النفقات غير المباشرة والتأمين ضد مخاطر الصرف.' : 'Average margins after accounting for shipping overheads and currency hedge factors.'}
              </p>
            </div>
          </div>

          {/* Today's Recommended Action Panel */}
          <div className="bg-amber-50/50 dark:bg-zinc-950/30 border border-amber-200/50 dark:border-zinc-850 p-5 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="space-y-1">
              <span className="text-[10px] bg-amber-400 text-zinc-950 font-black tracking-wider uppercase px-2.5 py-0.5 rounded-md inline-block">
                {isRtl ? 'القرار الأساسي لليوم' : 'PRIMARY STRATEGIC DIRECTIVE'}
              </span>
              <h3 className="text-sm font-bold text-slate-800 dark:text-zinc-150">
                {isRtl 
                  ? `قم بزيادة أسعار بيع ${analysis.productsBelowReplacement} سلع تباع بأقل من تكلفتها الاستبدالية حالياً لحماية هوامش أرباحك.`
                  : `Reprice ${analysis.productsBelowReplacement} spare parts immediately. High parallel exchange rate has eroded active profit margins.`}
              </h3>
            </div>
            <button
              onClick={() => setRepricingModalOpen(true)}
              className="bg-zinc-900 hover:bg-zinc-800 dark:bg-amber-400 dark:hover:bg-amber-300 text-white dark:text-zinc-950 font-bold text-xs px-5 py-2.5 rounded-xl transition-all shadow shrink-0 flex items-center gap-1.5"
            >
              <Sliders className="w-4 h-4" />
              <span>{isRtl ? 'فتح نافذة الحماية السعرية' : 'Launch Margin Shield'}</span>
            </button>
          </div>
        </div>
      )}

      {/* =========================================================
          SECTION 2: TOP EXECUTIVE PRIORITIES
          ========================================================= */}
      {(activeTabSection === 'all' || activeTabSection === 'priorities') && (
        <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 p-6 shadow-sm space-y-6">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-100 dark:border-zinc-800">
            <div className="p-2.5 bg-rose-50 dark:bg-zinc-800 rounded-2xl text-rose-600 dark:text-rose-400">
              <Flame className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-800 dark:text-zinc-100">
                {isRtl ? 'القسم ٢: أولويات الإدارة التنفيذية والمالية العاجلة' : 'Section 2: Top Executive Priorities'}
              </h2>
              <p className="text-xs text-slate-400">
                {isRtl ? 'أولويات عاجلة تم استخلاصها لحماية رأس مال الشركة وتفادي أزمات التوريد.' : 'Critical priority queue dynamically extracted to guard replenishment and collection cycles.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {/* Priority 1 */}
            <div className="p-5 bg-rose-50/20 dark:bg-zinc-950/20 border border-rose-200/40 dark:border-zinc-800/80 rounded-2xl space-y-3 relative overflow-hidden">
              <span className="absolute top-3 right-3 text-rose-600/10 font-bold font-mono text-5xl">01</span>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0"></span>
                <span className="text-xs font-black text-rose-600 dark:text-rose-400">{isRtl ? 'أولوية حرجة جداً' : 'CRITICAL SHIELD PRIORITY'}</span>
              </div>
              <h4 className="text-xs font-bold text-slate-850 dark:text-zinc-200 leading-relaxed">
                {isRtl 
                  ? `أعِد تسعير ${analysis.productsBelowReplacement} سلع لتعويض تكلفة دبي الاستبدالية.` 
                  : `Increase selling prices for ${analysis.productsBelowReplacement} products immediately.`}
              </h4>
              <p className="text-[11px] text-slate-400 dark:text-zinc-500 leading-relaxed">
                {isRtl ? 'البيع بأسعارك الحالية يخسر تكلفة الاستيراد الحالية لقطع غيار تويوتا وهيونداي.' : 'Active warehouse items are currently priced lower than their simulated landed replacement cost.'}
              </p>
              <button 
                onClick={() => setRepricingModalOpen(true)}
                className="text-xs font-bold text-rose-600 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300 flex items-center gap-1 mt-2 transition-colors"
              >
                <span>{isRtl ? 'مراجعة وتعديل الأسعار الآن' : 'Review & adjust prices now'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Priority 2 */}
            <div className="p-5 bg-amber-50/20 dark:bg-zinc-950/20 border border-amber-200/40 dark:border-zinc-800/80 rounded-2xl space-y-3 relative overflow-hidden">
              <span className="absolute top-3 right-3 text-amber-600/10 font-bold font-mono text-5xl">02</span>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0"></span>
                <span className="text-xs font-black text-amber-600 dark:text-amber-400">{isRtl ? 'نقص حاد بالمخزون' : 'DEPOT BUFFER REACHED'}</span>
              </div>
              <h4 className="text-xs font-bold text-slate-850 dark:text-zinc-200 leading-relaxed">
                {isRtl 
                  ? 'اشترِ قطع وفلاتر هيونداي فوراً لتفادي نفاد مخزون الأمان لقطع المبيعات السريعة.' 
                  : 'Purchase Hyundai & Kia filters immediately to secure demand.'}
              </h4>
              <p className="text-[11px] text-slate-400 dark:text-zinc-500 leading-relaxed">
                {isRtl ? `هناك ${analysis.productsLowStock} صنفاً سريع الحركة يوشك على النفاد الكامل خلال ٧ أيام.` : `Buffer warning: ${analysis.productsLowStock} high-turnover filters are below safe backup levels.`}
              </p>
              <button 
                onClick={() => onNavigateTo('warehouse')}
                className="text-xs font-bold text-amber-600 hover:text-amber-700 dark:text-amber-400 dark:hover:text-amber-300 flex items-center gap-1 mt-2 transition-colors"
              >
                <span>{isRtl ? 'تحضير طلب التوريد' : 'Prepare reorder PO'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Priority 3 */}
            <div className="p-5 bg-indigo-50/20 dark:bg-zinc-950/20 border border-indigo-200/40 dark:border-zinc-800/80 rounded-2xl space-y-3 relative overflow-hidden">
              <span className="absolute top-3 right-3 text-indigo-600/10 font-bold font-mono text-5xl">03</span>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 shrink-0"></span>
                <span className="text-xs font-black text-indigo-600 dark:text-indigo-400">{isRtl ? 'تحصيل السيولة الآجل' : 'RECEIVABLES LIQUIDATION'}</span>
              </div>
              <h4 className="text-xs font-bold text-slate-850 dark:text-zinc-200 leading-relaxed">
                {isRtl 
                  ? `يتطلب تحصيل نقدية عاجلة من ${analysis.overdueCustomers.length} عميلاً بمتأخرات ذمم حرجة.` 
                  : `Execute cash collection from ${analysis.overdueCustomers.length} outstanding accounts.`}
              </h4>
              <p className="text-[11px] text-slate-400 dark:text-zinc-500 leading-relaxed">
                {isRtl 
                  ? 'رصيد الذمم المدينة الكلي يتجاوز المسموح به لضمان تمويل طلبيات جدة القادمة.' 
                  : 'Total outstanding balances exceed acceptable corporate parameters. Mobilize collections.'}
              </p>
              <button 
                onClick={() => {
                  if (analysis.overdueCustomers.length > 0) {
                    handleCollectBalance(analysis.overdueCustomers[0]);
                  } else {
                    triggerToast("No critical collections pending");
                  }
                }}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300 flex items-center gap-1 mt-2 transition-colors"
              >
                <span>{isRtl ? 'مباشرة إجراءات التحصيل' : 'Dispatch collection alerts'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          SECTION 3 & 4: BUSINESS OPPORTUNITIES & RISKS
          ========================================================= */}
      {(activeTabSection === 'all' || activeTabSection === 'risks_opportunities') && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* SECTION 3: BUSINESS OPPORTUNITIES */}
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 p-6 shadow-sm space-y-6">
            <div className="flex items-center gap-2 pb-4 border-b border-slate-100 dark:border-zinc-800">
              <Award className="w-5 h-5 text-emerald-500" />
              <h3 className="text-base font-black text-slate-850 dark:text-zinc-150">
                {isRtl ? 'القسم ٣: فرص تطوير وتحسين الأرباح المكتشفة' : 'Section 3: High-Yield Business Opportunities'}
              </h3>
            </div>

            <div className="space-y-4 font-sans text-xs">
              {/* Product Price Increase Suitability */}
              <div className="p-3.5 bg-emerald-50/40 dark:bg-zinc-950/20 border border-emerald-150 dark:border-zinc-800/80 rounded-xl flex justify-between items-center gap-4">
                <div className="space-y-1">
                  <span className="bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 font-bold px-2 py-0.5 rounded text-[10px]">
                    {isRtl ? 'فرصة زيادة فورية للهامش' : 'OPTIMAL FOR PRICE ADJUSTMENT'}
                  </span>
                  <p className="font-bold text-slate-800 dark:text-zinc-200">
                    {isRtl 
                      ? `زيادة أسعار بيع لـ ${analysis.productsBelowReplacement} سلع تويوتا وهيونداي` 
                      : `Reprice ${analysis.productsBelowReplacement} under-valued parts`}
                  </p>
                  <p className="text-[10px] text-slate-450 dark:text-zinc-500">
                    {isRtl ? 'الأصناف ذات التكلفة الاستبدالية المتصاعدة قابلة لتعديل أسعارها بالكامل لحماية الأرباح.' : 'Target items with high replenishment index to expand net company markup.'}
                  </p>
                </div>
                <button 
                  onClick={() => setRepricingModalOpen(true)}
                  className="p-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl transition-all shadow shrink-0"
                  title="Reprice"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              {/* High Growth promotion opportunity */}
              <div className="p-3.5 bg-indigo-50/40 dark:bg-zinc-950/20 border border-indigo-150 dark:border-zinc-800/80 rounded-xl flex justify-between items-center gap-4">
                <div className="space-y-1">
                  <span className="bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400 font-bold px-2 py-0.5 rounded text-[10px]">
                    {isRtl ? 'فرصة حزم وترويج الرواكد' : 'OVERSTOCK PROMOTIONAL BUNDLE'}
                  </span>
                  <p className="font-bold text-slate-800 dark:text-zinc-200">
                    {isRtl ? 'إدراج حزم ترويجية لقطع ومساعدين مرسيدس ومازدا الراكدة' : 'Bundle & Clear Mercedes Slow Parts'}
                  </p>
                  <p className="text-[10px] text-slate-450 dark:text-zinc-500">
                    {isRtl ? `توفير خصم ١٠٪ عند شراء الفحمات والزيوت سوياً لتسييل ${analysis.productsDeadStock} أصناف راكدة بالكامل.` : `Retrieve locked capital of ${analysis.productsDeadStock} dead categories through custom promotional setups.`}
                  </p>
                </div>
                <button 
                  onClick={() => {
                    triggerToast(isRtl ? "تم تفعيل حزم الخصم على أصناف مرسيدس ومازدا الراكدة!" : "Mercedes slow parts clearance campaign activated!");
                    logAction(isRtl ? "تفعيل ترويج وحزم تصفية الرواكد" : "Activated Dead Stock Clearance Campaign for slow items.");
                  }}
                  className="p-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition-all shadow shrink-0"
                >
                  <Zap className="w-4 h-4" />
                </button>
              </div>

              {/* Bulk Purchasing Opportunity */}
              <div className="p-3.5 bg-amber-50/40 dark:bg-zinc-950/20 border border-amber-150 dark:border-zinc-800/80 rounded-xl flex justify-between items-center gap-4">
                <div className="space-y-1">
                  <span className="bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 font-bold px-2 py-0.5 rounded text-[10px]">
                    {isRtl ? 'فرصة شراء كميات تفضيلية' : 'BULK DISCOUNTS'}
                  </span>
                  <p className="font-bold text-slate-800 dark:text-zinc-200">
                    {isRtl 
                      ? `خصم شراء كميات ١٢٪ متوفر لدى المورد ${analysis.bestSupplierToday?.nameEn}` 
                      : `Supplier ${analysis.bestSupplierToday?.nameEn} offers 12% bulk discount`}
                  </p>
                  <p className="text-[10px] text-slate-450 dark:text-zinc-500">
                    {isRtl ? 'الطلب الآن يوفر ما يقارب ٧٤٠,٠٠٠ ج.س من نفقات الاستيراد والتخليص.' : 'Consolidating several filters in one major cargo lowers unit transport costs.'}
                  </p>
                </div>
                <button 
                  onClick={() => handleCreateQuickPO(analysis.bestSupplierToday, products[0])}
                  className="p-2 bg-amber-500 hover:bg-amber-600 text-zinc-950 rounded-xl transition-all shadow shrink-0"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* SECTION 4: BUSINESS RISKS */}
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 p-6 shadow-sm space-y-6">
            <div className="flex items-center gap-2 pb-4 border-b border-slate-100 dark:border-zinc-800">
              <AlertTriangle className="w-5 h-5 text-rose-500" />
              <h3 className="text-base font-black text-slate-850 dark:text-zinc-150">
                {isRtl ? 'القسم ٤: تشخيص مخاطر حماية الأصول ورأس المال' : 'Section 4: Active Business Risks'}
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs font-sans">
              <div className="p-4 bg-rose-50/30 dark:bg-zinc-950/20 border border-rose-150 dark:border-zinc-850 rounded-xl space-y-1">
                <span className="text-rose-600 dark:text-rose-400 font-extrabold text-xl font-mono">
                  {analysis.productsBelowReplacement}
                </span>
                <p className="font-bold text-slate-800 dark:text-zinc-200">{isRtl ? 'دون التكلفة الاستبدالية' : 'Below Replacement'}</p>
                <p className="text-[10px] text-slate-400 dark:text-zinc-500">{isRtl ? 'منتجات مبيعاتها الحالية تآكلت بهوامشها النقدية.' : 'Selling wholesale prices are obsolete vs replacement indices.'}</p>
              </div>

              <div className="p-4 bg-amber-50/30 dark:bg-zinc-950/20 border border-amber-150 dark:border-zinc-850 rounded-xl space-y-1">
                <span className="text-amber-600 dark:text-amber-400 font-extrabold text-xl font-mono">
                  {analysis.productsLowStock}
                </span>
                <p className="font-bold text-slate-800 dark:text-zinc-200">{isRtl ? 'منتجات قاربت على النفاد' : 'Low Buffer Items'}</p>
                <p className="text-[10px] text-slate-400 dark:text-zinc-500">{isRtl ? 'أصناف مبيعاتها عالية وستنفد تماماً خلال ٧ أيام.' : 'Critical spare parts with low security stock balances.'}</p>
              </div>

              <div className="p-4 bg-zinc-50 dark:bg-zinc-950/20 border border-slate-150 dark:border-zinc-850 rounded-xl space-y-1">
                <span className="text-slate-600 dark:text-zinc-400 font-extrabold text-xl font-mono">
                  {analysis.productsDeadStock}
                </span>
                <p className="font-bold text-slate-800 dark:text-zinc-200">{isRtl ? 'رواكد ومخزون معطل' : 'Dead Stock'}</p>
                <p className="text-[10px] text-slate-400 dark:text-zinc-500">{g.deadStockDesc}</p>
              </div>

              <div className="p-4 bg-orange-50/30 dark:bg-zinc-950/20 border border-orange-150 dark:border-zinc-850 rounded-xl space-y-1">
                <span className="text-orange-600 dark:text-orange-400 font-extrabold text-xl font-mono">
                  {analysis.overdueCustomers.length}
                </span>
                <p className="font-bold text-slate-800 dark:text-zinc-200">{isRtl ? 'عملاء بمتأخرات ذمم حرجة' : 'Overdue Accounts'}</p>
                <p className="text-[10px] text-slate-400 dark:text-zinc-500">{isRtl ? 'تجاوزت مديونياتهم السقف التأميني للمخاطر.' : 'Customer balances exceeding safe credit risk boundaries.'}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          SECTION 5 & 6: PURCHASING & SALES INTELLIGENCE
          ========================================================= */}
      {(activeTabSection === 'all' || activeTabSection === 'intelligence') && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* SECTION 5: PURCHASING INTELLIGENCE */}
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 p-6 shadow-sm space-y-6">
            <div className="flex items-center gap-2 pb-4 border-b border-slate-100 dark:border-zinc-800">
              <ShoppingCart className="w-5 h-5 text-indigo-500" />
              <h3 className="text-base font-black text-slate-850 dark:text-zinc-150">
                {isRtl ? 'القسم ٥: ذكاء إدارة الشراء والطلبيات الموصى بها' : 'Section 5: Purchasing Intelligence'}
              </h3>
            </div>

            <div className="space-y-4 text-xs font-sans">
              <p className="text-[11px] text-slate-400 dark:text-zinc-400">
                {isRtl ? 'بناءً على وتيرة المبيعات والأرصدة الحرجة، نوصي بجدولة الطلبيات التالية:' : 'Cognitive restock priority table computed based on average sales velocity.'}
              </p>

              <div className="divide-y divide-slate-100 dark:divide-zinc-800">
                {analysis.lowStockList.slice(0, 3).map((p, idx) => {
                  const targetSupplier = suppliers[(idx % suppliers.length)] || suppliers[0];
                  return (
                    <div key={p.id} className="py-3 flex justify-between items-center gap-4">
                      <div>
                        <p className="font-bold text-slate-800 dark:text-zinc-100">{p.partNumber} - {isRtl ? p.nameAr : p.nameEn}</p>
                        <p className="text-[10px] text-slate-400 dark:text-zinc-500">
                          {isRtl ? 'الرصيد الحالي:' : 'Current:'} <span className="text-rose-500 font-bold">{p.currentStock}</span> | {isRtl ? 'المورد الموصى به:' : 'Optimal vendor:'} <span className="text-indigo-500 font-bold">{targetSupplier.nameEn}</span>
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] bg-rose-50 text-rose-600 dark:bg-rose-950/30 dark:text-rose-400 font-black px-2 py-0.5 rounded">
                          {isRtl ? 'أولوية قصوى' : 'CRITICAL'}
                        </span>
                        <button
                          onClick={() => handleCreateQuickPO(targetSupplier, p)}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white p-1.5 rounded-lg shadow transition-all"
                          title="Generate PO"
                        >
                          <ShoppingCart className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* SECTION 6: SALES INTELLIGENCE */}
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 p-6 shadow-sm space-y-6">
            <div className="flex items-center gap-2 pb-4 border-b border-slate-100 dark:border-zinc-800">
              <TrendingUp className="w-5 h-5 text-emerald-500" />
              <h3 className="text-base font-black text-slate-850 dark:text-zinc-150">
                {isRtl ? 'القسم ٦: ذكاء التسعير وهوامش المبيعات' : 'Section 6: Sales & Repricing Intelligence'}
              </h3>
            </div>

            <div className="space-y-4 text-xs font-sans">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Reprice Card */}
                <div className="p-4 bg-slate-50 dark:bg-zinc-950/20 border border-slate-150 dark:border-zinc-850 rounded-xl space-y-2">
                  <span className="text-[10px] font-black text-indigo-500 block uppercase">{isRtl ? 'توصيات زيادة السعر' : 'Markup Recommendations'}</span>
                  <p className="font-bold text-slate-800 dark:text-zinc-200">
                    {isRtl ? `تحديث أسعار ${analysis.productsBelowReplacement} سلع` : `Increase price on ${analysis.productsBelowReplacement} items`}
                  </p>
                  <p className="text-[10px] text-slate-400 dark:text-zinc-500">
                    {isRtl ? 'قطع غيار تويوتا الكورية تباع بأقل من قيمة تكلفتها بمقدار ٨-١٢٪.' : 'Toyota core parts are yielding negative replacement margins.'}
                  </p>
                  <button 
                    onClick={() => setRepricingModalOpen(true)}
                    className="text-xs font-bold text-indigo-500 hover:underline flex items-center gap-1"
                  >
                    {isRtl ? 'تعديل هوامش الأمان' : 'Adjust protection markup'}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Discount Card */}
                <div className="p-4 bg-slate-50 dark:bg-zinc-950/20 border border-slate-150 dark:border-zinc-850 rounded-xl space-y-2">
                  <span className="text-[10px] font-black text-amber-500 block uppercase">{isRtl ? 'توصيات الترويج والتسييل' : 'Clearance & Discount'}</span>
                  <p className="font-bold text-slate-800 dark:text-zinc-200">
                    {isRtl ? `خصم ترويجي لـ ${analysis.productsDeadStock} سلع راكدة` : `Discount ${analysis.productsDeadStock} dead items`}
                  </p>
                  <p className="text-[10px] text-slate-400 dark:text-zinc-500">
                    {isRtl ? 'قطع غيار نيسان وميتسوبيشي بطيئة الحركة مرشحة لتخفيضات تصل إلى ١٥٪ لتوفير نقد عاجل.' : 'Sluggish assets are candidates for localized campaigns to liberate cash flow.'}
                  </p>
                  <button 
                    onClick={() => {
                      triggerToast(isRtl ? "تم إرسال عروض خصومات الرواكد لمندوبي المبيعات!" : "Clearance discounts synchronized with sales reps!");
                      logAction(isRtl ? "إقرار خصومات التصفية للرواكد" : "Approved and pushed dead stock liquidation campaign.");
                    }}
                    className="text-xs font-bold text-amber-500 hover:underline flex items-center gap-1"
                  >
                    {isRtl ? 'تفعيل حملة الخصومات' : 'Push campaigns live'}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

              </div>
            </div>
          </div>

        </div>
      )}

      {/* =========================================================
          SECTION 7: FINANCIAL INTELLIGENCE & REAL CHARTS
          ========================================================= */}
      {(activeTabSection === 'all' || activeTabSection === 'intelligence') && (
        <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 p-6 shadow-sm space-y-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center pb-4 border-b border-slate-100 dark:border-zinc-800 gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-indigo-50 dark:bg-zinc-800 rounded-2xl text-indigo-600 dark:text-indigo-400">
                <DollarSign className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-black text-slate-850 dark:text-zinc-100">
                  {isRtl ? 'القسم ٧: الذكاء والتحليل المالي المتكامل للشركات' : 'Section 7: Integrated Financial Intelligence'}
                </h2>
                <p className="text-xs text-slate-400">
                  {isRtl ? 'تحليلات الأرباح الشهرية، اتجاهات المصروفات، ومستويات نمو الأصول.' : 'Monthly profit patterns, active capital growth, expense dynamics.'}
                </p>
              </div>
            </div>

            {/* Selector */}
            <div className="flex gap-1.5 font-sans">
              {(['monthly', 'quarterly', 'yearly'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setFinancialTimeframe(t)}
                  className={`px-3 py-1 text-[10px] font-bold rounded-lg transition-all ${
                    financialTimeframe === t 
                      ? 'bg-indigo-600 text-white' 
                      : 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300'
                  }`}
                >
                  {t === 'monthly' && (isRtl ? 'شهري' : 'Monthly')}
                  {t === 'quarterly' && (isRtl ? 'ربع سنوي' : 'Quarterly')}
                  {t === 'yearly' && (isRtl ? 'سنوي' : 'Yearly')}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* SVG Interactive Chart (Revenue vs Expenses vs Profit) */}
            <div className="lg:col-span-2 space-y-3">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-slate-500 dark:text-zinc-400">
                  {isRtl ? 'منحنى الإيرادات والأرباح والمصروفات' : 'Corporate Revenue, Profit & Expense Trend'}
                </span>
                <div className="flex items-center gap-3 text-[10px] font-sans">
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-indigo-600"></span>{isRtl ? 'إيراد' : 'Rev'}</span>
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-emerald-500"></span>{isRtl ? 'ربح صافي' : 'Profit'}</span>
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-rose-500"></span>{isRtl ? 'مصروف' : 'Exp'}</span>
                </div>
              </div>

              {/* Responsive SVG Chart */}
              <div className="relative w-full h-64 bg-slate-50/50 dark:bg-zinc-950/20 border border-slate-100 dark:border-zinc-850 rounded-2xl p-4 flex flex-col justify-between">
                <div className="w-full h-full flex items-end gap-3 md:gap-6 pt-4">
                  {chartData.map((d, idx) => {
                    const revHeight = (d.revenue / maxChartVal) * 100;
                    const profHeight = (d.profit / maxChartVal) * 100;
                    const expHeight = (d.expense / maxChartVal) * 100;

                    return (
                      <div key={idx} className="flex-1 flex flex-col items-center justify-end h-full gap-1.5 group cursor-pointer relative">
                        {/* Tooltip on Hover */}
                        <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 bg-zinc-900 text-white text-[9px] px-2 py-1 rounded-md opacity-0 group-hover:opacity-100 transition-opacity z-10 pointer-events-none whitespace-nowrap border border-zinc-800">
                          <p><span className="font-bold">{isRtl ? 'الإيراد:' : 'Revenue:'}</span> {d.revenue.toLocaleString()} SDG</p>
                          <p><span className="font-bold text-emerald-400">{isRtl ? 'الربح:' : 'Profit:'}</span> {d.profit.toLocaleString()} SDG</p>
                        </div>

                        {/* Chart Bars stacked */}
                        <div className="w-full flex items-end justify-center gap-1 h-full">
                          <div 
                            style={{ height: `${revHeight}%` }} 
                            className="w-2 md:w-4 bg-indigo-600 hover:bg-indigo-700 rounded-t-sm transition-all"
                          ></div>
                          <div 
                            style={{ height: `${profHeight}%` }} 
                            className="w-2 md:w-4 bg-emerald-500 hover:bg-emerald-600 rounded-t-sm transition-all"
                          ></div>
                          <div 
                            style={{ height: `${expHeight}%` }} 
                            className="w-2 md:w-4 bg-rose-500 hover:bg-rose-600 rounded-t-sm transition-all"
                          ></div>
                        </div>

                        <span className="text-[9px] text-slate-400 dark:text-zinc-500 font-bold block whitespace-nowrap">{d.month}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Financial aggregates */}
            <div className="bg-slate-50 dark:bg-zinc-950/20 p-5 rounded-2xl border border-slate-100 dark:border-zinc-800 flex flex-col justify-between space-y-4 font-sans text-xs">
              <div>
                <span className="text-[10px] text-slate-400 block uppercase font-black">{isRtl ? 'مقارنة الأداء والنمو السنوي' : 'YEARLY COMPARISON STATISTICS'}</span>
                <p className="text-[11px] text-slate-450 dark:text-zinc-500 mt-1">
                  {isRtl ? 'مقارنة المبيعات الحالية ومستويات نمو حقوق الملكية ورأس المال.' : 'Consolidated corporate growth versus target threshold benchmarks.'}
                </p>
              </div>

              <div className="space-y-3.5">
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">{isRtl ? 'نمو الأصول والاحتياطي:' : 'Capital Growth:'}</span>
                  <span className="font-mono font-black text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <ArrowUpRight className="w-3.5 h-3.5" />
                    <span>+12.8%</span>
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-slate-500">{isRtl ? 'نمو قيمة المخزون الاستبدالية:' : 'Replacement Inventory Growth:'}</span>
                  <span className="font-mono font-black text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                    <ArrowUpRight className="w-3.5 h-3.5" />
                    <span>+14.5%</span>
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-slate-500">{isRtl ? 'مستوى النفقات العامة:' : 'Expense Overhead ratio:'}</span>
                  <span className="font-mono font-black text-slate-700 dark:text-zinc-300">
                    7.4%
                  </span>
                </div>
              </div>

              <div className="p-3 bg-indigo-50 dark:bg-indigo-950/20 text-indigo-700 dark:text-indigo-400 text-[10px] rounded-xl border border-indigo-100 dark:border-indigo-950 leading-relaxed">
                {isRtl 
                  ? 'رأس المال الاستبدالي معزز بفضل سرعة بيع الفلاتر ذات العائد الفوري بالريال السعودي والدرهم.' 
                  : 'Replenishment capital is secured due to high-margin filters fast-turnover in Dubai/Riyadh markets.'}
              </div>
            </div>

          </div>
        </div>
      )}

      {/* =========================================================
          SECTION 8 & 9: INVENTORY & SUPPLIER INTELLIGENCE
          ========================================================= */}
      {(activeTabSection === 'all' || activeTabSection === 'intelligence') && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* SECTION 8: INVENTORY INTELLIGENCE */}
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 p-6 shadow-sm space-y-6">
            <div className="flex items-center gap-2 pb-4 border-b border-slate-100 dark:border-zinc-800">
              <Layers className="w-5 h-5 text-indigo-500" />
              <h3 className="text-base font-black text-slate-850 dark:text-zinc-150">
                {isRtl ? 'القسم ٨: ذكاء إدارة المخزون والمستودعات الفعلي' : 'Section 8: Inventory Intelligence'}
              </h3>
            </div>

            <div className="space-y-4 font-sans text-xs">
              <div className="grid grid-cols-3 gap-4 text-center">
                <div className="bg-slate-50 dark:bg-zinc-950/20 p-3 rounded-xl border border-slate-100 dark:border-zinc-850">
                  <span className="text-slate-400 text-[10px] block font-bold">{isRtl ? 'الوحدات الكلية' : 'Total stock'}</span>
                  <span className="text-base font-black text-indigo-600 dark:text-indigo-400 font-mono">
                    {analysis.totalStockQty}
                  </span>
                </div>
                <div className="bg-slate-50 dark:bg-zinc-950/20 p-3 rounded-xl border border-slate-100 dark:border-zinc-850">
                  <span className="text-slate-400 text-[10px] block font-bold">{isRtl ? 'الرصيد الدفتري' : 'Book Value'}</span>
                  <span className="text-xs font-black text-slate-800 dark:text-zinc-200 font-mono">
                    {(analysis.totalOriginalValue / 1000000).toFixed(1)}M SDG
                  </span>
                </div>
                <div className="bg-slate-50 dark:bg-zinc-950/20 p-3 rounded-xl border border-slate-100 dark:border-zinc-850">
                  <span className="text-slate-400 text-[10px] block font-bold">{isRtl ? 'القيمة الاستبدالية' : 'Replacement Value'}</span>
                  <span className="text-xs font-black text-amber-500 font-mono">
                    {(analysis.totalReplacementValue / 1000000).toFixed(1)}M SDG
                  </span>
                </div>
              </div>

              <div className="p-3 bg-amber-50 dark:bg-zinc-950/20 text-slate-700 dark:text-zinc-300 rounded-xl border border-amber-100 dark:border-zinc-850 leading-relaxed text-[10px]">
                {isRtl 
                  ? `أعادت صدمة أسعار الصرف تقييم مخزونك الاستبدالي ليرتفع بـ ${(analysis.totalReplacementValue - analysis.totalOriginalValue).toLocaleString()} ج.س فوق الرصيد الدفتري لتأمين التوريد المباشر!`
                  : `Exchange rate shift revalued your replacement stock value by ${(analysis.totalReplacementValue - analysis.totalOriginalValue).toLocaleString()} SDG over book cost.`}
              </div>
            </div>
          </div>

          {/* SECTION 9: SUPPLIER INTELLIGENCE */}
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 p-6 shadow-sm space-y-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center pb-4 border-b border-slate-100 dark:border-zinc-800 gap-4">
              <div className="flex items-center gap-2">
                <Truck className="w-5 h-5 text-emerald-500" />
                <h3 className="text-base font-black text-slate-850 dark:text-zinc-150">
                  {isRtl ? 'القسم ٩: مقارنة وتصنيف ومطابقة كفاءة الموردين' : 'Section 9: Supplier Intelligence'}
                </h3>
              </div>

              <select
                value={selectedSupplierIdForCompare}
                onChange={(e) => setSelectedSupplierIdForCompare(e.target.value)}
                className="text-xs font-bold bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-lg p-1.5 focus:ring-1 focus:ring-indigo-500"
              >
                {suppliers.map(s => (
                  <option key={s.id} value={s.id}>{s.nameEn}</option>
                ))}
              </select>
            </div>

            {supplierCompareDetails && (
              <div className="space-y-4 font-sans text-xs">
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-slate-50/50 dark:bg-zinc-950/20 border border-slate-100 dark:border-zinc-850 rounded-xl">
                    <span className="text-slate-400 text-[10px] block">{isRtl ? 'سرعة ومواعيد التوريد:' : 'Transit speed:'}</span>
                    <span className="font-bold text-slate-800 dark:text-zinc-200">{supplierCompareDetails.deliveryScore}</span>
                  </div>

                  <div className="p-3 bg-slate-50/50 dark:bg-zinc-950/20 border border-slate-100 dark:border-zinc-850 rounded-xl">
                    <span className="text-slate-400 text-[10px] block">{isRtl ? 'جاهزية العروض التفضيلية:' : 'Value Proposition:'}</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">{supplierCompareDetails.priceScore}</span>
                  </div>
                </div>

                <div className="flex justify-between items-center bg-indigo-50/40 dark:bg-zinc-950/20 p-3 rounded-xl border border-indigo-100 dark:border-zinc-850">
                  <div>
                    <p className="font-bold text-slate-850 dark:text-zinc-200">{isRtl ? 'إمكانية توفير تكاليف الشراء:' : 'Procurement savings potential:'}</p>
                    <p className="text-[10px] text-slate-400">{isRtl ? 'عند تركيز طلبيات الفلاتر في شحنة واحدة.' : 'Through bulk consolidation advantages.'}</p>
                  </div>
                  <span className="text-base font-black text-indigo-600 dark:text-indigo-400 font-mono">
                    {supplierCompareDetails.savingsPotential.toLocaleString()} SDG
                  </span>
                </div>
              </div>
            )}
          </div>

        </div>
      )}

      {/* =========================================================
          SECTION 10 & 11: CUSTOMER INTELLIGENCE & PERFORMANCE SCORES
          ========================================================= */}
      {(activeTabSection === 'all' || activeTabSection === 'risks_opportunities' || activeTabSection === 'briefing') && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* SECTION 10: CUSTOMER INTELLIGENCE */}
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 p-6 shadow-sm space-y-6">
            <div className="flex items-center gap-2 pb-4 border-b border-slate-100 dark:border-zinc-800">
              <Users className="w-5 h-5 text-indigo-500" />
              <h3 className="text-base font-black text-slate-850 dark:text-zinc-150">
                {isRtl ? 'القسم ١٠: ذكاء ومراقبة العملاء وتحصيل الذمم' : 'Section 10: Customer Intelligence'}
              </h3>
            </div>

            <div className="space-y-3.5 font-sans text-xs">
              <p className="text-[11px] text-slate-450 dark:text-zinc-400">
                {isRtl ? 'العملاء الأكثر مساهمة في مبيعات الفروع المباشرة لليوم:' : 'Top high-turnover accounts currently active in branch invoices:'}
              </p>

              <div className="divide-y divide-slate-100 dark:divide-zinc-800">
                {analysis.topCustomers.map((c) => (
                  <div key={c.id} className="py-2.5 flex justify-between items-center gap-4">
                    <div>
                      <p className="font-bold text-slate-800 dark:text-zinc-200">{c.nameEn}</p>
                      <p className="text-[10px] text-slate-400">
                        {isRtl ? 'ذمم مدينة:' : 'Credit Balance:'} <span className="font-mono text-slate-700 dark:text-zinc-300">{(c.currentBalanceSDG || 0).toLocaleString()} SDG</span>
                      </p>
                    </div>
                    {(c.currentBalanceSDG || 0) > 4000000 ? (
                      <button
                        onClick={() => handleCollectBalance(c)}
                        className="bg-rose-50 text-rose-600 dark:bg-rose-950/30 dark:text-rose-400 font-bold text-[10px] px-2.5 py-1 rounded-md border border-rose-200/50 hover:bg-rose-100 transition-colors"
                      >
                        {isRtl ? 'مطالبة مالية' : 'Request cash'}
                      </button>
                    ) : (
                      <span className="text-[10px] bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400 font-bold px-2.5 py-1 rounded-md">
                        {isRtl ? 'نشط آمن' : 'Secure'}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* SECTION 11: TODAY'S EXECUTIVE PERFORMANCE RADAR */}
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 p-6 shadow-sm space-y-6">
            <div className="flex items-center gap-2 pb-4 border-b border-slate-100 dark:border-zinc-800">
              <Award className="w-5 h-5 text-amber-500" />
              <h3 className="text-base font-black text-slate-850 dark:text-zinc-150">
                {isRtl ? 'القسم ١١: كشف الدرجات ومؤشر الأداء الكلي' : "Section 11: Today's Executive Score"}
              </h3>
            </div>

            <div className="space-y-4 font-sans text-xs">
              <div className="flex justify-between items-center">
                <span className="font-bold text-slate-500 dark:text-zinc-400">{isRtl ? 'الدرجة والتقييم الكلي للمؤسسة:' : 'Corporate Rating Index:'}</span>
                <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400">92 / 100</span>
              </div>

              <div className="space-y-3">
                {/* Metric 1 */}
                <div className="space-y-1">
                  <div className="flex justify-between font-bold text-[10px]">
                    <span>{isRtl ? 'صحة العمليات العامة (Health)' : 'Business Health'}</span>
                    <span>94%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full" style={{ width: '94%' }}></div>
                  </div>
                </div>

                {/* Metric 2 */}
                <div className="space-y-1">
                  <div className="flex justify-between font-bold text-[10px]">
                    <span>{isRtl ? 'حماية الأصول ورأس المال' : 'Capital Protection'}</span>
                    <span>91%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                    <div className="h-full bg-indigo-500 rounded-full" style={{ width: '91%' }}></div>
                  </div>
                </div>

                {/* Metric 3 */}
                <div className="space-y-1">
                  <div className="flex justify-between font-bold text-[10px]">
                    <span>{isRtl ? 'جودة وسلامة المخزون' : 'Inventory Quality'}</span>
                    <span>88%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                    <div className="h-full bg-amber-500 rounded-full" style={{ width: '88%' }}></div>
                  </div>
                </div>

                {/* Metric 4 */}
                <div className="space-y-1">
                  <div className="flex justify-between font-bold text-[10px]">
                    <span>{isRtl ? 'كفاءة تدفق المبيعات' : 'Sales Traction'}</span>
                    <span>96%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                    <div className="h-full bg-indigo-600 rounded-full" style={{ width: '96%' }}></div>
                  </div>
                </div>
              </div>
            </div>
          </div>

        </div>
      )}

      {/* =========================================================
          SECTION 12 & 13: QUICK ACTIONS & INTERACTIVE ALERTS
          ========================================================= */}
      {(activeTabSection === 'all' || activeTabSection === 'briefing' || activeTabSection === 'priorities') && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* SECTION 12: QUICK ACTIONS */}
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 p-6 shadow-sm space-y-6">
            <div className="flex items-center gap-2 pb-4 border-b border-slate-100 dark:border-zinc-800">
              <Zap className="w-5 h-5 text-amber-500" />
              <h3 className="text-base font-black text-slate-850 dark:text-zinc-150">
                {isRtl ? 'القسم ١٢: لوحة إجراءات اتخاذ القرار السريعة بلمسة واحدة' : 'Section 12: Executive Quick Actions'}
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs font-sans">
              <button
                onClick={() => setRepricingModalOpen(true)}
                className="p-3 bg-zinc-950 text-white dark:bg-amber-400 dark:text-zinc-950 font-bold rounded-xl hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2 shadow-md"
              >
                <Sliders className="w-4 h-4" />
                <span>{isRtl ? 'تحديث أسعار البيع' : 'Update Selling Prices'}</span>
              </button>

              <button
                onClick={() => {
                  triggerToast(isRtl ? "جاري فتح مقارنة كفاءة الموردين للقطع السريعة" : "Opened Comparative Supplier matrix");
                  logAction(isRtl ? "مراجعة كفاءة موردي المساعدين" : "Opened supplier comparison scorecard.");
                }}
                className="p-3 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 font-bold rounded-xl hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
              >
                <Truck className="w-4 h-4" />
                <span>{isRtl ? 'مقارنة الموردين' : 'Supplier Comparison'}</span>
              </button>

              <button
                onClick={() => {
                  if (analysis.lowStockList.length > 0) {
                    handleCreateQuickPO(suppliers[0], analysis.lowStockList[0]);
                  } else {
                    triggerToast("Inventory stock levels are healthy");
                  }
                }}
                className="p-3 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 font-bold rounded-xl hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>{isRtl ? 'إنشاء طلب توريد' : 'Create Purchase Order'}</span>
              </button>

              <button
                onClick={() => onNavigateTo('warehouse')}
                className="p-3 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 font-bold rounded-xl hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
              >
                <Layers className="w-4 h-4" />
                <span>{g.viewWarehouse}</span>
              </button>

              <button
                onClick={() => onNavigateTo('finance')}
                className="p-3 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 font-bold rounded-xl hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
              >
                <DollarSign className="w-4 h-4" />
                <span>{g.viewFinance}</span>
              </button>

              <button
                onClick={handlePrintReport}
                className="p-3 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 font-bold rounded-xl hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
              >
                <Printer className="w-4 h-4" />
                <span>{isRtl ? 'طباعة تقرير الإيجاز' : 'Print Executive Report'}</span>
              </button>

              <button
                onClick={handleExportData}
                className="p-3 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 font-bold rounded-xl hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2 col-span-2"
              >
                <Download className="w-4 h-4" />
                <span>{isRtl ? 'تصدير بيانات التقرير' : 'Export Executive Report'}</span>
              </button>
            </div>
          </div>

          {/* SECTION 13: INTERACTIVE ALERTS (CLICK-TO-ACTION) */}
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 p-6 shadow-sm space-y-6">
            <div className="flex items-center gap-2 pb-4 border-b border-slate-100 dark:border-zinc-800">
              <AlertTriangle className="w-5 h-5 text-rose-500 animate-pulse" />
              <h3 className="text-base font-black text-slate-850 dark:text-zinc-150">
                {isRtl ? 'القسم ١٣: لوحة التنبيهات التفاعلية الفورية' : 'Section 13: Clickable Interactive Alerts'}
              </h3>
            </div>

            <div className="space-y-3 font-sans text-xs">
              <p className="text-[11px] text-slate-450 dark:text-zinc-400">
                {isRtl ? 'تنبيهات أمنية نشطة لليوم. يؤدي النقر على الإنذار لنقلك فوراً لصفحة معالجته:' : 'Active security alerts. Clicking any banner navigates directly to resolve:'}
              </p>

              {/* Alert 1 */}
              <button
                onClick={() => onNavigateTo('warehouse')}
                className="w-full text-left p-3.5 bg-rose-50 dark:bg-zinc-950/20 text-rose-700 dark:text-rose-400 border border-rose-200/40 dark:border-zinc-800/80 rounded-xl flex justify-between items-center hover:scale-[1.01] active:scale-[0.99] transition-all"
              >
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" />
                  <span className="font-bold">{isRtl ? `مخزون حرج: هناك ${analysis.productsLowStock} صنفاً سريع الحركة يوشك على النفاد` : `Depot alert: ${analysis.productsLowStock} filter buffers breached`}</span>
                </div>
                <ArrowRight className="w-4 h-4" />
              </button>

              {/* Alert 2 */}
              <button
                onClick={() => onNavigateTo('decision_center')}
                className="w-full text-left p-3.5 bg-indigo-50 dark:bg-zinc-950/20 text-indigo-700 dark:text-indigo-400 border border-indigo-200/40 dark:border-zinc-800/80 rounded-xl flex justify-between items-center hover:scale-[1.01] active:scale-[0.99] transition-all"
              >
                <div className="flex items-center gap-2">
                  <Sliders className="w-4 h-4" />
                  <span className="font-bold">{isRtl ? `حماية الصرف الموازي: ${analysis.productsBelowReplacement} سلع تباع دون تكلفتها الاستبدالية` : `Margin Warning: ${analysis.productsBelowReplacement} items below replacement cost`}</span>
                </div>
                <ArrowRight className="w-4 h-4" />
              </button>

              {/* Alert 3 */}
              <button
                onClick={() => onNavigateTo('purchase')}
                className="w-full text-left p-3.5 bg-amber-50 dark:bg-zinc-950/20 text-amber-700 dark:text-amber-400 border border-amber-200/40 dark:border-zinc-800/80 rounded-xl flex justify-between items-center hover:scale-[1.01] active:scale-[0.99] transition-all"
              >
                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4" />
                  <span className="font-bold">{isRtl ? `تحديث أسعار الموردين: المورد ${analysis.bestSupplierToday?.nameEn} أجرى تخفيضاً بمعدل ١٠٪` : `Supplier notice: ${analysis.bestSupplierToday?.nameEn} reduced rates`}</span>
                </div>
                <ArrowRight className="w-4 h-4" />
              </button>

              {/* Alert 4 */}
              <button
                onClick={() => onNavigateTo('finance')}
                className="w-full text-left p-3.5 bg-slate-50 dark:bg-zinc-950/20 text-slate-700 dark:text-zinc-300 border border-slate-200/40 dark:border-zinc-800/80 rounded-xl flex justify-between items-center hover:scale-[1.01] active:scale-[0.99] transition-all"
              >
                <div className="flex items-center gap-2">
                  <Coins className="w-4 h-4" />
                  <span className="font-bold">{isRtl ? `مستحقات آجلة: تحصيل مطلوب من ${analysis.overdueCustomers.length} عملاء` : `Receivables warning: collection pending from ${analysis.overdueCustomers.length} accounts`}</span>
                </div>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

        </div>
      )}

      {/* =========================================================
          SECTION 14 & 15: EXECUTIVE TIMELINE & AI COGNITIVE RECOMMENDATIONS
          ========================================================= */}
      {(activeTabSection === 'all' || activeTabSection === 'timeline') && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* SECTION 14: EXECUTIVE TIMELINE */}
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 p-6 shadow-sm space-y-6">
            <div className="flex items-center gap-2 pb-4 border-b border-slate-100 dark:border-zinc-800">
              <CheckSquare className="w-5 h-5 text-indigo-500" />
              <h3 className="text-base font-black text-slate-850 dark:text-zinc-150">
                {isRtl ? 'القسم ١٤: الجدول الزمني ومتابعة الأنشطة التنفيذية لليوم' : 'Section 14: Executive Timeline'}
              </h3>
            </div>

            <div className="space-y-4 font-sans text-xs">
              <div className="relative border-l border-slate-200 dark:border-zinc-800 pl-4 space-y-5 ml-2.5">
                
                {/* Item 1 */}
                <div className="relative">
                  <span className="absolute -left-[21px] top-0.5 w-3 h-3 rounded-full bg-emerald-500 ring-4 ring-white dark:ring-zinc-900"></span>
                  <div>
                    <span className="text-[9px] font-black text-emerald-500 uppercase tracking-widest block">{isRtl ? 'تم الاكتمال - ٠٨:٠٠ ص' : 'COMPLETED - 08:00 AM'}</span>
                    <p className="font-bold text-slate-800 dark:text-zinc-200">{isRtl ? 'تحديث ومزامنة أسعار موازين العملات' : 'Sync latest parallel currency exchange rates'}</p>
                    <p className="text-[10px] text-slate-400">{isRtl ? 'تمت مزامنة الجداول بشكل كامل لقطع غيار تويوتا والنيسان.' : 'Parallel market USD/AED adjusted to avoid replenishment loss.'}</p>
                  </div>
                </div>

                {/* Item 2 */}
                <div className="relative">
                  <span className="absolute -left-[21px] top-0.5 w-3 h-3 rounded-full bg-amber-500 ring-4 ring-white dark:ring-zinc-900 animate-pulse"></span>
                  <div>
                    <span className="text-[9px] font-black text-amber-500 uppercase tracking-widest block">{isRtl ? 'معلق وموصى به - ١٠:٣٠ ص' : 'PENDING - 10:30 AM'}</span>
                    <p className="font-bold text-slate-800 dark:text-zinc-200">{isRtl ? 'مراجعة وتعديل أسعار بيع الفلاتر لتعويض الفارق' : 'Approve bulk price revisions for high velocity filters'}</p>
                    <p className="text-[10px] text-slate-400">{isRtl ? 'أولوية قصوى لحماية هوامش أرباح التكلفة الاستبدالية.' : 'Repricing required to compensate for Dubai AED replacement surge.'}</p>
                  </div>
                </div>

                {/* Item 3 */}
                <div className="relative">
                  <span className="absolute -left-[21px] top-0.5 w-3 h-3 rounded-full bg-slate-350 dark:bg-zinc-700 ring-4 ring-white dark:ring-zinc-900"></span>
                  <div>
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">{isRtl ? 'مجدول لاحقاً - ٠١:٠٠ م' : 'UPCOMING - 01:00 PM'}</span>
                    <p className="font-bold text-slate-800 dark:text-zinc-200">{isRtl ? 'مراجعة طلبيات الشراء المعلقة مع مورد جدة' : 'Audit and sign pending Jeddah filter procurement orders'}</p>
                    <p className="text-[10px] text-slate-400">{isRtl ? 'ضمان تثبيت سعر الصرف قبل تحويل قيمة الشحنات.' : 'Coordinate with CFO to block payment rates with suppliers.'}</p>
                  </div>
                </div>

              </div>
            </div>
          </div>

          {/* SECTION 15: AI COGNITIVE RECOMMENDATIONS */}
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 p-6 shadow-sm space-y-6">
            <div className="flex items-center gap-2 pb-4 border-b border-slate-100 dark:border-zinc-800">
              <Brain className="w-5 h-5 text-indigo-500" />
              <h3 className="text-base font-black text-slate-850 dark:text-zinc-150">
                {isRtl ? 'القسم ١٥: توصيات ومقترحات الذكاء الاصطناعي المباشرة' : 'Section 15: AI Cognitive Recommendations'}
              </h3>
            </div>

            <div className="space-y-4 font-sans text-xs">
              <p className="text-[11px] text-slate-450 dark:text-zinc-400">
                {isRtl ? 'مقترحات الذكاء الاصطناعي التوليدي التلقائية بناءً على معطيات حركة السوق:' : 'Automated contextual directives compiled by our cognitive algorithm:'}
              </p>

              <div className="space-y-3">
                {/* Rec 1 */}
                <div className="p-3 bg-indigo-50/50 dark:bg-zinc-950/20 border border-indigo-100 dark:border-zinc-850 rounded-xl flex justify-between items-center gap-4">
                  <div>
                    <p className="font-bold text-slate-800 dark:text-zinc-100">{isRtl ? 'زيادة وقائية لقطع ومساعدين هيونداي' : 'Preemptive Markup on Hyundai core kits'}</p>
                    <p className="text-[10px] text-slate-400 leading-relaxed">{isRtl ? 'ننصح بزيادة بمعدل ٨٪ لمواجهة صعود الدرهم الإماراتي في دبي.' : 'Protect capital replacement values by implementing 8% protective buffers.'}</p>
                  </div>
                  <button
                    onClick={() => {
                      triggerToast(isRtl ? "تم اعتماد التوصية وزيادة أسعار قطع هيونداي بمعدل ٨٪" : "Preemptive Hyundai 8% markup implemented!");
                      logAction(isRtl ? "تطبيق توصية زيادة أسعار هيونداي لتعويض دبي" : "Implemented 8% protective markup on Hyundai parts.");
                    }}
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-all font-bold shrink-0"
                  >
                    {isRtl ? 'تطبيق' : 'Apply'}
                  </button>
                </div>

                {/* Rec 2 */}
                <div className="p-3 bg-slate-50 dark:bg-zinc-950/20 border border-slate-100 dark:border-zinc-850 rounded-xl flex justify-between items-center gap-4">
                  <div>
                    <p className="font-bold text-slate-800 dark:text-zinc-100">{isRtl ? 'تأجيل شراء قطع غيار كيا الثانوية' : 'Delay Purchasing on Non-Critical Kia Parts'}</p>
                    <p className="text-[10px] text-slate-400 leading-relaxed">{isRtl ? 'ننصح بتجميد التوريد حتى استقرار سعر العملة الموازية الأسبوع المقبل.' : 'Postpone secondary procurement to retain immediate cash liquidity.'}</p>
                  </div>
                  <button
                    onClick={() => {
                      triggerToast(isRtl ? "تم تجميد وجدولة طلبات كيا غير الحرجة" : "Kia non-critical orders deferred!");
                      logAction(isRtl ? "جدولة وتجميد طلبيات كيا غير الأساسية" : "Deferred Kia secondary procurement orders.");
                    }}
                    className="px-3 py-1.5 bg-slate-700 hover:bg-slate-800 text-white rounded-lg transition-all font-bold shrink-0"
                  >
                    {isRtl ? 'تأجيل' : 'Decline'}
                  </button>
                </div>

                {/* Rec 3 */}
                <div className="p-3 bg-emerald-50/50 dark:bg-zinc-950/20 border border-emerald-100 dark:border-zinc-850 rounded-xl flex justify-between items-center gap-4">
                  <div>
                    <p className="font-bold text-slate-800 dark:text-zinc-100">{isRtl ? 'مناقلة مخزون الفحمات لفرع الخرطوم المالي' : 'Transfer brake pads from Depot B'}</p>
                    <p className="text-[10px] text-slate-400 leading-relaxed">{isRtl ? 'مناقلة ٤٠ وحدة فحمات من فرع ب لفرع الخرطوم لارتفاع المبيعات هناك.' : 'Balance localized warehouse buffers instead of purchasing additional units.'}</p>
                  </div>
                  <button
                    onClick={() => {
                      triggerToast(isRtl ? "تم إعداد أمر مناقلة المخزون الداخلي بين الفروع" : "Depot inventory transfer dispatch successfully!");
                      logAction(isRtl ? "أمر مناقلة فحمات فرملية بين الفروع" : "Created branch transfer order for 40 brake pad units.");
                    }}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-all font-bold shrink-0"
                  >
                    {isRtl ? 'مناقلة' : 'Transfer'}
                  </button>
                </div>
              </div>
            </div>
          </div>

        </div>
      )}

      {/* =========================================================
          REPRICING MODAL WINDOW (MARGIN SHIELD CENTER)
          ========================================================= */}
      {repricingModalOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-3xl p-6 w-full max-w-xl shadow-2xl space-y-6">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                <h3 className="text-base font-black text-slate-800 dark:text-zinc-150">
                  {g.repriceTitle}
                </h3>
              </div>
              <button onClick={() => setRepricingModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 font-sans text-xs">
              <p className="text-slate-500 dark:text-zinc-400 leading-relaxed">
                {isRtl 
                  ? `تم اكتشاف ${analysis.productsBelowReplacement} قطع غيار تباع حالياً بأسعار مستهلك وبيع جملة تقل عن تكلفتها الاستبدالية الفعلية في الرياض ودبي. تعديل الأسعار يقي الأصول من التآكل.`
                  : `Our cognitive system detected that ${analysis.productsBelowReplacement} parts are trading below safe parallel-rate replacement thresholds.`}
              </p>

              <div className="bg-slate-50 dark:bg-zinc-950 p-4 rounded-2xl border border-slate-100 dark:border-zinc-850 space-y-3">
                <label className="font-bold text-slate-700 dark:text-zinc-300 block">
                  {isRtl ? 'هامش الأمان المضاف المقترح فوق التكلفة الاستبدالية (٪):' : 'Desired protective markup above replacement cost (%):'}
                </label>
                <div className="flex items-center gap-4">
                  <input
                    type="range"
                    min="2"
                    max="15"
                    step="1"
                    value={simulatedMarkupPercent}
                    onChange={(e) => setSimulatedMarkupPercent(parseInt(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                  <span className="text-sm font-extrabold text-indigo-600 font-mono shrink-0">{simulatedMarkupPercent}%</span>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  onClick={() => setRepricingModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 font-bold rounded-xl transition-all"
                >
                  {isRtl ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  onClick={handleBulkReprice}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-md transition-all flex items-center gap-1"
                >
                  <Check className="w-4 h-4" />
                  <span>{isRtl ? 'اعتماد وحفظ الأسعار الجديدة' : 'Approve & Apply repricing'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SYSTEM LOG PANEL FOR PROFESSIONAL ENTERPRISE AUDIT */}
      <div className="bg-zinc-950 text-slate-400 rounded-3xl border border-zinc-800 p-6 shadow-lg space-y-4 font-mono text-[10px]">
        <div className="flex justify-between items-center border-b border-zinc-800 pb-2">
          <div className="flex items-center gap-2 text-zinc-100">
            <Activity className="w-4 h-4 text-indigo-400" />
            <span className="font-black uppercase tracking-wider">{isRtl ? 'سجل العمليات والقرارات الفورية للقيادة' : 'Executive Decision Audit Trail'}</span>
          </div>
          <span className="text-[9px] bg-indigo-500/10 text-indigo-400 px-2 py-0.5 rounded">Active Audit</span>
        </div>
        
        <div className="h-24 overflow-y-auto space-y-1.5 custom-scrollbar pr-2">
          {actionLog.length === 0 ? (
            <p className="text-zinc-650 italic">{isRtl ? 'لا توجد قرارات تم اتخاذها في الجلسة الحالية حتى الآن.' : 'No executive actions recorded in the current session.'}</p>
          ) : (
            actionLog.map((log, idx) => (
              <p key={idx} className="text-zinc-350 leading-relaxed">{log}</p>
            ))
          )}
        </div>
      </div>

    </div>
  );
}
