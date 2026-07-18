/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Product, SaleOrder, ExchangeRates, Supplier, Customer } from '../types';
import { 
  TrendingUp, 
  Layers, 
  Coins, 
  Activity, 
  AlertTriangle, 
  CheckCircle, 
  Users, 
  Briefcase, 
  Car, 
  Search, 
  SlidersHorizontal,
  TrendingDown,
  DollarSign,
  Award,
  Sparkles,
  Percent,
  Calendar,
  Layers3,
  Luggage,
  FolderLock,
  Lightbulb,
  ArrowUpRight,
  Info,
  ChevronRight,
  ChevronLeft,
  Building2,
  HelpCircle,
  Compass,
  ShieldAlert,
  ListFilter,
  Package,
  Clock
} from 'lucide-react';

interface DashboardProps {
  products: Product[];
  sales: SaleOrder[];
  exchangeRates: ExchangeRates;
  suppliers: Supplier[];
  customers: Customer[];
  vehicles: { id: string; makeAr: string; makeEn: string; modelAr: string; modelEn: string }[];
  categories: { id: string; nameAr: string; nameEn: string }[];
  isRtl: boolean;
  workspace?: 'classic' | 'executive' | 'analytics';
}

export default function Dashboard({
  products,
  sales,
  exchangeRates,
  suppliers,
  customers,
  vehicles,
  categories,
  isRtl,
  workspace = 'executive',
}: DashboardProps) {
  // Slicer States
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('all');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');

  // Interactive scenario state for Analytics Mode
  const [forecastScenario, setForecastScenario] = useState<'optimistic' | 'baseline' | 'conservative'>('baseline');
  const [selectedVelocityTab, setSelectedVelocityTab] = useState<string>('all');

  // Helpers
  const formatMoney = (amount: number) => {
    return Math.round(amount).toLocaleString('en-US');
  };

  // Filter products based on slicers
  const filteredProducts = products.filter(p => {
    if (selectedVehicleId !== 'all' && p.vehicleId !== selectedVehicleId) return false;
    if (selectedCategoryId !== 'all' && p.categoryId !== selectedCategoryId) return false;
    return true;
  });

  // Basic math variables
  const totalSalesToday = sales.reduce((acc, curr) => acc + curr.totalAmountSDG, 0);
  const totalProfitToday = sales.reduce((acc, curr) => acc + curr.totalProfitSDG, 0);

  // Simulated scaling for monthly totals
  const totalSalesMonth = totalSalesToday * 1.45; 
  const totalProfitMonth = totalProfitToday * 1.45;

  const totalInventoryCostSDG = filteredProducts.reduce((acc, curr) => acc + (curr.landedCostSDG * curr.currentStock), 0);
  const totalInventoryRetailValueSDG = filteredProducts.reduce((acc, curr) => acc + (curr.sellingPriceRetailSDG * curr.currentStock), 0);
  const expectedProfitSDG = totalInventoryRetailValueSDG - totalInventoryCostSDG;

  const totalPurchasesCostSDG = filteredProducts.reduce((acc, curr) => {
    const historyQty = curr.purchaseHistory?.reduce((sum, h) => sum + h.quantity, 0) || 0;
    const currentQty = curr.currentStock;
    const multiplier = historyQty > 0 ? historyQty : currentQty + 5;
    return acc + (curr.landedCostSDG * multiplier);
  }, 0);

  // Top rankings
  const sortedCustomers = [...customers].map(cust => {
    const totalSpent = sales.filter(s => s.customerId === cust.id).reduce((acc, s) => acc + s.totalAmountSDG, 0);
    return { ...cust, totalSpent };
  }).sort((a, b) => b.totalSpent - a.totalSpent);

  const sortedSuppliers = [...suppliers].sort((a, b) => b.rating - a.rating);

  const sortedProfitableItems = [...filteredProducts].sort((a, b) => {
    const profitA = a.sellingPriceRetailSDG - a.landedCostSDG;
    const profitB = b.sellingPriceRetailSDG - b.landedCostSDG;
    return profitB - profitA;
  });

  const deadStockItems = filteredProducts.filter(p => p.velocity === 'Dead');
  const deadStockCapitalSDG = deadStockItems.reduce((acc, curr) => acc + (curr.landedCostSDG * curr.currentStock), 0);

  // Currency holdings
  const usdExposureRaw = filteredProducts.filter(p => p.purchaseCurrency === 'USD').reduce((acc, p) => acc + (p.purchasePriceOriginal * p.currentStock), 0);
  const sarExposureRaw = filteredProducts.filter(p => p.purchaseCurrency === 'SAR').reduce((acc, p) => acc + (p.purchasePriceOriginal * p.currentStock), 0);
  const aedExposureRaw = filteredProducts.filter(p => p.purchaseCurrency === 'AED').reduce((acc, p) => acc + (p.purchasePriceOriginal * p.currentStock), 0);

  const usdExposureSDG = usdExposureRaw * exchangeRates.USD_to_SDG;
  const sarExposureSDG = sarExposureRaw * exchangeRates.SAR_to_SDG;
  const aedExposureSDG = aedExposureRaw * exchangeRates.AED_to_SDG;
  const totalForeignExposureSDG = usdExposureSDG + sarExposureSDG + aedExposureSDG;

  const lowStockProducts = filteredProducts.filter(p => p.currentStock <= p.minStockLevel);

  // ==========================================
  // VIEW RENDERER 1: CLASSIC WORKSPACE (Daily operational density)
  // ==========================================
  const renderClassicWorkspace = () => {
    return (
      <div className="space-y-4 animate-fadeIn">
        {/* Compact Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg p-3 space-y-1">
            <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-bold uppercase tracking-wider block">
              {isRtl ? 'المبيعات الكلية اليوم' : "Today's Total Sales"}
            </span>
            <div className="flex items-baseline gap-1 font-mono">
              <span className="text-lg font-black text-slate-800 dark:text-zinc-100">{formatMoney(totalSalesToday)}</span>
              <span className="text-[9px] text-slate-500">SDG</span>
            </div>
            <span className="text-[9px] text-emerald-600 font-bold block">
              {isRtl ? 'مستقرة' : 'Stable'}
            </span>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg p-3 space-y-1">
            <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-bold uppercase tracking-wider block">
              {isRtl ? 'تكلفة الأصول بالمستودع' : "Landed Asset Value"}
            </span>
            <div className="flex items-baseline gap-1 font-mono">
              <span className="text-lg font-black text-slate-800 dark:text-zinc-100">{formatMoney(totalInventoryCostSDG)}</span>
              <span className="text-[9px] text-slate-500">SDG</span>
            </div>
            <span className="text-[9px] text-indigo-500 font-mono block">
              {filteredProducts.length} {isRtl ? 'أصناف قطع غيار' : 'Active SKUs'}
            </span>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg p-3 space-y-1">
            <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-bold uppercase tracking-wider block">
              {isRtl ? 'صافي هامش الأرباح' : "Expected Net Margin"}
            </span>
            <div className="flex items-baseline gap-1 font-mono">
              <span className="text-lg font-black text-emerald-600">{formatMoney(expectedProfitSDG)}</span>
              <span className="text-[9px] text-emerald-600">SDG</span>
            </div>
            <span className="text-[9px] text-emerald-600 font-bold block">
              ~ {totalInventoryCostSDG > 0 ? ((expectedProfitSDG / totalInventoryCostSDG) * 100).toFixed(0) : 0}% markup
            </span>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg p-3 space-y-1">
            <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-bold uppercase tracking-wider block">
              {isRtl ? 'العملات الأجنبية (موازي)' : "Foreign exposure"}
            </span>
            <div className="flex items-baseline gap-1 font-mono">
              <span className="text-lg font-black text-indigo-600">{formatMoney(totalForeignExposureSDG)}</span>
              <span className="text-[9px] text-indigo-600">SDG</span>
            </div>
            <span className="text-[9px] text-slate-400 block font-sans">
              USD: ${usdExposureRaw.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Operational Split Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Low Stock Operational Table (Power User view) */}
          <div className="lg:col-span-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg shadow-sm overflow-hidden flex flex-col">
            <div className="bg-slate-50 dark:bg-zinc-850 p-2.5 border-b border-slate-200 dark:border-zinc-800 flex justify-between items-center">
              <h5 className="text-xs font-black text-slate-800 dark:text-zinc-100 uppercase tracking-wide flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-rose-500" />
                <span>{isRtl ? 'نواقص المخزون الحرجة (إعادة الطلب الفورية)' : 'Critical Low Stock - Immediate Reorder'}</span>
              </h5>
              <span className="bg-rose-100 text-rose-800 dark:bg-rose-950/40 dark:text-rose-400 text-[9px] font-bold px-2 py-0.5 rounded">
                {lowStockProducts.length} {isRtl ? 'تحذير' : 'Alerts'}
              </span>
            </div>
            
            <div className="overflow-x-auto flex-1">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50/50 dark:bg-zinc-850/20 border-b border-slate-200 dark:border-zinc-800 text-[10px] text-slate-400 font-bold uppercase">
                    <th className="p-2 text-center">{isRtl ? 'رقم القطعة' : 'Part Code'}</th>
                    <th className="p-2">{isRtl ? 'اسم القطعة والبراند' : 'Part Name & Brand'}</th>
                    <th className="p-2 text-center">{isRtl ? 'المخزون الحالي' : 'On Hand'}</th>
                    <th className="p-2 text-center">{isRtl ? 'الحد الأدنى' : 'Min Lvl'}</th>
                    <th className="p-2 text-right">{isRtl ? 'سعر البيع' : 'Retail Retail'}</th>
                    <th className="p-2 text-center">{isRtl ? 'الإجراء' : 'Reorder'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800 font-mono">
                  {lowStockProducts.slice(0, 8).map(p => (
                    <tr key={p.id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/20">
                      <td className="p-2 text-center font-bold text-slate-800 dark:text-zinc-200">{p.partNumber}</td>
                      <td className="p-2 font-sans truncate max-w-[140px] text-slate-700 dark:text-zinc-300">
                        {isRtl ? p.nameAr : p.nameEn} • <span className="text-[10px] text-slate-450 uppercase">{p.manufacturerEn}</span>
                      </td>
                      <td className="p-2 text-center text-rose-600 font-bold bg-rose-50/30 dark:bg-rose-950/10">{p.currentStock}</td>
                      <td className="p-2 text-center text-slate-400">{p.minStockLevel}</td>
                      <td className="p-2 text-right font-bold text-slate-800 dark:text-zinc-150">{formatMoney(p.sellingPriceRetailSDG)} SDG</td>
                      <td className="p-2 text-center font-sans">
                        <button className="bg-indigo-600 text-white font-bold text-[9px] px-2 py-1 rounded hover:bg-indigo-700 transition-colors">
                          {isRtl ? 'طلب' : 'Order'}
                        </button>
                      </td>
                    </tr>
                  ))}
                  {lowStockProducts.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-6 text-center text-slate-400 font-sans">
                        {isRtl ? 'لا توجد نواقص مخزن حالية' : 'All warehouse stock levels are normal.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Quick Operations panel */}
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg p-3 space-y-3 shadow-sm">
            <h5 className="text-xs font-black text-slate-800 dark:text-zinc-100 uppercase tracking-wide flex items-center gap-1.5 border-b border-slate-100 dark:border-zinc-800 pb-2">
              <SlidersHorizontal className="w-4 h-4 text-indigo-600" />
              <span>{isRtl ? 'الأفعال والمسارات السريعة' : 'Rapid Actions Panel'}</span>
            </h5>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 bg-slate-50 dark:bg-zinc-850/60 rounded border border-slate-200 dark:border-zinc-800 space-y-1">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">{isRtl ? 'مخزن قطع الغيار:' : 'SKUs Registry:'}</span>
                <span className="font-bold font-mono text-slate-700 dark:text-zinc-200">{products.length}</span>
              </div>
              <div className="p-2.5 bg-slate-50 dark:bg-zinc-850/60 rounded border border-slate-200 dark:border-zinc-800 space-y-1">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">{isRtl ? 'إجمالي المبيعات:' : 'Sales Volume:'}</span>
                <span className="font-bold font-mono text-slate-700 dark:text-zinc-200">{sales.length}</span>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">{isRtl ? 'البحث عن القطع بالرقم الفريد:' : 'Direct OEM Part Lookup'}</span>
              <div className="relative">
                <input
                  type="text"
                  placeholder={isRtl ? "أدخل رقم القطعة..." : "OEM number..."}
                  className="w-full text-xs bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                />
                <Search className="absolute right-2 top-2 w-3.5 h-3.5 text-slate-400" />
              </div>
            </div>

            <div className="space-y-1.5 pt-1.5 text-[11px]">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">{isRtl ? 'روابط الاختصار التشغيلية:' : 'Operational Speedlinks'}</span>
              <button className="w-full text-left font-sans py-1.5 px-2 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded border border-slate-150 dark:border-zinc-800 block text-indigo-600 dark:text-indigo-400 font-bold">
                ⚡ {isRtl ? 'تصدير بيان التعبئة والشحن الحالي' : 'Export current shipping manifest'}
              </button>
              <button className="w-full text-left font-sans py-1.5 px-2 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded border border-slate-150 dark:border-zinc-800 block text-emerald-600 dark:text-emerald-400 font-bold">
                💵 {isRtl ? 'تسوية الفروقات النقدية لليوم' : 'Daily parallel currency settlement'}
              </button>
            </div>
          </div>
        </div>

        {/* Operational Bottom Rows */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Top Products */}
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg p-3 space-y-2">
            <h5 className="text-[11px] font-black text-slate-800 dark:text-zinc-100 uppercase tracking-wider border-b border-slate-100 dark:border-zinc-800 pb-1.5 flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
              <span>{isRtl ? 'الأصناف الأكثر ربحية بالمخزن' : 'Top Margin Generating Parts'}</span>
            </h5>
            <div className="space-y-1.5">
              {sortedProfitableItems.slice(0, 4).map(item => {
                const profit = item.sellingPriceRetailSDG - item.landedCostSDG;
                return (
                  <div key={item.id} className="flex justify-between items-center text-xs font-mono p-1.5 hover:bg-slate-50 dark:hover:bg-zinc-850/50 rounded border border-slate-100 dark:border-zinc-850">
                    <span className="font-sans font-medium text-slate-700 dark:text-zinc-300 truncate max-w-[130px]">{isRtl ? item.nameAr : item.nameEn}</span>
                    <strong className="text-emerald-600">+{formatMoney(profit)} SDG</strong>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Customer accounts list */}
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg p-3 space-y-2">
            <h5 className="text-[11px] font-black text-slate-800 dark:text-zinc-100 uppercase tracking-wider border-b border-slate-100 dark:border-zinc-800 pb-1.5 flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-indigo-500" />
              <span>{isRtl ? 'أهم العملاء والموزعين تعاملاً' : 'Top B2B Customer Turnover'}</span>
            </h5>
            <div className="space-y-1.5">
              {sortedCustomers.slice(0, 4).map(cust => (
                <div key={cust.id} className="flex justify-between items-center text-xs font-mono p-1.5 hover:bg-slate-50 dark:hover:bg-zinc-850/50 rounded border border-slate-100 dark:border-zinc-850">
                  <span className="font-sans font-medium text-slate-700 dark:text-zinc-300 truncate max-w-[130px]">{isRtl ? cust.nameAr : cust.nameEn}</span>
                  <strong className="text-indigo-600">{formatMoney(cust.totalSpent)} SDG</strong>
                </div>
              ))}
            </div>
          </div>

          {/* Supplier Directory */}
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg p-3 space-y-2">
            <h5 className="text-[11px] font-black text-slate-800 dark:text-zinc-100 uppercase tracking-wider border-b border-slate-100 dark:border-zinc-800 pb-1.5 flex items-center gap-1">
              <Briefcase className="w-3.5 h-3.5 text-amber-500" />
              <span>{isRtl ? 'شركاء التوريد الخارجيين المعتمدين' : 'Active Registered Suppliers'}</span>
            </h5>
            <div className="space-y-1.5">
              {sortedSuppliers.slice(0, 4).map(sup => (
                <div key={sup.id} className="flex justify-between items-center text-xs font-mono p-1.5 hover:bg-slate-50 dark:hover:bg-zinc-850/50 rounded border border-slate-100 dark:border-zinc-850">
                  <span className="font-sans font-medium text-slate-700 dark:text-zinc-300 truncate max-w-[130px]">{isRtl ? sup.nameAr : sup.nameEn}</span>
                  <strong className="text-amber-500">★ {sup.rating.toFixed(1)}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  // ==========================================
  // VIEW RENDERER 2: EXECUTIVE BENTO WORKSPACE
  // ==========================================
  const renderExecutiveWorkspace = () => {
    return (
      <div className="space-y-6 animate-fadeIn">
        
        {/* Welcome Executive Glass Banner */}
        <div className="relative bg-gradient-to-r from-slate-900 via-indigo-950 to-zinc-900 text-white rounded-3xl p-6 shadow-xl overflow-hidden border border-indigo-500/10">
          <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-1/3 w-64 h-64 bg-emerald-500/5 rounded-full blur-2xl pointer-events-none" />
          
          <div className="relative z-10 space-y-3 max-w-xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-500/20 rounded-full border border-indigo-400/20 text-indigo-300 text-[10px] font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isRtl ? 'لوحة المراقبة التنفيذية الموحدة' : 'Unified Executive Pulse'}</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-black tracking-tight leading-tight">
              {isRtl ? 'نظرة عامة على الأصول المالية لقطع الغيار' : 'Strategic Spare Parts Asset Matrix'}
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed font-sans">
              {isRtl 
                ? 'مرحباً بك في بوابة التحكم المالية الكبرى لقطع غيار المركبات. هذه اللوحة تجيب على الأسئلة الحيوية لإدارة المخاطر وتجنب تآكل رؤوس الأموال.'
                : 'Welcome, administrator. This dashboard acts as your corporate financial firewall, monitoring stock valuations, hedging SDG parallel market risks, and showing net profitability flows.'}
            </p>
          </div>
        </div>

        {/* Executive Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Bento Card 1: Profit Performance (Glassmorphic) */}
          <div className="bg-white/85 dark:bg-zinc-900/85 backdrop-blur-md p-6 rounded-3xl border border-indigo-500/10 dark:border-indigo-500/5 shadow-md hover:shadow-lg transition-all duration-300 relative overflow-hidden flex flex-col justify-between group h-64">
            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-xl pointer-events-none" />
            
            <div className="flex justify-between items-start">
              <div className="space-y-1">
                <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-extrabold uppercase tracking-widest block">
                  {isRtl ? 'صافي أرباح المبيعات' : 'Net Sales Profit'}
                </span>
                <p className="text-[11px] text-slate-400">{isRtl ? 'مجموع هوامش الربح المحققة' : 'Cumulative calculated profits'}</p>
              </div>
              <div className="bg-emerald-50 dark:bg-emerald-950/30 p-3 rounded-2xl text-emerald-600 dark:text-emerald-400">
                <Coins className="w-6 h-6" />
              </div>
            </div>

            <div className="space-y-1 py-4">
              <h3 className="text-3xl font-black text-slate-800 dark:text-zinc-100 font-mono tracking-tight">
                {formatMoney(totalProfitToday)} <span className="text-xs font-normal">SDG</span>
              </h3>
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                <TrendingUp className="w-4 h-4" />
                <span>+4.2% MoM growth velocity</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 border-t border-slate-100 dark:border-zinc-800 pt-3 text-[11px]">
              <div>
                <span className="text-slate-400 block font-semibold">{isRtl ? 'الأرباح اليومية:' : 'Daily profit:'}</span>
                <span className="font-bold font-mono text-emerald-600 text-sm">+{formatMoney(totalProfitToday)} SDG</span>
              </div>
              <div>
                <span className="text-slate-400 block font-semibold">{isRtl ? 'الهدف الشهري المقدر:' : 'Estimated target:'}</span>
                <span className="font-bold font-mono text-indigo-600 text-sm">+{formatMoney(totalProfitMonth)} SDG</span>
              </div>
            </div>
          </div>

          {/* Bento Card 2: Warehouse Asset Valuations */}
          <div className="bg-white/85 dark:bg-zinc-900/85 backdrop-blur-md p-6 rounded-3xl border border-indigo-500/10 dark:border-indigo-500/5 shadow-md hover:shadow-lg transition-all duration-300 relative overflow-hidden flex flex-col justify-between group h-64">
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-xl pointer-events-none" />
            
            <div className="flex justify-between items-start">
              <div className="space-y-1">
                <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-extrabold uppercase tracking-widest block">
                  {isRtl ? 'قيمة الأصول المخزنة الكلية' : 'Warehouse Stock Value'}
                </span>
                <p className="text-[11px] text-slate-400">{isRtl ? 'تكلفة شراء قطع الغيار بالمستودع' : 'Cumulative landed import cost'}</p>
              </div>
              <div className="bg-indigo-50 dark:bg-indigo-950/20 p-3 rounded-2xl text-indigo-600 dark:text-indigo-400">
                <Layers3 className="w-6 h-6" />
              </div>
            </div>

            <div className="space-y-1 py-4">
              <h3 className="text-3xl font-black text-indigo-600 dark:text-indigo-450 font-mono tracking-tight">
                {formatMoney(totalInventoryCostSDG)} <span className="text-xs font-normal">SDG</span>
              </h3>
              <div className="flex items-center gap-1.5 text-xs text-indigo-600 font-bold dark:text-indigo-400">
                <Compass className="w-4 h-4" />
                <span>{filteredProducts.length} Active Parts in system</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 border-t border-slate-100 dark:border-zinc-800 pt-3 text-[11px]">
              <div>
                <span className="text-slate-400 block font-semibold">{isRtl ? 'تكلفتها الكلية:' : 'Total Cost Basis:'}</span>
                <span className="font-bold font-mono text-slate-700 dark:text-zinc-200 text-sm">{formatMoney(totalInventoryCostSDG)} SDG</span>
              </div>
              <div>
                <span className="text-slate-400 block font-semibold">{isRtl ? 'العائد البيعي المقدر:' : 'Gross Retail Value:'}</span>
                <span className="font-bold font-mono text-emerald-600 text-sm">{formatMoney(totalInventoryRetailValueSDG)} SDG</span>
              </div>
            </div>
          </div>

          {/* Bento Card 3: Capital Protection & Parallel Market Exposure */}
          <div className="bg-white/85 dark:bg-zinc-900/85 backdrop-blur-md p-6 rounded-3xl border border-indigo-500/10 dark:border-indigo-500/5 shadow-md hover:shadow-lg transition-all duration-300 relative overflow-hidden flex flex-col justify-between group h-64">
            <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 rounded-full blur-xl pointer-events-none" />
            
            <div className="flex justify-between items-start">
              <div className="space-y-1">
                <span className="text-[10px] text-amber-600 dark:text-amber-400 font-extrabold uppercase tracking-widest block">
                  {isRtl ? 'حماية رأس المال من تذبذب العملة' : 'Capital Protection Index'}
                </span>
                <p className="text-[11px] text-slate-400">{isRtl ? 'تغطية العملات في السوق الموازي' : 'Parallel rate currency coverage'}</p>
              </div>
              <div className="bg-amber-50 dark:bg-amber-950/20 p-3 rounded-2xl text-amber-500 dark:text-amber-400">
                <ShieldAlert className="w-6 h-6" />
              </div>
            </div>

            <div className="space-y-1 py-4">
              <h3 className="text-3xl font-black text-slate-800 dark:text-zinc-100 font-mono tracking-tight">
                {formatMoney(totalForeignExposureSDG)} <span className="text-xs font-normal">SDG</span>
              </h3>
              <div className="flex items-center gap-1.5 text-xs text-amber-600 font-bold dark:text-amber-400">
                <Activity className="w-4 h-4" />
                <span>USD Exposure: ${usdExposureRaw.toLocaleString()}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 border-t border-slate-100 dark:border-zinc-800 pt-3 text-[11px]">
              <div>
                <span className="text-slate-400 block font-semibold">{isRtl ? 'الدرهم الإماراتي:' : 'AED Exposure:'}</span>
                <span className="font-bold font-mono text-teal-600 text-sm">{aedExposureRaw.toLocaleString()} AED</span>
              </div>
              <div>
                <span className="text-slate-400 block font-semibold">{isRtl ? 'الريال السعودي:' : 'SAR Exposure:'}</span>
                <span className="font-bold font-mono text-orange-600 text-sm">{sarExposureRaw.toLocaleString()} SAR</span>
              </div>
            </div>
          </div>
        </div>

        {/* Decision Center: Answering CEO's 4 Critical Questions */}
        <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-slate-200 dark:border-zinc-800 p-6 shadow-sm space-y-6">
          <div className="flex items-center gap-2 pb-4 border-b border-slate-100 dark:border-zinc-800">
            <Lightbulb className="w-5 h-5 text-indigo-600 shrink-0" />
            <div>
              <h4 className="text-sm font-black text-slate-800 dark:text-zinc-100 uppercase tracking-wide">
                {isRtl ? 'غرفة اتخاذ القرار التنفيذي (Smart Advisory Panel)' : 'Executive Smart Advisory & Risk Room'}
              </h4>
              <p className="text-[10px] text-slate-400">
                {isRtl ? 'تحليلات أتمتة الذكاء المالي للإجابة الفورية عن أسئلة الإدارة العليا' : 'Financial intelligence automation answering critical high-level management queries'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
            {/* Q1: What happened? */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-zinc-850/60 border border-slate-150 dark:border-zinc-800 space-y-2">
              <div className="flex items-center gap-1.5 font-black text-slate-800 dark:text-zinc-100">
                <CheckCircle className="w-4 h-4 text-indigo-600" />
                <span>{isRtl ? 'ماذا حدث اليوم؟' : 'What Happened Today?'}</span>
              </div>
              <p className="text-slate-600 dark:text-zinc-350 leading-relaxed">
                {isRtl 
                  ? `قمنا بمعالجة عمليات بيع بقيمة ${formatMoney(totalSalesToday)} SDG، محققين هامش ربح تشغيلي صافي يبلغ ${formatMoney(totalProfitToday)} SDG. مبيعات التجزئة شكلت الأغلبية الساحقة بدعم من العملات المستقرة.`
                  : `PartsFlow processed a total of ${sales.length} transactions worth ${formatMoney(totalSalesToday)} SDG, yielding a net profit of ${formatMoney(totalProfitToday)} SDG. Retail spare parts sales were the primary revenue driver today.`}
              </p>
            </div>

            {/* Q2: What is happening now? */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-zinc-850/60 border border-slate-150 dark:border-zinc-800 space-y-2">
              <div className="flex items-center gap-1.5 font-black text-slate-800 dark:text-zinc-100">
                <Activity className="w-4 h-4 text-emerald-500" />
                <span>{isRtl ? 'ما الذي يحدث في هذه اللحظة؟' : 'What Is Happening Now?'}</span>
              </div>
              <p className="text-slate-600 dark:text-zinc-350 leading-relaxed">
                {isRtl 
                  ? `يوجد حالياً ${lowStockProducts.length} أصناف قطع غيار حرجة تواجه خطر نفاد المخزون. هناك شحنتان استيراد قادمتان في الميناء تحت الرصد لتغطية هذه الثغرة.`
                  : `PartsFlow is monitoring ${products.length} registered SKUs. There are ${lowStockProducts.length} critical items facing depletion, while international supply lines are on standby with freight tracker logs.`}
              </p>
            </div>

            {/* Q3: What requires attention? */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-zinc-850/60 border border-slate-150 dark:border-zinc-800 space-y-2">
              <div className="flex items-center gap-1.5 font-black text-slate-800 dark:text-zinc-100">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                <span>{isRtl ? 'ما الذي يتطلب انتباهك الفوري؟' : 'What Requires Immediate Attention?'}</span>
              </div>
              <p className="text-slate-600 dark:text-zinc-350 leading-relaxed">
                {isRtl 
                  ? `أصول المخزون المجمدة كبضائع راكدة بلغت ${formatMoney(deadStockCapitalSDG)} SDG. تذبذب موازنة الجنيه مقابل العملات يحمل مخاطر تآكل بلغت ${formatMoney(totalForeignExposureSDG)} SDG.`
                  : `Locked capital within ${deadStockItems.length} "Dead Stock" items is valued at ${formatMoney(deadStockCapitalSDG)} SDG. Furthermore, foreign parallel currency exposure amounts to ${formatMoney(totalForeignExposureSDG)} SDG.`}
              </p>
            </div>

            {/* Q4: What action should be taken? */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-zinc-850/60 border border-slate-150 dark:border-zinc-800 space-y-2">
              <div className="flex items-center gap-1.5 font-black text-slate-800 dark:text-zinc-100">
                <ArrowUpRight className="w-4 h-4 text-rose-500" />
                <span>{isRtl ? 'ما هي التوصيات والقرارات المقترحة؟' : 'What Action Should Be Taken?'}</span>
              </div>
              <div className="space-y-1 text-slate-600 dark:text-zinc-350 leading-relaxed">
                <p>1. {isRtl ? `تخفيض بأسعار البضائع الراكدة بنسبة 15% لتسييل رأس المال المجمد (${formatMoney(deadStockCapitalSDG)} SDG).` : `Liquidate Dead Stock with a 15% markup discount to recover ${formatMoney(deadStockCapitalSDG)} SDG.`}</p>
                <p>2. {isRtl ? `تعديل سعر صرف الدولار والدرهم اليومي للتحوط من تذبذب السوق الموازي.` : `Revise SGD exchange rates in system settings to prevent purchase margin loss on foreign spare parts.`}</p>
                <p>3. {isRtl ? `إرسال طلب توريد عاجل للموردين لـ ${lowStockProducts.length} من النواقص الحرجة.` : `Issue urgent purchase requests for the ${lowStockProducts.length} low-stock high-velocity items.`}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Critical Alerts Strip */}
        {lowStockProducts.length > 0 && (
          <div className="bg-rose-50 dark:bg-rose-950/20 rounded-2xl p-4 border border-rose-200/50 dark:border-rose-900/30 flex items-center justify-between gap-4 flex-wrap text-xs">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0" />
              <div>
                <strong className="text-slate-800 dark:text-zinc-100 block">{isRtl ? 'تنبيه: أزمة توريد محتملة لقطع غيار رئيسية' : 'Procurement Warning: Potential supply gap'}</strong>
                <span className="text-slate-500 dark:text-zinc-400">{isRtl ? `تم رصد ${lowStockProducts.length} من قطع غيار تويوتا وهينو تحت خط الأمان للمخزون.` : `There are ${lowStockProducts.length} essential parts currently operating below safety margins.`}</span>
              </div>
            </div>
            <button className="bg-rose-600 text-white font-bold px-4 py-2 rounded-xl hover:bg-rose-700 transition-colors">
              {isRtl ? 'أتمتة طلبات إعادة الشراء' : 'Automate Supplier Orders'}
            </button>
          </div>
        )}
      </div>
    );
  };

  // ==========================================
  // VIEW RENDERER 3: STRATEGIC ANALYTICS WORKSPACE
  // ==========================================
  const renderAnalyticsWorkspace = () => {
    // Math indicators for Analytics
    const fastVelocityCount = filteredProducts.filter(p => p.velocity === 'Fast').length;
    const slowVelocityCount = filteredProducts.filter(p => p.velocity === 'Slow').length;
    const deadVelocityCount = filteredProducts.filter(p => p.velocity === 'Dead').length;
    const totalCatalogCount = filteredProducts.length;

    // Projected revenue forecast values based on chosen scenario
    const baseMult = forecastScenario === 'optimistic' ? 1.35 : forecastScenario === 'conservative' ? 0.75 : 1.0;
    const forecastTurnover = totalSalesMonth * 12 * baseMult;
    const forecastGrossProfit = totalProfitMonth * 12 * baseMult;

    return (
      <div className="space-y-6 animate-fadeIn">
        {/* Interactive Scenario Controls */}
        <div className="flex justify-between items-center bg-slate-100 dark:bg-zinc-900 p-4 rounded-3xl border border-slate-200 dark:border-zinc-800 flex-wrap gap-4">
          <div className="space-y-1">
            <h4 className="text-xs font-black text-slate-800 dark:text-zinc-100 uppercase tracking-wide">
              {isRtl ? 'نمذجة التنبؤات والذكاء الاستراتيجي' : 'Interactive Forecasting & Strategic Modelling'}
            </h4>
            <p className="text-[10px] text-slate-400">
              {isRtl ? 'تحكم بالسيناريو الاقتصادي المحتمل لمحاكاة التدفقات النقدية والأرباح الكلية' : 'Switch market scenarios to forecast future profit paths and import turnovers'}
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-slate-200 dark:border-zinc-700 overflow-hidden bg-white dark:bg-zinc-950 p-1">
            <button
              onClick={() => setForecastScenario('optimistic')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${forecastScenario === 'optimistic' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
            >
              {isRtl ? 'سيناريو متفائل (موسمي)' : 'Optimistic (+35%)'}
            </button>
            <button
              onClick={() => setForecastScenario('baseline')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${forecastScenario === 'baseline' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
            >
              {isRtl ? 'المعدل الطبيعي (الأساس)' : 'Baseline'}
            </button>
            <button
              onClick={() => setForecastScenario('conservative')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${forecastScenario === 'conservative' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
            >
              {isRtl ? 'تحفظ عالي (متحفظ)' : 'Conservative (-25%)'}
            </button>
          </div>
        </div>

        {/* Forecast Display Blocks */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-zinc-900 p-5 rounded-3xl border border-slate-200 dark:border-zinc-800 shadow-sm space-y-2">
            <span className="text-[10px] text-slate-450 uppercase font-bold tracking-wider block">{isRtl ? 'الفرصة المالية المتوقعة (مبيعات 12 شهر)' : '12-Month Projected Sales Turnover'}</span>
            <h3 className="text-3xl font-black font-mono text-indigo-600">{formatMoney(forecastTurnover)} SDG</h3>
            <span className="text-[10px] text-slate-400 block">
              {isRtl ? 'محاكاة رياضية لنمط نمو اليوم' : 'Mathematical extrapolation of current sales volume'}
            </span>
          </div>

          <div className="bg-white dark:bg-zinc-900 p-5 rounded-3xl border border-slate-200 dark:border-zinc-800 shadow-sm space-y-2">
            <span className="text-[10px] text-slate-450 uppercase font-bold tracking-wider block">{isRtl ? 'أرباح هامشية صافية مستهدفة (12 شهر)' : '12-Month Projected Net Margin'}</span>
            <h3 className="text-3xl font-black font-mono text-emerald-600">{formatMoney(forecastGrossProfit)} SDG</h3>
            <span className="text-[10px] text-slate-400 block">
              {isRtl ? 'شاملاً تسويات الصرف وتثبيت الهوامش' : 'Reflects targeted parallel market pricing strategies'}
            </span>
          </div>

          <div className="bg-white dark:bg-zinc-900 p-5 rounded-3xl border border-slate-200 dark:border-zinc-800 shadow-sm space-y-2">
            <span className="text-[10px] text-slate-450 uppercase font-bold tracking-wider block">{isRtl ? 'مؤشر كفاءة حركة المخزون' : 'Active Stock Turnover Index'}</span>
            <div className="flex items-center gap-2 pt-1">
              <span className="text-2xl font-black font-mono text-slate-800 dark:text-zinc-200">
                {((fastVelocityCount / (filteredProducts.length || 1)) * 100).toFixed(0)}%
              </span>
              <span className="text-[9px] bg-indigo-50 text-indigo-600 dark:bg-indigo-950/20 dark:text-indigo-400 font-bold px-2 py-0.5 rounded uppercase">
                {isRtl ? 'دوران عالي' : 'High Velocity'}
              </span>
            </div>
            <span className="text-[10px] text-slate-400 block">
              {isRtl ? 'نسبة المنتجات ذات الدوران السريع' : 'Ratio of fast selling products in active catalog'}
            </span>
          </div>
        </div>

        {/* Currency Holding & Exposure Analytical Bar charts / Heat map */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Parallel Market Currency Exposure Map */}
          <div className="bg-white dark:bg-zinc-900 p-6 rounded-3xl border border-slate-200 dark:border-zinc-800 shadow-sm space-y-4">
            <div className="flex justify-between items-start">
              <div className="space-y-1">
                <h5 className="text-xs font-black text-slate-800 dark:text-zinc-100 uppercase tracking-wide">
                  {isRtl ? 'توزع مخاطر السيولة وقيمة العملات المخزنة' : 'Landed Currency Exposure & Hedging Heatmap'}
                </h5>
                <p className="text-[10px] text-slate-400">{isRtl ? 'تحليل قيمة مخزون المستودع بالعملات الأصلية المستورد بها' : 'Analysis of cold warehouse capital mapped by landed purchase currency'}</p>
              </div>
              <span className="bg-indigo-100 text-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-400 text-[9px] font-bold px-2 py-0.5 rounded">
                {isRtl ? 'خريطة التعرض' : 'Risk Map'}
              </span>
            </div>

            <div className="space-y-4 font-mono text-xs">
              {/* USD Progress item */}
              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="font-sans text-slate-600 dark:text-zinc-400">USD Exposure (Purchased original)</span>
                  <strong className="text-slate-800 dark:text-zinc-200">
                    ${usdExposureRaw.toLocaleString()} <span className="text-[10px] text-slate-400 font-sans">({formatMoney(usdExposureSDG)} SDG)</span>
                  </strong>
                </div>
                <div className="w-full bg-slate-100 dark:bg-zinc-800 h-2 rounded-full overflow-hidden">
                  <div className="bg-blue-600 h-full rounded-full" style={{ width: `${Math.min(100, (usdExposureSDG / (totalForeignExposureSDG || 1)) * 100)}%` }} />
                </div>
              </div>

              {/* AED Progress item */}
              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="font-sans text-slate-600 dark:text-zinc-400">AED Dubai Exposure</span>
                  <strong className="text-slate-800 dark:text-zinc-200">
                    {aedExposureRaw.toLocaleString()} AED <span className="text-[10px] text-slate-400 font-sans">({formatMoney(aedExposureSDG)} SDG)</span>
                  </strong>
                </div>
                <div className="w-full bg-slate-100 dark:bg-zinc-800 h-2 rounded-full overflow-hidden">
                  <div className="bg-teal-500 h-full rounded-full" style={{ width: `${Math.min(100, (aedExposureSDG / (totalForeignExposureSDG || 1)) * 100)}%` }} />
                </div>
              </div>

              {/* SAR Progress item */}
              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="font-sans text-slate-600 dark:text-zinc-400">SAR Riyadh Exposure</span>
                  <strong className="text-slate-800 dark:text-zinc-200">
                    {sarExposureRaw.toLocaleString()} SAR <span className="text-[10px] text-slate-400 font-sans">({formatMoney(sarExposureSDG)} SDG)</span>
                  </strong>
                </div>
                <div className="w-full bg-slate-100 dark:bg-zinc-800 h-2 rounded-full overflow-hidden">
                  <div className="bg-amber-500 h-full rounded-full" style={{ width: `${Math.min(100, (sarExposureSDG / (totalForeignExposureSDG || 1)) * 100)}%` }} />
                </div>
              </div>
            </div>

            <div className="bg-slate-50 dark:bg-zinc-850 p-3 rounded-2xl text-[10px] text-slate-500 font-sans text-center">
              {isRtl 
                ? `إجمالي قيمة المشتريات بالعملة الأجنبية المعادلة: ${formatMoney(totalForeignExposureSDG)} SDG` 
                : `Total Consolidated Landed Foreign Capital Basis: ${formatMoney(totalForeignExposureSDG)} SDG`}
            </div>
          </div>

          {/* Product Velocity Distribution Block */}
          <div className="bg-white dark:bg-zinc-900 p-6 rounded-3xl border border-slate-200 dark:border-zinc-800 shadow-sm space-y-4">
            <h5 className="text-xs font-black text-slate-800 dark:text-zinc-100 uppercase tracking-wide">
              {isRtl ? 'تحليل ومعدل سرعة دوران بضائع قطع الغيار' : 'Active Part Sales Velocity Distribution'}
            </h5>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100/50 dark:border-emerald-900/30 rounded-2xl text-center space-y-1">
                <span className="text-[10px] text-emerald-600 dark:text-emerald-450 uppercase font-black block">{isRtl ? 'دوران سريع (Fast)' : 'Fast Turnover'}</span>
                <span className="font-bold text-lg font-mono text-emerald-700 dark:text-emerald-400">{fastVelocityCount} SKU</span>
                <span className="text-[9px] text-slate-400 block">{isRtl ? 'معدل سحب يومي عالي' : 'High daily request volume'}</span>
              </div>

              <div className="p-3 bg-blue-50 dark:bg-blue-950/20 border border-blue-100/50 dark:border-blue-900/30 rounded-2xl text-center space-y-1">
                <span className="text-[10px] text-blue-600 dark:text-blue-450 uppercase font-black block">{isRtl ? 'إجمالي السجل (Active catalog)' : 'Total Active Catalog'}</span>
                <span className="font-bold text-lg font-mono text-blue-700 dark:text-blue-400">{totalCatalogCount} SKU</span>
                <span className="text-[9px] text-slate-400 block">{isRtl ? 'عدد الأصناف المسجلة' : 'Total unique registered parts'}</span>
              </div>

              <div className="p-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-100/50 dark:border-amber-900/30 rounded-2xl text-center space-y-1">
                <span className="text-[10px] text-amber-600 dark:text-amber-450 uppercase font-black block">{isRtl ? 'سحب بطيء (Slow)' : 'Slow Turnover'}</span>
                <span className="font-bold text-lg font-mono text-amber-700 dark:text-amber-400">{slowVelocityCount} SKU</span>
                <span className="text-[9px] text-slate-400 block">{isRtl ? 'طلب موسمي نادر' : 'Infrequent seasonal needs'}</span>
              </div>

              <div className="p-3 bg-rose-50 dark:bg-rose-950/20 border border-rose-100/50 dark:border-rose-900/30 rounded-2xl text-center space-y-1">
                <span className="text-[10px] text-rose-600 dark:text-rose-450 uppercase font-black block">{isRtl ? 'راكدة وتالفة (Dead)' : 'Dead Stock'}</span>
                <span className="font-bold text-lg font-mono text-rose-700 dark:text-rose-400">{deadVelocityCount} SKU</span>
                <span className="text-[9px] text-slate-400 block">{isRtl ? 'رأس مال مجمد وخسائر' : 'Zero sales > 180 days'}</span>
              </div>
            </div>

            {deadStockCapitalSDG > 0 && (
              <div className="p-3.5 bg-rose-500/10 rounded-2xl border border-rose-500/20 text-[10px] text-rose-600 dark:text-rose-400 leading-relaxed font-sans">
                ⚠️ {isRtl 
                  ? `أصول مجمدة غير منتجة: هناك رأس مال بقيمة ${formatMoney(deadStockCapitalSDG)} SDG محجوز في المخزون الراكد غير النشط.`
                  : `Non-performing assets alert: ${formatMoney(deadStockCapitalSDG)} SDG of cold capital is currently locked within dead SKUs.`}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      
      {/* Slicer Area (Renders across all workspaces but handles density natively) */}
      <div className={`bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-sm flex flex-wrap items-center justify-between gap-4 transition-all duration-200 ${
        workspace === 'classic' ? 'p-3 rounded-lg text-xs' : 'p-5 rounded-3xl text-sm'
      }`}>
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-indigo-600" />
          <span className="font-bold font-sans text-slate-800 dark:text-zinc-100">
            {isRtl ? 'محددات التصفية التفاعلية للوحة القيادة' : 'Interactive Slicer Controls'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-slate-400">
              {isRtl ? 'المركبة الملائمة:' : 'Vehicle Match:'}
            </span>
            <select
              value={selectedVehicleId}
              onChange={(e) => setSelectedVehicleId(e.target.value)}
              className="text-xs bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-700 rounded-lg px-2.5 py-1.5 text-slate-750 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-sans"
            >
              <option value="all">{isRtl ? 'الكل' : 'All Vehicles'}</option>
              {vehicles.map(v => (
                <option key={v.id} value={v.id}>
                  {isRtl ? `${v.makeAr} ${v.modelAr}` : `${v.makeEn} ${v.modelEn}`}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-xs text-slate-400">
              {isRtl ? 'التصنيف الرئيسي:' : 'Category:'}
            </span>
            <select
              value={selectedCategoryId}
              onChange={(e) => setSelectedCategoryId(e.target.value)}
              className="text-xs bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-700 rounded-lg px-2.5 py-1.5 text-slate-755 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-sans"
            >
              <option value="all">{isRtl ? 'الكل' : 'All Categories'}</option>
              {categories.map(c => (
                <option key={c.id} value={c.id}>
                  {isRtl ? c.nameAr : c.nameEn}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Render the selected workspace mode */}
      {workspace === 'classic' && renderClassicWorkspace()}
      {workspace === 'executive' && renderExecutiveWorkspace()}
      {workspace === 'analytics' && renderAnalyticsWorkspace()}

    </div>
  );
}
