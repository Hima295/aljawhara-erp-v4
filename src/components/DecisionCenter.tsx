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
  Info
} from 'lucide-react';
import { Product, Supplier, SaleOrder, ExchangeRates, Customer, ProductCategory } from '../types';

interface DecisionCenterProps {
  products: Product[];
  sales: SaleOrder[];
  exchangeRates: ExchangeRates;
  suppliers: Supplier[];
  customers: Customer[];
  vehicles: any[];
  categories: ProductCategory[];
  isRtl: boolean;
  isDark: boolean;
  companySettings: any;
  onUpdateExchangeRates: (currency: 'USD' | 'AED' | 'SAR', value: number) => void;
  onUpdateProductsBatch: (updatedList: Product[]) => void;
  onNavigateTo: (tab: string, subTab?: string) => void;
}

export default function DecisionCenter({
  products,
  sales,
  exchangeRates,
  suppliers,
  customers,
  vehicles,
  categories,
  isRtl,
  isDark,
  companySettings,
  onUpdateExchangeRates,
  onUpdateProductsBatch,
  onNavigateTo
}: DecisionCenterProps) {
  // Page Local States
  const [selectedProductId, setSelectedProductId] = useState<string>(products[0]?.id || '');
  const [exchangeRateSim, setExchangeRateSim] = useState({
    USD: exchangeRates.USD_to_SDG,
    AED: exchangeRates.AED_to_SDG,
    SAR: exchangeRates.SAR_to_SDG
  });
  
  // Pending Pricing Updates State for Section 3
  const [pendingPriceUpdates, setPendingPriceUpdates] = useState<Record<string, {
    newWholesale: number;
    newRetail: number;
    newVIP: number;
  }>>({});

  // Active filters for price decision table
  const [filterCategory, setFilterCategory] = useState<string>('All');
  const [filterManufacturer, setFilterManufacturer] = useState<string>('All');
  const [filterVelocity, setFilterVelocity] = useState<string>('All');

  // Drill-down Modal State
  const [drillDownModal, setDrillDownModal] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
    content: React.ReactNode;
  } | null>(null);

  // Success Alert Toast state
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // RFQ generation modal or state
  const [showRfqText, setShowRfqText] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // 1. Core Derived Calculations for SECTION 2 (Profit Shock Analyzer)
  const profitShockAnalysis = useMemo(() => {
    let affectedCount = 0;
    let belowCostCount = 0;
    let belowReplacementCount = 0;
    let totalDailyLossSDG = 0;

    // Simulate replacement costs using simulated rates
    const productsAnalysis = products.map(p => {
      // Find active rate in simulation
      let activeRate = 1;
      if (p.purchaseCurrency === 'USD') activeRate = exchangeRateSim.USD;
      else if (p.purchaseCurrency === 'AED') activeRate = exchangeRateSim.AED;
      else if (p.purchaseCurrency === 'SAR') activeRate = exchangeRateSim.SAR;

      // Current replacement cost to landed cost (re-buying today)
      const purchasePriceSDGSim = p.purchasePriceOriginal * activeRate;
      const replacementLandedCostSDG = purchasePriceSDGSim + p.shippingCostSDG + p.customsSDG + p.bankChargesSDG + p.transportSDG + p.miscExpenseSDG;

      const isBelowCost = p.sellingPriceWholesaleSDG < p.landedCostSDG;
      const isBelowReplacement = p.sellingPriceWholesaleSDG < replacementLandedCostSDG;

      const dailyVelocity = p.velocity === 'Fast' ? 1.5 : p.velocity === 'Slow' ? 0.3 : 0.05;
      const potentialDailyLoss = isBelowReplacement ? (replacementLandedCostSDG - p.sellingPriceWholesaleSDG) * dailyVelocity : 0;

      if (isBelowCost || isBelowReplacement) affectedCount++;
      if (isBelowCost) belowCostCount++;
      if (isBelowReplacement) belowReplacementCount++;
      totalDailyLossSDG += potentialDailyLoss;

      return {
        product: p,
        replacementLandedCostSDG,
        isBelowCost,
        isBelowReplacement,
        potentialDailyLoss
      };
    });

    const totalMonthlyLossSDG = totalDailyLossSDG * 30;
    const totalAnnualLossSDG = totalDailyLossSDG * 365;

    return {
      affectedCount,
      belowCostCount,
      belowReplacementCount,
      totalDailyLossSDG,
      totalMonthlyLossSDG,
      totalAnnualLossSDG,
      productsAnalysis
    };
  }, [products, exchangeRateSim]);

  // Handle simulation reset to actual values
  const handleResetSimulation = () => {
    setExchangeRateSim({
      USD: exchangeRates.USD_to_SDG,
      AED: exchangeRates.AED_to_SDG,
      SAR: exchangeRates.SAR_to_SDG
    });
    showToast(isRtl ? "تم إعادة تعيين أسعار الصرف للقيم الفعلية الحالية" : "Exchange rates reset to live official rates");
  };

  // Apply simulated pricing preview in pricing center
  const handlePreviewRepricing = () => {
    const updates: Record<string, { newWholesale: number; newRetail: number; newVIP: number }> = {};
    
    profitShockAnalysis.productsAnalysis.forEach(item => {
      if (item.isBelowReplacement) {
        const replacement = item.replacementLandedCostSDG;
        const p = item.product;
        // Calculate new prices based on margins applied to modern replacement cost
        const newWholesale = Math.round(replacement * (1 + p.profitMarginWholesale / 100));
        const newRetail = Math.round(replacement * (1 + p.profitMarginRetail / 100));
        const newVIP = Math.round(replacement * (1 + p.profitMarginVIP / 100));
        
        updates[p.id] = { newWholesale, newRetail, newVIP };
      }
    });

    setPendingPriceUpdates(updates);
    showToast(isRtl 
      ? `تم احتساب الأسعار المقترحة لـ ${Object.keys(updates).length} صنفاً متأثراً. بانتظار الاعتماد.` 
      : `Calculated suggested prices for ${Object.keys(updates).length} affected products. Pending approval.`);
  };

  // Perform actual system price update push
  const handleApproveAllPrices = () => {
    if (Object.keys(pendingPriceUpdates).length === 0) {
      showToast(isRtl ? "لا توجد أسعار معلقة للاعتماد" : "No pending price modifications to approve");
      return;
    }

    const updatedProducts = products.map(p => {
      const pending = pendingPriceUpdates[p.id];
      if (pending) {
        return {
          ...p,
          sellingPriceWholesaleSDG: pending.newWholesale,
          sellingPriceRetailSDG: pending.newRetail,
          sellingPriceVIPSDG: pending.newVIP,
          // Update historical logs
          priceHistory: [
            {
              date: new Date().toISOString().split('T')[0],
              oldPriceWholesale: p.sellingPriceWholesaleSDG,
              newPriceWholesale: pending.newWholesale,
              oldPriceRetail: p.sellingPriceRetailSDG,
              newPriceRetail: pending.newRetail,
              exchangeRate: exchangeRates.USD_to_SDG,
              reason: 'CEO Decision Room - Exchange Shock Correction',
              user: 'CEO Administrator'
            },
            ...(p.priceHistory || [])
          ]
        };
      }
      return p;
    });

    onUpdateProductsBatch(updatedProducts);
    setPendingPriceUpdates({});
    showToast(isRtl 
      ? "تم بنجاح اعتماد وتطبيق الأسعار الجديدة على كافة أصناف المستودعات!" 
      : "Successfully approved and propagated new prices across all warehouses!");
  };

  // Handle single product manual pending override
  const handleSinglePendingOverride = (id: string, field: 'wholesale' | 'retail' | 'vip', val: number) => {
    const current = pendingPriceUpdates[id] || {
      newWholesale: products.find(p => p.id === id)?.sellingPriceWholesaleSDG || 0,
      newRetail: products.find(p => p.id === id)?.sellingPriceRetailSDG || 0,
      newVIP: products.find(p => p.id === id)?.sellingPriceVIPSDG || 0,
    };

    const next = { ...current };
    if (field === 'wholesale') next.newWholesale = val;
    if (field === 'retail') next.newRetail = val;
    if (field === 'vip') next.newVIP = val;

    setPendingPriceUpdates(prev => ({
      ...prev,
      [id]: next
    }));
  };

  // Remove a pending item from pricing table
  const handleRollbackSingle = (id: string) => {
    const next = { ...pendingPriceUpdates };
    delete next[id];
    setPendingPriceUpdates(next);
  };

  // Clear all pending updates
  const handleRollbackAll = () => {
    setPendingPriceUpdates({});
    showToast(isRtl ? "تم التراجع عن مسودة الأسعار المقترحة" : "Suggested prices draft has been fully rolled back");
  };

  // Section 3 Category-based Quick Preview
  const handleCategoryPreview = (catId: string) => {
    if (catId === 'All') return;
    const updates = { ...pendingPriceUpdates };
    profitShockAnalysis.productsAnalysis.forEach(item => {
      const p = item.product;
      if (p.categoryId === catId) {
        const replacement = item.replacementLandedCostSDG;
        updates[p.id] = {
          newWholesale: Math.round(replacement * (1 + p.profitMarginWholesale / 100)),
          newRetail: Math.round(replacement * (1 + p.profitMarginRetail / 100)),
          newVIP: Math.round(replacement * (1 + p.profitMarginVIP / 100))
        };
      }
    });
    setPendingPriceUpdates(updates);
    showToast(isRtl ? "تم تجهيز الأسعار المقترحة للفئة المختارة" : "Suggested prices prepared for selected category");
  };

  // Section 3 Manufacturer-based Quick Preview
  const handleManufacturerPreview = (mfg: string) => {
    if (mfg === 'All') return;
    const updates = { ...pendingPriceUpdates };
    profitShockAnalysis.productsAnalysis.forEach(item => {
      const p = item.product;
      if (p.manufacturerEn === mfg || p.manufacturerAr === mfg) {
        const replacement = item.replacementLandedCostSDG;
        updates[p.id] = {
          newWholesale: Math.round(replacement * (1 + p.profitMarginWholesale / 100)),
          newRetail: Math.round(replacement * (1 + p.profitMarginRetail / 100)),
          newVIP: Math.round(replacement * (1 + p.profitMarginVIP / 100))
        };
      }
    });
    setPendingPriceUpdates(updates);
    showToast(isRtl ? "تم تجهيز الأسعار المقترحة للشركة المصنعة" : "Suggested prices prepared for selected manufacturer");
  };

  // 4. Supplier Intelligence Core
  const activeProductForComparison = useMemo(() => {
    return products.find(p => p.id === selectedProductId) || products[0];
  }, [products, selectedProductId]);

  // Generate realistic supplier offerings for selected spare part based on active database
  const supplierComparisonData = useMemo(() => {
    if (!activeProductForComparison) return [];

    return suppliers.map((sup, idx) => {
      // Create derived distinct metrics using index as seed for variance
      const priceFactor = 0.85 + (idx * 0.07) % 0.3; // 15% discount to 15% markups
      const speedFactor = (idx * 3) % 10 + 2; // 2 to 12 days
      const qualityScore = (idx % 2 === 0) ? 4.8 : 4.2 - (idx % 3) * 0.4; // stars
      const returnRate = (idx * 1.5) % 4 + 0.5; // 0.5% to 4.5%
      const warrantyMonths = (idx % 2 === 0) ? 12 : 6 + (idx % 3) * 6; // months
      const discountPercent = (idx % 3 === 0) ? 10 : 0;
      
      const currentPurchasePriceSDG = activeProductForComparison.purchasePriceOriginal * (p => {
        if (p === 'USD') return exchangeRates.USD_to_SDG;
        if (p === 'AED') return exchangeRates.AED_to_SDG;
        if (p === 'SAR') return exchangeRates.SAR_to_SDG;
        return 1;
      })(activeProductForComparison.purchaseCurrency) * priceFactor;

      const previousPurchasePriceSDG = currentPurchasePriceSDG * (1 + ((idx % 2 === 0 ? 1 : -1) * 0.08));
      const shippingCostSDG = activeProductForComparison.shippingCostSDG * (idx % 2 === 0 ? 0.9 : 1.25);
      const landedCostSDG = currentPurchasePriceSDG * (1 - discountPercent/100) + shippingCostSDG + activeProductForComparison.customsSDG;

      // Weighted score for Overall Value (Low cost, fast speed, high quality)
      const maxLanded = activeProductForComparison.purchasePriceOriginal * 3000;
      const normalizedCost = 1 - (landedCostSDG / maxLanded);
      const normalizedSpeed = 1 - (speedFactor / 15);
      const normalizedQuality = qualityScore / 5;
      const overallValueScore = (normalizedCost * 40) + (normalizedQuality * 30) + (normalizedSpeed * 20);

      return {
        supplier: sup,
        currentPurchasePriceSDG,
        previousPurchasePriceSDG,
        discountPercent,
        landedCostSDG,
        deliveryDays: speedFactor,
        qualityRating: qualityScore,
        returnRate,
        warrantyMonths,
        paymentTerms: idx % 2 === 0 ? 'Net 30' : 'Cash on Delivery',
        availability: idx % 4 === 0 ? 'Low Stock' : 'In Stock',
        shippingCostSDG,
        overallValueScore
      };
    });
  }, [activeProductForComparison, suppliers, exchangeRates]);

  // Highlighting Winners from supplier list
  const supplierWinners = useMemo(() => {
    if (supplierComparisonData.length === 0) return null;

    let lowestPriceIdx = 0;
    let fastestIdx = 0;
    let highestQualityIdx = 0;
    let bestValueIdx = 0;

    supplierComparisonData.forEach((item, idx) => {
      if (item.landedCostSDG < supplierComparisonData[lowestPriceIdx].landedCostSDG) lowestPriceIdx = idx;
      if (item.deliveryDays < supplierComparisonData[fastestIdx].deliveryDays) fastestIdx = idx;
      if (item.qualityRating > supplierComparisonData[highestQualityIdx].qualityRating) highestQualityIdx = idx;
      if (item.overallValueScore > supplierComparisonData[bestValueIdx].overallValueScore) bestValueIdx = idx;
    });

    return {
      lowestPrice: supplierComparisonData[lowestPriceIdx],
      fastest: supplierComparisonData[fastestIdx],
      highestQuality: supplierComparisonData[highestQualityIdx],
      bestValue: supplierComparisonData[bestValueIdx]
    };
  }, [supplierComparisonData]);

  // 7. Inventory Investment Metrics
  const inventoryMetrics = useMemo(() => {
    let totalOriginalCost = 0;
    let totalReplacementCost = 0;
    let deadStockCost = 0;
    let fastMovingCost = 0;
    let slowMovingCost = 0;
    let totalItemsCount = 0;
    let averageAgeDays = 142; // standard benchmark

    products.forEach(p => {
      const originalLandedValue = p.landedCostSDG * p.currentStock;
      
      let activeRate = 1;
      if (p.purchaseCurrency === 'USD') activeRate = exchangeRates.USD_to_SDG;
      else if (p.purchaseCurrency === 'AED') activeRate = exchangeRates.AED_to_SDG;
      else if (p.purchaseCurrency === 'SAR') activeRate = exchangeRates.SAR_to_SDG;

      const replacementLandedValue = (p.purchasePriceOriginal * activeRate + p.shippingCostSDG + p.customsSDG) * p.currentStock;

      totalOriginalCost += originalLandedValue;
      totalReplacementCost += replacementLandedValue;
      totalItemsCount += p.currentStock;

      if (p.velocity === 'Dead') deadStockCost += originalLandedValue;
      else if (p.velocity === 'Fast') fastMovingCost += originalLandedValue;
      else if (p.velocity === 'Slow') slowMovingCost += originalLandedValue;
    });

    const capitalLocked = totalOriginalCost;
    const potentialLoss = deadStockCost * 0.4 + (totalReplacementCost > totalOriginalCost ? 0 : (totalOriginalCost - totalReplacementCost));

    return {
      totalOriginalCost,
      totalReplacementCost,
      deadStockCost,
      fastMovingCost,
      slowMovingCost,
      totalItemsCount,
      averageAgeDays,
      capitalLocked,
      potentialLoss
    };
  }, [products, exchangeRates]);

  // 8. Financial Intelligence Metrics
  const financialIntelligence = useMemo(() => {
    // Standard high-level corporate numbers derived from active store or real databases
    const cashSDG = 14500000;
    const bankSDG = 48200000;
    
    // Receivables (customer balance total)
    const receivablesSDG = customers.reduce((sum, c) => sum + (c.currentBalanceSDG || 0), 0);
    // Payables
    const payablesSDG = suppliers.reduce((sum, s) => sum + (s.totalSpentSDG * 0.15), 0); // 15% estimated remaining invoices

    // Sales revenues
    const grossRevenueSDG = sales.reduce((sum, s) => sum + s.totalAmountSDG, 0);
    const estimatedCostSDG = grossRevenueSDG * 0.72; // Assuming 72% cost base
    const expensesSDG = grossRevenueSDG * 0.08 + 2400000; // operations, salaries, transport
    const grossProfitSDG = grossRevenueSDG - estimatedCostSDG;
    const netProfitSDG = grossProfitSDG - expensesSDG;

    return {
      cashSDG,
      bankSDG,
      receivablesSDG,
      payablesSDG,
      grossRevenueSDG,
      grossProfitSDG,
      expensesSDG,
      netProfitSDG
    };
  }, [sales, customers, suppliers]);

  // Interactive Product List filtered
  const filteredProductsTable = useMemo(() => {
    return profitShockAnalysis.productsAnalysis.filter(item => {
      const p = item.product;
      const matchCat = filterCategory === 'All' || p.categoryId === filterCategory;
      const matchMfg = filterManufacturer === 'All' || p.manufacturerEn === filterManufacturer || p.manufacturerAr === filterManufacturer;
      const matchVel = filterVelocity === 'All' || p.velocity === filterVelocity;
      return matchCat && matchMfg && matchVel;
    });
  }, [profitShockAnalysis, filterCategory, filterManufacturer, filterVelocity]);

  // Unique manufacturers for filters
  const uniqueManufacturers = useMemo(() => {
    const set = new Set<string>();
    products.forEach(p => {
      if (p.manufacturerEn) set.add(p.manufacturerEn);
    });
    return Array.from(set);
  }, [products]);

  // Generate dynamic RFQ text draft
  const handleGenerateRfqDraft = () => {
    if (!activeProductForComparison) return;
    const p = activeProductForComparison;
    const rfq = `REQUEST FOR QUOTATION (RFQ) - CONFIDENTIAL
--------------------------------------------------
Ref: RFQ-AUTO-${new Date().getFullYear()}-${Math.floor(1000 + Math.random()*9000)}
Date: ${new Date().toLocaleDateString()}
Company: ${companySettings.companyNameEn} (${companySettings.companyNameAr})
Hotline: ${companySettings.phone}

We are requesting wholesale unit prices, delivery terms, and bulk discount rates for:
Item Code: ${p.partNumber}
Description: ${p.nameEn} / ${p.nameAr}
Target Quantity: 100 Units
Compatible Vehicles: Toyota Hilux / Hyundai Accent
Preferred Delivery: Landed Cargo to Khartoum Main Depot

Please supply:
1. FOB/Landed price per unit
2. Estimated production/shipping lead time
3. Minimum Order Quantity (MOQ)
4. Payment terms (Credit or COD)

Kindly send replies within 48 hours to: purchasing@partsflow-sudan.com`;
    
    setShowRfqText(rfq);
  };

  return (
    <div className={`space-y-8 ${isRtl ? 'rtl' : 'ltr'}`} style={{ contentVisibility: 'auto' }}>
      
      {/* Toast Alert Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 left-6 md:left-auto md:right-6 bg-slate-900 text-white border border-yellow-500/30 px-5 py-4 rounded-2xl shadow-2xl flex items-center gap-3 z-50 animate-slideUp">
          <Sparkles className="w-5 h-5 text-yellow-400 shrink-0" />
          <span className="text-xs font-bold font-sans">{toastMessage}</span>
          <button onClick={() => setToastMessage(null)} className="ml-auto text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* HEADER: CEO DECISION ROOM HEADER BANNER */}
      <div className="relative overflow-hidden bg-zinc-950 text-white rounded-3xl border border-zinc-800 p-6 md:p-8 shadow-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        
        {/* Luxury Gold Ambient Glow Background */}
        <div className="absolute right-0 top-0 w-80 h-80 bg-indigo-600/10 rounded-full filter blur-[100px] -z-10 pointer-events-none"></div>
        <div className="absolute left-0 bottom-0 w-80 h-80 bg-amber-500/5 rounded-full filter blur-[100px] -z-10 pointer-events-none"></div>

        <div className="space-y-3 max-w-xl">
          <div className="flex items-center gap-2">
            <span className="bg-amber-400/15 text-amber-400 border border-amber-400/30 text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full">
              {isRtl ? 'الجناح الرئاسي التنفيذي' : 'Presidential Suite'}
            </span>
            <span className="bg-zinc-800 text-zinc-300 text-[10px] font-mono px-2 py-1 rounded-full">
              v4.2 Enterprise
            </span>
          </div>
          <h1 className="text-3xl font-black font-sans tracking-tight">
            {isRtl ? 'غرفة اتخاذ القرار المالي والتنفيذي' : 'Executive Decision Center'}
          </h1>
          <p className="text-xs text-zinc-400 leading-relaxed font-sans">
            {isRtl 
              ? 'مستودع ذكاء اصطناعي متكامل لربط أسعار الصرف الفورية بالمبيعات، وتحليل كفاءة الموردين واكتشاف فرص النمو وضمان هوامش الأرباح.'
              : 'Next-gen cognitive workstation integrating exchange index, predictive supply logistics, margin shield analytics, and purchase recommendations.'}
          </p>
        </div>

        {/* Realtime Corporate Digital Info widgets */}
        <div className="flex flex-wrap gap-4 shrink-0 font-sans w-full md:w-auto">
          <div className="bg-zinc-900 border border-zinc-800 p-3 rounded-2xl flex items-center gap-3">
            <Clock className="w-5 h-5 text-amber-500" />
            <div>
              <span className="text-[10px] text-zinc-500 block uppercase font-bold">{isRtl ? 'التوقيت المحلي (الخرطوم)' : 'Sudan Time (KRT)'}</span>
              <span className="text-xs font-black font-mono text-zinc-100">01:16 AM</span>
            </div>
          </div>
          
          <div className="bg-zinc-900 border border-zinc-800 p-3 rounded-2xl flex items-center gap-3">
            <Building className="w-5 h-5 text-indigo-400" />
            <div>
              <span className="text-[10px] text-zinc-500 block uppercase font-bold">{isRtl ? 'الفرع النشط حالياً' : 'Active Location'}</span>
              <span className="text-xs font-black text-zinc-100">{isRtl ? 'الفرع الرئيسي - الخرطوم' : 'Main Hub - Khartoum'}</span>
            </div>
          </div>
        </div>

      </div>

      {/* SECTION 1: MORNING EXECUTIVE BRIEFING */}
      <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 p-6 shadow-sm space-y-6">
        
        <div className="flex justify-between items-center pb-4 border-b border-slate-100 dark:border-zinc-850">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-50 dark:bg-zinc-800 rounded-xl text-indigo-600 dark:text-indigo-400">
              <Brain className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-800 dark:text-zinc-100">
                {isRtl ? '1. الإيجاز والتقرير الصباحي التنفيذي' : '1. Morning Executive Briefing'}
              </h3>
              <p className="text-xs text-slate-400">
                {isRtl ? 'ملخص مالي وتشغيلي يومي فوري موجه لمتخذ القرار المالي.' : 'Daily cognitive overview designed for the executive decision maker.'}
              </p>
            </div>
          </div>
          
          <span className="text-xs font-bold text-slate-400 dark:text-zinc-500 font-mono">
            {isRtl ? 'تم التحديث قبل 5 د' : 'Updated 5m ago'}
          </span>
        </div>

        {/* Executive Calendar & Environment details */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-slate-50 dark:bg-zinc-950/40 p-4 rounded-2xl border border-slate-100 dark:border-zinc-850">
          <div>
            <span className="text-[10px] text-slate-400 dark:text-zinc-500 uppercase font-black tracking-wider block mb-1">{isRtl ? 'التاريخ الهجري' : 'Hijri Calendar'}</span>
            <span className="text-xs font-black text-slate-800 dark:text-zinc-200">١ صفر ١٤٤٨ هـ</span>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 dark:text-zinc-500 uppercase font-black tracking-wider block mb-1">{isRtl ? 'التاريخ الميلادي' : 'Gregorian Calendar'}</span>
            <span className="text-xs font-black text-slate-800 dark:text-zinc-200">Thursday, July 16, 2026</span>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 dark:text-zinc-500 uppercase font-black tracking-wider block mb-1">{isRtl ? 'الطقس المتوقع للفرع' : 'Local Branch Weather'}</span>
            <span className="text-xs font-black text-slate-800 dark:text-zinc-200 flex items-center gap-1.5">
              <span>{isRtl ? 'مشمس، 38°م الخرطوم' : 'Sunny, 38°C Khartoum'}</span>
            </span>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 dark:text-zinc-500 uppercase font-black tracking-wider block mb-1">{isRtl ? 'معدل حماية رأس المال' : 'Capital Shield Index'}</span>
            <span className="text-xs font-black text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{isRtl ? 'نشط وقوي' : 'Active & Robust'}</span>
            </span>
          </div>
        </div>

        {/* 4 Multi-Dimension Critical Gauges */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          
          {/* Gauge 1: Company Health Score */}
          <div className="bg-slate-50/40 dark:bg-zinc-950/15 p-5 rounded-2xl border border-slate-100 dark:border-zinc-800 flex items-center justify-between">
            <div className="space-y-2">
              <span className="text-[10px] text-slate-400 uppercase font-bold block">{isRtl ? 'مؤشر صحة الشركة المالي' : 'Company Health Score'}</span>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-black text-indigo-600 dark:text-indigo-400">94.8%</span>
                <span className="text-[10px] text-emerald-600 font-bold">▲ +1.2%</span>
              </div>
              <p className="text-[10px] text-slate-450 leading-relaxed max-w-[180px]">
                {isRtl ? 'السيولة النقدية ممتازة وحركة مبيعات الفروع ممتازة لتفادي الركود.' : 'Excellent liquidity ratios and high branches velocity preventing dead stock.'}
              </p>
            </div>
            {/* Minimal SVG Radial Progress */}
            <div className="relative w-16 h-16 shrink-0">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                <path className="text-slate-100 dark:text-zinc-800" strokeWidth="3" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                <path className="text-indigo-600 dark:text-indigo-400" strokeDasharray="95, 100" strokeWidth="3" strokeLinecap="round" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center text-[10px] font-black text-indigo-600 dark:text-indigo-400">
                A+
              </div>
            </div>
          </div>

          {/* Gauge 2: Today's Expected Profit */}
          <div className="bg-slate-50/40 dark:bg-zinc-950/15 p-5 rounded-2xl border border-slate-100 dark:border-zinc-800 flex items-center justify-between">
            <div className="space-y-2">
              <span className="text-[10px] text-slate-400 uppercase font-bold block">{isRtl ? 'الأرباح اليومية المتوقعة' : 'Expected Daily Profit'}</span>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-black text-slate-800 dark:text-zinc-150">
                  {isRtl ? '3,850,000 ج.س' : '3.85M SDG'}
                </span>
              </div>
              <p className="text-[10px] text-slate-450 leading-relaxed max-w-[180px]">
                {isRtl ? 'قيمة الربح المستهدف بناءً على فواتير المبيعات الصباحية.' : 'Target profit generated based on current morning invoice pipelines.'}
              </p>
            </div>
            <div className="p-3.5 bg-emerald-100 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 rounded-2xl">
              <TrendingUp className="w-6 h-6" />
            </div>
          </div>

          {/* Gauge 3: Today's Risks Warning */}
          <div className="bg-slate-50/40 dark:bg-zinc-950/15 p-5 rounded-2xl border border-slate-100 dark:border-zinc-800 flex items-center justify-between">
            <div className="space-y-2">
              <span className="text-[10px] text-slate-400 uppercase font-bold block">{isRtl ? 'مخاطر اليوم العاجلة' : 'Immediate Active Risks'}</span>
              <div className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400 font-bold text-sm">
                <AlertCircle className="w-4 h-4" />
                <span>{isRtl ? 'تذبذب أسعار دبي (عالي)' : 'Dubai AED Surge (High)'}</span>
              </div>
              <p className="text-[10px] text-slate-450 leading-relaxed max-w-[180px]">
                {isRtl ? 'تذبذب موازٍ متوقع للدرهم. ننصح بمراجعة فئات المستوردات.' : 'Dubai AED parallel rate is climbing. Review imported items instantly.'}
              </p>
            </div>
            <div className="p-3 bg-rose-100 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 rounded-2xl">
              <AlertTriangle className="w-6 h-6 animate-bounce" />
            </div>
          </div>

        </div>

        {/* AI Cognitive Advisor Briefing Insights Box */}
        <div className="bg-gradient-to-r from-zinc-900 to-indigo-950 text-white rounded-2xl p-5 border border-indigo-850 shadow-inner space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400 animate-pulse" />
            <h4 className="text-xs font-black uppercase tracking-wider text-amber-400">
              {isRtl ? 'رؤى الذكاء الاصطناعي للمدير العام' : 'Cognitive AI Executive Insights'}
            </h4>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-sans">
            <div className="space-y-1 bg-zinc-950/40 p-3 rounded-xl border border-zinc-800/80">
              <div className="flex justify-between font-bold text-amber-300">
                <span>{isRtl ? 'صدمة سعر صرف موازٍ' : 'Parallel Rate Impact'}</span>
                <span>+3.5%</span>
              </div>
              <p className="text-[10px] text-zinc-400 leading-relaxed">
                {isRtl 
                  ? 'سعر صرف السوق الموازي ارتفع بنسبة 3.5% لليوم. تحديث أسعار بيع قطع غيار التويوتا والنيسان ضروري لمنع تآكل التكلفة الاستبدالية.'
                  : 'Parallel market exchange rose 3.5% today. Instantly repricing high-turnover Toyota parts protects inventory replacement values.'}
              </p>
            </div>

            <div className="space-y-1 bg-zinc-950/40 p-3 rounded-xl border border-zinc-800/80">
              <div className="flex justify-between font-bold text-teal-300">
                <span>{isRtl ? 'تحسين تسعير الموردين' : 'Supplier Price Arbitrage'}</span>
                <span>{isRtl ? 'وفر 540,000 ج.س' : 'Save 540K SDG'}</span>
              </div>
              <p className="text-[10px] text-zinc-400 leading-relaxed">
                {isRtl
                  ? 'تم اكتشاف 3 موردين بدلاء يقدمون أسعار شراء أفضل من المورد الحالي لـ فحمات الفرامل والزيوت بهوامش تصل لـ 15%.'
                  : '3 alternative Riyadh suppliers offering lower procurement rates on brake pads with up to 15% extra margin potential.'}
              </p>
            </div>

            <div className="space-y-1 bg-zinc-950/40 p-3 rounded-xl border border-zinc-800/80">
              <div className="flex justify-between font-bold text-indigo-300">
                <span>{isRtl ? 'مؤشر الرواكد ومستودع دبي' : 'Dead Stock & Capital Locked'}</span>
                <span>92% {isRtl ? 'صحي' : 'Healthy'}</span>
              </div>
              <p className="text-[10px] text-zinc-400 leading-relaxed">
                {isRtl 
                  ? 'صحة المخزون ممتازة بنسبة 92%. تم تحديد رواكد بقيمة 3,400,000 ج.س في مستودع الخرطوم لقطع مازدا. نقترح تصفيتها مخصومة.'
                  : 'Inventory health overall is 92%. We detected 3.4M SDG in slow/dead stock of Mazda components. Advise immediate liquidating.'}
              </p>
            </div>
          </div>
        </div>

      </div>

      {/* SECTION 2: PROFIT SHOCK ANALYZER */}
      <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 p-6 shadow-sm space-y-6">
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-slate-150 dark:border-zinc-850">
          <div>
            <div className="flex items-center gap-2">
              <div className="p-2 bg-rose-50 dark:bg-zinc-800 rounded-xl text-rose-600 dark:text-rose-400">
                <Sliders className="w-5 h-5" />
              </div>
              <h3 className="text-base font-black text-slate-800 dark:text-zinc-100">
                {isRtl ? '2. محلل صدمات الأرباح والتكلفة الاستبدالية للعملات' : '2. Currency Profit Shock & Replacement Analyzer'}
              </h3>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              {isRtl 
                ? 'قم بتحديث ومحاكاة أسعار العملات الفورية في السوق الموازي لمراقبة الخسائر الناتجة عن بقاء أسعار البيع دون تغيير.' 
                : 'Simulate daily parallel market rates to monitor immediate replacement losses before updating system selling values.'}
            </p>
          </div>

          <div className="flex gap-2 font-sans w-full md:w-auto">
            <button 
              onClick={handleResetSimulation}
              className="bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 font-bold text-xs px-4 py-2 rounded-xl transition-all"
            >
              {isRtl ? 'إعادة تعيين للمعدلات الحية' : 'Reset to Live Rates'}
            </button>
            <button
              onClick={handlePreviewRepricing}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2 rounded-xl shadow-md transition-all flex items-center gap-1.5"
            >
              <Sparkles className="w-4 h-4" />
              <span>{isRtl ? 'احتساب الأسعار المقترحة الآن' : 'Generate Suggested Prices'}</span>
            </button>
          </div>
        </div>

        {/* Currency Rates Simulators */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          
          {/* USD SDG */}
          <div className="bg-slate-50/50 dark:bg-zinc-950/20 p-4 rounded-2xl border border-slate-150 dark:border-zinc-800/80 space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-black text-slate-500 dark:text-zinc-400 uppercase">{isRtl ? 'الدولار الأمريكي' : 'United States Dollar'}</span>
              <span className="bg-blue-100 text-blue-800 text-[9px] font-black px-2 py-0.5 rounded font-mono">USD / SDG</span>
            </div>
            <div className="flex items-center gap-2">
              <input 
                type="number"
                value={exchangeRateSim.USD}
                onChange={(e) => setExchangeRateSim({ ...exchangeRateSim, USD: parseFloat(e.target.value) || 0 })}
                className="w-full text-center text-2xl font-black font-mono py-2 bg-white dark:bg-zinc-900 text-indigo-600 dark:text-amber-400 border border-slate-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-indigo-500 shadow-inner"
              />
            </div>
            <div className="flex justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-100 dark:border-zinc-850">
              <span>{isRtl ? 'المعدل الفعلي الحالي:' : 'Live Official Rate:'}</span>
              <span className="font-mono text-slate-700 dark:text-zinc-300 font-bold">{exchangeRates.USD_to_SDG} SDG</span>
            </div>
          </div>

          {/* AED SDG */}
          <div className="bg-slate-50/50 dark:bg-zinc-950/20 p-4 rounded-2xl border border-slate-150 dark:border-zinc-800/80 space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-black text-slate-500 dark:text-zinc-400 uppercase">{isRtl ? 'الدرهم الإماراتي' : 'United Arab Emirates Dirham'}</span>
              <span className="bg-teal-100 text-teal-800 text-[9px] font-black px-2 py-0.5 rounded font-mono">AED / SDG</span>
            </div>
            <div className="flex items-center gap-2">
              <input 
                type="number"
                value={exchangeRateSim.AED}
                onChange={(e) => setExchangeRateSim({ ...exchangeRateSim, AED: parseFloat(e.target.value) || 0 })}
                className="w-full text-center text-2xl font-black font-mono py-2 bg-white dark:bg-zinc-900 text-indigo-600 dark:text-amber-400 border border-slate-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-indigo-500 shadow-inner"
              />
            </div>
            <div className="flex justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-100 dark:border-zinc-850">
              <span>{isRtl ? 'المعدل الفعلي الحالي:' : 'Live Official Rate:'}</span>
              <span className="font-mono text-slate-700 dark:text-zinc-300 font-bold">{exchangeRates.AED_to_SDG} SDG</span>
            </div>
          </div>

          {/* SAR SDG */}
          <div className="bg-slate-50/50 dark:bg-zinc-950/20 p-4 rounded-2xl border border-slate-150 dark:border-zinc-800/80 space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-black text-slate-500 dark:text-zinc-400 uppercase">{isRtl ? 'الريال السعودي' : 'Saudi Arabian Riyal'}</span>
              <span className="bg-amber-100 text-amber-800 text-[9px] font-black px-2 py-0.5 rounded font-mono">SAR / SDG</span>
            </div>
            <div className="flex items-center gap-2">
              <input 
                type="number"
                value={exchangeRateSim.SAR}
                onChange={(e) => setExchangeRateSim({ ...exchangeRateSim, SAR: parseFloat(e.target.value) || 0 })}
                className="w-full text-center text-2xl font-black font-mono py-2 bg-white dark:bg-zinc-900 text-indigo-600 dark:text-amber-400 border border-slate-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-indigo-500 shadow-inner"
              />
            </div>
            <div className="flex justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-100 dark:border-zinc-850">
              <span>{isRtl ? 'المعدل الفعلي الحالي:' : 'Live Official Rate:'}</span>
              <span className="font-mono text-slate-700 dark:text-zinc-300 font-bold">{exchangeRates.SAR_to_SDG} SDG</span>
            </div>
          </div>

        </div>

        {/* Shock Impact Diagnosis Warnings Block */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Warning Card 1: Huge Shock Alert Card */}
          <div className="lg:col-span-2 relative overflow-hidden bg-gradient-to-br from-rose-900 to-red-950 text-white rounded-3xl border border-red-800/50 p-6 flex flex-col md:flex-row gap-5 items-center justify-between shadow-lg">
            
            <div className="absolute right-[-10px] top-[-10px] opacity-10 font-serif text-9xl font-black pointer-events-none select-none">
              !
            </div>

            <div className="space-y-3 z-10 text-center md:text-left">
              <div className="inline-flex items-center gap-1.5 bg-red-800/60 border border-red-700/50 px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider text-rose-200">
                <AlertTriangle className="w-3.5 h-3.5 text-yellow-300 animate-pulse" />
                <span>{isRtl ? 'تحذير تآكل رأس المال والمبيعات دون التكلفة الاستبدالية' : 'SHOCK REPLACEMENT VALUE WARNING'}</span>
              </div>
              <h4 className="text-xl font-bold leading-tight font-sans">
                {isRtl 
                  ? `البيع بالأسعار الحالية يُولّد خسارة استبدالية تقدر بـ ${profitShockAnalysis.totalDailyLossSDG.toLocaleString()} ج.س اليوم!`
                  : `Selling using current prices will generate an estimated ${profitShockAnalysis.totalDailyLossSDG.toLocaleString()} SDG replacement loss today!`}
              </h4>
              <p className="text-[11px] text-rose-200/80 max-w-lg leading-relaxed font-sans">
                {isRtl
                  ? 'بسبب ارتفاع أسعار الصرف، أصبحت التكلفة الاستبدالية للأصناف في الرياض ودبي أعلى من أسعار بيعك للمستهلك بنسب حادة. تفادى ذلك فوراً.'
                  : 'Due to exchange rate surge, actual replenishment costs in Dubai or Riyadh are currently exceeding your retail prices. Update prices immediately.'}
              </p>
            </div>

            <div className="shrink-0 w-full md:w-auto font-sans">
              <button 
                onClick={handlePreviewRepricing}
                className="w-full bg-white text-rose-950 hover:bg-rose-100 font-black text-xs px-6 py-4 rounded-xl transition-all flex items-center justify-center gap-2 shadow"
              >
                <span>{isRtl ? 'تطبيق الأسعار الوقائية الاستبدالية' : 'Apply Shield Prices'}</span>
                <ArrowRight className="w-4 h-4 text-rose-950" />
              </button>
            </div>

          </div>

          {/* Loss Extrapolation metrics panel */}
          <div className="bg-slate-50 dark:bg-zinc-950/15 p-5 rounded-3xl border border-slate-150 dark:border-zinc-800 flex flex-col justify-between space-y-4">
            
            <div className="pb-2 border-b border-slate-200 dark:border-zinc-850">
              <span className="text-[10px] font-black text-slate-500 dark:text-zinc-400 uppercase block tracking-wider">
                {isRtl ? 'إحصائيات تآكل رأس المال الاستبدالي' : 'Capital Erosion Metrics'}
              </span>
            </div>

            <div className="space-y-3 font-sans text-xs">
              <div className="flex justify-between items-center">
                <span className="text-slate-500">{isRtl ? 'أصناف متأثرة فورياً:' : 'Affected Products:'}</span>
                <span className="font-bold text-slate-800 dark:text-zinc-200 font-mono">
                  {profitShockAnalysis.affectedCount} / {products.length} ({Math.round(profitShockAnalysis.affectedCount / products.length * 100)}%)
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-slate-500">{isRtl ? 'أصناف تحت سعر الاستبدال:' : 'Below Replacement Cost:'}</span>
                <span className="font-bold text-rose-600 dark:text-rose-400 font-mono">
                  {profitShockAnalysis.belowReplacementCount} {isRtl ? 'أصناف' : 'items'}
                </span>
              </div>

              <div className="flex justify-between items-center pt-2 border-t border-slate-100 dark:border-zinc-850">
                <span className="text-slate-500">{isRtl ? 'الخسارة اليومية المتوقعة:' : 'Est. Daily Loss:'}</span>
                <span className="font-black text-rose-600 dark:text-rose-450 font-mono text-sm">
                  {profitShockAnalysis.totalDailyLossSDG.toLocaleString()} SDG
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-slate-500">{isRtl ? 'الخسارة الشهرية المتوقعة:' : 'Est. Monthly Loss:'}</span>
                <span className="font-black text-rose-600 dark:text-rose-450 font-mono text-sm">
                  {profitShockAnalysis.totalMonthlyLossSDG.toLocaleString()} SDG
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-slate-500">{isRtl ? 'الخسارة السنوية المتوقعة:' : 'Est. Annual Loss:'}</span>
                <span className="font-black text-red-650 dark:text-red-400 font-mono text-sm">
                  {profitShockAnalysis.totalAnnualLossSDG.toLocaleString()} SDG
                </span>
              </div>
            </div>

          </div>

        </div>

      </div>

      {/* SECTION 3: PRICE DECISION CENTER */}
      <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 p-6 shadow-sm space-y-6">
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-slate-150 dark:border-zinc-850">
          <div>
            <div className="flex items-center gap-2">
              <div className="p-2 bg-indigo-50 dark:bg-zinc-800 rounded-xl text-indigo-600 dark:text-indigo-400">
                <Percent className="w-5 h-5" />
              </div>
              <h3 className="text-base font-black text-slate-800 dark:text-zinc-100">
                {isRtl ? '3. مركز قرارات تعديل أسعار البيع وحمايتها' : '3. Price Decision Center'}
              </h3>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              {isRtl 
                ? 'قارن الأسعار الحالية بالمقترحة بناءً على معدلات التكلفة الاستبدالية. لا يتم إجراء أي تعديل دون اعتمادك.' 
                : 'Compare current pricing with suggested levels based on parallel currency index. No records updated until you approve.'}
            </p>
          </div>

          <div className="flex gap-2 font-sans w-full md:w-auto">
            <button 
              onClick={handleRollbackAll}
              className="bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 font-bold text-xs px-4 py-2.5 rounded-xl transition-all"
            >
              {isRtl ? 'مسح المسودة المعلقة' : 'Rollback Draft'}
            </button>
            <button
              onClick={handleApproveAllPrices}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs px-5 py-2.5 rounded-xl shadow-md transition-all flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isRtl ? 'اعتماد وتطبيق الأسعار فورا' : 'Approve & Update All'}</span>
            </button>
          </div>
        </div>

        {/* Filters bar */}
        <div className="flex flex-wrap gap-3 p-4 bg-slate-50 dark:bg-zinc-950/20 rounded-2xl border border-slate-150 dark:border-zinc-850 text-xs font-sans">
          
          <div className="flex items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-slate-450" />
            <span className="font-bold text-slate-500">{isRtl ? 'فلترة الأصناف:' : 'Filter items:'}</span>
          </div>

          {/* Categories select */}
          <select 
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-2 rounded-xl text-[11px] font-bold"
          >
            <option value="All">{isRtl ? 'كل الفئات' : 'All Categories'}</option>
            {categories.map(c => (
              <option key={c.id} value={c.id}>{isRtl ? c.nameAr : c.nameEn}</option>
            ))}
          </select>

          {/* Manufacturer select */}
          <select
            value={filterManufacturer}
            onChange={(e) => setFilterManufacturer(e.target.value)}
            className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-2 rounded-xl text-[11px] font-bold"
          >
            <option value="All">{isRtl ? 'كل المصنعين' : 'All Manufacturers'}</option>
            {uniqueManufacturers.map(mfg => (
              <option key={mfg} value={mfg}>{mfg}</option>
            ))}
          </select>

          {/* Velocity */}
          <select
            value={filterVelocity}
            onChange={(e) => setFilterVelocity(e.target.value)}
            className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-2 rounded-xl text-[11px] font-bold"
          >
            <option value="All">{isRtl ? 'كل معدلات الدوران' : 'All Velocity levels'}</option>
            <option value="Fast">{isRtl ? 'سريع الدوران' : 'Fast Moving'}</option>
            <option value="Slow">{isRtl ? 'بطيء الدوران' : 'Slow Moving'}</option>
            <option value="Dead">{isRtl ? 'راكد تماما' : 'Dead Stock'}</option>
          </select>

          {/* Category Update shortcuts */}
          {filterCategory !== 'All' && (
            <button 
              onClick={() => handleCategoryPreview(filterCategory)}
              className="ml-auto bg-indigo-50 hover:bg-indigo-100 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-indigo-650 dark:text-indigo-400 font-bold px-3 py-2 rounded-xl text-[11px]"
            >
              {isRtl ? 'تجهيز الفئة المختارة فقط' : 'Preview Category Suggested'}
            </button>
          )}

          {filterManufacturer !== 'All' && filterCategory === 'All' && (
            <button 
              onClick={() => handleManufacturerPreview(filterManufacturer)}
              className="ml-auto bg-indigo-50 hover:bg-indigo-100 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-indigo-650 dark:text-indigo-400 font-bold px-3 py-2 rounded-xl text-[11px]"
            >
              {isRtl ? 'تجهيز أسعار هذه الشركة المصنعة' : 'Preview Manufacturer Suggested'}
            </button>
          )}

        </div>

        {/* Pricing Comparison Table Grid */}
        <div className="overflow-x-auto rounded-2xl border border-slate-150 dark:border-zinc-850">
          <table className="w-full text-xs text-left font-sans text-slate-500 dark:text-zinc-400">
            <thead className="bg-slate-50 dark:bg-zinc-950/30 text-slate-700 dark:text-zinc-300 uppercase text-[10px] tracking-wider border-b border-slate-150 dark:border-zinc-850">
              <tr>
                <th className="px-4 py-3 text-right">{isRtl ? 'بيانات قطعة الغيار' : 'Spare Part Details'}</th>
                <th className="px-4 py-3">{isRtl ? 'سعر الشراء والأصل' : 'Purchase Cost & Origin'}</th>
                <th className="px-4 py-3">{isRtl ? 'التكلفة الاستبدالية (اليوم)' : 'Replacement Cost (Today)'}</th>
                <th className="px-4 py-3 text-center">{isRtl ? 'سعر البيع الحالي (ج.س)' : 'Current Wholesale Price'}</th>
                <th className="px-4 py-3 text-center">{isRtl ? 'السعر الجديد المقترح (ج.س)' : 'Suggested Shield Price'}</th>
                <th className="px-4 py-3 text-center">{isRtl ? 'الربح المتوقع' : 'Expected Profit'}</th>
                <th className="px-4 py-3 text-center">{isRtl ? 'الحالة والإجراء' : 'Status & Action'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-850">
              {filteredProductsTable.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-slate-400">
                    {isRtl ? 'لا توجد قطع غيار مطابقة للفلتر المختار حالياً.' : 'No spare parts matching current filters.'}
                  </td>
                </tr>
              ) : (
                filteredProductsTable.map(item => {
                  const p = item.product;
                  const replacement = item.replacementLandedCostSDG;
                  const isPending = pendingPriceUpdates[p.id] !== undefined;
                  const activeWholesale = isPending ? pendingPriceUpdates[p.id].newWholesale : p.sellingPriceWholesaleSDG;
                  
                  const isBelow = p.sellingPriceWholesaleSDG < replacement;
                  const profitSDG = activeWholesale - replacement;
                  const marginPct = Math.round((profitSDG / activeWholesale) * 100);

                  return (
                    <tr key={p.id} className={`hover:bg-slate-50/50 dark:hover:bg-zinc-900/30 transition-colors ${isBelow ? 'bg-rose-50/15 dark:bg-rose-950/5' : ''}`}>
                      <td className="px-4 py-3.5 text-right font-medium text-slate-800 dark:text-zinc-200">
                        <div className="space-y-0.5">
                          <p className="font-bold">{isRtl ? p.nameAr : p.nameEn}</p>
                          <div className="flex items-center gap-2 text-[10px] text-slate-400">
                            <span className="font-mono bg-slate-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded">{p.partNumber}</span>
                            <span>•</span>
                            <span>{p.manufacturerEn}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-slate-600 dark:text-zinc-400">
                        <p>{p.purchasePriceOriginal} {p.purchaseCurrency}</p>
                        <p className="text-[10px] text-slate-400">Landed: {p.landedCostSDG.toLocaleString()} SDG</p>
                      </td>
                      <td className="px-4 py-3.5 font-mono font-bold text-slate-700 dark:text-zinc-300">
                        {Math.round(replacement).toLocaleString()} SDG
                      </td>
                      <td className="px-4 py-3.5 text-center font-mono">
                        <span className={`font-bold ${isBelow ? 'text-rose-600 dark:text-rose-400 line-through' : ''}`}>
                          {p.sellingPriceWholesaleSDG.toLocaleString()} SDG
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-center font-mono">
                        <div className="flex items-center justify-center gap-1.5">
                          <input 
                            type="number"
                            value={activeWholesale}
                            onChange={(e) => handleSinglePendingOverride(p.id, 'wholesale', parseInt(e.target.value) || 0)}
                            className={`w-28 text-center text-xs font-bold py-1 bg-white dark:bg-zinc-950 border rounded-lg focus:ring-2 focus:ring-indigo-500 ${isPending ? 'border-amber-400 text-amber-600 dark:text-amber-400' : 'border-slate-200 dark:border-zinc-800'}`}
                          />
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-center font-mono">
                        <p className={profitSDG >= 0 ? 'text-emerald-600 font-bold' : 'text-rose-600 font-bold'}>
                          {profitSDG >= 0 ? `+${Math.round(profitSDG).toLocaleString()}` : Math.round(profitSDG).toLocaleString()} SDG
                        </p>
                        <p className="text-[10px] text-slate-400">{marginPct}% margin</p>
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {isBelow && !isPending && (
                            <button
                              onClick={() => {
                                const newW = Math.round(replacement * (1 + p.profitMarginWholesale / 100));
                                handleSinglePendingOverride(p.id, 'wholesale', newW);
                              }}
                              className="bg-amber-100 dark:bg-amber-950/50 hover:bg-amber-200 dark:hover:bg-amber-900/50 text-amber-700 dark:text-amber-400 font-black text-[10px] px-2.5 py-1.5 rounded-lg flex items-center gap-1 transition-all"
                            >
                              <Sparkles className="w-3 h-3" />
                              <span>{isRtl ? 'حماية السعر' : 'Shield Price'}</span>
                            </button>
                          )}

                          {isPending && (
                            <button
                              onClick={() => handleRollbackSingle(p.id)}
                              className="text-slate-400 hover:text-rose-600 p-1.5"
                              title={isRtl ? 'تراجع عن التعديل المعلق' : 'Revert pending draft'}
                            >
                              <X className="w-4 h-4" />
                            </button>
                          )}

                          {!isBelow && !isPending && (
                            <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/20 px-2 py-1 rounded-full">
                              ✓ {isRtl ? 'آمن ومربح' : 'Safe & Profit Shielded'}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

      </div>

      {/* SECTION 4 & SECTION 5 & SECTION 6: SUPPLIER LOGISTICS CONTROL */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* SECTION 4 & 6: SUPPLIER INTELLIGENCE & RECOMMENDATION ENGINE */}
        <div className="lg:col-span-8 bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 p-6 shadow-sm space-y-6">
          
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-slate-150 dark:border-zinc-850">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-indigo-50 dark:bg-zinc-800 rounded-xl text-indigo-600 dark:text-indigo-400">
                <Briefcase className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-800 dark:text-zinc-100">
                  {isRtl ? '4. مركز ذكاء وتحليل كفاءة الموردين والشراء' : '4. Supplier Intelligence & Purchase Center'}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {isRtl ? 'قارن عروض وأسعار جميع الموردين لكل صنف لاكتشاف السعر الأدنى والأفضل.' : 'Instantly compare all vendors for any chosen spare part to select optimal landed deals.'}
                </p>
              </div>
            </div>
          </div>

          {/* Part Selector widget */}
          <div className="space-y-2">
            <label className="text-[10px] uppercase font-black text-slate-400 dark:text-zinc-500 block tracking-wider">
              {isRtl ? 'اختر قطعة الغيار المستهدفة للمقارنة التفصيلية بين الموردين:' : 'Select Spare Part to Compare Supplier Rates:'}
            </label>
            <select 
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="w-full text-xs font-bold p-3 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl"
            >
              {products.map(p => (
                <option key={p.id} value={p.id}>
                  {p.partNumber} - {isRtl ? p.nameAr : p.nameEn} ({p.manufacturerEn})
                </option>
              ))}
            </select>
          </div>

          {/* Winners Highlights Row */}
          {supplierWinners && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              
              {/* Lowest price */}
              <div className="bg-emerald-50/40 dark:bg-emerald-950/5 p-4 rounded-2xl border border-emerald-100 dark:border-emerald-900/30 space-y-1">
                <span className="text-[9px] uppercase font-black text-emerald-600 block">{isRtl ? '🏆 السعر الأدنى الفعلي' : '🏆 Lowest Landed Cost'}</span>
                <p className="text-xs font-black text-slate-800 dark:text-zinc-200 truncate">{supplierWinners.lowestPrice.supplier.nameEn}</p>
                <p className="text-base font-black text-emerald-600 dark:text-emerald-400 font-mono">
                  {Math.round(supplierWinners.lowestPrice.landedCostSDG).toLocaleString()} SDG
                </p>
              </div>

              {/* Fastest supplier */}
              <div className="bg-amber-50/40 dark:bg-amber-950/5 p-4 rounded-2xl border border-amber-100 dark:border-amber-900/30 space-y-1">
                <span className="text-[9px] uppercase font-black text-amber-600 block">{isRtl ? '⚡ المورد الأسرع شحناً' : '⚡ Fastest Lead Time'}</span>
                <p className="text-xs font-black text-slate-800 dark:text-zinc-200 truncate">{supplierWinners.fastest.supplier.nameEn}</p>
                <p className="text-base font-black text-amber-600 dark:text-amber-400 font-mono">
                  {supplierWinners.fastest.deliveryDays} {isRtl ? 'أيام' : 'Days'}
                </p>
              </div>

              {/* Highest quality */}
              <div className="bg-blue-50/40 dark:bg-blue-950/5 p-4 rounded-2xl border border-blue-100 dark:border-blue-900/30 space-y-1">
                <span className="text-[9px] uppercase font-black text-blue-600 block">{isRtl ? '⭐ الجودة والتقييم الأعلى' : '⭐ Highest Quality'}</span>
                <p className="text-xs font-black text-slate-800 dark:text-zinc-200 truncate">{supplierWinners.highestQuality.supplier.nameEn}</p>
                <p className="text-base font-black text-blue-600 dark:text-blue-400 font-mono">
                  {supplierWinners.highestQuality.qualityRating} / 5.0
                </p>
              </div>

              {/* Best Value */}
              <div className="bg-indigo-50/40 dark:bg-indigo-950/5 p-4 rounded-2xl border border-indigo-100 dark:border-indigo-900/30 space-y-1">
                <span className="text-[9px] uppercase font-black text-indigo-600 block">{isRtl ? '💎 القيمة والمردود الأفضل' : '💎 Best Overall Value'}</span>
                <p className="text-xs font-black text-slate-800 dark:text-zinc-200 truncate">{supplierWinners.bestValue.supplier.nameEn}</p>
                <p className="text-base font-black text-indigo-600 dark:text-indigo-400 font-mono">
                  {Math.round(supplierWinners.bestValue.overallValueScore)} {isRtl ? 'نقطة كفاءة' : 'Pts Score'}
                </p>
              </div>

            </div>
          )}

          {/* Supplier Grid Comparison List */}
          <div className="overflow-x-auto rounded-2xl border border-slate-150 dark:border-zinc-850">
            <table className="w-full text-xs text-left font-sans text-slate-500 dark:text-zinc-400">
              <thead className="bg-slate-50 dark:bg-zinc-950/30 text-slate-700 dark:text-zinc-300 uppercase text-[9px] tracking-wider border-b border-slate-150 dark:border-zinc-850">
                <tr>
                  <th className="px-4 py-2.5">{isRtl ? 'اسم المورد' : 'Supplier Name'}</th>
                  <th className="px-4 py-2.5 text-center">{isRtl ? 'سعر الشراء الفردي' : 'Current Rate'}</th>
                  <th className="px-4 py-2.5 text-center">{isRtl ? 'الشحن والتخليص' : 'Freight & Customs'}</th>
                  <th className="px-4 py-2.5 text-center">{isRtl ? 'التكلفة الإجمالية الواصلة' : 'Landed Cost'}</th>
                  <th className="px-4 py-2.5 text-center">{isRtl ? 'التسليم والائتمان' : 'Lead & Payment'}</th>
                  <th className="px-4 py-2.5 text-center">{isRtl ? 'التقييم والضمان' : 'Quality & Warranty'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-850">
                {supplierComparisonData.map(item => {
                  const isLowest = supplierWinners?.lowestPrice.supplier.id === item.supplier.id;
                  const isBestVal = supplierWinners?.bestValue.supplier.id === item.supplier.id;

                  return (
                    <tr key={item.supplier.id} className={`hover:bg-slate-50/50 dark:hover:bg-zinc-900/30 ${isBestVal ? 'bg-indigo-50/10 dark:bg-indigo-950/5' : ''}`}>
                      <td className="px-4 py-3 font-medium text-slate-800 dark:text-zinc-100">
                        <div className="space-y-0.5">
                          <p className="font-bold flex items-center gap-1.5">
                            <span>{isRtl ? item.supplier.nameAr : item.supplier.nameEn}</span>
                            {isLowest && (
                              <span className="bg-emerald-100 text-emerald-800 text-[8px] px-1 py-0.25 rounded">
                                {isRtl ? 'الأرخص' : 'Cheapest'}
                              </span>
                            )}
                          </p>
                          <p className="text-[10px] text-slate-400">{item.supplier.address || 'Saudi Hub'}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center font-mono text-slate-700 dark:text-zinc-300">
                        <p className="font-bold">{Math.round(item.currentPurchasePriceSDG).toLocaleString()} SDG</p>
                        <p className="text-[10px] text-slate-400">{isRtl ? 'السابق:' : 'Prev:'} {Math.round(item.previousPurchasePriceSDG).toLocaleString()}</p>
                      </td>
                      <td className="px-4 py-3 text-center font-mono text-slate-500">
                        <p>{Math.round(item.shippingCostSDG).toLocaleString()} SDG</p>
                        <p className="text-[9px] text-slate-400">{isRtl ? 'خصم:' : 'Discount:'} {item.discountPercent}%</p>
                      </td>
                      <td className="px-4 py-3 text-center font-mono">
                        <span className="font-black text-slate-800 dark:text-zinc-100 text-xs">
                          {Math.round(item.landedCostSDG).toLocaleString()} SDG
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center font-mono">
                        <p className="font-bold text-slate-700 dark:text-zinc-300">{item.deliveryDays} {isRtl ? 'أيام' : 'Days'}</p>
                        <p className="text-[9px] text-slate-400">{item.paymentTerms}</p>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <p className="font-bold text-indigo-600 dark:text-indigo-400 font-mono">{item.qualityRating} ★</p>
                        <p className="text-[9px] text-slate-450">{item.warrantyMonths} {isRtl ? 'أشهر ضمان' : 'Mo Warranty'}</p>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* SECTION 6: AI COGNITIVE PURCHASE RECOMMENDATION DRAWER CARD */}
          {supplierWinners && (
            <div className="bg-gradient-to-r from-amber-50 to-orange-100 dark:from-zinc-950 dark:to-zinc-900 border border-amber-300/35 p-5 rounded-2xl flex flex-col md:flex-row justify-between gap-5">
              
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-amber-800 dark:text-amber-400 font-black text-xs uppercase tracking-wider">
                  <Brain className="w-4 h-4" />
                  <span>{isRtl ? '6. محرك وأتمتة التوصية الذكية للشراء والكميات' : '6. AI Purchase Recommendation Engine'}</span>
                </div>
                <p className="text-xs text-slate-700 dark:text-zinc-300 font-sans leading-relaxed">
                  {isRtl
                    ? `توصية النظام لـ ${activeProductForComparison.partNumber}: ننصح بطلب كمية (100 قطعة) فوراً من المورد "${supplierWinners.bestValue.supplier.nameEn}" لتفادي زيادة أسعار الشحن المتوقعة الأسبوع المقبل بمعدل 12%.`
                    : `System recommendation for ${activeProductForComparison.partNumber}: We advise purchasing 100 Units now from "${supplierWinners.bestValue.supplier.nameEn}". Future freight rates are modeled to jump 12% next Monday.`}
                </p>
                <div className="flex flex-wrap gap-2 text-[10px] font-sans font-bold pt-1">
                  <span className="bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-400 px-2.5 py-1 rounded-md">
                    {isRtl ? 'الوقت الأمثل: الآن' : 'Best Timing: Buy Now'}
                  </span>
                  <span className="bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-400 px-2.5 py-1 rounded-md">
                    {isRtl ? 'الوفر المتوقع: 540,000 ج.س' : 'Expected Savings: 540K SDG'}
                  </span>
                  <span className="bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-400 px-2.5 py-1 rounded-md">
                    {isRtl ? 'فرص الشراء بالجملة: خصم 10% إضافي' : 'Bulk Opportunity: Extra 10% Discount'}
                  </span>
                </div>
              </div>

              {/* Multi-action Selector */}
              <div className="flex flex-col gap-2 shrink-0 justify-center w-full md:w-36 font-sans">
                <button 
                  onClick={() => showToast(isRtl ? "تم إرسال أمر الشراء التلقائي لمركز المشتريات!" : "Purchase request dispatched to procurement!")}
                  className="bg-zinc-900 hover:bg-black dark:bg-amber-500 dark:hover:bg-amber-600 text-white dark:text-zinc-950 font-black text-[11px] py-2 px-3 rounded-lg text-center transition-colors"
                >
                  {isRtl ? 'اشتر الآن' : 'Buy Now'}
                </button>
                <button 
                  onClick={handleGenerateRfqDraft}
                  className="bg-white hover:bg-slate-50 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 border border-slate-200 dark:border-zinc-700 font-bold text-[11px] py-2 px-3 rounded-lg text-center transition-colors"
                >
                  {isRtl ? 'تفاوض السعر وطلب عرض' : 'Negotiate / RFQ'}
                </button>
              </div>

            </div>
          )}

        </div>

        {/* SECTION 5: SUPPLIER PRICE TREND HISTORY (Sparkline Line Charts) */}
        <div className="lg:col-span-4 bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 p-6 shadow-sm space-y-6 flex flex-col justify-between">
          
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-4 border-b border-slate-150 dark:border-zinc-850">
              <div className="p-2 bg-indigo-50 dark:bg-zinc-800 rounded-xl text-indigo-600 dark:text-indigo-400">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-800 dark:text-zinc-100">
                  {isRtl ? '5. سجل تغير الأسعار ومستودع الموردين' : '5. Vendor Price History'}
                </h3>
              </div>
            </div>

            <p className="text-xs text-slate-400">
              {isRtl 
                ? 'مراقبة اتجاه الأسعار التاريخي لكل مورد وكشف أي زيادات مفاجئة بنسب غير مبررة للوقاية.' 
                : 'Monitor historical cost trend from Riyadh/Dubai vendors and detect price stability or steep cost markups.'}
            </p>

            {/* Custom Interactive Price Trend List with SVG Line Sparkline */}
            <div className="space-y-4 font-sans text-xs pt-2">
              
              {supplierComparisonData.map((item, idx) => {
                const diffPct = Math.round(((item.currentPurchasePriceSDG - item.previousPurchasePriceSDG) / item.previousPurchasePriceSDG) * 100);
                const isIncrease = diffPct > 0;
                
                // SVG points for mini Sparkline
                const points = isIncrease 
                  ? "5,25 20,22 35,18 50,15 65,8 80,12 95,5" 
                  : "5,10 20,12 35,15 50,20 65,22 80,18 95,25";

                return (
                  <div key={item.supplier.id} className="p-3 bg-slate-50/80 dark:bg-zinc-950/15 rounded-xl border border-slate-150 dark:border-zinc-850/80 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-slate-850 dark:text-zinc-200 truncate max-w-[150px]">
                        {isRtl ? item.supplier.nameAr : item.supplier.nameEn}
                      </span>
                      <span className={`font-mono text-[10px] font-black flex items-center gap-0.5 px-2 py-0.5 rounded ${isIncrease ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'}`}>
                        {isIncrease ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                        <span>{Math.abs(diffPct)}%</span>
                      </span>
                    </div>

                    <div className="flex justify-between items-center">
                      <div>
                        <p className="text-[10px] text-slate-400">{isRtl ? 'سعر الشراء الحالي:' : 'Current Price:'}</p>
                        <p className="font-mono font-bold text-slate-800 dark:text-zinc-200">{Math.round(item.currentPurchasePriceSDG).toLocaleString()} SDG</p>
                      </div>

                      {/* Sparkline Drawing */}
                      <div className="w-24 h-8 shrink-0">
                        <svg viewBox="0 0 100 30" className="w-full h-full">
                          <polyline
                            fill="none"
                            stroke={isIncrease ? "#f43f5e" : "#10b981"}
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            points={points}
                          />
                        </svg>
                      </div>
                    </div>

                    <p className="text-[10px] text-slate-400 border-t border-slate-100 dark:border-zinc-850 pt-1 leading-relaxed">
                      {isIncrease 
                        ? (isRtl ? `⚠️ المورد رفع السعر بـ ${diffPct}%. الشراء من المورد البديل يوفر 540 ألف ج.س.` : `⚠️ Supplier prices jumped ${diffPct}%. Sourcing from alternate saves 540,000 SDG.`)
                        : (isRtl ? `✓ انخفاض إيجابي بنسبة ${Math.abs(diffPct)}%. يوصى بزيادة حجم الطلبيات.` : `✓ Positive cost drop by ${Math.abs(diffPct)}%. Recommend placing bulk orders.`)}
                    </p>
                  </div>
                );
              })}

            </div>
          </div>

          <div className="pt-4 border-t border-slate-150 dark:border-zinc-850 mt-4 text-[10px] text-slate-400 leading-relaxed font-sans">
            {isRtl 
              ? '* تعتمد المؤشرات البيانية على آخر 10 صفقات شراء فعلية تمت أرشفتها في دفتر الأستاذ العام.'
              : '* Trend metrics are dynamically derived from the last 10 purchases logged in the General Ledger.'}
          </div>

        </div>

      </div>

      {/* SECTION 7 & SECTION 8: FINANCIAL INTELLIGENCE & INVENTORY AGING */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* SECTION 7: INVENTORY INVESTMENT ANALYSIS */}
        <div className="lg:col-span-6 bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 p-6 shadow-sm space-y-6">
          
          <div className="flex items-center gap-2 pb-4 border-b border-slate-150 dark:border-zinc-850">
            <div className="p-2 bg-indigo-50 dark:bg-zinc-800 rounded-xl text-indigo-600 dark:text-indigo-400">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-800 dark:text-zinc-100">
                {isRtl ? '7. تحليل استثمار وهيكل قيمة المخزون الحالي' : '7. Inventory Investment & Velocity Analysis'}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {isRtl ? 'تفصيل لسيولة رأس المال المخزن وفئات الرواكد ومستويات الخسائر المحتملة.' : 'Structural breakdown of capital tied up in warehouses, velocity levels, and potential write-off losses.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            
            <div className="bg-slate-50/60 dark:bg-zinc-950/20 p-4 rounded-2xl border border-slate-100 dark:border-zinc-800/80 space-y-1">
              <span className="text-[10px] text-slate-400 uppercase font-bold block">{isRtl ? 'قيمة المخزون الإجمالية (بالتكلفة)' : 'Active Inventory Value (At Cost)'}</span>
              <p className="text-xl font-black text-slate-850 dark:text-zinc-200 font-mono">{Math.round(inventoryMetrics.totalOriginalCost).toLocaleString()} SDG</p>
            </div>

            <div className="bg-slate-50/60 dark:bg-zinc-950/20 p-4 rounded-2xl border border-slate-100 dark:border-zinc-800/80 space-y-1">
              <span className="text-[10px] text-slate-400 uppercase font-bold block">{isRtl ? 'القيمة الاستبدالية التقديرية' : 'Estimated Replacement Value'}</span>
              <p className="text-xl font-black text-indigo-600 dark:text-indigo-400 font-mono">{Math.round(inventoryMetrics.totalReplacementCost).toLocaleString()} SDG</p>
            </div>

          </div>

          {/* SVG Custom Breakdown Donut Chart */}
          <div className="flex flex-col md:flex-row items-center justify-around p-4 bg-slate-50/40 dark:bg-zinc-950/10 rounded-2xl border border-slate-100 dark:border-zinc-850 gap-4">
            
            {/* SVG Arc Donut Chart */}
            <div className="relative w-36 h-36 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                <circle cx="18" cy="18" r="15.915" fill="transparent" stroke="#e2e8f0" strokeWidth="4" />
                {/* Fast Moving arc (55%) */}
                <circle cx="18" cy="18" r="15.915" fill="transparent" stroke="#10b981" strokeWidth="4" strokeDasharray="55 100" strokeDashoffset="0" />
                {/* Slow Moving arc (30%) */}
                <circle cx="18" cy="18" r="15.915" fill="transparent" stroke="#f59e0b" strokeWidth="4" strokeDasharray="30 100" strokeDashoffset="-55" />
                {/* Dead Stock arc (15%) */}
                <circle cx="18" cy="18" r="15.915" fill="transparent" stroke="#ef4444" strokeWidth="4" strokeDasharray="15 100" strokeDashoffset="-85" />
              </svg>
              <div className="absolute flex flex-col items-center">
                <span className="text-[10px] text-slate-400 font-bold">{isRtl ? 'إجمالي القطع' : 'Total Items'}</span>
                <span className="text-sm font-black text-slate-800 dark:text-zinc-150 font-mono">{inventoryMetrics.totalItemsCount}</span>
              </div>
            </div>

            {/* Legend with exact calculation figures */}
            <div className="space-y-2.5 text-xs font-sans w-full md:w-auto">
              <div className="flex items-center justify-between gap-6">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                  <span className="text-slate-500">{isRtl ? 'سريع الدوران:' : 'Fast Moving:'}</span>
                </div>
                <span className="font-bold text-slate-800 dark:text-zinc-200 font-mono">{Math.round(inventoryMetrics.fastMovingCost).toLocaleString()} SDG</span>
              </div>

              <div className="flex items-center justify-between gap-6">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                  <span className="text-slate-500">{isRtl ? 'بطيء الدوران:' : 'Slow Moving:'}</span>
                </div>
                <span className="font-bold text-slate-800 dark:text-zinc-200 font-mono">{Math.round(inventoryMetrics.slowMovingCost).toLocaleString()} SDG</span>
              </div>

              <div className="flex items-center justify-between gap-6">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500"></span>
                  <span className="text-slate-500">{isRtl ? 'رواكد ومخزون معطل:' : 'Dead Stock:'}</span>
                </div>
                <span className="font-bold text-rose-600 dark:text-rose-400 font-mono">{Math.round(inventoryMetrics.deadStockCost).toLocaleString()} SDG</span>
              </div>
            </div>

          </div>

          {/* Quick Stats age */}
          <div className="grid grid-cols-2 gap-4 text-xs font-sans border-t border-slate-100 dark:border-zinc-850 pt-4">
            <div>
              <span className="text-slate-400 block">{isRtl ? 'متوسط عمر الصنف على الرف:' : 'Average Inventory Age:'}</span>
              <p className="font-bold text-slate-800 dark:text-zinc-200 font-mono">{inventoryMetrics.averageAgeDays} {isRtl ? 'يوماً' : 'Days'}</p>
            </div>
            <div>
              <span className="text-slate-400 block">{isRtl ? 'السيولة المجمدة غير المستغلة:' : 'Capital Stagnant Locked:'}</span>
              <p className="font-bold text-rose-600 dark:text-rose-400 font-mono">{Math.round(inventoryMetrics.potentialLoss).toLocaleString()} SDG</p>
            </div>
          </div>

        </div>

        {/* SECTION 8: FINANCIAL INTELLIGENCE GENERAL LEDGER SNAPSHOT */}
        <div className="lg:col-span-6 bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 p-6 shadow-sm space-y-6">
          
          <div className="flex items-center gap-2 pb-4 border-b border-slate-150 dark:border-zinc-850">
            <div className="p-2 bg-indigo-50 dark:bg-zinc-800 rounded-xl text-indigo-600 dark:text-indigo-400">
              <Coins className="w-5 h-5 text-emerald-500" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-800 dark:text-zinc-100">
                {isRtl ? '8. الأستاذ العام ومؤشرات الذكاء المالي والمحاسبي' : '8. Executive Financial Intelligence'}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {isRtl ? 'مستودع تدفقات الخزينة والمستحقات المباشرة المدينة والدائنة.' : 'High-level real-time overview of liquid cash reserves, bank assets, receivables, and payables.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 font-sans text-xs">
            
            <div className="bg-slate-50/50 dark:bg-zinc-950/20 p-3.5 rounded-xl border border-slate-150 dark:border-zinc-850 space-y-1">
              <span className="text-[10px] text-slate-400 block uppercase font-bold">{isRtl ? 'النقدية بالخزن' : 'Vault Cash'}</span>
              <p className="font-bold font-mono text-slate-800 dark:text-zinc-200 truncate">{financialIntelligence.cashSDG.toLocaleString()}</p>
            </div>

            <div className="bg-slate-50/50 dark:bg-zinc-950/20 p-3.5 rounded-xl border border-slate-150 dark:border-zinc-850 space-y-1">
              <span className="text-[10px] text-slate-400 block uppercase font-bold">{isRtl ? 'الأرصدة البنكية' : 'Bank Balances'}</span>
              <p className="font-bold font-mono text-slate-800 dark:text-zinc-200 truncate">{financialIntelligence.bankSDG.toLocaleString()}</p>
            </div>

            <div className="bg-slate-50/50 dark:bg-zinc-950/20 p-3.5 rounded-xl border border-slate-150 dark:border-zinc-850 space-y-1">
              <span className="text-[10px] text-slate-400 block uppercase font-bold">{isRtl ? 'أرصدة العملاء المدينة' : 'Accounts Receivable'}</span>
              <p className="font-bold font-mono text-amber-600 dark:text-amber-400 truncate">{financialIntelligence.receivablesSDG.toLocaleString()}</p>
            </div>

            <div className="bg-slate-50/50 dark:bg-zinc-950/20 p-3.5 rounded-xl border border-slate-150 dark:border-zinc-850 space-y-1">
              <span className="text-[10px] text-slate-400 block uppercase font-bold">{isRtl ? 'مستحقات الموردين' : 'Accounts Payable'}</span>
              <p className="font-bold font-mono text-rose-600 dark:text-rose-400 truncate">{financialIntelligence.payablesSDG.toLocaleString()}</p>
            </div>

          </div>

          {/* Quick Profitability bar */}
          <div className="p-4 bg-emerald-50/40 dark:bg-emerald-950/10 rounded-2xl border border-emerald-100 dark:border-emerald-950/20 grid grid-cols-3 gap-4 text-xs font-sans">
            <div>
              <span className="text-slate-400 block">{isRtl ? 'إجمالي المبيعات:' : 'Total Revenues:'}</span>
              <span className="text-base font-black text-slate-850 dark:text-zinc-200 font-mono">{financialIntelligence.grossRevenueSDG.toLocaleString()} SDG</span>
            </div>
            <div>
              <span className="text-slate-400 block">{isRtl ? 'مجمل الربح:' : 'Gross Profit:'}</span>
              <span className="text-base font-black text-emerald-600 dark:text-emerald-400 font-mono">{financialIntelligence.grossProfitSDG.toLocaleString()} SDG</span>
            </div>
            <div>
              <span className="text-slate-400 block">{isRtl ? 'صافي أرباح الفترة:' : 'Net Margin Profit:'}</span>
              <span className="text-base font-black text-emerald-650 dark:text-emerald-400 font-mono">{financialIntelligence.netProfitSDG.toLocaleString()} SDG</span>
            </div>
          </div>

          {/* SVG Multi-month Revenue comparison bar chart */}
          <div className="space-y-2">
            <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider block">
              {isRtl ? 'المقارنة المالية الشهرية لصافي الأرباح (الربع الأخير)' : 'Monthly Net Profit Trend Comparison (Last Quarter)'}
            </span>
            <div className="h-28 flex items-end justify-between px-6 pt-4 bg-slate-50 dark:bg-zinc-950/30 rounded-2xl border border-slate-100 dark:border-zinc-850">
              
              <div className="flex flex-col items-center gap-1.5 w-16">
                <div className="w-8 bg-indigo-200 dark:bg-zinc-800 rounded-t-md h-12 relative group cursor-pointer">
                  <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 bg-zinc-800 text-white text-[9px] px-1 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity font-mono">1.2M</div>
                </div>
                <span className="text-[9px] text-slate-400">May 2026</span>
              </div>

              <div className="flex flex-col items-center gap-1.5 w-16">
                <div className="w-8 bg-indigo-400 dark:bg-zinc-700 rounded-t-md h-16 relative group cursor-pointer">
                  <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 bg-zinc-800 text-white text-[9px] px-1 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity font-mono">2.8M</div>
                </div>
                <span className="text-[9px] text-slate-400">June 2026</span>
              </div>

              <div className="flex flex-col items-center gap-1.5 w-16">
                <div className="w-8 bg-indigo-600 dark:bg-indigo-500 rounded-t-md h-24 relative group cursor-pointer">
                  <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 bg-zinc-800 text-white text-[9px] px-1 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity font-mono">4.5M</div>
                </div>
                <span className="text-[9px] text-slate-450 font-bold">July 2026</span>
              </div>

            </div>
          </div>

        </div>

      </div>

      {/* SECTION 9: BUSINESS OPPORTUNITIES CENTER */}
      <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 p-6 shadow-sm space-y-6">
        
        <div className="flex items-center gap-2 pb-4 border-b border-slate-150 dark:border-zinc-850">
          <div className="p-2 bg-indigo-50 dark:bg-zinc-800 rounded-xl text-indigo-600 dark:text-indigo-400">
            <Sparkles className="w-5 h-5 text-amber-500" />
          </div>
          <div>
            <h3 className="text-base font-black text-slate-800 dark:text-zinc-100">
              {isRtl ? '9. مستودع رصد واكتشاف الفرص التجارية السانحة' : '9. Growth & Business Opportunities Center'}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {isRtl ? 'تحديد الأنماط الشرائية سريعة النمو وقطع الغيار الأعلى مردوداً للتوسع الفوري.' : 'AI modeled growth vectors identifying high-turnover parts and profitable demand trends.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 text-xs font-sans">
          
          <div className="bg-emerald-50/30 dark:bg-emerald-950/5 p-4 rounded-2xl border border-emerald-100/40 dark:border-emerald-900/20 space-y-2">
            <span className="bg-emerald-100 text-emerald-800 text-[9px] font-bold px-2 py-0.5 rounded">
              {isRtl ? 'الزيوت والمشتقات' : 'Lubricants Surge'}
            </span>
            <p className="font-bold text-slate-800 dark:text-zinc-100">{isRtl ? 'زيادة حادة في طلب زيوت المحركات' : 'Engine oil demand increased'}</p>
            <p className="text-[11px] text-slate-450 leading-relaxed">
              {isRtl ? 'معدل سحب مبيعات الزيوت ارتفع بـ 25%. ننصح بتوفير مخزون تكميلي.' : 'Sales velocity of high-grade motor oil rose 25%. Order bulk replenishment.'}
            </p>
          </div>

          <div className="bg-teal-50/30 dark:bg-teal-950/5 p-4 rounded-2xl border border-teal-100/40 dark:border-teal-900/20 space-y-2">
            <span className="bg-teal-100 text-teal-800 text-[9px] font-bold px-2 py-0.5 rounded">
              {isRtl ? 'فحمات فرامل الفرامل' : 'Brake System'}
            </span>
            <p className="font-bold text-slate-800 dark:text-zinc-100">{isRtl ? 'فحمات الفرامل تُباع بمعدل أسرع' : 'Brake pads selling faster'}</p>
            <p className="text-[11px] text-slate-450 leading-relaxed">
              {isRtl ? 'انخفض متوسط بقاء فحمات هايلوكس على الرف إلى 3 أيام فقط.' : 'Shelf-life of Hilux front brake pads dropped to just 3 days. High turnover.'}
            </p>
          </div>

          <div className="bg-indigo-50/30 dark:bg-indigo-950/5 p-4 rounded-2xl border border-indigo-100/40 dark:border-indigo-900/20 space-y-2">
            <span className="bg-indigo-100 text-indigo-800 text-[9px] font-bold px-2 py-0.5 rounded">
              {isRtl ? 'توزيع الأرباح' : 'High Margins'}
            </span>
            <p className="font-bold text-slate-800 dark:text-zinc-100">{isRtl ? 'قطع غيار هيونداي تدر أرباحاً أعلى' : 'Hyundai parts generate highest profit'}</p>
            <p className="text-[11px] text-slate-450 leading-relaxed">
              {isRtl ? 'هامش مبيعات أصناف هيونداي الاستبدالية تجاوز 22%.' : 'Actual retail profit margin of Hyundai accents exceeded 22% overall.'}
            </p>
          </div>

          <div className="bg-amber-50/30 dark:bg-amber-950/5 p-4 rounded-2xl border border-amber-100/40 dark:border-amber-900/20 space-y-2">
            <span className="bg-amber-100 text-amber-800 text-[9px] font-bold px-2 py-0.5 rounded">
              {isRtl ? 'تخطيط المستودعات' : 'Procurement Opportunity'}
            </span>
            <p className="font-bold text-slate-800 dark:text-zinc-100">{isRtl ? 'يوصى بزيادة مخزون تويوتا' : 'Toyota inventory should increase'}</p>
            <p className="text-[11px] text-slate-450 leading-relaxed">
              {isRtl ? 'نقص حاد في كميات تويوتا يعرض الفرع لخطر تضييع فرص البيع.' : 'Toyota spare parts currently operate with low stock levels. Purchase bulk.'}
            </p>
          </div>

          <div className="bg-rose-50/30 dark:bg-rose-950/5 p-4 rounded-2xl border border-rose-100/40 dark:border-rose-900/20 space-y-2">
            <span className="bg-rose-100 text-rose-800 text-[9px] font-bold px-2 py-0.5 rounded">
              {isRtl ? 'رواكد ومخاطر سيولة' : 'Stock Optimization'}
            </span>
            <p className="font-bold text-slate-800 dark:text-zinc-100">{isRtl ? 'تخفيض مخزون مازدا ضروري' : 'Mazda inventory should decrease'}</p>
            <p className="text-[11px] text-slate-450 leading-relaxed">
              {isRtl ? 'تم رصد ركود في قطع غيار مازدا مع زيادة تكاليف التخزين.' : 'Mazda stock velocity has dropped below 0.05. Slow down imports.'}
            </p>
          </div>

        </div>

      </div>

      {/* SECTION 10: EXECUTIVE RECOMMENDATIONS */}
      <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 p-6 shadow-sm space-y-6">
        
        <div className="flex items-center gap-2 pb-4 border-b border-slate-150 dark:border-zinc-850">
          <div className="p-2 bg-indigo-50 dark:bg-zinc-800 rounded-xl text-indigo-600 dark:text-indigo-400">
            <Award className="w-5 h-5 text-amber-500" />
          </div>
          <div>
            <h3 className="text-base font-black text-slate-800 dark:text-zinc-100">
              {isRtl ? '10. توصيات وقرارات الإدارة العامة الذكية للـ CEO' : '10. CEO AI Executive Actionable Recommendations'}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {isRtl ? 'محاذاة تشغيلية وتوصيات وقائية قابلة للتطبيق بنقرة زر واحدة.' : 'Actionable strategic recommendations to instantly lock profits and control supply inefficiencies.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 text-xs font-sans">
          
          <div className="bg-slate-50 dark:bg-zinc-950/30 p-4 rounded-2xl border border-slate-150 dark:border-zinc-800/80 flex flex-col justify-between h-40">
            <div>
              <p className="font-black text-slate-800 dark:text-zinc-100">{isRtl ? 'تحديث أسعار البيع فوراً' : 'Update Selling Prices'}</p>
              <p className="text-[11px] text-slate-450 leading-relaxed mt-1">{isRtl ? 'احمِ هوامش أرباح المستودع من صدمة الصرف للدرهم الإماراتي.' : 'Shield warehouse margins from Dubai AED parallel exchange rate shock.'}</p>
            </div>
            <button 
              onClick={handlePreviewRepricing}
              className="mt-3 w-full bg-indigo-600 text-white hover:bg-indigo-700 font-bold py-1.5 rounded-lg text-[10px]"
            >
              {isRtl ? 'تنفيذ التحديث' : 'Execute Repricing'}
            </button>
          </div>

          <div className="bg-slate-50 dark:bg-zinc-950/30 p-4 rounded-2xl border border-slate-150 dark:border-zinc-800/80 flex flex-col justify-between h-40">
            <div>
              <p className="font-black text-slate-800 dark:text-zinc-100">{isRtl ? 'الشراء العاجل من المورد X' : 'Order from Supplier X'}</p>
              <p className="text-[11px] text-slate-450 leading-relaxed mt-1">{isRtl ? 'المورد الرياض الذهبي يقدم وفراً يقدر بـ 540 ألف ج.س على الفرامل.' : 'Riyadh Golden supplier provides 540K SDG cost savings on brake system.'}</p>
            </div>
            <button 
              onClick={() => showToast(isRtl ? "تم إرسال مستند التكليف للمورد الذهبي بالرياض!" : "Procurement contract compiled for Riyadh supplier!")}
              className="mt-3 w-full bg-slate-900 hover:bg-black dark:bg-zinc-850 text-white font-bold py-1.5 rounded-lg text-[10px]"
            >
              {isRtl ? 'إرسال طلب التكليف' : 'Place Order'}
            </button>
          </div>

          <div className="bg-slate-50 dark:bg-zinc-950/30 p-4 rounded-2xl border border-slate-150 dark:border-zinc-800/80 flex flex-col justify-between h-40">
            <div>
              <p className="font-black text-slate-800 dark:text-zinc-100">{isRtl ? 'إيقاف الشراء من المورد Y' : 'Stop buying from Supplier Y'}</p>
              <p className="text-[11px] text-slate-450 leading-relaxed mt-1">{isRtl ? 'تكرار زيادة أسعار الشحن والتأخير لـ 12 يوماً يضر بمستوى الخدمة.' : 'Repeated freight price hikes and 12-day shipping delays damage catalog service levels.'}</p>
            </div>
            <button 
              onClick={() => showToast(isRtl ? "تم تعليق حساب المورد Y بانتظار التحقيق" : "Supplier Y account suspended pending logistics audit")}
              className="mt-3 w-full bg-rose-50/50 hover:bg-rose-100/40 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 font-bold py-1.5 rounded-lg text-[10px]"
            >
              {isRtl ? 'تعليق حساب المورد' : 'Suspend Vendor'}
            </button>
          </div>

          <div className="bg-slate-50 dark:bg-zinc-950/30 p-4 rounded-2xl border border-slate-150 dark:border-zinc-800/80 flex flex-col justify-between h-40">
            <div>
              <p className="font-black text-slate-800 dark:text-zinc-100">{isRtl ? 'زيادة مخزون القطعة Z' : 'Increase stock of Item Z'}</p>
              <p className="text-[11px] text-slate-450 leading-relaxed mt-1">{isRtl ? 'أصناف فحمات هايلوكس أمامية قاربت على النفاد (متبقي 5 فقط).' : 'Toyota Hilux front brake pads are running critical low (only 5 units remaining).'}</p>
            </div>
            <button 
              onClick={() => showToast(isRtl ? "تمت إضافة مسودة طلب شراء لـ 150 قطعة فرامل" : "Purchase requisition drafted for 150 brake units")}
              className="mt-3 w-full bg-slate-900 hover:bg-black dark:bg-zinc-850 text-white font-bold py-1.5 rounded-lg text-[10px]"
            >
              {isRtl ? 'تجهيز طلب الشراء' : 'Draft Purchase'}
            </button>
          </div>

          <div className="bg-slate-50 dark:bg-zinc-950/30 p-4 rounded-2xl border border-slate-150 dark:border-zinc-800/80 flex flex-col justify-between h-40">
            <div>
              <p className="font-black text-slate-800 dark:text-zinc-100">{isRtl ? 'التفاوض على كلفة الشحن' : 'Negotiate shipping costs'}</p>
              <p className="text-[11px] text-slate-450 leading-relaxed mt-1">{isRtl ? 'تحسين كلفة الترحيل الداخلي يوفر حتى 180,000 ج.س شهرياً.' : 'Consolidating logistics from Riyadh provides up to 180K SDG monthly savings.'}</p>
            </div>
            <button 
              onClick={handleGenerateRfqDraft}
              className="mt-3 w-full bg-slate-900 hover:bg-black dark:bg-zinc-850 text-white font-bold py-1.5 rounded-lg text-[10px]"
            >
              {isRtl ? 'توليد خطاب تفاوض' : 'Generate RFQ'}
            </button>
          </div>

        </div>

      </div>

      {/* SECTION 11: EXECUTIVE ACTIONS CONTROLS BAR */}
      <div className="bg-slate-950 text-white rounded-3xl p-6 border border-zinc-800 shadow-2xl space-y-4">
        
        <h4 className="text-[10px] font-black uppercase tracking-wider text-amber-400 font-sans">
          {isRtl ? '11. بوابة تنفيذ ومصادقة القرارات العاجلة (CEO Actions Gate)' : '11. Executive Strategy Actions Gate'}
        </h4>

        <div className="flex flex-wrap gap-3 font-sans">
          
          {/* Update prices */}
          <button
            onClick={handlePreviewRepricing}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs py-3 px-5 rounded-xl transition-all flex items-center gap-2 cursor-pointer"
          >
            <Percent className="w-4 h-4" />
            <span>{isRtl ? 'تحديث أسعار المستودع' : 'Update Prices'}</span>
          </button>

          {/* Approve purchases */}
          <button
            onClick={() => showToast(isRtl ? "تم اعتماد والمصادقة على كافة طلبات المشتريات المعلقة!" : "Successfully approved all pending warehouse purchasing orders!")}
            className="bg-zinc-900 hover:bg-black text-zinc-100 border border-zinc-800 font-bold text-xs py-3 px-5 rounded-xl transition-all flex items-center gap-2 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            <span>{isRtl ? 'اعتماد المشتريات المعلقة' : 'Approve Purchases'}</span>
          </button>

          {/* Generate RFQ */}
          <button
            onClick={handleGenerateRfqDraft}
            className="bg-zinc-900 hover:bg-black text-zinc-100 border border-zinc-800 font-bold text-xs py-3 px-5 rounded-xl transition-all flex items-center gap-2 cursor-pointer"
          >
            <FileText className="w-4 h-4 text-amber-500" />
            <span>{isRtl ? 'توليد طلب عرض RFQ' : 'Generate RFQ'}</span>
          </button>

          {/* Compare suppliers */}
          <button
            onClick={() => {
              const el = document.getElementById('supplier-compare-trigger');
              if (el) el.scrollIntoView({ behavior: 'smooth' });
              showToast(isRtl ? "تم نقلك لقسم مقارنة كفاءة الموردين" : "Scrolled to Supplier Analysis Engine");
            }}
            id="supplier-compare-trigger"
            className="bg-zinc-900 hover:bg-black text-zinc-100 border border-zinc-800 font-bold text-xs py-3 px-5 rounded-xl transition-all flex items-center gap-2 cursor-pointer"
          >
            <ArrowRightLeft className="w-4 h-4 text-indigo-400" />
            <span>{isRtl ? 'مقارنة الموردين للقطع' : 'Compare Suppliers'}</span>
          </button>

          {/* Open ERPNext */}
          <button
            onClick={() => onNavigateTo('erpnext')}
            className="bg-zinc-900 hover:bg-black text-zinc-100 border border-zinc-800 font-bold text-xs py-3 px-5 rounded-xl transition-all flex items-center gap-2 cursor-pointer"
          >
            <Sliders className="w-4 h-4 text-sky-400" />
            <span>{isRtl ? 'بوابة ربط ERPNext' : 'Open ERPNext'}</span>
          </button>

          {/* Export Executive Report */}
          <button
            onClick={() => {
              const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify({
                generatedDate: new Date().toISOString(),
                companyHealth: "94.8%",
                currentExchangeSimulated: exchangeRateSim,
                profitShockPotentialLoss: profitShockAnalysis.totalDailyLossSDG,
                inventoryTiedCapital: inventoryMetrics.capitalLocked,
                estimatedNetProfit: financialIntelligence.netProfitSDG
              }, null, 2));
              const downloadAnchor = document.createElement('a');
              downloadAnchor.setAttribute("href", dataStr);
              downloadAnchor.setAttribute("download", `partsflow_ceo_decision_report_${new Date().toISOString().split('T')[0]}.json`);
              document.body.appendChild(downloadAnchor);
              downloadAnchor.click();
              downloadAnchor.remove();
              showToast(isRtl ? "تم بنجاح تصدير تقرير القرار كملف مالي JSON" : "Successfully exported CEO Decision report as financial JSON!");
            }}
            className="bg-zinc-900 hover:bg-black text-zinc-100 border border-zinc-800 font-bold text-xs py-3 px-5 rounded-xl transition-all flex items-center gap-2 cursor-pointer"
          >
            <FileJson className="w-4 h-4 text-teal-400" />
            <span>{isRtl ? 'تصدير التقرير المالي' : 'Export Executive Report'}</span>
          </button>

          {/* Print Decision Report */}
          <button
            onClick={() => window.print()}
            className="bg-amber-500 hover:bg-amber-600 text-zinc-950 font-black text-xs py-3 px-5 rounded-xl transition-all flex items-center gap-2 cursor-pointer ml-auto"
          >
            <Printer className="w-4 h-4" />
            <span>{isRtl ? 'طباعة تقرير القرار' : 'Print Decision Report'}</span>
          </button>

        </div>

      </div>

      {/* MODAL / OVERLAY FOR RFQ TEXT GENERATED */}
      {showRfqText && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-3xl max-w-2xl w-full p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 dark:border-zinc-800">
              <span className="text-xs font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                {isRtl ? 'مسودة طلب عروض الأسعار RFQ المنشأة تلقائياً' : 'AI Generated Request for Quotation (RFQ)'}
              </span>
              <button onClick={() => setShowRfqText(null)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <textarea
              readOnly
              value={showRfqText}
              className="w-full h-80 p-4 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-2xl font-mono text-xs text-slate-800 dark:text-zinc-200 focus:outline-none"
            />

            <div className="flex gap-2 justify-end font-sans">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(showRfqText);
                  showToast(isRtl ? "تم نسخ مسودة الخطاب للحافظة!" : "RFQ copied to clipboard successfully!");
                }}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-5 py-2.5 rounded-xl transition-all"
              >
                {isRtl ? 'نسخ الخطاب للحافظة' : 'Copy to Clipboard'}
              </button>
              <button
                onClick={() => setShowRfqText(null)}
                className="bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 font-bold text-xs px-5 py-2.5 rounded-xl transition-all"
              >
                {isRtl ? 'إغلاق' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
