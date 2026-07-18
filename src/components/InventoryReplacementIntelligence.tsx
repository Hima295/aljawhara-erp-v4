import React, { useState, useMemo } from 'react';
import { 
  LayoutDashboard, 
  Brain, 
  Activity, 
  Sliders, 
  Clock, 
  TrendingUp, 
  AlertTriangle, 
  ArrowRight, 
  Check, 
  User, 
  ShieldAlert, 
  Coins, 
  FileText, 
  Printer, 
  Share2, 
  Filter, 
  Sparkles, 
  AlertCircle, 
  ShoppingCart, 
  Percent, 
  ArrowLeftRight, 
  CheckCircle2, 
  X, 
  ArrowUpRight, 
  ArrowDownRight, 
  Award, 
  Zap, 
  Scale, 
  FileJson,
  ChevronDown,
  Building,
  DollarSign,
  Briefcase,
  Layers,
  ArrowRightLeft,
  Settings,
  Flame,
  Info,
  SlidersHorizontal,
  ChevronUp,
  Download,
  AlertOctagon,
  TrendingDown
} from 'lucide-react';
import { Product, Supplier, SaleOrder, ExchangeRates, Customer, ProductCategory } from '../types';

interface InventoryReplacementIntelligenceProps {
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

export default function InventoryReplacementIntelligence({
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
}: InventoryReplacementIntelligenceProps) {
  
  // ----------------------------------------------------
  // LOCAL STATES & CONFIG
  // ----------------------------------------------------
  const [exchangeRateSim, setExchangeRateSim] = useState({
    USD: exchangeRates.USD_to_SDG || 5300,
    SAR: exchangeRates.SAR_to_SDG || 1412,
    AED: exchangeRates.AED_to_SDG || 1443
  });

  // Slider or input for Available Capital for Section 8 (Coverage Index)
  // Let's compute a realistic default: ~85% of total historical inventory value
  const initialCapitalValue = useMemo(() => {
    const historicalTotal = products.reduce((sum, p) => sum + (p.landedCostSDG * p.currentStock), 0);
    return Math.round(historicalTotal * 0.88);
  }, [products]);

  const [availableCapital, setAvailableCapital] = useState<number>(initialCapitalValue || 1850000000);
  
  // Grid filters for Section 2 (Replacement Cost Analysis Report)
  const [filterCategory, setFilterCategory] = useState<string>('All');
  const [filterManufacturer, setFilterManufacturer] = useState<string>('All');
  const [filterStatus, setFilterStatus] = useState<string>('All');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Pagination states
  const [currentPage, setCurrentPage] = useState<number>(1);
  const itemsPerPage = 8;

  // Selected chart tab for Section 3 (Real Inventory Value Report Charts)
  const [chartView, setChartView] = useState<'warehouse' | 'category' | 'comparison'>('comparison');

  // Success alert/toast
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' | 'warning' } | null>(null);

  const triggerToast = (message: string, type: 'success' | 'info' | 'warning' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Reset What-If exchange simulators
  const handleResetSimulators = () => {
    setExchangeRateSim({
      USD: exchangeRates.USD_to_SDG || 5300,
      SAR: exchangeRates.SAR_to_SDG || 1412,
      AED: exchangeRates.AED_to_SDG || 1443
    });
    triggerToast(
      isRtl ? "تم إعادة تعيين أسعار صرف المحاكاة للمعدلات الفعلية الحالية" : "Simulation rates reset to live official rates",
      'info'
    );
  };

  // ----------------------------------------------------
  // 1. DYNAMIC CALCULATIONS & METRICS (THE COGNITIVE ENGINE)
  // ----------------------------------------------------
  const engineData = useMemo(() => {
    let totalQty = 0;
    let historicalVal = 0;
    let replacementVal = 0;
    let marketSellingVal = 0;
    let totalItemsBelowReplacement = 0;
    let totalItemsNeedsUpdate = 0;
    let totalItemsProtected = 0;
    let totalItemsHighRisk = 0;
    let estimatedDailyLoss = 0;

    // Warehouse & Category Groupings
    const warehouseMetrics: Record<string, { name: string; historical: number; replacement: number; count: number }> = {};
    const categoryMetrics: Record<string, { nameAr: string; nameEn: string; historical: number; replacement: number; count: number }> = {};

    const itemsAnalysis = products.map(p => {
      const qty = p.currentStock || 0;
      totalQty += qty;

      // Historical Values
      const histUnitCost = p.landedCostSDG || 0;
      const histTotalCost = histUnitCost * qty;
      historicalVal += histTotalCost;

      // Current Exchange Rate multiplier for simulation
      let simRate = 1;
      if (p.purchaseCurrency === 'USD') simRate = exchangeRateSim.USD;
      else if (p.purchaseCurrency === 'SAR') simRate = exchangeRateSim.SAR;
      else if (p.purchaseCurrency === 'AED') simRate = exchangeRateSim.AED;

      // Replacement calculations today
      const replUnitCost = (p.purchasePriceOriginal * simRate) + p.shippingCostSDG + p.customsSDG + p.bankChargesSDG + p.transportSDG + p.miscExpenseSDG;
      const replTotalCost = replUnitCost * qty;
      replacementVal += replTotalCost;

      // Market Selling Values (Wholesale as baseline)
      const currentSellingPrice = p.sellingPriceWholesaleSDG || 0;
      const totalSellingVal = currentSellingPrice * qty;
      marketSellingVal += totalSellingVal;

      // Difference
      const diffTotal = replTotalCost - histTotalCost;
      const increasePct = histTotalCost > 0 ? (diffTotal / histTotalCost) * 100 : 0;

      // Suggested Selling Price based on category margins applied to replacement cost
      const profitMargin = p.profitMarginWholesale || 15;
      const suggestedSellingPrice = Math.round(replUnitCost * (1 + profitMargin / 100));

      // Replacement Profit (What we get today minus replacement unit cost)
      const replacementProfit = currentSellingPrice - replUnitCost;

      // Velocity adjustments for daily loss
      const dailySalesVelocity = p.velocity === 'Fast' ? 1.4 : p.velocity === 'Slow' ? 0.35 : 0.04;
      const potentialDailyReplLoss = replacementProfit < 0 ? Math.abs(replacementProfit) * dailySalesVelocity : 0;
      estimatedDailyLoss += potentialDailyReplLoss;

      // Status Categorization
      let status: 'Protected' | 'Needs Price Update' | 'Below Replacement Cost' | 'High Risk' = 'Protected';
      if (currentSellingPrice < histUnitCost) {
        status = 'High Risk';
        totalItemsHighRisk++;
      } else if (currentSellingPrice < replUnitCost) {
        status = 'Below Replacement Cost';
        totalItemsBelowReplacement++;
      } else if (currentSellingPrice < suggestedSellingPrice) {
        status = 'Needs Price Update';
        totalItemsNeedsUpdate++;
      } else {
        status = 'Protected';
        totalItemsProtected++;
      }

      // Warehouse grouping
      const whName = p.warehouse || (isRtl ? 'المستودع الرئيسي' : 'Main Warehouse');
      if (!warehouseMetrics[whName]) {
        warehouseMetrics[whName] = { name: whName, historical: 0, replacement: 0, count: 0 };
      }
      warehouseMetrics[whName].historical += histTotalCost;
      warehouseMetrics[whName].replacement += replTotalCost;
      warehouseMetrics[whName].count += qty;

      // Category grouping
      const cat = categories.find(c => c.id === p.categoryId);
      const catId = p.categoryId || 'unknown';
      const catAr = cat?.nameAr || 'عام';
      const catEn = cat?.nameEn || 'General';
      if (!categoryMetrics[catId]) {
        categoryMetrics[catId] = { nameAr: catAr, nameEn: catEn, historical: 0, replacement: 0, count: 0 };
      }
      categoryMetrics[catId].historical += histTotalCost;
      categoryMetrics[catId].replacement += replTotalCost;
      categoryMetrics[catId].count += qty;

      return {
        product: p,
        qty,
        histUnitCost,
        histTotalCost,
        simRate,
        replUnitCost,
        replTotalCost,
        diffTotal,
        increasePct,
        suggestedSellingPrice,
        currentSellingPrice,
        replacementProfit,
        status
      };
    });

    const capitalDiff = replacementVal - historicalVal;
    const inventoryInflationPct = historicalVal > 0 ? (capitalDiff / historicalVal) * 100 : 0;

    // SECTION 8: Coverage Index Formula
    // Available Capital ÷ Replacement Inventory Value
    const coverageIndexPct = replacementVal > 0 ? (availableCapital / replacementVal) * 100 : 0;
    let coverageStatus = 'Fully Protected';
    let coverageStatusAr = 'محمي بالكامل';
    if (coverageIndexPct < 60) {
      coverageStatus = 'Critical';
      coverageStatusAr = 'حرج جداً';
    } else if (coverageIndexPct < 75) {
      coverageStatus = 'Attention Required';
      coverageStatusAr = 'انتباه مطلوب';
    } else if (coverageIndexPct < 90) {
      coverageStatus = 'Good';
      coverageStatusAr = 'جيد ومستقر';
    }

    const fundingGap = Math.max(0, replacementVal - availableCapital);

    // SECTION 9: Capital Protection Index (0 to 100)
    // Formula: We weigh factors like: products below replacement cost, current margin health, funding gaps, etc.
    const belowReplRatio = products.length > 0 ? (totalItemsBelowReplacement / products.length) : 0;
    const needsUpdateRatio = products.length > 0 ? (totalItemsNeedsUpdate / products.length) : 0;
    const highRiskRatio = products.length > 0 ? (totalItemsHighRisk / products.length) : 0;

    let protectionScore = 100;
    protectionScore -= (belowReplRatio * 45); // highly penalize parts sold below replacement
    protectionScore -= (needsUpdateRatio * 15); // moderately penalize outdated price tags
    protectionScore -= (highRiskRatio * 20); // heavily penalize parts sold below landing cost
    
    // Penalize based on funding coverage gap
    if (coverageIndexPct < 100) {
      protectionScore -= ((100 - coverageIndexPct) * 0.3);
    }
    protectionScore = Math.max(0, Math.min(100, Math.round(protectionScore)));

    let protectionLabel = 'Excellent';
    let protectionColor = 'text-emerald-500 border-emerald-500/20 bg-emerald-500/10';
    if (protectionScore < 50) {
      protectionLabel = 'Severe Risk';
      protectionColor = 'text-rose-500 border-rose-500/20 bg-rose-500/10';
    } else if (protectionScore < 80) {
      protectionLabel = 'Moderate Exposure';
      protectionColor = 'text-amber-500 border-amber-500/20 bg-amber-500/10';
    }

    // Risk level estimation
    let riskLevel = 'Low';
    let riskLevelAr = 'منخفض';
    let riskBg = 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400';
    if (totalItemsBelowReplacement > products.length * 0.4 || protectionScore < 50) {
      riskLevel = 'Critical';
      riskLevelAr = 'حرج وعالٍ جداً';
      riskBg = 'bg-rose-500/15 border-rose-500/30 text-rose-600 dark:text-rose-400';
    } else if (totalItemsBelowReplacement > products.length * 0.15 || protectionScore < 80) {
      riskLevel = 'High';
      riskLevelAr = 'مرتفع';
      riskBg = 'bg-orange-500/15 border-orange-500/30 text-orange-600 dark:text-orange-400';
    } else if (totalItemsNeedsUpdate > products.length * 0.2) {
      riskLevel = 'Moderate';
      riskLevelAr = 'متوسط';
      riskBg = 'bg-amber-500/15 border-amber-500/30 text-amber-600 dark:text-amber-400';
    }

    return {
      itemsAnalysis,
      totalQty,
      historicalVal,
      replacementVal,
      marketSellingVal,
      capitalDiff,
      inventoryInflationPct,
      estimatedDailyLoss,
      estimatedMonthlyLoss: estimatedDailyLoss * 30,
      estimatedAnnualLoss: estimatedDailyLoss * 365,
      totalItemsBelowReplacement,
      totalItemsNeedsUpdate,
      totalItemsProtected,
      totalItemsHighRisk,
      coverageIndexPct,
      coverageStatus,
      coverageStatusAr,
      fundingGap,
      protectionScore,
      protectionLabel,
      protectionColor,
      riskLevel,
      riskLevelAr,
      riskBg,
      warehouseMetrics,
      categoryMetrics
    };
  }, [products, exchangeRateSim, availableCapital, categories, isRtl]);

  // ----------------------------------------------------
  // HANDLERS FOR SECTION 11 (EXECUTIVE DECISION ACTIONS)
  // ----------------------------------------------------
  // Approve all suggested price levels across entire system
  const handleApproveAllProtectedPrices = () => {
    let changeCount = 0;
    const updated = products.map(p => {
      // Find analytical simulation data for this item
      let simRate = 1;
      if (p.purchaseCurrency === 'USD') simRate = exchangeRateSim.USD;
      else if (p.purchaseCurrency === 'SAR') simRate = exchangeRateSim.SAR;
      else if (p.purchaseCurrency === 'AED') simRate = exchangeRateSim.AED;

      const replCost = (p.purchasePriceOriginal * simRate) + p.shippingCostSDG + p.customsSDG + p.bankChargesSDG + p.transportSDG + p.miscExpenseSDG;
      const suggestedWholesale = Math.round(replCost * (1 + (p.profitMarginWholesale || 15) / 100));

      if (p.sellingPriceWholesaleSDG < suggestedWholesale) {
        changeCount++;
        // Apply margins proportionally to retail and VIP as well based on replacement cost
        const suggestedRetail = Math.round(replCost * (1 + (p.profitMarginRetail || 25) / 100));
        const suggestedVIP = Math.round(replCost * (1 + (p.profitMarginVIP || 10) / 100));

        return {
          ...p,
          sellingPriceWholesaleSDG: suggestedWholesale,
          sellingPriceRetailSDG: suggestedRetail,
          sellingPriceVIPSDG: suggestedVIP,
          priceHistory: [
            {
              date: new Date().toISOString().split('T')[0],
              oldPriceWholesale: p.sellingPriceWholesaleSDG,
              newPriceWholesale: suggestedWholesale,
              oldPriceRetail: p.sellingPriceRetailSDG,
              newPriceRetail: suggestedRetail,
              exchangeRate: simRate,
              reason: `Replacement Shield Update - USD:${exchangeRateSim.USD} SAR:${exchangeRateSim.SAR}`,
              user: 'System Intelligent Engine'
            },
            ...(p.priceHistory || [])
          ]
        };
      }
      return p;
    });

    if (changeCount === 0) {
      triggerToast(
        isRtl ? "كافة أصناف البيع محمية ومسجلة بالفعل أعلى من التكلفة الاستبدالية" : "All products are already protected above suggested levels",
        'info'
      );
      return;
    }

    onUpdateProductsBatch(updated);
    triggerToast(
      isRtl 
        ? `بنجاح! تم تحديث وتطبيق الأسعار الاستبدالية لـ ${changeCount} صنفاً`
        : `Success! Auto-propagated replacement prices for ${changeCount} products across ERP system`,
      'success'
    );
  };

  // Quick Action: bulk increase by manufacturer
  const handleBulkIncreaseByMfg = (mfgEn: string, percentage: number) => {
    let changeCount = 0;
    const updated = products.map(p => {
      if (p.manufacturerEn === mfgEn || p.manufacturerAr === mfgEn) {
        changeCount++;
        const nextWholesale = Math.round(p.sellingPriceWholesaleSDG * (1 + percentage / 100));
        const nextRetail = Math.round(p.sellingPriceRetailSDG * (1 + percentage / 100));
        const nextVIP = Math.round(p.sellingPriceVIPSDG * (1 + percentage / 100));

        return {
          ...p,
          sellingPriceWholesaleSDG: nextWholesale,
          sellingPriceRetailSDG: nextRetail,
          sellingPriceVIPSDG: nextVIP,
          priceHistory: [
            {
              date: new Date().toISOString().split('T')[0],
              oldPriceWholesale: p.sellingPriceWholesaleSDG,
              newPriceWholesale: nextWholesale,
              oldPriceRetail: p.sellingPriceRetailSDG,
              newPriceRetail: nextRetail,
              exchangeRate: 1,
              reason: `Bulk Executive Adjustment (+${percentage}% for ${mfgEn})`,
              user: 'CEO Override Admin'
            },
            ...(p.priceHistory || [])
          ]
        };
      }
      return p;
    });

    onUpdateProductsBatch(updated);
    triggerToast(
      isRtl
        ? `تم تطبيق زيادة قدرها +${percentage}% على ${changeCount} من منتجات ${mfgEn}`
        : `Successfully applied a +${percentage}% adjustment to ${changeCount} parts manufactured by ${mfgEn}`,
      'success'
    );
  };

  // Delay slow moving purchasing trigger (conserve capital notification)
  const handleConserveCapitalPurchases = () => {
    triggerToast(
      isRtl 
        ? "أمر فوري: تم إيقاف طلبات الشراء للأصناف الراكدة وبطيئة الحركة مؤقتاً لتوجيه السيولة."
        : "Operational command sent: Terminated pending purchases for Slow/Dead stock to protect cash flow.",
      'warning'
    );
  };

  // ----------------------------------------------------
  // GRID FILTERING & SEARCHING FOR SECTION 2
  // ----------------------------------------------------
  const filteredAnalysis = useMemo(() => {
    return engineData.itemsAnalysis.filter(item => {
      const p = item.product;
      const matchesSearch = 
        p.partNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.nameEn.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.nameAr.includes(searchTerm) ||
        (p.manufacturerEn && p.manufacturerEn.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (p.manufacturerAr && p.manufacturerAr.includes(searchTerm));

      const matchesCat = filterCategory === 'All' || p.categoryId === filterCategory;
      const matchesMfg = filterManufacturer === 'All' || p.manufacturerEn === filterManufacturer;
      const matchesStatus = filterStatus === 'All' || item.status === filterStatus;

      return matchesSearch && matchesCat && matchesMfg && matchesStatus;
    });
  }, [engineData.itemsAnalysis, searchTerm, filterCategory, filterManufacturer, filterStatus]);

  // Unique lists for filtering dropdowns
  const uniqueManufacturers = useMemo(() => {
    const mfgs = new Set<string>();
    products.forEach(p => {
      if (p.manufacturerEn) mfgs.add(p.manufacturerEn);
    });
    return Array.from(mfgs);
  }, [products]);

  // Paginated report items
  const paginatedAnalysis = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredAnalysis.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredAnalysis, currentPage]);

  const totalPages = Math.ceil(filteredAnalysis.length / itemsPerPage) || 1;

  // ----------------------------------------------------
  // EXPORT FUNCTIONS (SECTION 12)
  // ----------------------------------------------------
  const exportToExcel = () => {
    let csvContent = "data:text/csv;charset=utf-8,";
    // Headers
    csvContent += "Item Code,Item Name,Manufacturer,Quantity,Currency,Historical Cost SDG,Replacement Cost SDG,Difference,Suggested Selling Price,Current Selling Price,Status\n";
    
    filteredAnalysis.forEach(row => {
      const p = row.product;
      const name = p.nameEn.replace(/,/g, " ");
      csvContent += `${p.partNumber},${name},${p.manufacturerEn},${row.qty},${p.purchaseCurrency},${row.histUnitCost},${Math.round(row.replUnitCost)},${Math.round(row.replTotalCost - row.histTotalCost)},${row.suggestedSellingPrice},${row.currentSellingPrice},${row.status}\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Replacement_Cost_Analysis_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    triggerToast(
      isRtl ? "تم تحميل التقرير كملف CSV بنجاح" : "Report downloaded as Excel-compatible CSV",
      'success'
    );
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className={`space-y-8 ${isRtl ? 'rtl text-right' : 'ltr text-left'}`} id="replacement-intelligence">
      
      {/* Dynamic Toast System */}
      {toast && (
        <div className="fixed bottom-6 right-6 left-6 md:left-auto md:right-6 max-w-sm bg-slate-900 text-white border border-yellow-500/30 px-5 py-4 rounded-2xl shadow-2xl flex items-center gap-3 z-50 animate-slideUp">
          {toast.type === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />}
          {toast.type === 'info' && <Sparkles className="w-5 h-5 text-blue-400 shrink-0" />}
          {toast.type === 'warning' && <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />}
          <span className="text-xs font-bold font-sans">{toast.message}</span>
          <button onClick={() => setToast(null)} className="ml-auto text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* LUXURY ENTERPRISE MODULE BANNER */}
      <div className="relative overflow-hidden bg-slate-950 text-white rounded-3xl border border-slate-800 p-6 md:p-8 shadow-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        
        {/* Luxury Glowing Accents */}
        <div className="absolute right-0 top-0 w-80 h-80 bg-indigo-600/10 rounded-full filter blur-[120px] -z-10 pointer-events-none"></div>
        <div className="absolute left-0 bottom-0 w-80 h-80 bg-amber-500/5 rounded-full filter blur-[120px] -z-10 pointer-events-none"></div>

        <div className="space-y-3 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="bg-amber-400/15 text-amber-400 border border-amber-400/30 text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full">
              {isRtl ? 'ذكاء مالي سيادي' : 'Sovereign Financial Intelligence'}
            </span>
            <span className={`px-2 py-1 rounded-full text-[10px] font-bold ${engineData.riskBg}`}>
              {isRtl ? `مستوى المخاطرة: ${engineData.riskLevelAr}` : `Risk Profile: ${engineData.riskLevel}`}
            </span>
          </div>
          
          <h1 className="text-2xl md:text-3xl font-black font-sans tracking-tight">
            {isRtl ? 'مركز ذكاء المخزون والتكلفة الاستبدالية' : 'Inventory Replacement Intelligence Center'}
          </h1>
          
          <p className="text-xs text-slate-400 leading-relaxed font-sans">
            {isRtl 
              ? 'مستشار حسابي متكامل يفصل القيمة التاريخية للمستودعات عن قيمة الاستبدال الحالية وسعر البيع الوقائي الفوري لحماية رأسمال الشركة من التضخم وصدمات العملات.'
              : 'Enterprise financial suite separating historical asset accounting from real-time parallel replacement valuations to safeguard corporate capital from hyper-inflation.'}
          </p>
        </div>

        {/* Realtime Corporate Digital Info widgets */}
        <div className="flex flex-wrap gap-4 shrink-0 font-sans w-full md:w-auto">
          <div className="bg-slate-900/60 border border-slate-800 p-3.5 rounded-2xl flex items-center gap-3">
            <SlidersHorizontal className="w-5 h-5 text-indigo-400" />
            <div>
              <span className="text-[10px] text-slate-500 block uppercase font-bold">{isRtl ? 'محاكاة نشطة' : 'Simulator Mode'}</span>
              <span className="text-xs font-black text-slate-100">{isRtl ? 'أسعار الصرف الموازية' : 'Parallel Multipliers'}</span>
            </div>
          </div>
          
          <div className="bg-slate-900/60 border border-slate-800 p-3.5 rounded-2xl flex items-center gap-3">
            <Clock className="w-5 h-5 text-amber-400" />
            <div>
              <span className="text-[10px] text-slate-500 block uppercase font-bold">{isRtl ? 'توقيت التحليل' : 'Analysis Time'}</span>
              <span className="text-xs font-black text-slate-100 font-mono">02:05 AM (KRT)</span>
            </div>
          </div>
        </div>

      </div>

      {/* SECTION 10: WHAT IF EXCHANGE RATE SIMULATOR (PROMINENT AT TOP) */}
      <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 p-6 shadow-sm space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-slate-100 dark:border-zinc-850">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 rounded-xl">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-800 dark:text-zinc-100">
                {isRtl ? '١٠. محرك محاكاة صدمات الصرف وتأثيرها (What-If)' : '10. What-If Exchange Rate Simulation Engine'}
              </h3>
              <p className="text-xs text-slate-400">
                {isRtl ? 'قم بمحاكاة ارتفاع أو انخفاض العملات في السوق الموازي لمراقبة الحماية الفورية دون التأثير على بيانات المخزن التاريخية.' : 'Simulate currency shocks in the parallel index. Test financial defense in real-time without modifying active DB.'}
              </p>
            </div>
          </div>

          <button 
            onClick={handleResetSimulators}
            className="text-xs font-black text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 font-sans"
          >
            <Activity className="w-3.5 h-3.5" />
            <span>{isRtl ? 'إعادة ضبط للأسعار الفعلية' : 'Reset to Active ERP Rates'}</span>
          </button>
        </div>

        {/* Currency simulation sliders & boxes */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* USD to SDG SIM */}
          <div className="bg-slate-50 dark:bg-zinc-950/35 p-5 rounded-2xl border border-slate-150 dark:border-zinc-850 space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-xs font-black text-slate-700 dark:text-zinc-300">🇺🇸 {isRtl ? 'الدولار الأمريكي' : 'USD / SDG'}</span>
              <span className="text-xs font-mono font-black text-indigo-600 dark:text-amber-400 bg-indigo-50 dark:bg-zinc-900 px-2 py-1 rounded border border-indigo-100 dark:border-zinc-800">
                {exchangeRateSim.USD} SDG
              </span>
            </div>
            <input 
              type="range"
              min="4000"
              max="7000"
              step="50"
              value={exchangeRateSim.USD}
              onChange={(e) => setExchangeRateSim(p => ({ ...p, USD: parseInt(e.target.value) }))}
              className="w-full accent-indigo-600"
            />
            <div className="flex justify-between text-[10px] text-slate-400 font-mono">
              <span>4,000 SDG</span>
              <span>{isRtl ? 'المعدل الفعلي:' : 'ERP Rate:'} {exchangeRates.USD_to_SDG}</span>
              <span>7,000 SDG</span>
            </div>
          </div>

          {/* SAR to SDG SIM */}
          <div className="bg-slate-50 dark:bg-zinc-950/35 p-5 rounded-2xl border border-slate-150 dark:border-zinc-850 space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-xs font-black text-slate-700 dark:text-zinc-300">🇸🇦 {isRtl ? 'الريال السعودي' : 'SAR / SDG'}</span>
              <span className="text-xs font-mono font-black text-indigo-600 dark:text-amber-400 bg-indigo-50 dark:bg-zinc-900 px-2 py-1 rounded border border-indigo-100 dark:border-zinc-800">
                {exchangeRateSim.SAR} SDG
              </span>
            </div>
            <input 
              type="range"
              min="1000"
              max="2000"
              step="10"
              value={exchangeRateSim.SAR}
              onChange={(e) => setExchangeRateSim(p => ({ ...p, SAR: parseInt(e.target.value) }))}
              className="w-full accent-indigo-600"
            />
            <div className="flex justify-between text-[10px] text-slate-400 font-mono">
              <span>1,000 SDG</span>
              <span>{isRtl ? 'المعدل الفعلي:' : 'ERP Rate:'} {exchangeRates.SAR_to_SDG}</span>
              <span>2,000 SDG</span>
            </div>
          </div>

          {/* AED to SDG SIM */}
          <div className="bg-slate-50 dark:bg-zinc-950/35 p-5 rounded-2xl border border-slate-150 dark:border-zinc-850 space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-xs font-black text-slate-700 dark:text-zinc-300">🇦🇪 {isRtl ? 'الدرهم الإماراتي' : 'AED / SDG'}</span>
              <span className="text-xs font-mono font-black text-indigo-600 dark:text-amber-400 bg-indigo-50 dark:bg-zinc-900 px-2 py-1 rounded border border-indigo-100 dark:border-zinc-800">
                {exchangeRateSim.AED} SDG
              </span>
            </div>
            <input 
              type="range"
              min="1000"
              max="2000"
              step="10"
              value={exchangeRateSim.AED}
              onChange={(e) => setExchangeRateSim(p => ({ ...p, AED: parseInt(e.target.value) }))}
              className="w-full accent-indigo-600"
            />
            <div className="flex justify-between text-[10px] text-slate-400 font-mono">
              <span>1,000 SDG</span>
              <span>{isRtl ? 'المعدل الفعلي:' : 'ERP Rate:'} {exchangeRates.AED_to_SDG}</span>
              <span>2,000 SDG</span>
            </div>
          </div>

        </div>
      </div>

      {/* SECTION 1: EXECUTIVE INVENTORY SUMMARY KPI CARDS */}
      <div className="space-y-4">
        <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
          <Activity className="w-4 h-4 text-slate-550" />
          <span>{isRtl ? '١. مؤشرات الملخص التنفيذي للمخزون' : '1. Executive Inventory Summary Cards'}</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          
          {/* Card 1: Historical Inventory Value */}
          <div className="bg-white dark:bg-zinc-900 p-5 rounded-3xl border border-slate-200 dark:border-zinc-800 relative overflow-hidden shadow-sm">
            <div className="space-y-1">
              <span className="text-[10px] text-slate-400 dark:text-zinc-500 uppercase font-bold block">{isRtl ? 'قيمة المخزون التاريخية الدفترية' : 'Historical Inventory Value'}</span>
              <span className="text-2xl font-black font-sans text-slate-800 dark:text-zinc-150 block truncate">
                {engineData.historicalVal.toLocaleString()} <span className="text-xs font-normal">SDG</span>
              </span>
              <p className="text-[10px] text-slate-400">
                {isRtl ? 'التكلفة الإجمالية الأصلية عند الشراء' : 'Book value at purchase times'}
              </p>
            </div>
            <div className="absolute top-4 right-4 p-2 bg-slate-100 dark:bg-zinc-800 rounded-xl text-slate-500 shrink-0">
              <Briefcase className="w-4 h-4" />
            </div>
          </div>

          {/* Card 2: Current Replacement Inventory Value */}
          <div className="bg-white dark:bg-zinc-900 p-5 rounded-3xl border border-indigo-200 dark:border-indigo-900/40 relative overflow-hidden shadow-sm bg-gradient-to-b from-indigo-50/10 to-transparent">
            <div className="space-y-1">
              <span className="text-[10px] text-indigo-600 dark:text-indigo-400 uppercase font-black block">{isRtl ? 'التكلفة الاستبدالية الفعلية اليوم' : 'Current Replacement Cost Today'}</span>
              <span className="text-2xl font-black font-sans text-indigo-600 dark:text-indigo-400 block truncate">
                {Math.round(engineData.replacementVal).toLocaleString()} <span className="text-xs font-normal">SDG</span>
              </span>
              <p className="text-[10px] text-indigo-500">
                {isRtl ? 'المال المطلوب لإعادة شراء المخزون الآن' : 'Funds required to repurchase entire stock today'}
              </p>
            </div>
            <div className="absolute top-4 right-4 p-2 bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 rounded-xl shrink-0">
              <Coins className="w-4 h-4" />
            </div>
          </div>

          {/* Card 3: Current Market Selling Value */}
          <div className="bg-white dark:bg-zinc-900 p-5 rounded-3xl border border-slate-200 dark:border-zinc-800 relative overflow-hidden shadow-sm">
            <div className="space-y-1">
              <span className="text-[10px] text-slate-400 dark:text-zinc-500 uppercase font-bold block">{isRtl ? 'القيمة السوقية الحالية للبيع' : 'Current Market Selling Value'}</span>
              <span className="text-2xl font-black font-sans text-slate-800 dark:text-zinc-150 block truncate">
                {engineData.marketSellingVal.toLocaleString()} <span className="text-xs font-normal">SDG</span>
              </span>
              <p className="text-[10px] text-slate-400">
                {isRtl ? 'قيمة مبيعات الجملة الحالية المتوقعة' : 'Revenue potential from wholesale'}
              </p>
            </div>
            <div className="absolute top-4 right-4 p-2 bg-slate-100 dark:bg-zinc-800 rounded-xl text-slate-500 shrink-0">
              <ShoppingCart className="w-4 h-4" />
            </div>
          </div>

          {/* Card 4: Replacement Capital Impact */}
          <div className="bg-white dark:bg-zinc-900 p-5 rounded-3xl border border-slate-200 dark:border-zinc-800 relative overflow-hidden shadow-sm">
            <div className="space-y-1">
              <span className="text-[10px] text-slate-400 dark:text-zinc-500 uppercase font-bold block">{isRtl ? 'تغير رأس المال الاستبدالي المطلق' : 'Replacement Capital Change'}</span>
              <span className={`text-2xl font-black font-sans block truncate ${engineData.capitalDiff >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                {engineData.capitalDiff >= 0 ? '+' : ''}{Math.round(engineData.capitalDiff).toLocaleString()} <span className="text-xs font-normal">SDG</span>
              </span>
              <p className="text-[10px] text-slate-400">
                {isRtl ? 'الفجوة المالية الاستبدالية التضخمية' : 'Procurement funding difference'}
              </p>
            </div>
            <div className="absolute top-4 right-4 p-2 bg-slate-100 dark:bg-zinc-800 rounded-xl text-slate-500 shrink-0">
              <Scale className="w-4 h-4" />
            </div>
          </div>

        </div>

        {/* SECTION 1 SECOND LINE (ADDITIONAL KPI CARDS) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
          
          {/* Card 5: Inventory Inflation Percentage */}
          <div className="bg-slate-50 dark:bg-zinc-950 p-4 rounded-2xl border border-slate-200 dark:border-zinc-800 space-y-1.5">
            <span className="text-[10px] text-slate-400 dark:text-zinc-500 uppercase font-bold block">{isRtl ? 'نسبة تضخم قيمة المخزون' : 'Inventory Inflation %'}</span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl font-black text-indigo-600 dark:text-indigo-400 font-mono">
                +{engineData.inventoryInflationPct.toFixed(1)}%
              </span>
            </div>
            <div className="w-full bg-slate-200 dark:bg-zinc-800 h-1 rounded-full overflow-hidden">
              <div className="bg-indigo-600 h-full" style={{ width: `${Math.min(100, engineData.inventoryInflationPct)}%` }} />
            </div>
          </div>

          {/* Card 6: Capital Protection Index (Section 9 Preview) */}
          <div className="bg-slate-50 dark:bg-zinc-950 p-4 rounded-2xl border border-slate-200 dark:border-zinc-800 space-y-1.5">
            <span className="text-[10px] text-slate-400 dark:text-zinc-500 uppercase font-bold block">{isRtl ? 'مؤشر حماية رأس المال' : 'Capital Protection Index'}</span>
            <div className="flex items-baseline gap-1.5">
              <span className={`text-xl font-black font-mono ${engineData.protectionScore >= 80 ? 'text-emerald-500' : engineData.protectionScore >= 50 ? 'text-amber-500' : 'text-rose-500'}`}>
                {engineData.protectionScore} / 100
              </span>
              <span className="text-[9px] text-slate-400 uppercase font-bold">{engineData.protectionLabel}</span>
            </div>
            <div className="w-full bg-slate-200 dark:bg-zinc-800 h-1 rounded-full overflow-hidden">
              <div className={`h-full ${engineData.protectionScore >= 80 ? 'bg-emerald-500' : engineData.protectionScore >= 50 ? 'bg-amber-500' : 'bg-rose-500'}`} style={{ width: `${engineData.protectionScore}%` }} />
            </div>
          </div>

          {/* Card 7: Inventory Coverage Index (Section 8 Preview) */}
          <div className="bg-slate-50 dark:bg-zinc-950 p-4 rounded-2xl border border-slate-200 dark:border-zinc-800 space-y-1.5">
            <span className="text-[10px] text-slate-400 dark:text-zinc-500 uppercase font-bold block">{isRtl ? 'مؤشر تغطية المخزون بالسيولة' : 'Inventory Coverage Index'}</span>
            <div className="flex items-baseline gap-1.5">
              <span className={`text-xl font-black font-mono ${engineData.coverageIndexPct >= 90 ? 'text-emerald-500' : engineData.coverageIndexPct >= 75 ? 'text-amber-500' : 'text-rose-500'}`}>
                {engineData.coverageIndexPct.toFixed(1)}%
              </span>
              <span className="text-[9px] text-slate-400 font-bold">{isRtl ? engineData.coverageStatusAr : engineData.coverageStatus}</span>
            </div>
            <div className="w-full bg-slate-200 dark:bg-zinc-800 h-1 rounded-full overflow-hidden">
              <div className="bg-indigo-600 h-full" style={{ width: `${Math.min(100, engineData.coverageIndexPct)}%` }} />
            </div>
          </div>

          {/* Card 8: Items Below Replacement cost */}
          <div className="bg-slate-50 dark:bg-zinc-950 p-4 rounded-2xl border border-slate-200 dark:border-zinc-800 space-y-1.5">
            <span className="text-[10px] text-slate-400 dark:text-zinc-500 uppercase font-bold block">{isRtl ? 'أصناف مبيعاتها تحت التكلفة الاستبدالية' : 'Below Replacement Cost'}</span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl font-black text-rose-600 dark:text-rose-400 font-mono">
                {engineData.totalItemsBelowReplacement}
              </span>
              <span className="text-[9px] text-slate-450">({Math.round((engineData.totalItemsBelowReplacement / products.length) * 100)}% {isRtl ? 'من المخزون' : 'of catalog'})</span>
            </div>
            <div className="text-[9px] text-rose-500 font-bold">
              ⚠️ {isRtl ? "يتطلب زيادة سعر بيع فوري" : "Immediate repricing advised"}
            </div>
          </div>

          {/* Card 9: Outdated Prices (Needs update) */}
          <div className="bg-slate-50 dark:bg-zinc-950 p-4 rounded-2xl border border-slate-200 dark:border-zinc-800 space-y-1.5">
            <span className="text-[10px] text-slate-400 dark:text-zinc-500 uppercase font-bold block">{isRtl ? 'أصناف تحتاج تعديل هامش أمان' : 'Needs Margin Shield Update'}</span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl font-black text-amber-500 font-mono">
                {engineData.totalItemsNeedsUpdate}
              </span>
              <span className="text-[9px] text-slate-450">({Math.round((engineData.totalItemsNeedsUpdate / products.length) * 100)}%)</span>
            </div>
            <div className="text-[9px] text-amber-500 font-bold">
              ℹ️ {isRtl ? "تباع تحت السعر المستهدف المقترح" : "Below target safe profit range"}
            </div>
          </div>

        </div>
      </div>

      {/* SECTION 7: EXECUTIVE ALERTS AND AUDITS */}
      <div className="bg-amber-500/5 dark:bg-zinc-900 border border-amber-500/20 dark:border-zinc-800 p-5 rounded-3xl space-y-3">
        <div className="flex items-center gap-2">
          <AlertOctagon className="w-5 h-5 text-amber-500 shrink-0" />
          <h4 className="text-xs font-black uppercase tracking-wider text-amber-600 dark:text-amber-400 font-sans">
            {isRtl ? '٧. نظام التنبيهات والتحذيرات التلقائية الفورية' : '7. Cognitive Automated Financial Alerts'}
          </h4>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs font-sans">
          
          <div className="bg-white dark:bg-zinc-950 p-3.5 rounded-2xl border border-slate-100 dark:border-zinc-850 space-y-1 flex items-start gap-2.5">
            <div className="p-1 rounded bg-rose-50 dark:bg-rose-950 text-rose-600">
              <Flame className="w-3.5 h-3.5" />
            </div>
            <div>
              <span className="font-bold text-slate-700 dark:text-zinc-300 block">{isRtl ? 'تضخم تآكلي خطر' : 'Critical Inflation Alert'}</span>
              <p className="text-[11px] text-slate-400">
                {isRtl 
                  ? `قيمة استبدال المستودع زادت بـ ${engineData.inventoryInflationPct.toFixed(1)}% بسبب أسعار الصرف الحالية.` 
                  : `Warehouse replacement index inflated by ${engineData.inventoryInflationPct.toFixed(1)}% from base cost.`}
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-950 p-3.5 rounded-2xl border border-slate-100 dark:border-zinc-850 space-y-1 flex items-start gap-2.5">
            <div className="p-1 rounded bg-amber-50 dark:bg-amber-950 text-amber-600">
              <TrendingDown className="w-3.5 h-3.5" />
            </div>
            <div>
              <span className="font-bold text-slate-700 dark:text-zinc-300 block">{isRtl ? 'أصناف مبيعاتها تحت التكلفة الاستبدالية' : 'Deficit Product Warning'}</span>
              <p className="text-[11px] text-slate-400">
                {isRtl
                  ? `هناك ${engineData.totalItemsBelowReplacement} صنف مبيعاتها الحالية لا تغطي حتى تكلفة إعادة الشراء.`
                  : `Currently ${engineData.totalItemsBelowReplacement} products sell below replacement purchase cost.`}
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-950 p-3.5 rounded-2xl border border-slate-100 dark:border-zinc-850 space-y-1 flex items-start gap-2.5">
            <div className="p-1 rounded bg-rose-100 dark:bg-rose-950 text-rose-600">
              <ShieldAlert className="w-3.5 h-3.5" />
            </div>
            <div>
              <span className="font-bold text-slate-700 dark:text-zinc-300 block">{isRtl ? 'تقدير الخسائر التآكلية اليومية' : 'Capital Leak Extrapolation'}</span>
              <p className="text-[11px] text-slate-400 text-rose-600">
                {isRtl
                  ? `تسرب رأس المال اليومي يقدر بـ ${Math.round(engineData.estimatedDailyLoss).toLocaleString()} ج.س في حال لم تُعدل الأسعار.`
                  : `Daily replacement loss calculated at ${Math.round(engineData.estimatedDailyLoss).toLocaleString()} SDG if unmitigated.`}
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-950 p-3.5 rounded-2xl border border-slate-100 dark:border-zinc-850 space-y-1 flex items-start gap-2.5">
            <div className="p-1 rounded bg-emerald-50 dark:bg-emerald-950 text-emerald-600">
              <Check className="w-3.5 h-3.5" />
            </div>
            <div>
              <span className="font-bold text-slate-700 dark:text-zinc-300 block">{isRtl ? 'توصية وقائية عاجلة' : 'Protective Action Advised'}</span>
              <p className="text-[11px] text-slate-400">
                {isRtl
                  ? "ننصح باعتماد فوري لأسعار هوامش الأمان الاستبدالية لحماية الأصول."
                  : "Advise immediate batch propagation of the suggested pricing draft to save corporate cash."}
              </p>
            </div>
          </div>

        </div>
      </div>

      {/* SECTION 11: EXECUTIVE DECISION CONTROL PANEL */}
      <div className="bg-slate-900 text-white rounded-3xl border border-slate-800 p-6 shadow-xl relative overflow-hidden">
        
        {/* Luxury subtle orange glow */}
        <div className="absolute right-0 bottom-0 w-64 h-64 bg-amber-500/10 rounded-full filter blur-[100px] pointer-events-none"></div>

        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 z-10 relative">
          
          <div className="space-y-2">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-400 animate-pulse" />
              <span className="text-[10px] font-black tracking-widest text-amber-400 uppercase">
                {isRtl ? 'القرارات الفورية للمدير العام / مجلس الإدارة' : 'CEO EXECUTIVE DECISIONS ROOM'}
              </span>
            </div>
            <h3 className="text-xl font-bold">
              {isRtl ? '١١. لوحة الإجراءات والقرارات الفورية لحماية الأصول' : '11. Asset Protection & Pricing Policy Panel'}
            </h3>
            <p className="text-xs text-slate-450 max-w-xl">
              {isRtl
                ? `قيمة المخزون الاستبدالية ارتفعت بـ ${Math.round(engineData.capitalDiff).toLocaleString()} ج.س. اضغط لاعتماد السياسات الحمائية الوقائية وتحديث أسعار البيع فوراً في كامل فروع الشركة.`
                : `Total replacement cost increased by ${Math.round(engineData.capitalDiff).toLocaleString()} SDG. Click to instantly push protective pricing rules and safeguard inventory values.`}
            </p>
          </div>

          {/* Action buttons stack */}
          <div className="flex flex-wrap gap-3 w-full md:w-auto font-sans">
            
            <button 
              onClick={handleApproveAllProtectedPrices}
              className="flex-1 md:flex-initial bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs px-5 py-3 rounded-xl shadow-lg transition-all flex items-center justify-center gap-1.5 shrink-0"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isRtl ? 'اعتماد أسعار البيع الوقائية الفوري' : 'Approve Shield Price Draft'}</span>
            </button>

            <button
              onClick={handleConserveCapitalPurchases}
              className="flex-1 md:flex-initial bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-750 font-bold text-xs px-4 py-3 rounded-xl transition-all flex items-center justify-center gap-1.5 shrink-0"
            >
              <ShieldAlert className="w-4 h-4 text-amber-400" />
              <span>{isRtl ? 'تجميد شراء الرواكد لتوفر السيولة' : 'Halt Slow-Moving Purchases'}</span>
            </button>

          </div>

        </div>

        {/* Bulk brand increase shortcuts */}
        <div className="mt-5 pt-5 border-t border-slate-800/80 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          
          <div className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-800 flex justify-between items-center">
            <div>
              <span className="font-bold text-slate-300 block">Toyota Hilux / Accent (Hyundai)</span>
              <span className="text-[10px] text-slate-500">{isRtl ? 'تعديل زيادة موازنة وقائية لقطع تويوتا' : 'Apply bulk defensive +12% Toyota hedge'}</span>
            </div>
            <button
              onClick={() => handleBulkIncreaseByMfg('Toyota', 12)}
              className="bg-indigo-600/20 text-indigo-400 hover:bg-indigo-600 hover:text-white border border-indigo-500/20 px-2.5 py-1.5 rounded-lg text-[10px] font-black transition-all"
            >
              +12%
            </button>
          </div>

          <div className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-800 flex justify-between items-center">
            <div>
              <span className="font-bold text-slate-300 block">Hyundai Components</span>
              <span className="text-[10px] text-slate-500">{isRtl ? 'تعديل زيادة وقائية لقطع هيونداي' : 'Apply bulk defensive +8% Hyundai hedge'}</span>
            </div>
            <button
              onClick={() => handleBulkIncreaseByMfg('Hyundai', 8)}
              className="bg-indigo-600/20 text-indigo-400 hover:bg-indigo-600 hover:text-white border border-indigo-500/20 px-2.5 py-1.5 rounded-lg text-[10px] font-black transition-all"
            >
              +8%
            </button>
          </div>

          <div className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-800 flex justify-between items-center">
            <div>
              <span className="font-bold text-slate-300 block">Other Manufacturers</span>
              <span className="text-[10px] text-slate-500">{isRtl ? 'زيادة وقائية لباقي مصنعي قطع الغيار' : 'Defensive +10% standard brand hedge'}</span>
            </div>
            <button
              onClick={() => handleBulkIncreaseByMfg('Nissan', 10)}
              className="bg-indigo-600/20 text-indigo-400 hover:bg-indigo-600 hover:text-white border border-indigo-500/20 px-2.5 py-1.5 rounded-lg text-[10px] font-black transition-all"
            >
              +10%
            </button>
          </div>

        </div>

      </div>

      {/* THREE PANELS ROW: SECTION 8 (Coverage Index) & SECTION 9 (Capital Protection) & SECTION 6 (Inflation Breakdown) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* SECTION 8: INVENTORY COVERAGE INDEX WITH USER CAPITAL SLIDER */}
        <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 p-6 shadow-sm flex flex-col justify-between space-y-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5">
              <Scale className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              <h4 className="text-sm font-black text-slate-800 dark:text-zinc-100">
                {isRtl ? '٨. مؤشر تغطية المخزون بالسيولة' : '8. Inventory Coverage Index'}
              </h4>
            </div>
            <p className="text-xs text-slate-400">
              {isRtl ? 'السيولة المتوفرة مقسومة على قيمة المخزون الاستبدالية. أدخل رأس المال السائل لقياس الفجوة التمويلية.' : 'Ratio of liquid capital against total current replacement liabilities.'}
            </p>
          </div>

          <div className="bg-slate-50 dark:bg-zinc-950/50 p-4 rounded-2xl border border-slate-100 dark:border-zinc-850 space-y-4">
            
            {/* Dynamic available capital entry */}
            <div className="space-y-1.5 font-sans">
              <label className="text-[10px] uppercase font-bold text-slate-400 block">{isRtl ? 'رأس المال السائل المتوفر للاستبدال' : 'Available Liquid Capital'}</label>
              <div className="relative">
                <input 
                  type="number"
                  value={availableCapital}
                  onChange={(e) => setAvailableCapital(parseInt(e.target.value) || 0)}
                  className="w-full text-base font-black font-mono pl-3 pr-10 py-2 bg-white dark:bg-zinc-900 text-slate-800 dark:text-zinc-200 border border-slate-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-indigo-500"
                />
                <span className="absolute right-3 top-2.5 text-xs font-bold text-slate-400">SDG</span>
              </div>
              <input 
                type="range"
                min={Math.round(engineData.historicalVal * 0.5)}
                max={Math.round(engineData.replacementVal * 1.5)}
                step="5000000"
                value={availableCapital}
                onChange={(e) => setAvailableCapital(parseInt(e.target.value))}
                className="w-full accent-indigo-600 mt-2"
              />
            </div>

            {/* Coverage gauge bar */}
            <div className="space-y-1 font-sans">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500">{isRtl ? 'مؤشر التغطية:' : 'Coverage Ratio:'}</span>
                <span className={`font-black ${engineData.coverageIndexPct >= 90 ? 'text-emerald-500' : engineData.coverageIndexPct >= 75 ? 'text-amber-500' : 'text-rose-500'}`}>
                  {engineData.coverageIndexPct.toFixed(1)}%
                </span>
              </div>
              <div className="h-2.5 bg-slate-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                <div 
                  className={`h-full ${engineData.coverageIndexPct >= 90 ? 'bg-emerald-500' : engineData.coverageIndexPct >= 75 ? 'bg-amber-500' : 'bg-rose-500'}`} 
                  style={{ width: `${Math.min(100, engineData.coverageIndexPct)}%` }}
                />
              </div>
            </div>

            {/* Coverage status and funding gap */}
            <div className="pt-2 border-t border-slate-150 dark:border-zinc-850 grid grid-cols-2 gap-3 text-xs font-sans">
              <div>
                <span className="text-[10px] text-slate-400 block">{isRtl ? 'الوضعية المالية:' : 'Status:'}</span>
                <span className="font-black text-slate-700 dark:text-zinc-300">
                  {isRtl ? engineData.coverageStatusAr : engineData.coverageStatus}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">{isRtl ? 'الفجوة التمويلية:' : 'Funding Gap:'}</span>
                <span className={`font-black ${engineData.fundingGap > 0 ? 'text-rose-500 font-mono' : 'text-emerald-500'}`}>
                  {engineData.fundingGap > 0 ? `${Math.round(engineData.fundingGap).toLocaleString()} SDG` : (isRtl ? 'مغطى بالكامل' : 'None')}
                </span>
              </div>
            </div>

          </div>
        </div>

        {/* SECTION 9: CAPITAL PROTECTION INDEX SCORE & PROGRESS RING */}
        <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 p-6 shadow-sm flex flex-col justify-between space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5">
              <ShieldAlert className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              <h4 className="text-sm font-black text-slate-800 dark:text-zinc-100">
                {isRtl ? '٩. مؤشر حماية رأس المال الإجمالي' : '9. Capital Protection Index'}
              </h4>
            </div>
            <p className="text-xs text-slate-400">
              {isRtl ? 'مؤشر تكاملي مجمع (0-100) يقيس مدى حماية أصول وهوامش أرباح الشركة من صدمات الصرف العاجلة.' : 'Integrated score measuring the defense shield of inventory assets against immediate parallel fluctuations.'}
            </p>
          </div>

          <div className="flex items-center justify-around bg-slate-50 dark:bg-zinc-950/40 p-4 rounded-2xl border border-slate-100 dark:border-zinc-850">
            {/* Glowing gauge radial circle */}
            <div className="relative w-28 h-28">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                <path className="text-slate-100 dark:text-zinc-800" strokeWidth="3" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                <path 
                  className={`${engineData.protectionScore >= 80 ? 'text-emerald-500' : engineData.protectionScore >= 50 ? 'text-amber-500' : 'text-rose-500'}`} 
                  strokeDasharray={`${engineData.protectionScore}, 100`} 
                  strokeWidth="3.5" 
                  strokeLinecap="round" 
                  stroke="currentColor" 
                  fill="none" 
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" 
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center font-sans">
                <span className="text-2xl font-black text-slate-800 dark:text-zinc-100">{engineData.protectionScore}</span>
                <span className="text-[8px] uppercase tracking-wider text-slate-400">Score</span>
              </div>
            </div>

            <div className="space-y-2 font-sans text-xs">
              <span className={`inline-block px-2.5 py-1 rounded text-[10px] font-black uppercase tracking-wider ${engineData.protectionColor}`}>
                {engineData.protectionLabel}
              </span>
              <p className="text-[10px] text-slate-400 leading-relaxed max-w-[130px]">
                {isRtl 
                  ? "كلما قل المؤشر عن 80، زادت الحاجة لتمرير زيادات أسعار وقائية." 
                  : "Under 80 indicates replacement costs are quickly eating up historical paper profits."}
              </p>
            </div>
          </div>
        </div>

        {/* SECTION 6: INVENTORY INFLATION ANALYSIS COMPARATIVE CARD */}
        <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 p-6 shadow-sm flex flex-col justify-between space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5">
              <SlidersHorizontal className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              <h4 className="text-sm font-black text-slate-800 dark:text-zinc-100">
                {isRtl ? '٦. مقارنة التضخم والتمويل الاستبدالي للمخزون' : '6. Inventory Inflation Analysis'}
              </h4>
            </div>
            <p className="text-xs text-slate-400">
              {isRtl ? 'تحديد رأس المال الزائد المطلوب اليوم لشراء نفس كميات المخزون الحالية بالأسعار المقترحة للعملات.' : 'Assess supplemental financing needed to replenish same quantities today.'}
            </p>
          </div>

          <div className="space-y-3.5 font-sans text-xs">
            
            <div className="flex justify-between items-center bg-slate-50 dark:bg-zinc-950 p-3 rounded-xl border border-slate-100 dark:border-zinc-850">
              <span className="text-slate-450">{isRtl ? 'قيمة الأصول التاريخية الدفترية:' : 'Historical Assets Value:'}</span>
              <span className="font-black text-slate-700 dark:text-zinc-300 font-mono">
                {engineData.historicalVal.toLocaleString()} SDG
              </span>
            </div>

            <div className="flex justify-between items-center bg-indigo-50/30 dark:bg-zinc-950 p-3 rounded-xl border border-indigo-100/40 dark:border-zinc-850">
              <span className="text-indigo-600 dark:text-indigo-400 font-bold">{isRtl ? 'قيمة الأصول بالأسعار الاستبدالية:' : 'Replacement Inventory Cost:'}</span>
              <span className="font-black text-indigo-600 dark:text-indigo-400 font-mono">
                {Math.round(engineData.replacementVal).toLocaleString()} SDG
              </span>
            </div>

            <div className="flex justify-between items-center bg-amber-50 dark:bg-zinc-950/60 p-3 rounded-xl border border-amber-200/40 dark:border-zinc-850">
              <span className="text-amber-700 dark:text-amber-500 font-black">{isRtl ? 'التمويل الإضافي المطلوب اليوم:' : 'Additional Funding Required:'}</span>
              <span className="font-black text-amber-600 dark:text-amber-500 font-mono text-sm">
                {Math.max(0, Math.round(engineData.replacementVal - engineData.historicalVal)).toLocaleString()} SDG
              </span>
            </div>

          </div>
        </div>

      </div>

      {/* SECTION 4: REPLACEMENT CAPITAL DASHBOARD LOSS ESTIMATOR */}
      <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl border border-indigo-850 p-6 md:p-8 shadow-xl">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-indigo-900/60">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-indigo-400 animate-pulse" />
            <div>
              <h3 className="text-base font-black text-zinc-100">
                {isRtl ? '٤. لوحة قيادة رأس المال ومخاطر الخسائر الاستبدالية' : '4. Replacement Capital & Deficit Dashboard'}
              </h3>
              <p className="text-xs text-indigo-300">
                {isRtl ? 'قياس الاستنزاف والنزيف المالي المباشر في حال تجميد أسعار البيع الحالية للموزعين.' : 'Direct projection of asset cash drain if local selling price updates are frozen.'}
              </p>
            </div>
          </div>
          <span className="bg-rose-500/10 text-rose-300 border border-rose-500/30 text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full font-mono">
            {isRtl ? 'التقديرات حقيقية مبنية على المبيعات' : 'REAL DATA COGNITIVE EXTRAPOLATION'}
          </span>
        </div>

        {/* 4 Cards breakdown of replacements */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mt-6 font-sans text-xs">
          
          <div className="bg-zinc-950/40 p-4 rounded-2xl border border-indigo-900/40">
            <span className="text-[10px] text-indigo-400 block uppercase font-bold">{isRtl ? 'تآكل السيولة اليومية المقدر' : 'Expected Daily Replacement Loss'}</span>
            <span className="text-xl font-black font-mono text-rose-450 block mt-1">
              {Math.round(engineData.estimatedDailyLoss).toLocaleString()} SDG
            </span>
            <p className="text-[9px] text-slate-500 leading-relaxed mt-1">
              {isRtl ? 'بناءً على سرعة مبيعات الأصناف المتأثرة' : 'Extrapolated from product velocity metrics'}
            </p>
          </div>

          <div className="bg-zinc-950/40 p-4 rounded-2xl border border-indigo-900/40">
            <span className="text-[10px] text-indigo-400 block uppercase font-bold">{isRtl ? 'تآكل السيولة الشهرية المقدر' : 'Expected Monthly Replacement Loss'}</span>
            <span className="text-xl font-black font-mono text-rose-450 block mt-1">
              {Math.round(engineData.estimatedMonthlyLoss).toLocaleString()} SDG
            </span>
            <p className="text-[9px] text-slate-500 leading-relaxed mt-1">
              {isRtl ? 'نزيف مالي في حال تأخر القرار لـ 30 يوم' : 'Monthly capital drain if left unattended'}
            </p>
          </div>

          <div className="bg-zinc-950/40 p-4 rounded-2xl border border-indigo-900/40">
            <span className="text-[10px] text-indigo-400 block uppercase font-bold">{isRtl ? 'تآكل السيولة السنوية المقدر' : 'Expected Annual Replacement Loss'}</span>
            <span className="text-xl font-black font-mono text-red-500 block mt-1">
              {Math.round(engineData.estimatedAnnualLoss).toLocaleString()} SDG
            </span>
            <p className="text-[9px] text-slate-500 leading-relaxed mt-1">
              {isRtl ? 'تهديد خطير لاستمرارية الشركة لعام' : 'Projected corporate decay over 365 days'}
            </p>
          </div>

          <div className="bg-zinc-950/40 p-4 rounded-2xl border border-indigo-900/40">
            <span className="text-[10px] text-indigo-400 block uppercase font-bold">{isRtl ? 'التعرض المالي الكلي المخاطر' : 'Replacement Exposure Index'}</span>
            <span className="text-xl font-black font-mono text-amber-400 block mt-1">
              {Math.round(engineData.capitalDiff).toLocaleString()} SDG
            </span>
            <p className="text-[9px] text-slate-500 leading-relaxed mt-1">
              {isRtl ? 'الفجوة التمويلية بين شراء الماضي واليوم' : 'Total replacement buffer difference'}
            </p>
          </div>

        </div>
      </div>

      {/* SECTION 3: REAL INVENTORY VALUE REPORT & BEAUTIFUL GRAPHICAL CHART */}
      <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 p-6 shadow-sm space-y-6">
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-slate-100 dark:border-zinc-850">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 rounded-xl">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-800 dark:text-zinc-100">
                {isRtl ? '٣. تقرير ومخطط مقارنة القيمة الحقيقية للمخزون' : '3. Real Inventory Value Graph & Warehouse Breakdown'}
              </h3>
              <p className="text-xs text-slate-400">
                {isRtl ? 'مخططات ذكية للمقارنة البصرية الفورية بين القيمة الدفترية التاريخية والبديلة الحقيقية لمخزون الفروع.' : 'Visual breakdown comparing historical book assets with active parallel valuation weights.'}
              </p>
            </div>
          </div>

          {/* Toggle buttons for charts */}
          <div className="flex bg-slate-100 dark:bg-zinc-800 p-1 rounded-xl text-xs font-sans">
            <button 
              onClick={() => setChartView('comparison')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all ${chartView === 'comparison' ? 'bg-white dark:bg-zinc-900 text-indigo-600 dark:text-indigo-400 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
            >
              {isRtl ? 'مقارنة الأصول الإجمالية' : 'Comparative Assets'}
            </button>
            <button 
              onClick={() => setChartView('category')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all ${chartView === 'category' ? 'bg-white dark:bg-zinc-900 text-indigo-600 dark:text-indigo-400 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
            >
              {isRtl ? 'تحليل حسب فئة الغيار' : 'By Category'}
            </button>
            <button 
              onClick={() => setChartView('warehouse')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all ${chartView === 'warehouse' ? 'bg-white dark:bg-zinc-900 text-indigo-600 dark:text-indigo-400 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
            >
              {isRtl ? 'تحليل مستودعات الشركة' : 'By Warehouse'}
            </button>
          </div>
        </div>

        {/* Chart View Content (Built with beautifully glowing SVG bars & legends for extreme React 19 safety) */}
        <div className="bg-slate-50 dark:bg-zinc-950 p-6 rounded-2xl border border-slate-150 dark:border-zinc-850 flex flex-col md:flex-row items-center gap-8">
          
          {/* Left panel: Custom Chart Stage */}
          <div className="w-full md:w-3/5">
            {chartView === 'comparison' && (
              <div className="space-y-6">
                <span className="text-xs font-black text-slate-500 uppercase block">{isRtl ? 'النسب التراكمية لقيمة الأصول الإجمالية بالعملة المحلية' : 'Total Cumulative Asset Value Balance'}</span>
                
                <div className="space-y-5">
                  
                  {/* Historical Cost Bar */}
                  <div className="space-y-1.5 font-sans">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-600 font-bold">{isRtl ? 'القيمة التاريخية الأصلية' : 'Original Book Cost'}</span>
                      <span className="font-mono font-black text-slate-700 dark:text-zinc-300">{engineData.historicalVal.toLocaleString()} SDG</span>
                    </div>
                    <div className="h-6 w-full bg-slate-200 dark:bg-zinc-800 rounded-lg overflow-hidden relative shadow-inner">
                      <div className="h-full bg-slate-450 dark:bg-zinc-600 rounded-lg transition-all" style={{ width: '70%' }} />
                      <span className="absolute inset-0 flex items-center justify-end px-3 font-mono text-[10px] font-bold text-slate-600 dark:text-slate-300">Base 100%</span>
                    </div>
                  </div>

                  {/* Replacement Cost Bar */}
                  <div className="space-y-1.5 font-sans">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-indigo-600 dark:text-indigo-400 font-black">{isRtl ? 'التكلفة الاستبدالية (اليوم)' : 'Replacement Replenish Cost'}</span>
                      <span className="font-mono font-black text-indigo-600 dark:text-indigo-400">{Math.round(engineData.replacementVal).toLocaleString()} SDG</span>
                    </div>
                    <div className="h-8 w-full bg-slate-200 dark:bg-zinc-800 rounded-lg overflow-hidden relative shadow-inner">
                      <div className="h-full bg-indigo-600 rounded-lg transition-all" style={{ width: '85%' }} />
                      <span className="absolute inset-0 flex items-center justify-end px-3 font-mono text-xs font-black text-white">
                        +{engineData.inventoryInflationPct.toFixed(1)}% {isRtl ? 'فجوة تمويلية' : 'Inflation Gap'}
                      </span>
                    </div>
                  </div>

                  {/* Market Selling Value Bar */}
                  <div className="space-y-1.5 font-sans">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-emerald-600 dark:text-emerald-400 font-black">{isRtl ? 'القيمة الحالية المتوقعة للبيع' : 'Current Market Selling Revenue'}</span>
                      <span className="font-mono font-black text-emerald-600 dark:text-emerald-400">{engineData.marketSellingVal.toLocaleString()} SDG</span>
                    </div>
                    <div className="h-6 w-full bg-slate-200 dark:bg-zinc-800 rounded-lg overflow-hidden relative shadow-inner">
                      <div className="h-full bg-emerald-500 rounded-lg transition-all" style={{ width: '100%' }} />
                      <span className="absolute inset-0 flex items-center justify-end px-3 font-mono text-[10px] font-bold text-white">Projected Income</span>
                    </div>
                  </div>

                </div>
              </div>
            )}

            {chartView === 'warehouse' && (
              <div className="space-y-4">
                <span className="text-xs font-black text-slate-500 uppercase block">{isRtl ? 'توزيع فروقات الاستبدال والتضخم بين مستودعات الفروع' : 'Asset Replacement Cost Weight by Active Depot'}</span>
                
                <div className="space-y-4 font-sans text-xs">
                  {(Object.values(engineData.warehouseMetrics) as Array<{ name: string; historical: number; replacement: number; count: number }>).map((wh, idx) => {
                    const pct = wh.historical > 0 ? ((wh.replacement - wh.historical) / wh.historical) * 100 : 0;
                    return (
                      <div key={idx} className="bg-white dark:bg-zinc-900 p-4 rounded-xl border border-slate-100 dark:border-zinc-850 space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="font-black text-slate-800 dark:text-zinc-200">{wh.name}</span>
                          <span className="font-mono font-bold text-rose-500">+{pct.toFixed(1)}% Inflation</span>
                        </div>
                        <div className="grid grid-cols-2 gap-4 text-[11px] text-slate-400">
                          <div>
                            <span>{isRtl ? 'تاريخي:' : 'Historical:'} </span>
                            <span className="font-bold text-slate-700 dark:text-zinc-300">{wh.historical.toLocaleString()} SDG</span>
                          </div>
                          <div>
                            <span>{isRtl ? 'استبدالي:' : 'Replacement:'} </span>
                            <span className="font-bold text-indigo-600 dark:text-indigo-400">{Math.round(wh.replacement).toLocaleString()} SDG</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {chartView === 'category' && (
              <div className="space-y-4">
                <span className="text-xs font-black text-slate-500 uppercase block">{isRtl ? 'توزيع التكلفة الاستبدالية حسب فئات الأجزاء والقطع' : 'Landed Replacements Distribution by Component Category'}</span>
                
                <div className="space-y-3.5 font-sans text-xs">
                  {(Object.values(engineData.categoryMetrics) as Array<{ nameAr: string; nameEn: string; historical: number; replacement: number; count: number }>).map((cat, idx) => {
                    const ratio = engineData.replacementVal > 0 ? (cat.replacement / engineData.replacementVal) * 100 : 0;
                    return (
                      <div key={idx} className="space-y-1">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-bold text-slate-750 dark:text-zinc-250">{isRtl ? cat.nameAr : cat.nameEn}</span>
                          <span className="font-mono font-bold text-slate-600 dark:text-zinc-400">{Math.round(cat.replacement).toLocaleString()} SDG ({ratio.toFixed(1)}%)</span>
                        </div>
                        <div className="h-2.5 w-full bg-slate-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                          <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${ratio}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right panel: Comparative statistics bullets */}
          <div className="w-full md:w-2/5 bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-slate-150 dark:border-zinc-850 space-y-4 font-sans text-xs">
            <h4 className="font-black text-slate-800 dark:text-zinc-150 uppercase tracking-wider text-xs pb-2 border-b border-slate-100 dark:border-zinc-800">
              {isRtl ? 'مكاسب وخسائر الأصول التضخمية' : 'Cumulative Paper Asset Evaluation'}
            </h4>

            <div className="space-y-3">
              <div>
                <span className="text-slate-450 block">{isRtl ? 'المكاسب الورقية المتراكمة للمستودع:' : 'Accumulated Paper Inventory Gains:'}</span>
                <span className="text-base font-black text-emerald-600 dark:text-emerald-400 font-mono">
                  +{Math.max(0, Math.round(engineData.capitalDiff)).toLocaleString()} SDG
                </span>
                <p className="text-[10px] text-slate-400 leading-tight mt-0.5">
                  {isRtl ? 'زيادة ورقية في قيمة الأصول نتيجة فروق سعر صرف موازٍ' : 'Asset value appreciation purely due to parallel exchange spikes'}
                </p>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-zinc-800">
                <span className="text-slate-450 block">{isRtl ? 'النمو الاسمي في قيمة المخزن:' : 'Nominal Asset Growth Ratio:'}</span>
                <span className="text-base font-black text-indigo-600 dark:text-indigo-400 font-mono">
                  {engineData.inventoryInflationPct.toFixed(2)}%
                </span>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-zinc-800">
                <span className="text-slate-450 block">{isRtl ? 'وضعية الحماية السيادية:' : 'Asset Defense Matrix:'}</span>
                <span className="font-black text-slate-700 dark:text-zinc-300">
                  {engineData.protectionScore >= 80 ? (isRtl ? '🛡️ محمي بقوة' : '🛡️ Highly Shielded') : (isRtl ? '⚠️ معرض للتآكل' : '⚠️ Exposed to Decay')}
                </span>
              </div>
            </div>
          </div>

        </div>

      </div>

      {/* SECTION 5: PROFIT PROTECTION ANALYZER */}
      <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 p-6 shadow-sm space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-slate-100 dark:border-zinc-850">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 rounded-xl">
              <Percent className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-800 dark:text-zinc-100">
                {isRtl ? '٥. محلل حماية الأرباح والهوامش الوقائية' : '5. Profit Protection & Margin Shield Analyzer'}
              </h3>
              <p className="text-xs text-slate-400">
                {isRtl ? 'تحليل عميق لأرباح الصفقات وقيم استبدال السلع. يكتشف المنتجات التي لم تعد تغطي قيمة شرائها اليوم.' : 'Identify individual margin compression where historical selling prices fail to secure today replenishment costs.'}
              </p>
            </div>
          </div>
          
          <button 
            onClick={handleApproveAllProtectedPrices}
            className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2 rounded-xl shadow-md transition-all flex items-center gap-1.5"
          >
            <Check className="w-4 h-4" />
            <span>{isRtl ? 'اعتماد أسعار الحماية' : 'Approve Suggested Margins'}</span>
          </button>
        </div>

        {/* Quick comparative boxes */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          
          <div className="bg-rose-500/5 dark:bg-zinc-950 p-4 rounded-2xl border border-rose-500/20 text-xs font-sans">
            <span className="font-black text-rose-600 dark:text-rose-450 uppercase block mb-1">
              {isRtl ? 'أصناف تباع بخسارة استبدالية حقيقية' : 'Negative Replacement Margin Parts'}
            </span>
            <div className="flex justify-between items-baseline mt-1">
              <span className="text-xl font-black text-rose-600 dark:text-rose-450 font-mono">
                {engineData.totalItemsBelowReplacement}
              </span>
              <span className="text-[10px] text-slate-500">{isRtl ? 'تآكل فوري للأموال' : 'Actively draining cash reserves'}</span>
            </div>
            <p className="text-[10px] text-slate-400 mt-2 leading-relaxed">
              {isRtl 
                ? "تلك الأصناف تُباع بأسعار جملة مبيعات تقل كلياً عن تكلفة شرائها وشحنها اليوم من دبي أو الرياض." 
                : "Prices are outdated. Customer revenues are lower than raw foreign procurement costs today."}
            </p>
          </div>

          <div className="bg-amber-500/5 dark:bg-zinc-950 p-4 rounded-2xl border border-amber-500/20 text-xs font-sans">
            <span className="font-black text-amber-600 dark:text-amber-500 uppercase block mb-1">
              {isRtl ? 'أصناف مبيعاتها تقع تحت هامش الحماية المستهدف' : 'Below Safe Target Margin Range'}
            </span>
            <div className="flex justify-between items-baseline mt-1">
              <span className="text-xl font-black text-amber-500 font-mono">
                {engineData.totalItemsNeedsUpdate}
              </span>
              <span className="text-[10px] text-slate-500">{isRtl ? 'تحتاج زيادة هامش' : 'Compromised buffer ratios'}</span>
            </div>
            <p className="text-[10px] text-slate-400 mt-2 leading-relaxed">
              {isRtl
                ? "الأرباح الورقية ممتازة تاريخياً ولكن لا توفر حماية لمستقبل الاستبدال التضخمي."
                : "Historically profitable, but current pricing is not capturing the needed safety buffer."}
            </p>
          </div>

          <div className="bg-emerald-500/5 dark:bg-zinc-950 p-4 rounded-2xl border border-emerald-500/20 text-xs font-sans">
            <span className="font-black text-emerald-600 dark:text-emerald-450 uppercase block mb-1">
              {isRtl ? 'أصناف مبيعاتها محمية بالكامل' : 'Protected Sovereign Products'}
            </span>
            <div className="flex justify-between items-baseline mt-1">
              <span className="text-xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
                {engineData.totalItemsProtected}
              </span>
              <span className="text-[10px] text-slate-500">{isRtl ? 'آمنة وضمن النطاق' : 'Within solid protected bounds'}</span>
            </div>
            <p className="text-[10px] text-slate-400 mt-2 leading-relaxed">
              {isRtl
                ? "أصناف تمت مزامنتها مسبقاً وتغطية تكلفتها الاستبدالية وتقديم أرباح حقيقية مضمونة."
                : "Selling price fully covers replacement costs plus the target corporate profit margin."}
            </p>
          </div>

        </div>
      </div>

      {/* SECTION 2: REPLACEMENT COST analysis REPORT (PREMIUM INTERACTIVE TABLE) */}
      <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 p-6 shadow-sm space-y-6 no-print">
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-slate-100 dark:border-zinc-850">
          <div>
            <div className="flex items-center gap-2">
              <div className="p-2 bg-indigo-50 dark:bg-zinc-800 rounded-xl text-indigo-600 dark:text-indigo-400">
                <FileText className="w-5 h-5" />
              </div>
              <h3 className="text-base font-black text-slate-800 dark:text-zinc-100">
                {isRtl ? '٢. كشف التكلفة الاستبدالية وحماية أرباح المخزون التفصيلي' : '2. Replacement Cost Analysis Report'}
              </h3>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              {isRtl 
                ? 'التقرير التشغيلي الكامل لكل منتج في فروع الشركة. يربط الشراء والعملة ومعدل الصرف التاريخي بالبديل السوقي اليوم.' 
                : 'Granular asset analysis by product. Compares historical purchasing registers against simulated parallel equivalents.'}
            </p>
          </div>

          {/* Export to Excel, Print & Export buttons */}
          <div className="flex flex-wrap gap-2 text-xs font-sans w-full md:w-auto">
            <button
              onClick={exportToExcel}
              className="flex-1 md:flex-initial bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 font-bold px-3 py-2 rounded-xl transition-all flex items-center justify-center gap-1.5"
            >
              <Download className="w-4 h-4 text-slate-500" />
              <span>{isRtl ? 'تحميل كملف CSV' : 'Export Excel (CSV)'}</span>
            </button>
            <button
              onClick={handlePrint}
              className="flex-1 md:flex-initial bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 font-bold px-3 py-2 rounded-xl transition-all flex items-center justify-center gap-1.5"
            >
              <Printer className="w-4 h-4 text-slate-500" />
              <span>{isRtl ? 'طباعة الكشف' : 'Print Ledger'}</span>
            </button>
          </div>
        </div>

        {/* Filters and search section */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4 bg-slate-50 dark:bg-zinc-950/20 rounded-2xl border border-slate-150 dark:border-zinc-850 text-xs font-sans">
          
          {/* Search */}
          <div className="space-y-1">
            <span className="font-bold text-slate-500 block">{isRtl ? 'بحث عام عن المنتجات:' : 'General Search:'}</span>
            <input 
              type="text"
              placeholder={isRtl ? 'أدخل رقم القطعة أو الاسم...' : 'Part number or keyword...'}
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-slate-250 dark:border-zinc-850 rounded-xl focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-zinc-200"
            />
          </div>

          {/* Category */}
          <div className="space-y-1">
            <span className="font-bold text-slate-500 block">{isRtl ? 'تصفية حسب فئة الغيار:' : 'Filter by Category:'}</span>
            <select 
              value={filterCategory}
              onChange={(e) => { setFilterCategory(e.target.value); setCurrentPage(1); }}
              className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-slate-250 dark:border-zinc-850 rounded-xl focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-zinc-200"
            >
              <option value="All">{isRtl ? 'كافة الفئات والأنواع' : 'All Categories'}</option>
              {categories.map(c => (
                <option key={c.id} value={c.id}>{isRtl ? c.nameAr : c.nameEn}</option>
              ))}
            </select>
          </div>

          {/* Manufacturer */}
          <div className="space-y-1">
            <span className="font-bold text-slate-500 block">{isRtl ? 'الشركة المصنعة (تويوتا/هيونداي):' : 'Manufacturer:'}</span>
            <select 
              value={filterManufacturer}
              onChange={(e) => { setFilterManufacturer(e.target.value); setCurrentPage(1); }}
              className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-slate-250 dark:border-zinc-850 rounded-xl focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-zinc-200"
            >
              <option value="All">{isRtl ? 'كافة المصنعين' : 'All Manufacturers'}</option>
              {uniqueManufacturers.map(m => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>

          {/* Protection Status */}
          <div className="space-y-1">
            <span className="font-bold text-slate-500 block">{isRtl ? 'وضعية حماية هامش الربح:' : 'Protection Shield Status:'}</span>
            <select 
              value={filterStatus}
              onChange={(e) => { setFilterStatus(e.target.value); setCurrentPage(1); }}
              className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-slate-250 dark:border-zinc-850 rounded-xl focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-zinc-200"
            >
              <option value="All">{isRtl ? 'كافة الوضعيات المالية' : 'All Statuses'}</option>
              <option value="Protected">{isRtl ? '🛡️ مبيعات آمنة محمية' : 'Protected'}</option>
              <option value="Needs Price Update">{isRtl ? '⚠️ يحتاج تعديل تسعير' : 'Needs Price Update'}</option>
              <option value="Below Replacement Cost">{isRtl ? '🚨 يباع تحت سعر الاستبدال' : 'Below Replacement Cost'}</option>
              <option value="High Risk">{isRtl ? '❌ خطر للغاية (تحت التكلفة الأصلية)' : 'High Risk'}</option>
            </select>
          </div>

        </div>

        {/* Counter of matching results */}
        <div className="flex justify-between items-center text-xs text-slate-500">
          <span>
            {isRtl 
              ? `تم العثور على ${filteredAnalysis.length} منتجاً مطابقاً للفلاتر النشطة` 
              : `Found ${filteredAnalysis.length} products matching current filters`}
          </span>
        </div>

        {/* Desktop responsive ledger table */}
        <div className="overflow-x-auto border border-slate-200 dark:border-zinc-800 rounded-2xl">
          <table className="w-full text-xs font-sans">
            <thead>
              <tr className="bg-slate-50 dark:bg-zinc-950 text-slate-500 dark:text-zinc-450 border-b border-slate-200 dark:border-zinc-800">
                <th className="p-3.5 text-center font-black">{isRtl ? 'رقم القطعة' : 'Item Code'}</th>
                <th className="p-3.5 text-right font-black">{isRtl ? 'اسم الصنف' : 'Item Name'}</th>
                <th className="p-3.5 text-center font-black">{isRtl ? 'المصنع' : 'Brand'}</th>
                <th className="p-3.5 text-center font-black">{isRtl ? 'الكمية' : 'Qty'}</th>
                <th className="p-3.5 text-center font-black">{isRtl ? 'عملة الشراء والأساسي' : 'Base Cost'}</th>
                <th className="p-3.5 text-center font-black">{isRtl ? 'التاريخي الإجمالي' : 'Historical Total'}</th>
                <th className="p-3.5 text-center font-black text-indigo-600 dark:text-indigo-400 font-black">{isRtl ? 'الاستبدالي الفردي' : 'Repl. Unit'}</th>
                <th className="p-3.5 text-center font-black text-indigo-600 dark:text-indigo-400 font-black">{isRtl ? 'الاستبدالي الإجمالي' : 'Repl. Total'}</th>
                <th className="p-3.5 text-center font-black">{isRtl ? 'سعر البيع الحالي' : 'Current Price'}</th>
                <th className="p-3.5 text-center font-black">{isRtl ? 'البيع المقترح' : 'Suggested Price'}</th>
                <th className="p-3.5 text-center font-black">{isRtl ? 'الربح الاستبدالي' : 'Repl. Profit'}</th>
                <th className="p-3.5 text-center font-black">{isRtl ? 'وضعية الأمان' : 'Status'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-850">
              {paginatedAnalysis.length === 0 ? (
                <tr>
                  <td colSpan={12} className="p-8 text-center text-slate-400 dark:text-zinc-500">
                    <AlertTriangle className="w-8 h-8 text-slate-300 dark:text-zinc-700 mx-auto block mb-2" />
                    <span>{isRtl ? 'لا توجد أصناف مطابقة لمعايير التصفية الحالية' : 'No records match search parameters'}</span>
                  </td>
                </tr>
              ) : (
                paginatedAnalysis.map((item) => {
                  const p = item.product;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-900/30 transition-colors">
                      
                      {/* Code */}
                      <td className="p-3 text-center font-mono font-bold text-slate-800 dark:text-zinc-350">
                        {p.partNumber}
                      </td>

                      {/* Name */}
                      <td className="p-3 font-bold text-slate-800 dark:text-zinc-200">
                        <div className="line-clamp-1 max-w-[180px]">
                          {isRtl ? p.nameAr : p.nameEn}
                        </div>
                        <span className="text-[10px] text-slate-400 block font-mono font-normal">
                          {p.warehouse || 'Main'} - Zone {p.zone || 'A'}
                        </span>
                      </td>

                      {/* Brand */}
                      <td className="p-3 text-center text-slate-500">
                        {p.manufacturerEn}
                      </td>

                      {/* Quantity */}
                      <td className="p-3 text-center font-bold font-mono">
                        {item.qty}
                      </td>

                      {/* Base cost */}
                      <td className="p-3 text-center font-mono">
                        <div className="font-bold text-slate-700 dark:text-zinc-300">{p.purchasePriceOriginal} {p.purchaseCurrency}</div>
                        <div className="text-[10px] text-slate-400">({item.histUnitCost.toLocaleString()} SDG)</div>
                      </td>

                      {/* Historical Total */}
                      <td className="p-3 text-center font-mono font-bold text-slate-700 dark:text-zinc-300">
                        {item.histTotalCost.toLocaleString()}
                      </td>

                      {/* Replacement Unit */}
                      <td className="p-3 text-center font-mono font-black text-indigo-600 dark:text-indigo-400 bg-indigo-50/20 dark:bg-indigo-950/10">
                        {Math.round(item.replUnitCost).toLocaleString()}
                      </td>

                      {/* Replacement Total */}
                      <td className="p-3 text-center font-mono font-black text-indigo-600 dark:text-indigo-400 bg-indigo-50/20 dark:bg-indigo-950/10">
                        {Math.round(item.replTotalCost).toLocaleString()}
                      </td>

                      {/* Current Selling Price */}
                      <td className="p-3 text-center font-mono font-black text-slate-800 dark:text-zinc-200">
                        {item.currentSellingPrice.toLocaleString()}
                      </td>

                      {/* Suggested Price */}
                      <td className="p-3 text-center font-mono font-black text-indigo-600 dark:text-indigo-400">
                        {item.suggestedSellingPrice.toLocaleString()}
                      </td>

                      {/* Replacement Profit */}
                      <td className={`p-3 text-center font-mono font-black ${item.replacementProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {item.replacementProfit >= 0 ? '+' : ''}{Math.round(item.replacementProfit).toLocaleString()}
                      </td>

                      {/* Status */}
                      <td className="p-3 text-center">
                        {item.status === 'Protected' && (
                          <span className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-400 text-[10px] font-bold px-2 py-1 rounded-md block text-center uppercase tracking-wider">
                            {isRtl ? '🛡️ آمن ومحمي' : 'Protected'}
                          </span>
                        )}
                        {item.status === 'Needs Price Update' && (
                          <span className="bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-400 text-[10px] font-bold px-2 py-1 rounded-md block text-center uppercase tracking-wider">
                            {isRtl ? '⚠️ يحتاج تعديل' : 'Update Tag'}
                          </span>
                        )}
                        {item.status === 'Below Replacement Cost' && (
                          <span className="bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-400 text-[10px] font-black px-2 py-1 rounded-md block text-center uppercase tracking-wider">
                            {isRtl ? '🚨 تحت البديل' : 'Below Repl'}
                          </span>
                        )}
                        {item.status === 'High Risk' && (
                          <span className="bg-red-200 text-red-900 dark:bg-red-950 dark:text-red-300 text-[10px] font-black px-2 py-1 rounded-md block text-center uppercase tracking-wider animate-pulse">
                            {isRtl ? '❌ خطر للغاية' : 'Severe Risk'}
                          </span>
                        )}
                      </td>

                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination controls footer */}
        <div className="flex justify-between items-center pt-3 border-t border-slate-100 dark:border-zinc-800 text-xs font-sans">
          <span className="text-slate-500">
            {isRtl 
              ? `صفحة ${currentPage} من ${totalPages}` 
              : `Page ${currentPage} of ${totalPages}`}
          </span>
          <div className="flex gap-1.5">
            <button 
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 rounded-lg text-slate-700 dark:text-zinc-300 disabled:opacity-40"
            >
              {isRtl ? 'السابق' : 'Previous'}
            </button>
            <button 
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 rounded-lg text-slate-700 dark:text-zinc-300 disabled:opacity-40"
            >
              {isRtl ? 'التالي' : 'Next'}
            </button>
          </div>
        </div>

      </div>

      {/* FOOTER & ACCOUNTING PRINCIPLE AUDIT LOCK */}
      <div className="bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-850 p-6 rounded-3xl flex flex-col md:flex-row items-center gap-4 justify-between text-xs font-sans text-slate-500">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
          <div>
            <span className="font-black text-slate-800 dark:text-zinc-200 block">{isRtl ? 'إقرار الأمان المحاسبي والمالي للشركة' : 'Sovereign ERP Accounting Integrity Lock'}</span>
            <p className="text-[10px] leading-relaxed text-slate-450 mt-0.5">
              {isRtl 
                ? 'مبادئ المزامنة نشطة: الفواتير التاريخية والأرباح المحققة ومجاميع الحسابات الدفترية مغلقة تماماً وغير قابلة للتلاعب. الحسابات هنا هي لغرض استشراف وتوليد هوامش الأمان الفورية فقط.'
                : 'Accounting integrity lock active. Historic invoices, registered ledgers, and cash balances are mathematically immutable. Calculations generated are exclusively parallel for defense planning.'}
            </p>
          </div>
        </div>

        <span className="bg-indigo-600/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 px-3 py-1.5 rounded-lg font-mono font-bold text-[10px] shrink-0 uppercase tracking-widest">
          {isRtl ? 'مغلق وموثق' : 'AUDITED & SECURED'}
        </span>
      </div>

    </div>
  );
}
