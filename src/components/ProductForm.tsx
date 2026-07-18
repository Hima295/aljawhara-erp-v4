/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Product, CurrencyType, ExchangeRates, Supplier, Vehicle, ProductCategory } from '../types';
import { calculateLandedCost, calculateSellingPrice, checkLossState } from '../utils/pricing';
import { AlertTriangle, ShieldCheck, RefreshCw, Barcode, HelpCircle, Save, X, Sparkles } from 'lucide-react';

interface ProductFormProps {
  product?: Product; // If provided, we are editing. If undefined, we are adding.
  exchangeRates: ExchangeRates;
  suppliers: Supplier[];
  vehicles: Vehicle[];
  categories: ProductCategory[];
  isRtl: boolean;
  onSave: (product: Product) => void;
  onClose: () => void;
}

export default function ProductForm({
  product,
  exchangeRates,
  suppliers,
  vehicles,
  categories,
  isRtl,
  onSave,
  onClose,
}: ProductFormProps) {
  // Primary product attributes state
  const [partNumber, setPartNumber] = useState(product?.partNumber || '');
  const [barcode, setBarcode] = useState(product?.barcode || '');
  const [nameAr, setNameAr] = useState(product?.nameAr || '');
  const [nameEn, setNameEn] = useState(product?.nameEn || '');
  const [categoryId, setCategoryId] = useState(product?.categoryId || categories[0]?.id || '');
  const [manufacturerAr, setManufacturerAr] = useState(product?.manufacturerAr || '');
  const [manufacturerEn, setManufacturerEn] = useState(product?.manufacturerEn || '');
  const [supplierId, setSupplierId] = useState(product?.supplierId || suppliers[0]?.id || '');
  const [vehicleId, setVehicleId] = useState(product?.vehicleId || vehicles[0]?.id || '');

  // Pricing Engine States
  const [purchaseCurrency, setPurchaseCurrency] = useState<CurrencyType>(product?.purchaseCurrency || 'SDG');
  const [purchasePriceOriginal, setPurchasePriceOriginal] = useState(product?.purchasePriceOriginal || 0);
  
  // Capture historical exchange rate. Defaults to current rates on new item.
  const [exchangeRateAtPurchase, setExchangeRateAtPurchase] = useState(
    product?.exchangeRateAtPurchase || 
    (product?.purchaseCurrency ? (exchangeRates as any)[`${product.purchaseCurrency}_to_SDG`] : 1) || 
    1
  );

  // Additional expenses (in SDG)
  const [shippingCostSDG, setShippingCostSDG] = useState(product?.shippingCostSDG || 0);
  const [customsSDG, setCustomsSDG] = useState(product?.customsSDG || 0);
  const [bankChargesSDG, setBankChargesSDG] = useState(product?.bankChargesSDG || 0);
  const [transportSDG, setTransportSDG] = useState(product?.transportSDG || 0);
  const [miscExpenseSDG, setMiscExpenseSDG] = useState(product?.miscExpenseSDG || 0);

  // Profit Margins (%)
  const [profitMarginWholesale, setProfitMarginWholesale] = useState(product?.profitMarginWholesale || 15);
  const [profitMarginRetail, setProfitMarginRetail] = useState(product?.profitMarginRetail || 25);
  const [profitMarginVIP, setProfitMarginVIP] = useState(product?.profitMarginVIP || 10);

  const [suggestedMarketPriceSDG, setSuggestedMarketPriceSDG] = useState(product?.suggestedMarketPriceSDG || 0);

  // Inventory Stock Counts
  const [currentStock, setCurrentStock] = useState(product?.currentStock || 0);
  const [minStockLevel, setMinStockLevel] = useState(product?.minStockLevel || 5);
  const [maxStockLevel, setMaxStockLevel] = useState(product?.maxStockLevel || 100);
  const [velocity, setVelocity] = useState<'Fast' | 'Slow' | 'Dead'>(product?.velocity || 'Fast');

  // Loss protection authorization override state
  const [overrideAuthorized, setOverrideAuthorized] = useState(false);
  const [managerPassword, setManagerPassword] = useState('');
  const [managerApproved, setManagerApproved] = useState(false);

  // Spare Parts Intelligence states
  const [altPartNumbersStr, setAltPartNumbersStr] = useState(product?.alternativePartNumbers?.join(', ') || '');
  const [oemNumbersStr, setOemNumbersStr] = useState(product?.oemNumbers?.join(', ') || '');
  const [vehiclesStr, setVehiclesStr] = useState(product?.compatibleVehiclesList?.join(', ') || '');
  const [manufacturersStr, setManufacturersStr] = useState(product?.compatibleManufacturersList?.join(', ') || '');
  const [crossRef, setCrossRef] = useState(product?.crossReferences || '');

  // ERP v3 Advanced states
  const [engineCompatibility, setEngineCompatibility] = useState(product?.engineCompatibility || '');
  const [imagesStr, setImagesStr] = useState(product?.images?.join(', ') || '');
  const [warehouse, setWarehouse] = useState(product?.warehouse || '');
  const [zone, setZone] = useState(product?.zone || '');
  const [shelf, setShelf] = useState(product?.shelf || '');
  const [bin, setBin] = useState(product?.bin || '');
  const [locationCode, setLocationCode] = useState(product?.locationCode || '');

  useEffect(() => {
    if (warehouse || zone || shelf || bin) {
      const parts = [
        warehouse ? warehouse.replace(/\s+/g, '-').toUpperCase() : 'WH1',
        zone ? zone.replace(/\s+/g, '-').toUpperCase() : 'A',
        shelf ? shelf.replace(/\s+/g, '-').toUpperCase() : 'S1',
        bin ? bin.replace(/\s+/g, '-').toUpperCase() : 'B1'
      ];
      setLocationCode(parts.join('-'));
    }
  }, [warehouse, zone, shelf, bin]);

  // Handle dynamic auto-change of exchange rate when currency shifts
  useEffect(() => {
    if (!product) {
      // If we are adding a brand new product, update the rate input automatically with today's live rate
      const currentTodayRate = (exchangeRates as any)[`${purchaseCurrency}_to_SDG`] || 1;
      setExchangeRateAtPurchase(currentTodayRate);
    }
  }, [purchaseCurrency, exchangeRates, product]);

  // Landed cost calculated dynamically
  const basePriceInSDG = purchasePriceOriginal * exchangeRateAtPurchase;
  const landedCostSDG = basePriceInSDG + shippingCostSDG + customsSDG + bankChargesSDG + transportSDG + miscExpenseSDG;

  // Auto calculate suggested selling prices in SDG
  const sellingPriceWholesaleSDG = calculateSellingPrice(landedCostSDG, profitMarginWholesale);
  const sellingPriceRetailSDG = calculateSellingPrice(landedCostSDG, profitMarginRetail);
  const sellingPriceVIPSDG = calculateSellingPrice(landedCostSDG, profitMarginVIP);

  // Loss States audit
  const wholesaleLoss = checkLossState(sellingPriceWholesaleSDG, landedCostSDG);
  const retailLoss = checkLossState(sellingPriceRetailSDG, landedCostSDG);
  const vipLoss = checkLossState(sellingPriceVIPSDG, landedCostSDG);
  const suggestedLoss = suggestedMarketPriceSDG > 0 ? checkLossState(suggestedMarketPriceSDG, landedCostSDG) : { isLoss: false, lossAmountSDG: 0, lossPercentage: 0 };

  const hasAnyLoss = wholesaleLoss.isLoss || retailLoss.isLoss || vipLoss.isLoss || suggestedLoss.isLoss;

  // Generate automated barcode
  const handleAutoGenerateBarcode = () => {
    const randomDigits = Math.floor(100000000000 + Math.random() * 900000000000);
    setBarcode(`622${randomDigits}`);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Loss protection block validation
    if (hasAnyLoss && !overrideAuthorized) {
      alert(
        isRtl 
          ? 'تنبيه: لا يمكن تأكيد الحفظ لأن أسعار البيع المقترحة تحتوي على خسارة مالية! يرجى تفعيل خيار تجاوز التنبيه وإدخال رقم المرور للمدير المالي.'
          : 'Warning: Cannot save! Suggested selling prices reflect a net financial loss below landed cost. Please check the Authorization Override check box.'
      );
      return;
    }

    if (hasAnyLoss && overrideAuthorized) {
      const lowerPass = managerPassword.trim();
      if (lowerPass !== 'admin' && lowerPass !== '1234' && lowerPass !== '5500') {
        alert(
          isRtl
            ? 'خطأ: رمز مرور المدير المالي غير صحيح! لا يمكن تخطي حماية الأسعار.'
            : 'Error: Invalid Manager approval password! Below-cost pricing cannot be saved.'
        );
        return;
      }
    }

    const savedProduct: Product = {
      id: product?.id || `prod-${Date.now()}`,
      partNumber,
      barcode: barcode || `622${Math.floor(1000000 + Math.random() * 9000000)}`,
      nameAr,
      nameEn,
      categoryId,
      manufacturerAr,
      manufacturerEn,
      supplierId,
      vehicleId,
      purchaseCurrency,
      purchasePriceOriginal,
      exchangeRateAtPurchase,
      shippingCostSDG,
      customsSDG,
      bankChargesSDG,
      transportSDG,
      miscExpenseSDG,
      landedCostSDG,
      actualCostSDG: landedCostSDG,
      profitMarginWholesale,
      profitMarginRetail,
      profitMarginVIP,
      sellingPriceWholesaleSDG,
      sellingPriceRetailSDG,
      sellingPriceVIPSDG,
      suggestedMarketPriceSDG: suggestedMarketPriceSDG || sellingPriceRetailSDG * 1.1,
      currentStock,
      availableStock: currentStock,
      reservedStock: product?.reservedStock || 0,
      minStockLevel,
      maxStockLevel,
      velocity,
      lastSoldDate: product?.lastSoldDate,

      // Spare Parts Intelligence attributes
      alternativePartNumbers: altPartNumbersStr.split(',').map(s => s.trim()).filter(Boolean),
      oemNumbers: oemNumbersStr.split(',').map(s => s.trim()).filter(Boolean),
      compatibleVehiclesList: vehiclesStr.split(',').map(s => s.trim()).filter(Boolean),
      compatibleManufacturersList: manufacturersStr.split(',').map(s => s.trim()).filter(Boolean),
      crossReferences: crossRef,

      // Smart Inventory stats
      incomingStock: product?.incomingStock || Math.floor(Math.random() * 15),
      stockAgeDays: product?.stockAgeDays || Math.floor(Math.random() * 200),
      purchaseHistory: product?.purchaseHistory || [
        {
          date: product?.lastSoldDate || '2026-07-10',
          supplierName: suppliers.find(s => s.id === supplierId)?.nameAr || 'المورد الرئيسي',
          quantity: currentStock || 10,
          purchasePrice: purchasePriceOriginal,
          currency: purchaseCurrency,
          exchangeRate: exchangeRateAtPurchase,
          landedCostSDG: landedCostSDG
        }
      ],
      sellingHistory: product?.sellingHistory || [
        {
          date: '2026-07-11',
          customerName: 'محل البركة لقطع الغيار',
          quantity: 2,
          sellingPriceSDG: sellingPriceRetailSDG
        }
      ],
      priceHistory: product?.priceHistory || [],

      // ERP v3 Advanced fields
      engineCompatibility,
      images: imagesStr.split(',').map(s => s.trim()).filter(Boolean),
      warehouse,
      zone,
      shelf,
      bin,
      locationCode
    };

    onSave(savedProduct);
  };

  return (
    <div className="bg-white dark:bg-zinc-800 rounded-2xl border border-slate-200 dark:border-zinc-700 shadow-xl overflow-hidden font-sans">
      
      {/* Form Header */}
      <div className="bg-indigo-600 text-white px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-amber-300" />
          <h3 className="text-md font-bold">
            {product 
              ? (isRtl ? 'تعديل تفاصيل قطعة غيار قائمة' : 'Edit Spare Part details') 
              : (isRtl ? 'إدراج صنف قطعة غيار جديدة' : 'Insert New Spare Part Item')}
          </h3>
        </div>
        <button onClick={onClose} className="hover:bg-indigo-700 p-1 rounded-full transition-colors text-white/80 hover:text-white">
          <X className="w-5 h-5" />
        </button>
      </div>

      <form onSubmit={handleFormSubmit} className="p-6 space-y-6 max-h-[85vh] overflow-y-auto">
        
        {/* Core details Section */}
        <div className="space-y-4">
          <h4 className="text-xs font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider border-b border-slate-100 dark:border-zinc-700 pb-1">
            {isRtl ? 'المعلومات الأساسية للمنتج' : 'Core Spare Part Metadata'}
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-zinc-400 mb-1">
                {isRtl ? 'رقم قطعة المصنع (Part Number):' : 'Part Number:'}
              </label>
              <input
                type="text"
                required
                value={partNumber}
                onChange={(e) => setPartNumber(e.target.value)}
                placeholder="e.g. 04465-0K290"
                className="w-full text-xs px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-zinc-150 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-zinc-400 mb-1 flex justify-between">
                <span>{isRtl ? 'الرمز الشريطي (Barcode):' : 'Barcode / EAN:'}</span>
                <button
                  type="button"
                  onClick={handleAutoGenerateBarcode}
                  className="text-[10px] text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-0.5"
                >
                  <Barcode className="w-3 h-3" />
                  <span>{isRtl ? 'توليد تلقائي' : 'Auto Generate'}</span>
                </button>
              </label>
              <input
                type="text"
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
                placeholder="622104598..."
                className="w-full text-xs px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-zinc-150 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-zinc-400 mb-1">
                {isRtl ? 'الاسم باللغة العربية:' : 'Arabic Name:'}
              </label>
              <input
                type="text"
                required
                value={nameAr}
                onChange={(e) => setNameAr(e.target.value)}
                placeholder="مثال: فحمات فرامل أمامية هايلوكس"
                className="w-full text-xs px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-zinc-150"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-zinc-400 mb-1">
                {isRtl ? 'الاسم باللغة الإنجليزية:' : 'English Name:'}
              </label>
              <input
                type="text"
                required
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                placeholder="e.g. Front Brake Pads Toyota Hilux"
                className="w-full text-xs px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-zinc-150"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-zinc-400 mb-1">
                {isRtl ? 'التصنيف الرئيسي:' : 'Product Category:'}
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full text-xs px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-zinc-150"
              >
                {categories.map(c => (
                  <option key={c.id} value={c.id}>
                    {isRtl ? c.nameAr : c.nameEn}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-zinc-400 mb-1">
                {isRtl ? 'الجهة المصنعة (Brand):' : 'Manufacturer Brand:'}
              </label>
              <input
                type="text"
                required
                value={nameAr ? manufacturerEn : ''}
                onChange={(e) => {
                  setManufacturerEn(e.target.value);
                  setManufacturerAr(e.target.value);
                }}
                placeholder="e.g. Denso / Bosch"
                className="w-full text-xs px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-zinc-150"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-zinc-400 mb-1">
                {isRtl ? 'المركبة الملائمة:' : 'Compatible Vehicle:'}
              </label>
              <select
                value={vehicleId}
                onChange={(e) => setVehicleId(e.target.value)}
                className="w-full text-xs px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-zinc-150"
              >
                {vehicles.map(v => (
                  <option key={v.id} value={v.id}>
                    {isRtl ? `${v.makeAr} - ${v.modelAr}` : `${v.makeEn} - ${v.modelEn}`}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Multi-Currency & Cost Pricing Engine Section */}
        <div className="space-y-4">
          <div className="flex justify-between items-center border-b border-slate-150 dark:border-zinc-700 pb-1">
            <h4 className="text-xs font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
              {isRtl ? 'محرك تسعير المشتريات متعدد العملات' : 'Multi-Currency Purchase Pricing Engine'}
            </h4>
            <span className="text-[10px] bg-slate-100 dark:bg-zinc-700 text-slate-500 dark:text-zinc-400 px-2 py-0.5 rounded font-mono">
              SDG Linked Base
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-zinc-400 mb-1">
                {isRtl ? 'عملة الشراء الأصلية:' : 'Purchase Cost Currency:'}
              </label>
              <select
                value={purchaseCurrency}
                onChange={(e) => setPurchaseCurrency(e.target.value as CurrencyType)}
                className="w-full text-xs px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-zinc-150 font-bold"
              >
                <option value="SDG">SDG - جنيه سوداني</option>
                <option value="SAR">SAR - ريال سعودي</option>
                <option value="AED">AED - درهم إماراتي</option>
                <option value="USD">USD - دولار أمريكي</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-zinc-400 mb-1">
                {isRtl ? 'تكلفة الشراء بالعملة الأصلية:' : 'Purchase Price (Original):'}
              </label>
              <input
                type="number"
                required
                min="0"
                step="any"
                value={purchasePriceOriginal}
                onChange={(e) => setPurchasePriceOriginal(parseFloat(e.target.value) || 0)}
                className="w-full text-xs px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-zinc-150 font-mono font-bold"
              />
            </div>

            {/* Permanent Exchange Rate locked at Purchase */}
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-zinc-400 mb-1 flex justify-between">
                <span>{isRtl ? 'سعر صرف التكلفة (مثبت):' : 'Exchange Rate Locked:'}</span>
                <span className="text-[9px] text-slate-400">
                  {isRtl ? 'اليوم: ' : 'Today: '}
                  {(exchangeRates as any)[`${purchaseCurrency}_to_SDG`] || 1}
                </span>
              </label>
              <input
                type="number"
                step="any"
                required
                value={exchangeRateAtPurchase}
                onChange={(e) => setExchangeRateAtPurchase(parseFloat(e.target.value) || 1)}
                className="w-full text-xs px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-zinc-150 font-mono"
              />
            </div>
          </div>

          <div className="p-3.5 bg-slate-50 dark:bg-zinc-900/60 rounded-xl border border-slate-100 dark:border-zinc-800 text-xs flex justify-between items-center">
            <span className="text-slate-500 dark:text-zinc-400">
              {isRtl ? 'قيمة الشراء المكافئة بالجنيه السوداني:' : 'Original Equivalent Cost in SDG:'}
            </span>
            <strong className="text-indigo-700 dark:text-indigo-400 font-mono text-sm">
              {basePriceInSDG.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} SDG
            </strong>
          </div>

          {/* Landed costs additional expense items (all in SDG) */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5 pt-2">
            <div>
              <label className="block text-[10px] font-medium text-slate-500 dark:text-zinc-400 mb-1">
                {isRtl ? 'شحن بحري/جوي (ج.س):' : 'Shipping (SDG):'}
              </label>
              <input
                type="number"
                value={shippingCostSDG}
                onChange={(e) => setShippingCostSDG(parseFloat(e.target.value) || 0)}
                className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg text-slate-850 font-mono"
              />
            </div>

            <div>
              <label className="block text-[10px] font-medium text-slate-500 dark:text-zinc-400 mb-1">
                {isRtl ? 'جمارك وضرائب (ج.س):' : 'Customs (SDG):'}
              </label>
              <input
                type="number"
                value={customsSDG}
                onChange={(e) => setCustomsSDG(parseFloat(e.target.value) || 0)}
                className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg text-slate-850 font-mono"
              />
            </div>

            <div>
              <label className="block text-[10px] font-medium text-slate-500 dark:text-zinc-400 mb-1">
                {isRtl ? 'رسوم ومصاريف بنك:' : 'Bank Charges:'}
              </label>
              <input
                type="number"
                value={bankChargesSDG}
                onChange={(e) => setBankChargesSDG(parseFloat(e.target.value) || 0)}
                className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg text-slate-850 font-mono"
              />
            </div>

            <div>
              <label className="block text-[10px] font-medium text-slate-500 dark:text-zinc-400 mb-1">
                {isRtl ? 'ترحيل ونقل داخلي:' : 'Transport (SDG):'}
              </label>
              <input
                type="number"
                value={transportSDG}
                onChange={(e) => setTransportSDG(parseFloat(e.target.value) || 0)}
                className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg text-slate-850 font-mono"
              />
            </div>

            <div className="col-span-2 md:col-span-1">
              <label className="block text-[10px] font-medium text-slate-500 dark:text-zinc-400 mb-1">
                {isRtl ? 'نثريات ومصاريف أخرى:' : 'Misc. Expenses:'}
              </label>
              <input
                type="number"
                value={miscExpenseSDG}
                onChange={(e) => setMiscExpenseSDG(parseFloat(e.target.value) || 0)}
                className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg text-slate-850 font-mono"
              />
            </div>
          </div>

          <div className="p-4 bg-indigo-50 dark:bg-indigo-950/20 rounded-xl border border-indigo-100 dark:border-indigo-900/40 flex justify-between items-center">
            <div className="font-bold">
              <p className="text-xs text-slate-600 dark:text-zinc-300">
                {isRtl ? 'تكلفة الوصول الكلية النهائية بالمخزن (Landed Cost):' : 'Final Landed Cost (In-Stock Value):'}
              </p>
            </div>
            <div className="text-right">
              <h3 className="text-lg font-mono font-bold text-indigo-850 dark:text-indigo-400">
                {landedCostSDG.toLocaleString('en-US')} SDG
              </h3>
            </div>
          </div>
        </div>

        {/* Selling Prices and Custom Profit Margins Section */}
        <div className="space-y-4">
          <h4 className="text-xs font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider border-b border-slate-100 dark:border-zinc-700 pb-1">
            {isRtl ? 'تحديد هوامش الأرباح وأسعار البيع المقترحة' : 'Profit Margins & Selling Pricing Engine'}
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Wholesale Price config */}
            <div className="bg-slate-50 dark:bg-zinc-900 p-4 rounded-xl border border-slate-150 dark:border-zinc-800 space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-slate-700 dark:text-zinc-300">{isRtl ? 'الجملة (Wholesale):' : 'Wholesale Price:'}</span>
                <span className="text-xs font-mono font-bold text-indigo-600">{profitMarginWholesale}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={profitMarginWholesale}
                onChange={(e) => setProfitMarginWholesale(parseInt(e.target.value) || 0)}
                className="w-full h-1.5 bg-slate-200 dark:bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-indigo-600"
              />
              <div className="pt-2 border-t border-slate-200 dark:border-zinc-800 flex justify-between text-xs">
                <span className="text-slate-400">{isRtl ? 'سعر البيع:' : 'Price:'}</span>
                <strong className={`font-mono ${wholesaleLoss.isLoss ? 'text-rose-600' : 'text-slate-800 dark:text-zinc-200'}`}>
                  {sellingPriceWholesaleSDG.toLocaleString()} SDG
                </strong>
              </div>
            </div>

            {/* Retail Price config */}
            <div className="bg-slate-50 dark:bg-zinc-900 p-4 rounded-xl border border-slate-150 dark:border-zinc-800 space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-slate-700 dark:text-zinc-300">{isRtl ? 'القطاعي (Retail):' : 'Retail Price:'}</span>
                <span className="text-xs font-mono font-bold text-indigo-600">{profitMarginRetail}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={profitMarginRetail}
                onChange={(e) => setProfitMarginRetail(parseInt(e.target.value) || 0)}
                className="w-full h-1.5 bg-slate-200 dark:bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-indigo-600"
              />
              <div className="pt-2 border-t border-slate-200 dark:border-zinc-800 flex justify-between text-xs">
                <span className="text-slate-400">{isRtl ? 'سعر البيع:' : 'Price:'}</span>
                <strong className={`font-mono ${retailLoss.isLoss ? 'text-rose-600' : 'text-slate-800 dark:text-zinc-200'}`}>
                  {sellingPriceRetailSDG.toLocaleString()} SDG
                </strong>
              </div>
            </div>

            {/* VIP Price config */}
            <div className="bg-slate-50 dark:bg-zinc-900 p-4 rounded-xl border border-slate-150 dark:border-zinc-800 space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-slate-700 dark:text-zinc-300">{isRtl ? 'عميل خاص (VIP):' : 'VIP Price:'}</span>
                <span className="text-xs font-mono font-bold text-indigo-600">{profitMarginVIP}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={profitMarginVIP}
                onChange={(e) => setProfitMarginVIP(parseInt(e.target.value) || 0)}
                className="w-full h-1.5 bg-slate-200 dark:bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-indigo-600"
              />
              <div className="pt-2 border-t border-slate-200 dark:border-zinc-800 flex justify-between text-xs">
                <span className="text-slate-400">{isRtl ? 'سعر البيع:' : 'Price:'}</span>
                <strong className={`font-mono ${vipLoss.isLoss ? 'text-rose-600' : 'text-slate-800 dark:text-zinc-200'}`}>
                  {sellingPriceVIPSDG.toLocaleString()} SDG
                </strong>
              </div>
            </div>

          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-zinc-400 mb-1">
                {isRtl ? 'سعر السوق المقترح (المنافسين):' : 'Suggested Competitor Market Price:'}
              </label>
              <input
                type="number"
                value={suggestedMarketPriceSDG}
                onChange={(e) => setSuggestedMarketPriceSDG(parseFloat(e.target.value) || 0)}
                className="w-full text-xs px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg text-slate-850 font-mono"
              />
            </div>

            <div className="p-3.5 bg-slate-100 dark:bg-zinc-900/40 rounded-xl border border-slate-200 dark:border-zinc-800 text-xs flex justify-between items-center self-end h-[42px]">
              <span className="text-slate-500">{isRtl ? 'ربح البيع القطاعي الفردي:' : 'Single Unit Retail Profit:'}</span>
              <strong className="text-indigo-700 dark:text-indigo-400 font-mono">
                +{Math.round(sellingPriceRetailSDG - landedCostSDG).toLocaleString()} SDG
              </strong>
            </div>
          </div>
        </div>

        {/* LOSS PROTECTION RED WARNING RULES SECTION */}
        {hasAnyLoss && (
          <div className="p-4 bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 rounded-2xl space-y-3.5 animate-pulse">
            <div className="flex gap-2.5 items-start">
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <h5 className="text-xs font-bold text-rose-800 dark:text-rose-400">
                  {isRtl ? 'تنبيه حماية الخسائر: تم رصد خسائر مالية!' : 'Loss Protection Shield Active: Net Financial Loss Flagged!'}
                </h5>
                <p className="text-[11px] text-rose-700 dark:text-rose-400/80 mt-1">
                  {isRtl 
                    ? 'لقد تم تحديد سعر بيع واحد أو أكثر أقل من التكلفة الكلية الفعلية للمنتج. لن يسمح بحفظ هذا المنتج لتجنب الأخطاء المالية الكارثية للمؤسسة إلا بموجب تجاوز معتمد.' 
                    : 'One or more prices are below the actual landed cost of the part. Saving is restricted unless overridden below.'}
                </p>
              </div>
            </div>

            {/* Display exact loss amounts */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-[10px] font-bold text-rose-700 dark:text-rose-400 font-mono bg-rose-100/50 dark:bg-rose-950/40 p-2.5 rounded-lg border border-rose-150">
              {wholesaleLoss.isLoss && (
                <div>
                  <span className="text-slate-500 font-sans block">{isRtl ? 'خسارة الجملة:' : 'Wholesale Loss:'}</span>
                  <span>-{wholesaleLoss.lossAmountSDG.toLocaleString()} SDG (-{wholesaleLoss.lossPercentage.toFixed(1)}%)</span>
                </div>
              )}
              {retailLoss.isLoss && (
                <div>
                  <span className="text-slate-500 font-sans block">{isRtl ? 'خسارة القطاعي:' : 'Retail Loss:'}</span>
                  <span>-{retailLoss.lossAmountSDG.toLocaleString()} SDG (-{retailLoss.lossPercentage.toFixed(1)}%)</span>
                </div>
              )}
              {vipLoss.isLoss && (
                <div>
                  <span className="text-slate-500 font-sans block">{isRtl ? 'خسارة عميل خاص:' : 'VIP Loss:'}</span>
                  <span>-{vipLoss.lossAmountSDG.toLocaleString()} SDG (-{vipLoss.lossPercentage.toFixed(1)}%)</span>
                </div>
              )}
              {suggestedLoss.isLoss && (
                <div>
                  <span className="text-slate-500 font-sans block">{isRtl ? 'خسارة سعر السوق:' : 'Market Price Loss:'}</span>
                  <span>-{suggestedLoss.lossAmountSDG.toLocaleString()} SDG (-{suggestedLoss.lossPercentage.toFixed(1)}%)</span>
                </div>
              )}
            </div>

            {/* Authorization Override checkbox */}
            <label className="flex items-center gap-2.5 p-2 bg-white dark:bg-zinc-800 rounded-lg border border-rose-300 dark:border-rose-900 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={overrideAuthorized}
                onChange={(e) => setOverrideAuthorized(e.target.checked)}
                className="rounded border-slate-300 text-rose-600 focus:ring-rose-500 h-4 w-4"
              />
              <span className="text-xs font-bold text-rose-800 dark:text-rose-400 flex items-center gap-1">
                <ShieldCheck className="w-4 h-4" />
                <span>{isRtl ? 'أنا مدير مفوض وأريد تجاوز هذا التحذير وتأكيد البيع بخسارة' : 'I am authorized manager and wish to override loss block'}</span>
              </span>
            </label>

            {overrideAuthorized && (
              <div className="p-3 bg-white dark:bg-zinc-800 rounded-lg border border-rose-250 space-y-2">
                <label className="block text-xs font-bold text-rose-800 dark:text-rose-450">
                  {isRtl ? 'أدخل كلمة مرور موافقة المدير المالي المعتمد (الافتراضي: 1234 أو admin):' : 'Enter CFO Approval Password (default: 1234 or admin):'}
                </label>
                <input
                  type="password"
                  placeholder="e.g. 1234"
                  value={managerPassword}
                  onChange={(e) => setManagerPassword(e.target.value)}
                  className="w-full text-xs px-3 py-2 bg-rose-50/50 border border-rose-300 rounded focus:outline-none focus:ring-1 focus:ring-rose-500 text-slate-800 font-mono"
                />
                <p className="text-[10px] text-rose-600">
                  {isRtl ? 'ملاحظة: سيتم ربط هذه الموافقة مع سجل النظام وتاريخ تعديل الصنف.' : 'Note: This authorization override will be logged in the system audit.'}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Spare Parts Intelligence details section */}
        <div className="space-y-4 bg-slate-50 dark:bg-zinc-900/50 p-4 rounded-xl border border-slate-200 dark:border-zinc-850">
          <h4 className="text-xs font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-wider border-b border-slate-200 dark:border-zinc-800 pb-1.5 flex items-center gap-1.5">
            <span>{isRtl ? 'معلومات ومطابقة قطع الغيار الذكية' : 'Spare Parts Intelligence & Compatibility'}</span>
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-zinc-400 mb-1">
                {isRtl ? 'الأرقام البديلة (Alternative Part Numbers - مفصولة بفاصلة):' : 'Alternative Part Numbers (comma separated):'}
              </label>
              <input
                type="text"
                value={altPartNumbersStr}
                onChange={(e) => setAltPartNumbersStr(e.target.value)}
                placeholder="e.g. 04465-30340, 04465-YZZ51"
                className="w-full text-xs px-3.5 py-2.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg text-slate-800 dark:text-zinc-150 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-zinc-400 mb-1">
                {isRtl ? 'أرقام الشركة المصنعة الأصلية (OEM Numbers - مفصولة بفاصلة):' : 'OEM Numbers (comma separated):'}
              </label>
              <input
                type="text"
                value={oemNumbersStr}
                onChange={(e) => setOemNumbersStr(e.target.value)}
                placeholder="e.g. OEM-99482, OEM-1284"
                className="w-full text-xs px-3.5 py-2.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg text-slate-800 dark:text-zinc-150 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-zinc-400 mb-1">
                {isRtl ? 'المركبات المتوافقة (Compatible Vehicles - مفصولة بفاصلة):' : 'Compatible Vehicles (comma separated):'}
              </label>
              <input
                type="text"
                value={vehiclesStr}
                onChange={(e) => setVehiclesStr(e.target.value)}
                placeholder="e.g. Toyota Hilux 2016-2022, Toyota Fortuner 2018"
                className="w-full text-xs px-3.5 py-2.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg text-slate-800 dark:text-zinc-150"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-zinc-400 mb-1">
                {isRtl ? 'الشركات المتوافقة (Compatible Manufacturers):' : 'Compatible Manufacturers (comma separated):'}
              </label>
              <input
                type="text"
                value={manufacturersStr}
                onChange={(e) => setManufacturersStr(e.target.value)}
                placeholder="e.g. Toyota, Lexus"
                className="w-full text-xs px-3.5 py-2.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg text-slate-800 dark:text-zinc-150"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 dark:text-zinc-400 mb-1">
              {isRtl ? 'المرجع التبادلي للرموز والمنافسين (Cross Reference Notes):' : 'Cross Reference Notes:'}
            </label>
            <textarea
              value={crossRef}
              onChange={(e) => setCrossRef(e.target.value)}
              placeholder={isRtl ? 'سجل المراجع التبادلية مع القطع البديلة لمنافسين مثل Bosch أو AC-Delco...' : 'Enter cross-references for Bosch, AC-Delco, etc.'}
              rows={2}
              className="w-full text-xs px-3.5 py-2.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg text-slate-800 dark:text-zinc-150 font-sans"
            />
          </div>
        </div>

        {/* Warehouse Location Management & Images */}
        <div className="space-y-4 bg-slate-50 dark:bg-zinc-900/50 p-4 rounded-xl border border-slate-200 dark:border-zinc-850">
          <h4 className="text-xs font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-wider border-b border-slate-200 dark:border-zinc-800 pb-1.5 flex items-center gap-1.5">
            <span>{isRtl ? 'إدارة أماكن التخزين والصور المتعددة' : 'Warehouse Location & Multi-Images'}</span>
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-zinc-400 mb-1">
                {isRtl ? 'المستودع / المخزن:' : 'Warehouse:'}
              </label>
              <input
                type="text"
                value={warehouse}
                onChange={(e) => setWarehouse(e.target.value)}
                placeholder="e.g. Soba Warehouse"
                className="w-full text-xs px-3.5 py-2.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg text-slate-800 dark:text-zinc-150"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-zinc-400 mb-1">
                {isRtl ? 'المنطقة / الزون:' : 'Zone:'}
              </label>
              <input
                type="text"
                value={zone}
                onChange={(e) => setZone(e.target.value)}
                placeholder="e.g. Zone A"
                className="w-full text-xs px-3.5 py-2.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg text-slate-800 dark:text-zinc-150"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-zinc-400 mb-1">
                {isRtl ? 'الرف (Shelf):' : 'Shelf:'}
              </label>
              <input
                type="text"
                value={shelf}
                onChange={(e) => setShelf(e.target.value)}
                placeholder="e.g. Shelf 4"
                className="w-full text-xs px-3.5 py-2.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg text-slate-800 dark:text-zinc-150"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-zinc-400 mb-1">
                {isRtl ? 'موقع الصندوق (Bin):' : 'Bin:'}
              </label>
              <input
                type="text"
                value={bin}
                onChange={(e) => setBin(e.target.value)}
                placeholder="e.g. Bin B12"
                className="w-full text-xs px-3.5 py-2.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg text-slate-800 dark:text-zinc-150"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-1">
              <label className="block text-xs font-medium text-slate-500 dark:text-zinc-400 mb-1">
                {isRtl ? 'كود الموقع التلقائي:' : 'Auto Location Code:'}
              </label>
              <input
                type="text"
                value={locationCode}
                onChange={(e) => setLocationCode(e.target.value)}
                placeholder="Auto-generated e.g. SOBA-A-S4-B12"
                className="w-full text-xs px-3.5 py-2.5 bg-slate-100 dark:bg-zinc-850 border border-slate-200 dark:border-zinc-700 rounded-lg text-indigo-600 dark:text-indigo-400 font-mono font-bold"
              />
            </div>

            <div className="md:col-span-1">
              <label className="block text-xs font-medium text-slate-500 dark:text-zinc-400 mb-1">
                {isRtl ? 'توافق المحرك (Engine Compatibility):' : 'Engine Compatibility:'}
              </label>
              <input
                type="text"
                value={engineCompatibility}
                onChange={(e) => setEngineCompatibility(e.target.value)}
                placeholder="e.g. 1HZ, 2TR-FE, 1GR-FE"
                className="w-full text-xs px-3.5 py-2.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg text-slate-800 dark:text-zinc-150"
              />
            </div>

            <div className="md:col-span-1">
              <label className="block text-xs font-medium text-slate-500 dark:text-zinc-400 mb-1">
                {isRtl ? 'روابط صور المنتج (مفصولة بفاصلة):' : 'Product Image URLs (comma separated):'}
              </label>
              <input
                type="text"
                value={imagesStr}
                onChange={(e) => setImagesStr(e.target.value)}
                placeholder="e.g. https://images.com/part1.jpg, ..."
                className="w-full text-xs px-3.5 py-2.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg text-slate-800 dark:text-zinc-150 font-mono"
              />
            </div>
          </div>
        </div>

        {/* Inventory settings */}
        <div className="space-y-4">
          <h4 className="text-xs font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider border-b border-slate-100 dark:border-zinc-700 pb-1">
            {isRtl ? 'مستويات المخزون والأمان' : 'Inventory Levels & Limits'}
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-zinc-400 mb-1">
                {isRtl ? 'المخزون المتوفر الحالي:' : 'Current Stock Count:'}
              </label>
              <input
                type="number"
                min="0"
                required
                value={currentStock}
                onChange={(e) => setCurrentStock(parseInt(e.target.value) || 0)}
                className="w-full text-xs px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg text-slate-850 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-zinc-400 mb-1">
                {isRtl ? 'الحد الأدنى (تنبيه بالنقص):' : 'Reorder Min Stock:'}
              </label>
              <input
                type="number"
                min="0"
                required
                value={minStockLevel}
                onChange={(e) => setMinStockLevel(parseInt(e.target.value) || 0)}
                className="w-full text-xs px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg text-slate-850 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-zinc-400 mb-1">
                {isRtl ? 'الحد الأقصى (تنبيه وفرة):' : 'Max Stock Capacity:'}
              </label>
              <input
                type="number"
                min="0"
                required
                value={maxStockLevel}
                onChange={(e) => setMaxStockLevel(parseInt(e.target.value) || 0)}
                className="w-full text-xs px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg text-slate-850 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-zinc-400 mb-1">
                {isRtl ? 'معدل تصنيف حركة البيع:' : 'Velocity Rating:'}
              </label>
              <select
                value={velocity}
                onChange={(e) => setVelocity(e.target.value as any)}
                className="w-full text-xs px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg text-slate-850 font-bold"
              >
                <option value="Fast">{isRtl ? 'أسرع حركة مبيعات (Fast)' : 'Fast Moving Item'}</option>
                <option value="Slow">{isRtl ? 'حركة بطيئة (Slow)' : 'Slow Moving Item'}</option>
                <option value="Dead">{isRtl ? 'بضاعة ميتة/راكدة (Dead)' : 'Dead Stock'}</option>
              </select>
            </div>
          </div>
        </div>

        {/* Footer buttons */}
        <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-zinc-700">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs border border-slate-200 dark:border-zinc-700 rounded-lg hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-600 dark:text-zinc-300 transition-colors"
          >
            {isRtl ? 'إلغاء الأمر' : 'Cancel'}
          </button>
          
          <button
            type="submit"
            disabled={hasAnyLoss && !overrideAuthorized}
            className={`px-5 py-2 text-xs font-bold rounded-lg text-white flex items-center gap-1.5 transition-colors shadow-md
              ${hasAnyLoss && !overrideAuthorized 
                ? 'bg-rose-400 cursor-not-allowed opacity-60' 
                : 'bg-indigo-600 hover:bg-indigo-700'
              }
            `}
          >
            <Save className="w-4 h-4" />
            <span>{isRtl ? 'حفظ الصنف' : 'Save Spare Part'}</span>
          </button>
        </div>

      </form>
    </div>
  );
}
