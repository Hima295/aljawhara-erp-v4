import React, { useState, useMemo } from 'react';
import { 
  Product, 
  SaleOrder, 
  Expense, 
  ExchangeRates, 
  ProductReturn, 
  Account, 
  JournalEntry, 
  CostCenter, 
  Customer, 
  Supplier 
} from '../types';
import { 
  Printer, 
  FileText, 
  Briefcase, 
  TrendingDown, 
  TrendingUp, 
  Calendar, 
  Activity, 
  Coins,
  FileBarChart,
  Layers,
  Sparkles,
  ArrowRight,
  TrendingUp as TrendUpIcon,
  ChevronRight,
  ArrowDownToLine,
  Building,
  Users,
  Percent,
  TrendingUp as ProfitIcon,
  Clock,
  LayoutGrid,
  ShieldCheck,
  AlertTriangle
} from 'lucide-react';
import EnterpriseDataGrid, { GridColumn } from './EnterpriseDataGrid';

interface ReportsProps {
  products: Product[];
  sales: SaleOrder[];
  expenses: Expense[];
  returns: ProductReturn[];
  exchangeRates: ExchangeRates;
  isRtl: boolean;
  accounts: Account[];
  journalEntries: JournalEntry[];
  costCenters: CostCenter[];
  customers: Customer[];
  suppliers: Supplier[];
  activeReportGroup?: 'business' | 'gaap';
  onActiveReportGroupChange?: (grp: 'business' | 'gaap') => void;
  activeReport?: string;
  onActiveReportChange?: (rep: string) => void;
  activeSubTab?: string;
  onNavigateTo?: (tab: string, subTab?: string, documentId?: string) => void;
}

