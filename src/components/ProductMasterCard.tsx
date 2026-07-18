/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Product, Supplier, ExchangeRates } from '../types';
import { 
  X, 
  ChevronLeft, 
  ChevronRight, 
  Warehouse, 
  Compass, 
  History, 
  TrendingUp, 
  DollarSign, 
  Clock, 
  Car, 
  Tag, 
  Image as ImageIcon,
  Activity,
  AlertTriangle,
  FileText
} from 'lucide-react';

interface ProductMasterCardProps {
  product: Product;
  suppliers: Supplier[];
  exchangeRates: ExchangeRates;
  isRtl: boolean;
  onClose: () => void;
}

export default function ProductMasterCard({
  product,
  suppliers,
  exchangeRates,
  isRtl,
  onClose,
}: ProductMasterCardProps) {
  const [activeTab, setActiveTab] = useState<'info' | 'history' | 'pricing' | 'compatibility'>('info');
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  // Fallback default image or list of images
  const images = product.images && product.images.length > 0 
    ? product.images 
    : [
        'https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=600&q=80', // Spare parts engine/gear background
        'https://images.unsplash.com/photo-1511919884226-fd3cad34687c?auto=format&fit=crop&w=600&q=80'
      ];

  const handleNextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % images.length);
  };

  const handlePrevImage = () => {
    setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  // Find supplier info
  const supplier = suppliers.find(s => s.id === product.supplierId);
  const supplierName = supplier ? (isRtl ? supplier.nameAr : supplier.nameEn) : (isRtl ? 'غير محدد' : 'Not Specified');

  // Pricing computations
  const currentCostSDG = product.landedCostSDG;
  const sellingPriceWholesale = product.sellingPriceWholesaleSDG;
  const sellingPriceRetail = product.sellingPriceRetailSDG;
  
  // Gross Profit on Retail
  const grossProfitSDG = sellingPriceRetail - currentCostSDG;
  const profitPercentage = currentCostSDG > 0 ? (grossProfitSDG / currentCostSDG) * 100 : 0;

  // History computations or mock lists
  const purchaseHistory = product.purchaseHistory || [];
  const sellingHistory = product.sellingHistory || [];
  const priceHistory = product.priceHistory || [];

  // Monthly estimations
  const totalQtySold = sellingHistory.reduce((sum, item) => sum + item.quantity, 0);
  const avgMonthlySales = totalQtySold > 0 ? Math.ceil(totalQtySold / 2) : 5; // Fallback estimate
  const avgMonthlyProfit = avgMonthlySales * grossProfitSDG;

  const lastPurchaseDate = purchaseHistory.length > 0 
    ? purchaseHistory[purchaseHistory.length - 1].date 
    : (product.lastSoldDate || '2026-07-10');

  const lastSaleDate = sellingHistory.length > 0 
    ? sellingHistory[sellingHistory.length - 1].date 
    : (product.lastSoldDate || '2026-07-11');

  return (
    <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-zinc-800 w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col font-sans">
      
      {/* HEADER SECTION */}
      <div className="p-5 border-b border-slate-100 dark:border-zinc-850 flex justify-between items-center bg-slate-50 dark:bg-zinc-900/60 shrink-0">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-400 text-[10px] font-bold px-2.5 py-0.5 rounded font-mono">
              {product.partNumber}
            </span>
            {product.velocity === 'Fast' && (
              <span className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-400 text-[9px] font-bold px-2 py-0.5 rounded">
                {isRtl ? 'سريع الحركة' : 'Fast Moving'}
              </span>
            )}
            {product.velocity === 'Dead' && (
              <span className="bg-rose-100 text-rose-800 dark:bg-rose-950/50 dark:text-rose-400 text-[9px] font-bold px-2 py-0.5 rounded">
                {isRtl ? 'راكد / ميت' : 'Dead Stock'}
              </span>
            )}
          </div>
          <h3 className="text-base font-black text-slate-800 dark:text-zinc-100">
            {isRtl ? product.nameAr : product.nameEn}
          </h3>
          <p className="text-[11px] text-slate-400">
            {isRtl ? product.nameEn : product.nameAr}
          </p>
        </div>

        <button 
          onClick={onClose}
          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-500 dark:text-zinc-400 transition-all cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* CONTENT SCROLLABLE WRAPPER */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        
        {/* TOP ROW: MEDIA CAROUSEL & PRIMARY CARD INFO */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
          
          {/* MULTI-IMAGE CAROUSEL DISPLAY (2 cols) */}
          <div className="md:col-span-2 space-y-2">
            <div className="relative aspect-video md:aspect-square bg-slate-100 dark:bg-zinc-950 rounded-xl overflow-hidden border border-slate-200 dark:border-zinc-800 flex items-center justify-center group shadow-sm">
              <img 
                src={images[currentImageIndex]} 
                alt="Part Master Image"
                className="object-cover w-full h-full transition-transform duration-300 group-hover:scale-105"
                referrerPolicy="no-referrer"
              />
              {images.length > 1 && (
                <>
                  <button 
                    onClick={handlePrevImage}
                    className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 bg-black/40 hover:bg-black/60 rounded-full text-white transition-all cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={handleNextImage}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 bg-black/40 hover:bg-black/60 rounded-full text-white transition-all cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <div className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-black/50 px-2 py-0.5 rounded text-[9px] font-bold text-white font-mono">
                    {currentImageIndex + 1} / {images.length}
                  </div>
                </>
              )}
            </div>
            
            {/* Thumbnail selector */}
            {images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto py-1">
                {images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentImageIndex(idx)}
                    className={`w-12 h-12 rounded-lg overflow-hidden border-2 shrink-0 transition-all ${currentImageIndex === idx ? 'border-indigo-600 scale-105' : 'border-slate-200 dark:border-zinc-800'}`}
                  >
                    <img src={img} className="object-cover w-full h-full" referrerPolicy="no-referrer" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* PRIMARY STOCK & WAREHOUSE LOCATION SUMMARY CARDS (3 cols) */}
          <div className="md:col-span-3 grid grid-cols-2 gap-4">
            
            {/* Stock Level Card */}
            <div className="bg-indigo-50/40 dark:bg-indigo-950/15 p-4 rounded-xl border border-indigo-100 dark:border-indigo-900/40 space-y-2">
              <span className="text-[10px] font-black text-indigo-800 dark:text-indigo-400 uppercase tracking-wider block">
                {isRtl ? 'المخزون الحالي والمحجوز' : 'Current & Reserved Stock'}
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black font-mono text-indigo-700 dark:text-indigo-400">
                  {product.currentStock}
                </span>
                <span className="text-xs text-slate-400">
                  {isRtl ? 'قطعة متوفرة' : 'units'}
                </span>
              </div>
              <div className="text-[10px] text-slate-500 space-y-1 pt-1.5 border-t border-slate-200 dark:border-zinc-800">
                <p className="flex justify-between">
                  <span>{isRtl ? 'المحجوز للمستهلك:' : 'Reserved Stock:'}</span>
                  <strong className="font-mono">{product.reservedStock || 0}</strong>
                </p>
                <p className="flex justify-between">
                  <span>{isRtl ? 'القادم بالطريق:' : 'Incoming Stock:'}</span>
                  <strong className="font-mono text-emerald-600">{product.incomingStock || 0}</strong>
                </p>
                <p className="flex justify-between">
                  <span>{isRtl ? 'الحد الأدنى للأمان:' : 'Safety Level (Min):'}</span>
                  <strong className="font-mono text-rose-500">{product.minStockLevel}</strong>
                </p>
              </div>
            </div>

            {/* Warehouse Storage Location Code */}
            <div className="bg-slate-50 dark:bg-zinc-950/20 p-4 rounded-xl border border-slate-200 dark:border-zinc-850 space-y-2">
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider block flex items-center gap-1">
                <Warehouse className="w-3.5 h-3.5 text-indigo-600" />
                <span>{isRtl ? 'موقع التخزين بالمستودع' : 'Warehouse Shelf & Bin'}</span>
              </span>
              <div>
                <span className="text-xs font-black block text-slate-800 dark:text-zinc-200 truncate">
                  {product.warehouse || (isRtl ? 'مستودع سوبا الرئيسي' : 'Soba Main Warehouse')}
                </span>
                <span className="text-[9px] text-slate-400 font-mono">
                  {product.locationCode || 'WH1-A-S3-B4'}
                </span>
              </div>
              <div className="text-[10px] text-slate-500 space-y-1 pt-1 border-t border-slate-200 dark:border-zinc-800/60">
                <p className="flex justify-between">
                  <span>{isRtl ? 'المنطقة / الزون:' : 'Zone:'}</span>
                  <strong>{product.zone || 'Zone A'}</strong>
                </p>
                <p className="flex justify-between">
                  <span>{isRtl ? 'رقم الرف:' : 'Shelf No:'}</span>
                  <strong>{product.shelf || 'Shelf 3'}</strong>
                </p>
                <p className="flex justify-between">
                  <span>{isRtl ? 'رقم الصندوق:' : 'Bin Location:'}</span>
                  <strong>{product.bin || 'Bin 4'}</strong>
                </p>
              </div>
            </div>

            {/* Price & Valuation Card */}
            <div className="bg-emerald-50/40 dark:bg-emerald-950/10 p-4 rounded-xl border border-emerald-100 dark:border-emerald-900/30 space-y-1.5">
              <span className="text-[10px] font-black text-emerald-700 dark:text-emerald-400 uppercase tracking-wider block">
                {isRtl ? 'قيمة وهوامش ربح البيع' : 'Selling & Margins'}
              </span>
              <div>
                <span className="text-[9px] text-slate-400 block">{isRtl ? 'سعر البيع القطاعي المقترح:' : 'Suggested Retail Price:'}</span>
                <span className="text-xl font-black font-mono text-emerald-600 dark:text-emerald-400">
                  {Math.ceil(sellingPriceRetail).toLocaleString()} <span className="text-xs">SDG</span>
                </span>
              </div>
              <div className="text-[10px] text-slate-500 space-y-1 pt-1 border-t border-slate-100 dark:border-zinc-800">
                <p className="flex justify-between">
                  <span>{isRtl ? 'الربح الإجمالي للوحدة:' : 'Unit Gross Profit:'}</span>
                  <strong className="font-mono text-emerald-600 font-bold">+{Math.ceil(grossProfitSDG).toLocaleString()} SDG</strong>
                </p>
                <p className="flex justify-between">
                  <span>{isRtl ? 'نسبة الربح للمنتج:' : 'Profit Margin %:'}</span>
                  <strong className="font-mono text-emerald-600 font-bold">+{profitPercentage.toFixed(1)}%</strong>
                </p>
              </div>
            </div>

            {/* Smart Sales Indicators */}
            <div className="bg-amber-50/30 dark:bg-amber-950/5 p-4 rounded-xl border border-amber-100/50 dark:border-amber-900/20 space-y-2">
              <span className="text-[10px] font-black text-amber-700 dark:text-amber-400 uppercase tracking-wider block flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5 text-amber-500" />
                <span>{isRtl ? 'مؤشرات المبيعات والطلب' : 'Sales Speed Stats'}</span>
              </span>
              <div className="text-[10px] text-slate-500 space-y-1">
                <p className="flex justify-between">
                  <span>{isRtl ? 'متوسط المبيعات الشهري:' : 'Avg Monthly Sales:'}</span>
                  <strong className="font-mono text-slate-800 dark:text-zinc-200">{avgMonthlySales} units</strong>
                </p>
                <p className="flex justify-between">
                  <span>{isRtl ? 'متوسط الأرباح الشهري:' : 'Avg Monthly Profit:'}</span>
                  <strong className="font-mono text-emerald-600">+{Math.ceil(avgMonthlyProfit).toLocaleString()} SDG</strong>
                </p>
                <p className="flex justify-between">
                  <span>{isRtl ? 'آخر تاريخ استيراد:' : 'Last Purchase:'}</span>
                  <strong className="font-mono">{lastPurchaseDate}</strong>
                </p>
                <p className="flex justify-between">
                  <span>{isRtl ? 'آخر مبيعة مسجلة:' : 'Last Sale:'}</span>
                  <strong className="font-mono">{lastSaleDate}</strong>
                </p>
              </div>
            </div>

          </div>
        </div>

        {/* INTERACTIVE NAVIGATION TABS FOR MASTER DETAILS */}
        <div className="flex border-b border-slate-200 dark:border-zinc-800 pb-0.5 print:hidden">
          <button
            onClick={() => setActiveTab('info')}
            className={`px-4 py-2 text-xs font-bold border-b-2 transition-all ${activeTab === 'info' ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
          >
            {isRtl ? 'معلومات عامة وبيانات تعريفية' : 'Core Identification'}
          </button>
          <button
            onClick={() => setActiveTab('compatibility')}
            className={`px-4 py-2 text-xs font-bold border-b-2 transition-all ${activeTab === 'compatibility' ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
          >
            {isRtl ? 'توافق ومطابقة المحركات والموديلات' : 'Vehicle & Engine Fit'}
          </button>
          <button
            onClick={() => setActiveTab('pricing')}
            className={`px-4 py-2 text-xs font-bold border-b-2 transition-all ${activeTab === 'pricing' ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
          >
            {isRtl ? 'هيكل التكلفة والعملات الأجنبية' : 'Foreign Costs & Repricing'}
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`px-4 py-2 text-xs font-bold border-b-2 transition-all ${activeTab === 'history' ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
          >
            {isRtl ? 'تاريخ وسجل الحركات المالية' : 'Transaction Histories'}
          </button>
        </div>

        {/* TAB CONTENTS */}
        <div className="min-h-[220px]">
          
          {/* TAB 1: CORE INFO */}
          {activeTab === 'info' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50/50 dark:bg-zinc-950/15 p-4 rounded-xl border border-slate-200/50 dark:border-zinc-800/50">
              <div className="space-y-3">
                <h4 className="text-xs font-black text-slate-400 dark:text-zinc-500 uppercase tracking-widest border-b pb-1">
                  {isRtl ? 'المعرفات الأساسية للمنتج' : 'Standard Identifiers'}
                </h4>
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">{isRtl ? 'الرقم التسلسلي للقطعة:' : 'Part Number:'}</span>
                    <strong className="font-mono text-indigo-600">{product.partNumber}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">{isRtl ? 'رقم OEM الأصلي للمصنع:' : 'OEM Part Number:'}</span>
                    <strong className="font-mono text-slate-700 dark:text-zinc-300">
                      {product.oemNumbers && product.oemNumbers.length > 0 ? product.oemNumbers.join(', ') : 'No OEM Specified'}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">{isRtl ? 'الباركود الدولي (EAN):' : 'International Barcode:'}</span>
                    <strong className="font-mono text-slate-700 dark:text-zinc-300">{product.barcode || 'N/A'}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">{isRtl ? 'المصنع المعتمد:' : 'Manufacturer Name:'}</span>
                    <strong>{isRtl ? product.manufacturerAr : product.manufacturerEn}</strong>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-black text-slate-400 dark:text-zinc-500 uppercase tracking-widest border-b pb-1">
                  {isRtl ? 'بيانات التوريد والتخزين' : 'Procurement & Supply Chain'}
                </h4>
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">{isRtl ? 'المورد المعتمد بالخارج:' : 'Approved Supplier:'}</span>
                    <strong className="text-slate-700 dark:text-zinc-200">{supplierName}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">{isRtl ? 'رصيد المخزن المادي:' : 'Physical Inventory Count:'}</span>
                    <strong className="font-mono">{product.currentStock} pcs</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">{isRtl ? 'كود الموقع التفصيلي:' : 'Location Code:'}</span>
                    <strong className="font-mono text-indigo-600">{product.locationCode || 'N/A'}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">{isRtl ? 'بلد المنشأ / شحن المورد:' : 'Supplier Location:'}</span>
                    <strong>{supplier ? supplier.address.split(',').pop()?.trim() : 'Dubai / Saudi'}</strong>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: VEHICLE & ENGINE FIT */}
          {activeTab === 'compatibility' && (
            <div className="space-y-4 bg-slate-50/50 dark:bg-zinc-950/15 p-4 rounded-xl border border-slate-200/50 dark:border-zinc-800/50">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <h4 className="text-xs font-black text-slate-400 dark:text-zinc-500 uppercase tracking-widest border-b pb-1 flex items-center gap-1.5">
                    <Car className="w-4 h-4 text-indigo-600" />
                    <span>{isRtl ? 'مطابقة وموديلات المركبات المدعومة' : 'Vehicle Model Compatibility'}</span>
                  </h4>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {product.compatibleVehiclesList && product.compatibleVehiclesList.length > 0 ? (
                      product.compatibleVehiclesList.map((veh, i) => (
                        <span key={i} className="bg-indigo-50 text-indigo-800 dark:bg-zinc-800 dark:text-zinc-300 text-[11px] font-bold px-3 py-1.5 rounded-lg border border-indigo-100/40">
                          {veh}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-slate-400 italic">
                        {isRtl ? 'تويوتا لاندكروزر، هايلوكس، فورتشنر (توافق شامل)' : 'Toyota Land Cruiser, Hilux, Fortuner (Universal compatibility)'}
                      </span>
                    )}
                  </div>
                </div>

                <div className="space-y-3">
                  <h4 className="text-xs font-black text-slate-400 dark:text-zinc-500 uppercase tracking-widest border-b pb-1 flex items-center gap-1.5">
                    <Compass className="w-4 h-4 text-emerald-600" />
                    <span>{isRtl ? 'سعات المحركات المتوافقة (Engine Compatibility)' : 'Engine Capacities / Codes'}</span>
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-zinc-300 font-mono leading-relaxed bg-white dark:bg-zinc-900 p-3 rounded-lg border border-slate-200 dark:border-zinc-800">
                    {product.engineCompatibility || (isRtl ? '1HZ, 1HD-T, 2TR-FE, 1GR-FE (محركات الديزل والبنزين الكبيرة)' : '1HZ, 1HD-T, 2TR-FE, 1GR-FE (Standard heavy duty diesel/petrol)')}
                  </p>

                  <div className="pt-2">
                    <span className="text-[10px] text-slate-400 uppercase font-black block mb-1">
                      {isRtl ? 'الأرقام التبادلية البديلة للرموز (Cross References):' : 'Cross References / Brands:'}
                    </span>
                    <p className="text-xs text-slate-500 font-sans italic bg-slate-100 dark:bg-zinc-800 p-2 rounded">
                      {product.crossReferences || 'Bosch BS-482, Denso DN-128, AC-Delco AC-9948'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: PRICING DETAILS */}
          {activeTab === 'pricing' && (
            <div className="space-y-4 bg-slate-50/50 dark:bg-zinc-950/15 p-4 rounded-xl border border-slate-200/50 dark:border-zinc-800/50">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                
                {/* Cost Breakdown */}
                <div className="p-3.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl space-y-2">
                  <span className="text-[10px] text-slate-400 uppercase font-black tracking-wide block">
                    {isRtl ? '1. التكاليف الأجنبية الأصلية' : '1. Original Foreign Cost'}
                  </span>
                  <div className="space-y-1.5 text-xs font-mono">
                    <p className="flex justify-between">
                      <span>{isRtl ? 'تكلفة التوريد الأصلية:' : 'Invoice Price:'}</span>
                      <strong className="text-indigo-600">{product.purchasePriceOriginal.toLocaleString()} {product.purchaseCurrency}</strong>
                    </p>
                    <p className="flex justify-between">
                      <span>{isRtl ? 'سعر صرف التكلفة (ج.س):' : 'Exchange Rate:'}</span>
                      <span>{product.exchangeRateAtPurchase.toLocaleString()} SDG</span>
                    </p>
                    <p className="flex justify-between">
                      <span>{isRtl ? 'القيمة المعادلة بالجنيه:' : 'Equiv Value:'}</span>
                      <span>{(product.purchasePriceOriginal * product.exchangeRateAtPurchase).toLocaleString()} SDG</span>
                    </p>
                  </div>
                </div>

                {/* Import Expenses */}
                <div className="p-3.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl space-y-2">
                  <span className="text-[10px] text-slate-400 uppercase font-black tracking-wide block">
                    {isRtl ? '2. مصروفات الاستيراد والتخليص' : '2. Import & Landed Expenses'}
                  </span>
                  <div className="space-y-1 text-xs font-mono">
                    <p className="flex justify-between">
                      <span>{isRtl ? 'تكاليف الشحن الدولي:' : 'International Shipping:'}</span>
                      <span>{product.shippingCostSDG.toLocaleString()} SDG</span>
                    </p>
                    <p className="flex justify-between">
                      <span>{isRtl ? 'الجمارك والضرائب السودانية:' : 'Customs & Tax:'}</span>
                      <span>{product.customsSDG.toLocaleString()} SDG</span>
                    </p>
                    <p className="flex justify-between">
                      <span>{isRtl ? 'رسوم النقل والبنك وغيرها:' : 'Internal Logistics:'}</span>
                      <span>{(product.bankChargesSDG + product.transportSDG + product.miscExpenseSDG).toLocaleString()} SDG</span>
                    </p>
                  </div>
                </div>

                {/* Selling Margins */}
                <div className="p-3.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl space-y-2">
                  <span className="text-[10px] text-slate-400 uppercase font-black tracking-wide block">
                    {isRtl ? '3. هوامش وتدرج أسعار البيع' : '3. Wholesale vs Retail Pricing'}
                  </span>
                  <div className="space-y-1 text-xs font-mono">
                    <p className="flex justify-between">
                      <span>{isRtl ? 'سعر الجملة (ج.س):' : 'Wholesale (SDG):'}</span>
                      <strong className="text-indigo-600">{Math.ceil(sellingPriceWholesale).toLocaleString()}</strong>
                    </p>
                    <p className="flex justify-between">
                      <span>{isRtl ? 'سعر القطاعي (ج.س):' : 'Retail (SDG):'}</span>
                      <strong className="text-indigo-600">{Math.ceil(sellingPriceRetail).toLocaleString()}</strong>
                    </p>
                    <p className="flex justify-between">
                      <span>{isRtl ? 'سعر كبار العملاء VIP:' : 'VIP Client Price:'}</span>
                      <span>{Math.ceil(product.sellingPriceVIPSDG).toLocaleString()}</span>
                    </p>
                  </div>
                </div>

              </div>

              {/* Repricing warning message */}
              <div className="p-3 bg-indigo-50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/40 rounded-xl flex items-start gap-2 text-xs">
                <AlertTriangle className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                <p className="text-indigo-950 dark:text-indigo-300">
                  {isRtl 
                    ? 'الأسعار المقترحة للعملاء تخضع للتحديث التلقائي الفوري بمجرد تعديل أسعار الصرف اليومية المتذبذبة لليوم بالسوق الموازي، لحماية هوامش رأس المال البديل للمستودع بالكامل.' 
                    : 'Customer suggested prices automatically dynamically follow parallel currency updates protecting warehouse replacement costs.'}
                </p>
              </div>
            </div>
          )}

          {/* TAB 4: TRANSACTION HISTORY TABLES */}
          {activeTab === 'history' && (
            <div className="space-y-4 bg-slate-50/50 dark:bg-zinc-950/15 p-4 rounded-xl border border-slate-200/50 dark:border-zinc-800/50">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Purchase log */}
                <div className="space-y-2">
                  <h5 className="text-xs font-black text-slate-400 uppercase tracking-widest block flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{isRtl ? 'سجل حركات الاستيراد والشراء السابقة' : 'Historical Purchases Log'}</span>
                  </h5>
                  <div className="max-h-[140px] overflow-y-auto bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg p-2 space-y-1.5 font-mono text-[11px]">
                    {purchaseHistory.length > 0 ? (
                      purchaseHistory.map((item, idx) => (
                        <div key={idx} className="flex justify-between border-b border-slate-50 dark:border-zinc-800/60 pb-1 flex-wrap gap-1">
                          <span className="text-slate-400">{item.date}</span>
                          <span className="font-bold">{item.supplierName}</span>
                          <span className="text-indigo-600">Qty: {item.quantity} • Cost: {item.purchasePrice} {item.currency}</span>
                        </div>
                      ))
                    ) : (
                      <p className="text-[10px] text-slate-400 italic py-2 text-center">
                        {isRtl ? 'لا توجد حركات استيراد سابقة مسجلة' : 'No previous import history on record'}
                      </p>
                    )}
                  </div>
                </div>

                {/* Sales history */}
                <div className="space-y-2">
                  <h5 className="text-xs font-black text-slate-400 uppercase tracking-widest block flex items-center gap-1">
                    <Activity className="w-3.5 h-3.5" />
                    <span>{isRtl ? 'سجل عمليات بيع المستهلكين' : 'Historical Sales Log'}</span>
                  </h5>
                  <div className="max-h-[140px] overflow-y-auto bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg p-2 space-y-1.5 font-mono text-[11px]">
                    {sellingHistory.length > 0 ? (
                      sellingHistory.map((item, idx) => (
                        <div key={idx} className="flex justify-between border-b border-slate-50 dark:border-zinc-800/60 pb-1 flex-wrap gap-1">
                          <span className="text-slate-400">{item.date}</span>
                          <span className="font-bold">{item.customerName}</span>
                          <span className="text-emerald-600">Qty: {item.quantity} • {Math.ceil(item.sellingPriceSDG).toLocaleString()} SDG</span>
                        </div>
                      ))
                    ) : (
                      <p className="text-[10px] text-slate-400 italic py-2 text-center">
                        {isRtl ? 'لم تسجل أي عمليات بيع لهذا المنتج بعد' : 'No previous sales logged for this part'}
                      </p>
                    )}
                  </div>
                </div>

              </div>

              {/* Price adjustment History log */}
              <div className="space-y-2">
                <h5 className="text-xs font-black text-slate-400 uppercase tracking-widest block flex items-center gap-1">
                  <History className="w-3.5 h-3.5" />
                  <span>{isRtl ? 'أرشيف وتعديل أسعار بيع المنتج السابقة' : 'Historical Suggested Repricing Log'}</span>
                </h5>
                <div className="max-h-[100px] overflow-y-auto bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg p-2 space-y-1.5 font-mono text-[10px]">
                  {priceHistory.length > 0 ? (
                    priceHistory.map((item, idx) => (
                      <div key={idx} className="flex justify-between border-b border-slate-50 dark:border-zinc-800/60 pb-1 flex-wrap gap-1">
                        <span className="text-slate-400">{item.date}</span>
                        <span>{isRtl ? 'المستخدم:' : 'By:'} {item.user}</span>
                        <span>Retail: <strong className="text-indigo-600">{item.newPriceRetail} SDG</strong> (Old: {item.oldPriceRetail} SDG)</span>
                        <span className="text-slate-400 font-sans">Reason: {item.reason}</span>
                      </div>
                    ))
                  ) : (
                    <p className="text-[10px] text-slate-400 italic text-center">
                      {isRtl ? 'لم يجرى أي تعديل تسعير مالي يدوي سابق' : 'No manual price adjustments on record'}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

        </div>

      </div>

      {/* FOOTER ACTION BUTTONS */}
      <div className="p-4 border-t border-slate-100 dark:border-zinc-850 flex justify-end gap-3 bg-slate-50 dark:bg-zinc-900/60 shrink-0 print:hidden">
        <button
          onClick={onClose}
          className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer transition-all flex items-center gap-2"
        >
          <FileText className="w-4 h-4" />
          <span>{isRtl ? 'موافق وإغلاق' : 'Done & Close'}</span>
        </button>
      </div>

    </div>
  );
}