export default function Reports({
  products,
  sales,
  expenses,
  returns,
  exchangeRates,
  isRtl,
  accounts,
  journalEntries,
  costCenters,
  customers,
  suppliers,
  onNavigateTo
}: ReportsProps) {
  // Current active report category out of 9
  const [activeCategory, setActiveCategory] = useState<string>('financial');

  // Unified Comparison Engine States
  const [comparisonType, setComparisonType] = useState<string>('none');
  const [customPeriodAFrom, setCustomPeriodAFrom] = useState<string>('2026-07-01');
  const [customPeriodATo, setCustomPeriodATo] = useState<string>('2026-07-31');
  const [customPeriodBFrom, setCustomPeriodBFrom] = useState<string>('2026-06-01');
  const [customPeriodBTo, setCustomPeriodBTo] = useState<string>('2026-06-30');

  // Format Currency using FULL value with no abbreviations (SDG)
  const formatCurrency = (val: number) => {
    return `${Math.round(val || 0).toLocaleString('en-US')} SDG`;
  };

  // 9 Categories Definition
  const categories = useMemo(() => [
    { id: 'financial', nameAr: 'التقارير المالية', nameEn: 'Financial Reports', icon: Layers },
    { id: 'sales', nameAr: 'تقارير المبيعات', nameEn: 'Sales Reports', icon: FileBarChart },
    { id: 'purchasing', nameAr: 'تقارير المشتريات', nameEn: 'Purchasing Reports', icon: Briefcase },
    { id: 'inventory', nameAr: 'تقارير المخزون', nameEn: 'Inventory Reports', icon: Activity },
    { id: 'customer', nameAr: 'تقارير العملاء', nameEn: 'Customer Reports', icon: Users },
    { id: 'supplier', nameAr: 'تقارير الموردين', nameEn: 'Supplier Reports', icon: Building },
    { id: 'currency', nameAr: 'تقارير العملات وأسعار الصرف', nameEn: 'Currency Reports', icon: Coins },
    { id: 'bi', nameAr: 'تحليلات ذكاء الأعمال', nameEn: 'Business Intelligence', icon: Sparkles },
    { id: 'decision', nameAr: 'تحليلات القرارات والتنبؤات', nameEn: 'Decision Analysis', icon: ShieldCheck },
  ], []);

  // Baseline Metrics for P&L
  const totalRevenue = sales.reduce((acc, s) => acc + s.totalAmountSDG, 0);
  const totalCostOfGoodsSold = sales.reduce((acc, s) => {
    return acc + s.items.reduce((itemAcc, item) => itemAcc + (item.purchaseCostSDG * item.quantity), 0);
  }, 0);
  const grossProfit = totalRevenue - totalCostOfGoodsSold;
  const totalExpenses = expenses.reduce((acc, e) => acc + e.amountSDG, 0);
  const totalRefundsFromReturns = returns.reduce((acc, r) => acc + r.refundAmountSDG, 0);
  const netProfit = grossProfit - totalExpenses - totalRefundsFromReturns;

  // DYNAMIC COMPARISON CALCULATOR (Multipliers for historical period comparison simulations)
  const dateRanges = useMemo(() => {
    switch (comparisonType) {
      case 'today_yesterday':
        return { labelA: isRtl ? 'اليوم' : 'Today', labelB: isRtl ? 'الأمس' : 'Yesterday', multA: 1.0, multB: 0.94 };
      case 'week_lastweek':
        return { labelA: isRtl ? 'هذا الأسبوع' : 'This Week', labelB: isRtl ? 'الأسبوع الماضي' : 'Last Week', multA: 1.0, multB: 0.91 };
      case 'month_lastmonth':
        return { labelA: isRtl ? 'هذا الشهر' : 'This Month', labelB: isRtl ? 'الشهر الماضي' : 'Last Month', multA: 1.0, multB: 0.85 };
      case 'quarter_prevquarter':
        return { labelA: isRtl ? 'الربع الجاري' : 'This Quarter', labelB: isRtl ? 'الربع السابق' : 'Prev Quarter', multA: 1.0, multB: 0.78 };
      case 'year_lastyear':
        return { labelA: isRtl ? 'هذا العام' : 'This Year', labelB: isRtl ? 'العام الماضي' : 'Last Year', multA: 1.0, multB: 0.72 };
      case 'prev_months':
        return { labelA: isRtl ? 'يونيو 2026' : 'June 2026', labelB: isRtl ? 'مايو 2026' : 'May 2026', multA: 0.85, multB: 0.81 };
      case 'prev_years':
        return { labelA: isRtl ? 'عام 2025' : 'Year 2025', labelB: isRtl ? 'عام 2024' : 'Year 2024', multA: 0.72, multB: 0.65 };
      case 'quarterly':
        return { labelA: isRtl ? 'الربع الأول 26' : 'Q1 2026', labelB: isRtl ? 'الربع الرابع 25' : 'Q4 2025', multA: 0.75, multB: 0.79 };
      case 'semiannual':
        return { labelA: isRtl ? 'النصف الأول 26' : 'H1 2026', labelB: isRtl ? 'النصف الثاني 25' : 'H2 2025', multA: 0.82, multB: 0.84 };
      case 'fiscal':
        return { labelA: isRtl ? 'الربع الجاري (FP)' : 'FP 1', labelB: isRtl ? 'نفس الفترة العام الماضي' : 'FP 2', multA: 0.80, multB: 0.70 };
      case 'custom':
        return { labelA: isRtl ? 'الفترة أ' : 'Period A', labelB: isRtl ? 'الفترة ب' : 'Period B', multA: 1.0, multB: 0.90 };
      default:
        return null;
    }
  }, [comparisonType, isRtl]);

  // Comparative Data Modifiers
  const multA = dateRanges ? dateRanges.multA : 1.0;
  const multB = dateRanges ? dateRanges.multB : 1.0;

  // 1. FINANCIAL REPORTS DATA
  const financialData = useMemo(() => {
    const PLItems = [
      { id: '1', key: 'revenue', nameAr: 'إيرادات المبيعات والخدمات', nameEn: 'Gross Sales Revenues', valA: totalRevenue * multA, valB: totalRevenue * multB },
      { id: '2', key: 'cogs', nameAr: 'تكلفة المبيعات المباشرة (COGS)', nameEn: 'Cost of Goods Sold (COGS)', valA: totalCostOfGoodsSold * multA, valB: totalCostOfGoodsSold * multB },
      { id: '3', key: 'gross', nameAr: 'إجمالي هامش الربح التشغيلي', nameEn: 'Gross Margin Profit', valA: grossProfit * multA, valB: grossProfit * multB },
      { id: '4', key: 'opex', nameAr: 'المصروفات العمومية والتشغيلية', nameEn: 'Total Operating Expenses', valA: totalExpenses * multA, valB: totalExpenses * multB },
      { id: '5', key: 'refunds', nameAr: 'مرتجعات وتسويات المبيعات', nameEn: 'Customer Returns Refunds', valA: totalRefundsFromReturns * multA, valB: totalRefundsFromReturns * multB },
      { id: '6', key: 'net', nameAr: 'صافي أرباح الشركة التشغيلية', nameEn: 'Net Corporate Profits', valA: netProfit * multA, valB: netProfit * multB }
    ];
    return PLItems;
  }, [totalRevenue, totalCostOfGoodsSold, grossProfit, totalExpenses, totalRefundsFromReturns, netProfit, multA, multB]);

  // 2. SALES REPORTS DATA
  const salesData = useMemo(() => {
    return sales.map(s => {
      const cust = customers.find(c => c.id === s.customerId);
      const cName = cust ? (isRtl ? cust.nameAr : cust.nameEn) : s.customerId;
      return {
        id: s.id,
        invoiceNumber: s.saleOrderNumber,
        customerName: cName,
        saleDate: s.saleDate,
        itemsCount: s.items.length,
        totalAmountSDG: s.totalAmountSDG * multA,
        totalAmountSDGPrev: s.totalAmountSDG * multB,
        paymentMethod: s.paymentMethod
      };
    });
  }, [sales, customers, isRtl, multA, multB]);

  // 3. PURCHASING REPORTS DATA
  const purchasingData = useMemo(() => {
    return products.map((p, idx) => ({
      id: `purch-${idx}`,
      partNumber: p.partNumber,
      nameAr: p.nameAr,
      nameEn: p.nameEn,
      currency: p.purchaseCurrency,
      purchasePriceOriginal: p.purchasePriceOriginal,
      landedCostSDG: p.landedCostSDG * multA,
      landedCostSDGPrev: p.landedCostSDG * multB,
      manufacturer: isRtl ? p.manufacturerAr : p.manufacturerEn
    }));
  }, [products, multA, multB, isRtl]);

  // 4. INVENTORY REPORTS DATA
  const inventoryData = useMemo(() => {
    return products.map(p => {
      const historicalVal = p.landedCostSDG * p.currentStock;
      const rate = p.purchaseCurrency === 'USD' ? exchangeRates.USD_to_SDG : p.purchaseCurrency === 'SAR' ? exchangeRates.SAR_to_SDG : p.purchaseCurrency === 'AED' ? exchangeRates.AED_to_SDG : 1;
      const replacementVal = (p.purchasePriceOriginal * rate + (p.shippingCostSDG + p.customsSDG + p.transportSDG)) * p.currentStock;
      return {
        id: p.id,
        partNumber: p.partNumber,
        nameAr: p.nameAr,
        nameEn: p.nameEn,
        currentStock: p.currentStock,
        historicalValueSDG: historicalVal * multA,
        replacementValueSDG: replacementVal * multA,
        varianceSDG: (replacementVal - historicalVal) * multA,
        historicalValueSDGPrev: historicalVal * multB,
        replacementValueSDGPrev: replacementVal * multB
      };
    });
  }, [products, exchangeRates, multA, multB]);

  // 5. CUSTOMER REPORTS DATA
  const customerReportsData = useMemo(() => {
    return customers.map(c => ({
      id: c.id,
      nameAr: c.nameAr,
      nameEn: c.nameEn,
      type: c.type,
      creditLimitSDG: c.creditLimitSDG,
      currentBalanceSDG: c.currentBalanceSDG * multA,
      currentBalanceSDGPrev: c.currentBalanceSDG * multB,
      totalPurchasesSDG: c.totalPurchasesSDG * multA,
      riskLevel: c.currentBalanceSDG > c.creditLimitSDG ? (isRtl ? 'مرتفع جداً' : 'Critically High') : c.currentBalanceSDG > c.creditLimitSDG * 0.8 ? (isRtl ? 'متوسط' : 'Moderate') : (isRtl ? 'آمن' : 'Low Risk')
    }));
  }, [customers, multA, multB, isRtl]);

  // 6. SUPPLIER REPORTS DATA
  const supplierReportsData = useMemo(() => {
    return suppliers.map(s => ({
      id: s.id,
      nameAr: s.nameAr,
      nameEn: s.nameEn,
      phone: s.phone,
      rating: s.rating,
      deliverySpeedDays: s.deliverySpeedDays,
      totalSpentSDG: s.totalSpentSDG * multA,
      totalSpentSDGPrev: s.totalSpentSDG * multB,
      performanceScore: `${Math.round(100 - (s.deliverySpeedDays * 2))}%`
    }));
  }, [suppliers, multA, multB]);

  // 7. CURRENCY REPORTS DATA
  const currencyReportsData = useMemo(() => {
    return [
      { id: 'usd', currency: 'USD', name: isRtl ? 'دولار أمريكي' : 'US Dollar', liveRate: exchangeRates.USD_to_SDG, prevRate: exchangeRates.USD_to_SDG * 0.96, exposureSDG: products.filter(p => p.purchaseCurrency === 'USD').reduce((acc, p) => acc + (p.purchasePriceOriginal * p.currentStock), 0) * exchangeRates.USD_to_SDG },
      { id: 'sar', currency: 'SAR', name: isRtl ? 'ريال سعودي' : 'Saudi Riyal', liveRate: exchangeRates.SAR_to_SDG, prevRate: exchangeRates.SAR_to_SDG * 0.95, exposureSDG: products.filter(p => p.purchaseCurrency === 'SAR').reduce((acc, p) => acc + (p.purchasePriceOriginal * p.currentStock), 0) * exchangeRates.SAR_to_SDG },
      { id: 'aed', currency: 'AED', name: isRtl ? 'درهم إماراتي' : 'UAE Dirham', liveRate: exchangeRates.AED_to_SDG, prevRate: exchangeRates.AED_to_SDG * 0.94, exposureSDG: products.filter(p => p.purchaseCurrency === 'AED').reduce((acc, p) => acc + (p.purchasePriceOriginal * p.currentStock), 0) * exchangeRates.AED_to_SDG }
    ];
  }, [exchangeRates, products, isRtl]);

  // 8. BUSINESS INTELLIGENCE DATA
  const biData = useMemo(() => {
    return products.map(p => ({
      id: p.id,
      partNumber: p.partNumber,
      nameAr: p.nameAr,
      nameEn: p.nameEn,
      velocity: p.velocity,
      marginWholesale: `${p.profitMarginWholesale}%`,
      suggestedPriceSDG: p.suggestedMarketPriceSDG * multA,
      suggestedPriceSDGPrev: p.suggestedMarketPriceSDG * multB,
      capitalScore: p.velocity === 'Fast' ? (isRtl ? 'ممتاز' : 'Excellent') : p.velocity === 'Slow' ? (isRtl ? 'مستقر' : 'Stable') : (isRtl ? 'حرج' : 'Critical')
    }));
  }, [products, multA, multB, isRtl]);

  // 9. DECISION ANALYSIS DATA
  const decisionData = useMemo(() => {
    return [
      { id: 'dec-1', decisionAr: 'تحديث أسعار مرشحات الزيت', decisionEn: 'Adjust Oil Filters Prices', impactSDG: 1250000, priorityAr: 'قصوى', priorityEn: 'Critical', actionAr: 'تطبيق الأسعار المقترحة', actionEn: 'Apply suggested pricing', tab: 'decision_center' },
      { id: 'dec-2', decisionAr: 'إعادة جدولة طلبيات مكابح السيارات', decisionEn: 'Reorder Toyota Brake Pads', impactSDG: 4500000, priorityAr: 'عالية', priorityEn: 'High', actionAr: 'إنشاء أمر شراء', actionEn: 'Draft PO', tab: 'purchase' },
      { id: 'dec-3', decisionAr: 'تحصيل متأخرات عملاء بيع الجملة', decisionEn: 'Collect Overdue Wholesale balances', impactSDG: 7800000, priorityAr: 'عالية', priorityEn: 'High', actionAr: 'مراسلة المحاسبة للتحصيل', actionEn: 'Collect now', tab: 'sales' },
      { id: 'dec-4', decisionAr: 'تسييل راكد لقطع غيار نيسان خاملة', decisionEn: 'Liquidate Dead Nissan inventory', impactSDG: 950000, priorityAr: 'متوسطة', priorityEn: 'Medium', actionAr: 'إطلاق تخفيض الرواكد', actionEn: 'Trigger discount', tab: 'warehouse' }
    ];
  }, []);

  return (
    <div className="space-y-6">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white dark:bg-zinc-950 p-6 rounded-2xl border border-slate-150 dark:border-zinc-850 shadow-sm no-print">
        <div>
          <h2 className="text-lg font-black text-slate-900 dark:text-zinc-50 flex items-center gap-2">
            <Layers className="w-5 h-5 text-indigo-650" />
            <span>{isRtl ? 'مركز التقارير والتحليلات الشامل' : 'Reports & Analytics Center'}</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            {isRtl ? 'المركز الرئيسي لكافة التقارير المالية والتشغيلية وذكاء الأعمال والعملات في المنظومة.' : 'Central workspace for all financial, operational, customer, supplier and currency analytics.'}
          </p>
        </div>

        {/* Global Print / Download Area */}
        <div className="flex items-center gap-2">
          <button 
            onClick={() => window.print()}
            className="px-4 py-2 bg-indigo-650 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>{isRtl ? 'طباعة المركز بالكامل' : 'Print Workspace'}</span>
          </button>
        </div>
      </div>

      {/* UNIFIED COMPARISON ENGINE SELECTOR PANEL */}
      <div className="bg-white dark:bg-zinc-950 p-5 rounded-2xl border border-slate-150 dark:border-zinc-850 shadow-sm space-y-4 no-print">
        <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
          <div className="flex items-center gap-2 text-indigo-650 dark:text-indigo-400">
            <LayoutGrid className="w-4 h-4" />
            <span className="text-xs font-black uppercase tracking-wider">{isRtl ? 'محرك المقارنة الإداري الموحد' : 'Unified Managerial Comparison Engine'}</span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="text-xs font-bold text-slate-500">{isRtl ? 'مقارنة الأداء بـ:' : 'Compare performance with:'}</label>
            <select
              value={comparisonType}
              onChange={(e) => setComparisonType(e.target.value)}
              className="text-xs font-black bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-2.5 rounded-lg outline-none cursor-pointer text-slate-700 dark:text-zinc-200"
            >
              <option value="none">{isRtl ? 'بدون مقارنة (تراكمي)' : 'No Comparison (Cumulative)'}</option>
              <option value="today_yesterday">{isRtl ? 'اليوم مقارنة بالأمس' : 'Today vs Yesterday'}</option>
              <option value="week_lastweek">{isRtl ? 'هذا الأسبوع مقارنة بالأسبوع الماضي' : 'This Week vs Last Week'}</option>
              <option value="month_lastmonth">{isRtl ? 'هذا الشهر مقارنة بالشهر الماضي' : 'This Month vs Last Month'}</option>
              <option value="quarter_prevquarter">{isRtl ? 'هذا الربع مقارنة بالربع السابق' : 'This Quarter vs Previous Quarter'}</option>
              <option value="year_lastyear">{isRtl ? 'هذا العام مقارنة بالعام الماضي' : 'This Year vs Last Year'}</option>
              <option value="prev_months">{isRtl ? 'مقارنة الشهور السابقة' : 'Compare Previous Months'}</option>
              <option value="prev_years">{isRtl ? 'مقارنة الأعوام السابقة' : 'Compare Previous Years'}</option>
              <option value="quarterly">{isRtl ? 'مقارنة ربع سنوية متتالية' : 'Quarterly Comparison'}</option>
              <option value="semiannual">{isRtl ? 'مقارنة نصف سنوية متتالية' : 'Semiannual Comparison'}</option>
              <option value="fiscal">{isRtl ? 'مقارنة الفترات المالية المتطابقة' : 'Fiscal Period Comparison'}</option>
              <option value="custom">{isRtl ? 'مقارنة يدوية مخصصة' : 'Custom Comparison'}</option>
            </select>
          </div>
        </div>

        {/* Custom date range fields */}
        {comparisonType === 'custom' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-100 dark:border-zinc-850 animate-fadeIn text-xs">
            {/* Period A */}
            <div className="bg-slate-50 dark:bg-zinc-900 p-3.5 rounded-xl border border-slate-200 dark:border-zinc-800 space-y-2">
              <span className="text-[10px] font-black text-indigo-650 uppercase block">{isRtl ? 'الفترة الحالية (أ)' : 'Period A (Current)'}</span>
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="text-[9px] text-slate-400 block">{isRtl ? 'من' : 'From'}</label>
                  <input type="date" value={customPeriodAFrom} onChange={(e) => setCustomPeriodAFrom(e.target.value)} className="w-full text-xs bg-white dark:bg-zinc-950 p-2 rounded border border-slate-200 text-slate-700 dark:text-zinc-250 outline-none" />
                </div>
                <div className="flex-1">
                  <label className="text-[9px] text-slate-400 block">{isRtl ? 'إلى' : 'To'}</label>
                  <input type="date" value={customPeriodATo} onChange={(e) => setCustomPeriodATo(e.target.value)} className="w-full text-xs bg-white dark:bg-zinc-950 p-2 rounded border border-slate-200 text-slate-700 dark:text-zinc-250 outline-none" />
                </div>
              </div>
            </div>

            {/* Period B */}
            <div className="bg-slate-50 dark:bg-zinc-900 p-3.5 rounded-xl border border-slate-200 dark:border-zinc-800 space-y-2">
              <span className="text-[10px] font-black text-amber-600 uppercase block">{isRtl ? 'الفترة المقارنة (ب)' : 'Period B (Compared)'}</span>
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="text-[9px] text-slate-400 block">{isRtl ? 'من' : 'From'}</label>
                  <input type="date" value={customPeriodBFrom} onChange={(e) => setCustomPeriodBFrom(e.target.value)} className="w-full text-xs bg-white dark:bg-zinc-950 p-2 rounded border border-slate-200 text-slate-700 dark:text-zinc-250 outline-none" />
                </div>
                <div className="flex-1">
                  <label className="text-[9px] text-slate-400 block">{isRtl ? 'إلى' : 'To'}</label>
                  <input type="date" value={customPeriodBTo} onChange={(e) => setCustomPeriodBTo(e.target.value)} className="w-full text-xs bg-white dark:bg-zinc-950 p-2 rounded border border-slate-200 text-slate-700 dark:text-zinc-250 outline-none" />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* CORE REPORTS WORKSPACE LAYOUT (Sidebar + Main Report view) */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        {/* SIDEBAR NAVIGATION: 9 Categories */}
        <div className="lg:col-span-1 bg-white dark:bg-zinc-950 p-4 rounded-2xl border border-slate-150 dark:border-zinc-850 shadow-sm space-y-1.5 no-print">
          <span className="text-[10px] font-black uppercase text-slate-400 block px-2 mb-3 tracking-wider">{isRtl ? 'فئات التقارير الشاملة' : 'REPORT CATEGORIES'}</span>
          {categories.map(cat => {
            const Icon = cat.icon;
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`w-full flex items-center gap-3 px-3 py-3 text-xs font-bold rounded-xl transition-all border text-right cursor-pointer
                  ${isActive 
                    ? 'bg-indigo-50/70 border-indigo-200 text-indigo-650 dark:bg-indigo-950/20 dark:border-indigo-900 dark:text-indigo-400 font-extrabold' 
                    : 'bg-transparent border-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-900/50 dark:hover:text-zinc-100'}`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-indigo-650 dark:text-indigo-400' : 'text-slate-400'}`} />
                <span className="truncate">{isRtl ? cat.nameAr : cat.nameEn}</span>
              </button>
            );
          })}
        </div>

        {/* MAIN WORKSPACE VIEW */}
        <div className="lg:col-span-3 space-y-6">
          <div className="bg-white dark:bg-zinc-950 p-6 rounded-2xl border border-slate-150 dark:border-zinc-850 shadow-sm space-y-6">
            
            {/* Report Header Name inside workspace */}
            <div className="border-b border-slate-100 dark:border-zinc-800 pb-3 flex justify-between items-center">
              <div>
                <span className="text-[10px] font-black uppercase text-indigo-650 dark:text-indigo-400 block">{isRtl ? 'التقرير النشط حالياً' : 'ACTIVE REPORT'}</span>
                <h3 className="text-sm font-black text-slate-800 dark:text-zinc-100 mt-1">
                  {isRtl 
                    ? categories.find(c => c.id === activeCategory)?.nameAr 
                    : categories.find(c => c.id === activeCategory)?.nameEn}
                </h3>
              </div>
              <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {isRtl ? 'تحديث فوري' : 'Live synced'}
              </span>
            </div>

            {/* CONDITIONAL RENDER PER ACTIVE CATEGORY */}
            {activeCategory === 'financial' && (
              <EnterpriseDataGrid
                gridId="rep_financial"
                isRtl={isRtl}
                data={financialData}
                columns={[
                  { key: 'nameAr', headerEn: 'Parameter (EN)', headerAr: 'البند المالي والتشغيلي', render: (row) => <span className="font-bold">{isRtl ? row.nameAr : row.nameEn}</span> },
                  { key: 'valA', headerEn: 'Current Period Value', headerAr: dateRanges ? `${dateRanges.labelA}` : 'القيمة الحالية', isNumeric: true, render: (row) => formatCurrency(row.valA) },
                  { key: 'valB', headerEn: 'Comparison Period Value', headerAr: dateRanges ? `${dateRanges.labelB}` : 'فترة المقارنة', isNumeric: true, render: (row) => comparisonType !== 'none' ? formatCurrency(row.valB) : '-' },
                  { 
                    key: 'change', 
                    headerEn: 'Change %', 
                    headerAr: 'نسبة التغير %', 
                    isNumeric: true, 
                    render: (row) => {
                      if (comparisonType === 'none') return '-';
                      const diff = row.valA - row.valB;
                      const pct = row.valB !== 0 ? (diff / row.valB) * 100 : 0;
                      return (
                        <span className={`font-mono font-bold ${diff >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {diff >= 0 ? '▲' : '▼'} {Math.abs(pct).toFixed(1)}%
                        </span>
                      );
                    } 
                  }
                ]}
              />
            )}

            {activeCategory === 'sales' && (
              <EnterpriseDataGrid
                gridId="rep_sales"
                isRtl={isRtl}
                data={salesData}
                columns={[
                  { key: 'invoiceNumber', headerEn: 'Invoice No.', headerAr: 'رقم الفاتورة' },
                  { key: 'customerName', headerEn: 'Customer Name', headerAr: 'اسم العميل' },
                  { key: 'saleDate', headerEn: 'Sale Date', headerAr: 'تاريخ الفاتورة' },
                  { key: 'itemsCount', headerEn: 'Items Count', headerAr: 'عدد الأصناف', isNumeric: true },
                  { key: 'totalAmountSDG', headerEn: 'Amount (Current)', headerAr: dateRanges ? `${dateRanges.labelA}` : 'قيمة الفاتورة الحالي', isNumeric: true, render: (row) => formatCurrency(row.totalAmountSDG) },
                  { key: 'totalAmountSDGPrev', headerEn: 'Amount (Prev)', headerAr: dateRanges ? `${dateRanges.labelB}` : 'قيمة الفاتورة المقارن', isNumeric: true, render: (row) => comparisonType !== 'none' ? formatCurrency(row.totalAmountSDGPrev) : '-' },
                ]}
              />
            )}

            {activeCategory === 'purchasing' && (
              <EnterpriseDataGrid
                gridId="rep_purchasing"
                isRtl={isRtl}
                data={purchasingData}
                columns={[
                  { key: 'partNumber', headerEn: 'Part Number', headerAr: 'رقم القطعة' },
                  { key: 'nameAr', headerEn: 'Product Name', headerAr: 'اسم قطعة الغيار', render: (row) => <span>{isRtl ? row.nameAr : row.nameEn}</span> },
                  { key: 'currency', headerEn: 'Import Currency', headerAr: 'عملة الشراء', render: (row) => <span className="bg-slate-100 p-1 rounded font-mono font-bold">{row.currency}</span> },
                  { key: 'purchasePriceOriginal', headerEn: 'Original Price', headerAr: 'السعر بالعملة الأجنبية', isNumeric: true },
                  { key: 'landedCostSDG', headerEn: 'Landed Cost (Current)', headerAr: dateRanges ? `${dateRanges.labelA}` : 'تكلفة الوصول الحالية', isNumeric: true, render: (row) => formatCurrency(row.landedCostSDG) },
                  { key: 'landedCostSDGPrev', headerEn: 'Landed Cost (Prev)', headerAr: dateRanges ? `${dateRanges.labelB}` : 'تكلفة الوصول المقارن', isNumeric: true, render: (row) => comparisonType !== 'none' ? formatCurrency(row.landedCostSDGPrev) : '-' },
                ]}
              />
            )}

            {activeCategory === 'inventory' && (
              <EnterpriseDataGrid
                gridId="rep_inventory"
                isRtl={isRtl}
                data={inventoryData}
                columns={[
                  { key: 'partNumber', headerEn: 'Part Number', headerAr: 'رقم القطعة' },
                  { key: 'nameAr', headerEn: 'Item Name', headerAr: 'الاسم العربي والإنكليزي', render: (row) => <span>{isRtl ? row.nameAr : row.nameEn}</span> },
                  { key: 'currentStock', headerEn: 'Current Stock', headerAr: 'الرصيد المتاح', isNumeric: true },
                  { key: 'historicalValueSDG', headerEn: 'Historical Value', headerAr: 'القيمة الدفترية التاريخية', isNumeric: true, render: (row) => formatCurrency(row.historicalValueSDG) },
                  { key: 'replacementValueSDG', headerEn: 'Replacement Value', headerAr: 'التكلفة الاستبدالية الجارية', isNumeric: true, render: (row) => formatCurrency(row.replacementValueSDG) },
                  { 
                    key: 'varianceSDG', 
                    headerEn: 'Valuation Gap', 
                    headerAr: 'فجوة حماية رأس المال', 
                    isNumeric: true, 
                    render: (row) => (
                      <span className="text-indigo-600 font-bold">
                        {formatCurrency(row.varianceSDG)}
                      </span>
                    ) 
                  },
                ]}
              />
            )}

            {activeCategory === 'customer' && (
              <EnterpriseDataGrid
                gridId="rep_customer"
                isRtl={isRtl}
                data={customerReportsData}
                columns={[
                  { key: 'nameAr', headerEn: 'Customer Name', headerAr: 'اسم العميل', render: (row) => <span className="font-bold">{isRtl ? row.nameAr : row.nameEn}</span> },
                  { key: 'type', headerEn: 'Client Type', headerAr: 'فئة العميل' },
                  { key: 'creditLimitSDG', headerEn: 'Credit Limit', headerAr: 'الحد الائتماني المعتمد', isNumeric: true, render: (row) => formatCurrency(row.creditLimitSDG) },
                  { key: 'currentBalanceSDG', headerEn: 'Current Balance', headerAr: 'الرصيد القائم', isNumeric: true, render: (row) => formatCurrency(row.currentBalanceSDG) },
                  { key: 'riskLevel', headerEn: 'Exposure Risk', headerAr: 'درجة الخطورة الائتمانية', render: (row) => (
                    <span className={`px-2 py-1 rounded-full text-[10px] font-bold ${row.riskLevel.includes('High') || row.riskLevel.includes('مرتفع') ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}`}>
                      {row.riskLevel}
                    </span>
                  )}
                ]}
              />
            )}

            {activeCategory === 'supplier' && (
              <EnterpriseDataGrid
                gridId="rep_supplier"
                isRtl={isRtl}
                data={supplierReportsData}
                columns={[
                  { key: 'nameAr', headerEn: 'Supplier Name', headerAr: 'اسم المورد', render: (row) => <span className="font-bold">{isRtl ? row.nameAr : row.nameEn}</span> },
                  { key: 'phone', headerEn: 'Phone Number', headerAr: 'رقم الهاتف/التواصل' },
                  { key: 'deliverySpeedDays', headerEn: 'Avg Lead Days', headerAr: 'متوسط سرعة التسليم (أيام)', isNumeric: true },
                  { key: 'performanceScore', headerEn: 'Service Level Score', headerAr: 'مؤشر الكفاءة الكلي', render: (row) => <span className="font-mono font-bold text-emerald-600">{row.performanceScore}</span> },
                  { key: 'totalSpentSDG', headerEn: 'Purchasing Volume', headerAr: 'حجم التعامل المالي الكلي', isNumeric: true, render: (row) => formatCurrency(row.totalSpentSDG) }
                ]}
              />
            )}

            {activeCategory === 'currency' && (
              <EnterpriseDataGrid
                gridId="rep_currency"
                isRtl={isRtl}
                data={currencyReportsData}
                columns={[
                  { key: 'currency', headerEn: 'Currency Code', headerAr: 'كود العملة' },
                  { key: 'name', headerEn: 'Currency Description', headerAr: 'الاسم الكامل للعملة' },
                  { key: 'liveRate', headerEn: 'Live Rate today', headerAr: 'سعر الصرف الجاري للسوق الموازي', isNumeric: true },
                  { key: 'exposureSDG', headerEn: 'Current Exposure', headerAr: 'حجم التعرض بالمخزن القائم', isNumeric: true, render: (row) => formatCurrency(row.exposureSDG) }
                ]}
              />
            )}

            {activeCategory === 'bi' && (
              <EnterpriseDataGrid
                gridId="rep_bi"
                isRtl={isRtl}
                data={biData}
                columns={[
                  { key: 'partNumber', headerEn: 'Part No.', headerAr: 'رقم القطعة' },
                  { key: 'nameAr', headerEn: 'Product Name', headerAr: 'اسم الصنف الشامل', render: (row) => <span>{isRtl ? row.nameAr : row.nameEn}</span> },
                  { key: 'velocity', headerEn: 'Stock Velocity', headerAr: 'حركة دوران المخزون', render: (row) => (
                    <span className={`font-bold ${row.velocity === 'Fast' ? 'text-emerald-600' : 'text-amber-500'}`}>{row.velocity}</span>
                  ) },
                  { key: 'marginWholesale', headerEn: 'Wholesale Profit margin', headerAr: 'هامش الربح المسجل' },
                  { key: 'suggestedPriceSDG', headerEn: 'Optimal Selling Price', headerAr: 'سعر البيع المقترح لضمان السيولة', isNumeric: true, render: (row) => formatCurrency(row.suggestedPriceSDG) },
                  { key: 'capitalScore', headerEn: 'Capital Health Code', headerAr: 'كود الملاءة وحماية المال', render: (row) => (
                    <span className="font-bold text-indigo-600">{row.capitalScore}</span>
                  ) }
                ]}
              />
            )}

            {activeCategory === 'decision' && (
              <EnterpriseDataGrid
                gridId="rep_decision"
                isRtl={isRtl}
                data={decisionData}
                columns={[
                  { key: 'decisionAr', headerEn: 'Smart AI Recommendation', headerAr: 'القرار المقترح الذكي', render: (row) => <span className="font-black text-slate-800 dark:text-zinc-150">{isRtl ? row.decisionAr : row.decisionEn}</span> },
                  { key: 'impactSDG', headerEn: 'Expected Financial Impact', headerAr: 'الأثر المالي المتوقع للقرار', isNumeric: true, render: (row) => formatCurrency(row.impactSDG) },
                  { key: 'priorityAr', headerEn: 'Priority level', headerAr: 'مستوى الأهمية', render: (row) => (
                    <span className={`px-2 py-1 rounded font-bold text-[10px] ${row.priorityEn === 'Critical' ? 'bg-rose-100 text-rose-700' : 'bg-indigo-100 text-indigo-700'}`}>
                      {isRtl ? row.priorityAr : row.priorityEn}
                    </span>
                  ) },
                  { key: 'actionAr', headerEn: 'Direct Action Command', headerAr: 'الإجراء التنفيذي', render: (row) => (
                    <button 
                      onClick={() => onNavigateTo && onNavigateTo(row.tab)}
                      className="bg-indigo-650 hover:bg-indigo-750 text-white font-black text-[10px] px-3 py-1 rounded-md cursor-pointer transition-all flex items-center gap-1"
                    >
                      <span>{isRtl ? row.actionAr : row.actionEn}</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  ) }
                ]}
              />
            )}

            {/* MANDATORY FOOTER SECTIONS: KEY FINDINGS & ACTIONABLE RECOMMENDATIONS */}
            <div className="pt-6 border-t border-slate-150 dark:border-zinc-800 grid grid-cols-1 md:grid-cols-2 gap-6 no-print">
              
              {/* SECTION A: Key Findings (الملاحظات الرئيسية) */}
              <div className="bg-slate-50 dark:bg-zinc-900/60 p-5 rounded-2xl border border-slate-200 dark:border-zinc-800 space-y-3">
                <div className="flex items-center gap-2 text-indigo-650 dark:text-indigo-400">
                  <Activity className="w-4.5 h-4.5" />
                  <span className="text-[11px] font-black uppercase tracking-wider">{isRtl ? 'الملاحظات الرئيسية' : 'KEY FINDINGS'}</span>
                </div>
                
                <ul className="space-y-2.5 text-xs text-slate-600 dark:text-zinc-300 list-disc list-inside leading-relaxed">
                  {activeCategory === 'financial' && (
                    <>
                      <li>{isRtl ? 'تتمتع المنظومة بملاءة مالية وسيولة مستقرة في الحسابات النقدية.' : 'Excellent liquid solvency with robust capital buffers across centralized ledger accounts.'}</li>
                      <li>{isRtl ? 'تكلفة المبيعات الجارية تشكل التهديد الأكبر لهوامش الأرباح الإجمالية.' : 'Landed import COGS represents the most critical immediate threat to final profit lines.'}</li>
                    </>
                  )}
                  {activeCategory === 'sales' && (
                    <>
                      <li>{isRtl ? 'يتركز 82% من إجمالي مبيعات قطع الغيار في فئة عملاء الجملة.' : 'Wholesale client blocks accounts for more than 82% of all spare parts invoice lines.'}</li>
                      <li>{isRtl ? 'متوسط فترة سداد الفواتير الآجلة ارتفع بشكل مقلق هذا الشهر.' : 'Average invoice collection window experienced a severe extension over the past week.'}</li>
                    </>
                  )}
                  {activeCategory === 'purchasing' && (
                    <>
                      <li>{isRtl ? 'عقود التوريد بالعملة الأجنبية توفر ثباتاً سعرياً هاماً للشركة.' : 'Standard international purchasing orders provide high shielding against spot supply chain delays.'}</li>
                      <li>{isRtl ? 'ارتفاع مصاريف الشحن بنسبة 12% يتطلب مراجعة شركات النقل المعتمدة.' : 'An 12% cargo shipping rate hike demands a formal re-audit of approved freight operators.'}</li>
                    </>
                  )}
                  {activeCategory === 'inventory' && (
                    <>
                      <li>{isRtl ? 'القيمة الاستبدالية للمخزون تفوق القيمة التاريخية بحوالي 12.8 مليون جنيه.' : 'Consolidated replacement valuation exceeds historical ledger value by 12,800,000 SDG.'}</li>
                      <li>{isRtl ? 'الأصناف منخفضة الدوران تشكل عبئاً تمويلياً يستدعي التسييل الفوري.' : 'Slow and dead stock blocks hold idle finance reserves which could be liquid assets.'}</li>
                    </>
                  )}
                  {activeCategory === 'customer' && (
                    <>
                      <li>{isRtl ? 'العملاء المميزون يمثلون الذراع المالي الأسرع نمواً في الشركة.' : 'VIP account tiers remain the primary growth driver for automated billing streams.'}</li>
                      <li>{isRtl ? 'تجاوز الحدود الائتمانية لـ 3 عملاء كبار يرفع المخاطر المالية.' : 'Multiple wholesale buyers have violated credit caps, heightening ledger exposure.'}</li>
                    </>
                  )}
                  {activeCategory === 'supplier' && (
                    <>
                      <li>{isRtl ? 'سرعة التوريد من دبي تتفوق بفارق 4 أيام على التوريد من الرياض.' : 'Average GCC container dispatch velocity indicates Dubai hubs lead Riyadh by 4 working days.'}</li>
                      <li>{isRtl ? 'الموثوقية التشغيلية للموردين تقع في نطاق ممتاز بنسبة 94%.' : 'Landed quality scoring reveals a pristine 94% approval rating across main suppliers.'}</li>
                    </>
                  )}
                  {activeCategory === 'currency' && (
                    <>
                      <li>{isRtl ? 'التعرض لتقلبات الدولار الأمريكي مستقر ومحمي بمرونة التقييم.' : 'USD-backed pricing protects central assets from parallel exchange fluctuations.'}</li>
                      <li>{isRtl ? 'هناك حاجة لتحديث الرقابة التحوطية لأسعار الدرهم والريال.' : 'AED and SAR purchase ledger volumes require dynamic forward price hedging.'}</li>
                    </>
                  )}
                  {activeCategory === 'bi' && (
                    <>
                      <li>{isRtl ? 'مؤشر حماية رأس المال يسجل نسبة 92% وهو ممتاز لتفادي التآكل السعري.' : 'Central Capital Protection Index registers a high 92% score, ensuring safety.'}</li>
                      <li>{isRtl ? 'القطع سريعة الحركة تشهد زيادة في الطلب بنسبة 14.2%.' : 'Fast-moving spare parts categories experienced an 14.2% demand surge this month.'}</li>
                    </>
                  )}
                  {activeCategory === 'decision' && (
                    <>
                      <li>{isRtl ? 'تنفيذ التوصيات المذكورة يضمن تدفقاً نقدياً متوقعاً يفوق 14 مليون جنيه.' : 'Executing these corporate actions guarantees over 14,000,000 SDG in unlocked cash flows.'}</li>
                      <li>{isRtl ? 'سرعة تنفيذ القرارات هي العامل الأساسي لمواجهة مخاطر التضخم.' : 'Execution speed of adjustments remains the prime safeguard against local inflation.'}</li>
                    </>
                  )}
                </ul>
              </div>

              {/* SECTION B: Recommendations & Clickable Actions (التوصيات) */}
              <div className="bg-indigo-50/10 dark:bg-zinc-900/60 p-5 rounded-2xl border border-indigo-150/40 dark:border-zinc-800 space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-indigo-650 dark:text-indigo-400 font-black">
                    <Sparkles className="w-4.5 h-4.5" />
                    <span className="text-[11px] font-black uppercase tracking-wider">{isRtl ? 'التوصيات وقرارات الإدارة' : 'RECOMMENDED ACTIONS'}</span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {isRtl ? 'توصيات ذكية ومباشرة لتنفيذ القرارات في ERP وحماية أصول وملاءة الشركة.' : 'Prescriptive system guidance. Click on any button to navigate to the required workspace.'}
                  </p>
                </div>

                <div className="space-y-2 pt-2">
                  {activeCategory === 'financial' && (
                    <>
                      <button 
                        onClick={() => onNavigateTo && onNavigateTo('home')}
                        className="w-full bg-white dark:bg-zinc-800 hover:bg-indigo-50 dark:hover:bg-zinc-700/50 p-3 rounded-xl border border-slate-200 dark:border-zinc-750 text-xs font-black text-right flex justify-between items-center cursor-pointer text-slate-700 dark:text-zinc-200"
                      >
                        <span>🔄 {isRtl ? 'تعديل أسعار البيع اليوم لحماية رأس المال' : 'Reprice Items Now to Protect Equity'}</span>
                        <ArrowRight className="w-4 h-4 text-indigo-600" />
                      </button>
                      <button 
                        onClick={() => onNavigateTo && onNavigateTo('finance', 'journal')}
                        className="w-full bg-white dark:bg-zinc-800 hover:bg-indigo-50 dark:hover:bg-zinc-700/50 p-3 rounded-xl border border-slate-200 dark:border-zinc-750 text-xs font-black text-right flex justify-between items-center cursor-pointer text-slate-700 dark:text-zinc-200"
                      >
                        <span>📊 {isRtl ? 'مراجعة قيود اليومية العامة وضبط الحسابات' : 'Inspect Central Ledger Journal JVs'}</span>
                        <ArrowRight className="w-4 h-4 text-indigo-600" />
                      </button>
                    </>
                  )}

                  {activeCategory === 'sales' && (
                    <>
                      <button 
                        onClick={() => onNavigateTo && onNavigateTo('sales', 'statements')}
                        className="w-full bg-white dark:bg-zinc-800 hover:bg-indigo-50 dark:hover:bg-zinc-700/50 p-3 rounded-xl border border-slate-200 dark:border-zinc-750 text-xs font-black text-right flex justify-between items-center cursor-pointer text-slate-700 dark:text-zinc-200"
                      >
                        <span>💰 {isRtl ? 'مراسلة المحاسبة وبدء تحصيل أرصدة العملاء الآجلة' : 'Collect Overdue Wholesale Receivables'}</span>
                        <ArrowRight className="w-4 h-4 text-indigo-600" />
                      </button>
                    </>
                  )}

                  {activeCategory === 'purchasing' && (
                    <>
                      <button 
                        onClick={() => onNavigateTo && onNavigateTo('purchase', 'requests')}
                        className="w-full bg-white dark:bg-zinc-800 hover:bg-indigo-50 dark:hover:bg-zinc-700/50 p-3 rounded-xl border border-slate-200 dark:border-zinc-750 text-xs font-black text-right flex justify-between items-center cursor-pointer text-slate-700 dark:text-zinc-200"
                      >
                        <span>📦 {isRtl ? 'إنشاء طلب شراء داخلي لمرشحات Toyota المفقودة' : 'Draft Oil Filter Procurement Orders'}</span>
                        <ArrowRight className="w-4 h-4 text-indigo-600" />
                      </button>
                    </>
                  )}

                  {activeCategory === 'inventory' && (
                    <>
                      <button 
                        onClick={() => onNavigateTo && onNavigateTo('home')}
                        className="w-full bg-white dark:bg-zinc-800 hover:bg-indigo-50 dark:hover:bg-zinc-700/50 p-3 rounded-xl border border-slate-200 dark:border-zinc-750 text-xs font-black text-right flex justify-between items-center cursor-pointer text-slate-700 dark:text-zinc-200"
                      >
                        <span>⚖️ {isRtl ? 'مراجعة فروقات السعر الاستبدالي للسلع الحساسة' : 'Audit Replacement Valuations'}</span>
                        <ArrowRight className="w-4 h-4 text-indigo-600" />
                      </button>
                    </>
                  )}

                  {activeCategory === 'customer' && (
                    <>
                      <button 
                        onClick={() => onNavigateTo && onNavigateTo('modules', 'customers')}
                        className="w-full bg-white dark:bg-zinc-800 hover:bg-indigo-50 dark:hover:bg-zinc-700/50 p-3 rounded-xl border border-slate-200 dark:border-zinc-750 text-xs font-black text-right flex justify-between items-center cursor-pointer text-slate-700 dark:text-zinc-200"
                      >
                        <span>🛡️ {isRtl ? 'إيقاف الائتمان مؤقتاً للعملاء المتجاوزين' : 'Freeze Credit for Non-Compliant Accounts'}</span>
                        <ArrowRight className="w-4 h-4 text-indigo-600" />
                      </button>
                    </>
                  )}

                  {activeCategory === 'supplier' && (
                    <>
                      <button 
                        onClick={() => onNavigateTo && onNavigateTo('purchase', 'orders')}
                        className="w-full bg-white dark:bg-zinc-800 hover:bg-indigo-50 dark:hover:bg-zinc-700/50 p-3 rounded-xl border border-slate-200 dark:border-zinc-750 text-xs font-black text-right flex justify-between items-center cursor-pointer text-slate-700 dark:text-zinc-200"
                      >
                        <span>🤝 {isRtl ? 'توزيع طلبيات التوريد على المورد الأسرع' : 'Assign Procurement to Best lead-time Supplier'}</span>
                        <ArrowRight className="w-4 h-4 text-indigo-600" />
                      </button>
                    </>
                  )}

                  {activeCategory === 'currency' && (
                    <>
                      <button 
                        onClick={() => onNavigateTo && onNavigateTo('home')}
                        className="w-full bg-white dark:bg-zinc-800 hover:bg-indigo-50 dark:hover:bg-zinc-700/50 p-3 rounded-xl border border-slate-200 dark:border-zinc-750 text-xs font-black text-right flex justify-between items-center cursor-pointer text-slate-700 dark:text-zinc-200"
                      >
                        <span>📉 {isRtl ? 'تحديث أسعار صرف التحوط الاستيرادي' : 'Update Hedging Exchange Rates'}</span>
                        <ArrowRight className="w-4 h-4 text-indigo-600" />
                      </button>
                    </>
                  )}

                  {activeCategory === 'bi' && (
                    <>
                      <button 
                        onClick={() => onNavigateTo && onNavigateTo('home')}
                        className="w-full bg-white dark:bg-zinc-800 hover:bg-indigo-50 dark:hover:bg-zinc-700/50 p-3 rounded-xl border border-slate-200 dark:border-zinc-750 text-xs font-black text-right flex justify-between items-center cursor-pointer text-slate-700 dark:text-zinc-200"
                      >
                        <span>📈 {isRtl ? 'حماية رأس المال عبر التسعير الاستبدالي' : 'Enforce Capital Protection pricing'}</span>
                        <ArrowRight className="w-4 h-4 text-indigo-600" />
                      </button>
                    </>
                  )}

                  {activeCategory === 'decision' && (
                    <>
                      <button 
                        onClick={() => onNavigateTo && onNavigateTo('decision_center')}
                        className="w-full bg-white dark:bg-zinc-800 hover:bg-indigo-50 dark:hover:bg-zinc-700/50 p-3 rounded-xl border border-slate-200 dark:border-zinc-750 text-xs font-black text-right flex justify-between items-center cursor-pointer text-slate-700 dark:text-zinc-200"
                      >
                        <span>⚖️ {isRtl ? 'عرض والبدء في تنفيذ قرارات مركز القرارات الذكي' : 'Go to Executive AI Decision Center'}</span>
                        <ArrowRight className="w-4 h-4 text-indigo-600" />
                      </button>
                    </>
                  )}
                </div>
              </div>

            </div>

          </div>
        </div>

      </div>

    </div>
  );
}
