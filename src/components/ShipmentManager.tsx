/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Shipment, Supplier, Product, ExchangeRates } from '../types';
import { 
  Ship, 
  Package, 
  Plus, 
  Trash2, 
  Eye, 
  ArrowRightLeft, 
  Percent, 
  TrendingUp, 
  DollarSign, 
  Calendar, 
  Globe, 
  Check, 
  X, 
  AlertCircle,
  Truck,
  Layers,
  ArrowRight
} from 'lucide-react';

interface ShipmentManagerProps {
  shipments: Shipment[];
  suppliers: Supplier[];
  products: Product[];
  exchangeRates: ExchangeRates;
  isRtl: boolean;
  onAddShipment: (shipment: Shipment) => void;
  onUpdateShipment: (shipment: Shipment) => void;
  onDeleteShipment: (id: string) => void;
  onAddProduct: (product: Product) => void;
}

// Mock parts being imported in the active shipment for simulation
interface ShipmentPartItem {
  partNumber: string;
  nameAr: string;
  nameEn: string;
  manufacturerEn: string;
  categoryName: string;
  categoryId: string;
  quantity: number;
  weightKg: number;
  originalPrice: number; // in foreign currency
  apportionedExpenseSDG: number;
  landedCostSDG: number;
  profitMarginWholesale: number; // e.g. 15
  profitMarginRetail: number;    // e.g. 25
}

export default function ShipmentManager({
  shipments,
  suppliers,
  products,
  exchangeRates,
  isRtl,
  onAddShipment,
  onUpdateShipment,
  onDeleteShipment,
  onAddProduct,
}: ShipmentManagerProps) {
  const [activeShipmentId, setActiveShipmentId] = useState<string | null>(shipments[0]?.id || null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingShipment, setEditingShipment] = useState<Shipment | null>(null);

  // Form states
  const [shipmentNumber, setShipmentNumber] = useState('');
  const [containerNumber, setContainerNumber] = useState('');
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id || '');
  const [country, setCountry] = useState('الإمارات العربية المتحدة');
  const [shippingCompany, setShippingCompany] = useState('');
  const [billOfLading, setBillOfLading] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [purchaseDate, setPurchaseDate] = useState('');
  const [shippingDate, setShippingDate] = useState('');
  const [arrivalDate, setArrivalDate] = useState('');
  const [customsClearanceDate, setCustomsClearanceDate] = useState('');
  const [status, setStatus] = useState<Shipment['status']>('Draft');
  const [invoiceValue, setInvoiceValue] = useState(0);
  const [currency, setCurrency] = useState<'USD' | 'AED' | 'SAR' | 'SDG'>('AED');
  const [shippingCost, setShippingCost] = useState(0);
  const [insurance, setInsurance] = useState(0);
  const [customs, setCustoms] = useState(0);
  const [transportation, setTransportation] = useState(0);
  const [storage, setStorage] = useState(0);
  const [otherExpenses, setOtherExpenses] = useState(0);
  const [numberOfCartons, setNumberOfCartons] = useState(1);
  const [numberOfParts, setNumberOfParts] = useState(100);
  const [notes, setNotes] = useState('');
  const [expenseDistributionMethod, setExpenseDistributionMethod] = useState<Shipment['expenseDistributionMethod']>('Value');

  // Apportionment Simulation active items
  const [simulatedParts, setSimulatedParts] = useState<ShipmentPartItem[]>([
    {
      partNumber: 'TOY-48510-80259',
      nameAr: 'مساعد خلفي هايلوكس دبل كابين',
      nameEn: 'Shock Absorber Rear Hilux Double-Cabin',
      manufacturerEn: 'Toyota Genuine',
      categoryName: 'مساعدات ونظام تعليق',
      categoryId: 'cat-suspension',
      quantity: 150,
      weightKg: 4.5,
      originalPrice: 120, // in selected shipment currency
      apportionedExpenseSDG: 0,
      landedCostSDG: 0,
      profitMarginWholesale: 15,
      profitMarginRetail: 25,
    },
    {
      partNumber: 'TOY-04152-YZZA1',
      nameAr: 'فلتر زيت كروزر V8',
      nameEn: 'Oil Filter Land Cruiser V8',
      manufacturerEn: 'Toyota Genuine',
      categoryName: 'فلاتر ومستهلكات',
      categoryId: 'cat-filters',
      quantity: 500,
      weightKg: 0.2,
      originalPrice: 18,
      apportionedExpenseSDG: 0,
      landedCostSDG: 0,
      profitMarginWholesale: 18,
      profitMarginRetail: 30,
    },
    {
      partNumber: 'TOY-04465-0K290',
      nameAr: 'فحمات فرامل هايلوكس أمامية',
      nameEn: 'Brake Pads Front Hilux',
      manufacturerEn: 'Toyota Genuine',
      categoryName: 'فرامل ونظام كبح',
      categoryId: 'cat-brakes',
      quantity: 250,
      weightKg: 1.2,
      originalPrice: 85,
      apportionedExpenseSDG: 0,
      landedCostSDG: 0,
      profitMarginWholesale: 15,
      profitMarginRetail: 25,
    },
  ]);

  const activeShipment = shipments.find(s => s.id === activeShipmentId) || shipments[0];

  // Helper: Convert shipment currency rate to SDG
  const getExchangeRate = (curr: string) => {
    switch (curr) {
      case 'USD': return exchangeRates.USD_to_SDG;
      case 'AED': return exchangeRates.AED_to_SDG;
      case 'SAR': return exchangeRates.SAR_to_SDG;
      default: return 1;
    }
  };

  // Perform actual apportionment math
  const getApportionedCalculations = (ship: Shipment) => {
    if (!ship) return { totalExpensesSDG: 0, invoiceCostSDG: 0, totalShipmentCostSDG: 0, items: [] };

    const rate = getExchangeRate(ship.currency);
    const invoiceCostSDG = ship.invoiceValue * rate;
    const totalExpensesSDG = 
      ship.shippingCost + 
      ship.insurance + 
      ship.customs + 
      ship.transportation + 
      ship.storage + 
      ship.otherExpenses;
    const totalShipmentCostSDG = invoiceCostSDG + totalExpensesSDG;

    // Distribute among simulated parts
    const totalQty = simulatedParts.reduce((sum, p) => sum + p.quantity, 0);
    const totalValueOriginal = simulatedParts.reduce((sum, p) => sum + (p.originalPrice * p.quantity), 0);
    const totalWeight = simulatedParts.reduce((sum, p) => sum + (p.weightKg * p.quantity), 0);

    const updatedParts = simulatedParts.map((p, idx) => {
      let apportionedCostSDG = 0;
      const partTotalOriginalPriceInSDG = p.originalPrice * rate * p.quantity;

      if (ship.expenseDistributionMethod === 'Value') {
        // Apportion by value proportion
        const proportion = totalValueOriginal > 0 ? (p.originalPrice * p.quantity) / totalValueOriginal : 0;
        apportionedCostSDG = totalExpensesSDG * proportion;
      } else if (ship.expenseDistributionMethod === 'Quantity') {
        // Apportion by quantity proportion
        const proportion = totalQty > 0 ? p.quantity / totalQty : 0;
        apportionedCostSDG = totalExpensesSDG * proportion;
      } else if (ship.expenseDistributionMethod === 'Weight') {
        // Apportion by weight proportion
        const proportion = totalWeight > 0 ? (p.weightKg * p.quantity) / totalWeight : 0;
        apportionedCostSDG = totalExpensesSDG * proportion;
      } else {
        // Manual / Equal Split
        apportionedCostSDG = totalExpensesSDG / simulatedParts.length;
      }

      const singleApportionedSDG = apportionedCostSDG / p.quantity;
      const landedCostSDG = (p.originalPrice * rate) + singleApportionedSDG;

      return {
        ...p,
        apportionedExpenseSDG: singleApportionedSDG,
        landedCostSDG: landedCostSDG,
      };
    });

    return {
      invoiceCostSDG,
      totalExpensesSDG,
      totalShipmentCostSDG,
      items: updatedParts,
    };
  };

  const calcs = getApportionedCalculations(activeShipment);

  const resetForm = () => {
    setShipmentNumber(`SH-2026-00${shipments.length + 1}`);
    setContainerNumber('');
    setSupplierId(suppliers[0]?.id || '');
    setCountry(isRtl ? 'الإمارات العربية المتحدة' : 'United Arab Emirates');
    setShippingCompany('');
    setBillOfLading('');
    setInvoiceNumber('');
    setPurchaseDate(new Date().toISOString().split('T')[0]);
    setShippingDate('');
    setArrivalDate('');
    setCustomsClearanceDate('');
    setStatus('Draft');
    setInvoiceValue(20000);
    setCurrency('AED');
    setShippingCost(400000);
    setInsurance(80000);
    setCustoms(650000);
    setTransportation(180000);
    setStorage(50000);
    setOtherExpenses(40000);
    setNumberOfCartons(6);
    setNumberOfParts(900);
    setNotes('');
    setExpenseDistributionMethod('Value');
    setEditingShipment(null);
  };

  const handleOpenAddForm = () => {
    resetForm();
    setShowAddForm(true);
  };

  const handleEditShipment = (ship: Shipment) => {
    setEditingShipment(ship);
    setShipmentNumber(ship.shipmentNumber);
    setContainerNumber(ship.containerNumber);
    setSupplierId(ship.supplierId);
    setCountry(ship.country);
    setShippingCompany(ship.shippingCompany);
    setBillOfLading(ship.billOfLading);
    setInvoiceNumber(ship.invoiceNumber);
    setPurchaseDate(ship.purchaseDate);
    setShippingDate(ship.shippingDate);
    setArrivalDate(ship.arrivalDate);
    setCustomsClearanceDate(ship.customsClearanceDate);
    setStatus(ship.status);
    setInvoiceValue(ship.invoiceValue);
    setCurrency(ship.currency);
    setShippingCost(ship.shippingCost);
    setInsurance(ship.insurance);
    setCustoms(ship.customs);
    setTransportation(ship.transportation);
    setStorage(ship.storage);
    setOtherExpenses(ship.otherExpenses);
    setNumberOfCartons(ship.numberOfCartons);
    setNumberOfParts(ship.numberOfParts);
    setNotes(ship.notes);
    setExpenseDistributionMethod(ship.expenseDistributionMethod);
    setShowAddForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const shipObj: Shipment = {
      id: editingShipment ? editingShipment.id : `ship-${Date.now()}`,
      shipmentNumber,
      containerNumber,
      supplierId,
      country,
      shippingCompany,
      billOfLading,
      invoiceNumber,
      purchaseDate,
      shippingDate,
      arrivalDate,
      customsClearanceDate,
      status,
      invoiceValue,
      currency,
      shippingCost,
      insurance,
      customs,
      transportation,
      storage,
      otherExpenses,
      numberOfCartons,
      numberOfParts,
      notes,
      expenseDistributionMethod,
    };

    if (editingShipment) {
      onUpdateShipment(shipObj);
      alert(isRtl ? 'تم تحديث الشحنة بنجاح!' : 'Shipment updated successfully!');
    } else {
      onAddShipment(shipObj);
      setActiveShipmentId(shipObj.id);
      alert(isRtl ? 'تم تسجيل الشحنة الجديدة بالمستندات!' : 'New shipment successfully logged!');
    }
    setShowAddForm(false);
  };

  const handleDelete = (id: string) => {
    if (confirm(isRtl ? 'هل أنت متأكد من حذف ملف الشحنة بالكامل؟' : 'Are you sure you want to delete this shipment record?')) {
      onDeleteShipment(id);
      if (activeShipmentId === id) {
        setActiveShipmentId(shipments[0]?.id || null);
      }
    }
  };

  // One-Click Repricing Margin handlers
  const handleUpdateMargin = (index: number, type: 'wholesale' | 'retail', margin: number) => {
    const updated = [...simulatedParts];
    if (type === 'wholesale') {
      updated[index].profitMarginWholesale = margin;
    } else {
      updated[index].profitMarginRetail = margin;
    }
    setSimulatedParts(updated);
  };

  // Disperse & Add to Inventory
  const handleDisperseInventory = () => {
    if (!activeShipment) return;

    calcs.items.forEach(item => {
      // Create new spare part in catalog
      const newPart: Product = {
        id: `prod-ship-${Date.now()}-${item.partNumber}`,
        partNumber: item.partNumber,
        barcode: `S-${Math.floor(10000000000 + Math.random() * 90000000000)}`,
        nameAr: item.nameAr,
        nameEn: item.nameEn,
        categoryId: item.categoryId,
        manufacturerAr: item.manufacturerEn === 'Toyota Genuine' ? 'تويوتا الأصلي' : 'تجاري ممتاز',
        manufacturerEn: item.manufacturerEn,
        supplierId: activeShipment.supplierId,
        engineCompatibility: '1KD-FTV, 2TR-FE, 1GR-FE',
        vehicleId: 'veh-hilux', // default vehicle
        purchasePriceOriginal: item.originalPrice,
        purchaseCurrency: activeShipment.currency,
        exchangeRateAtPurchase: getExchangeRate(activeShipment.currency),
        shippingCostSDG: item.apportionedExpenseSDG,
        customsSDG: 0, // already included inside shippingCostSDG as apportioned
        bankChargesSDG: 0,
        transportSDG: 0,
        miscExpenseSDG: 0,
        landedCostSDG: item.landedCostSDG,
        actualCostSDG: item.landedCostSDG,
        profitMarginWholesale: item.profitMarginWholesale,
        profitMarginRetail: item.profitMarginRetail,
        profitMarginVIP: 10,
        sellingPriceWholesaleSDG: Math.ceil(item.landedCostSDG * (1 + item.profitMarginWholesale / 100)),
        sellingPriceRetailSDG: Math.ceil(item.landedCostSDG * (1 + item.profitMarginRetail / 100)),
        sellingPriceVIPSDG: Math.ceil(item.landedCostSDG * 1.1),
        suggestedMarketPriceSDG: Math.ceil(item.landedCostSDG * (1 + item.profitMarginRetail / 100) * 1.05),
        currentStock: item.quantity,
        availableStock: item.quantity,
        reservedStock: 0,
        incomingStock: 0,
        minStockLevel: 20,
        maxStockLevel: 500,
        warehouse: 'المستودع الرئيسي (الخرطوم)',
        zone: 'أ',
        shelf: 'مساعدين - 4',
        bin: 'ب-12',
        locationCode: 'WH1-A-SH4-B12',
        velocity: 'Fast',
        stockAgeDays: 1,
        images: ['https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&q=80&w=300']
      };

      onAddProduct(newPart);
    });

    // Update status to Completed
    const completedShipment: Shipment = {
      ...activeShipment,
      status: 'Completed',
      customsClearanceDate: new Date().toISOString().split('T')[0]
    };
    onUpdateShipment(completedShipment);

    alert(isRtl 
      ? '🚀 تم صرف تكاليف الشحن بنجاح وإدراج جميع قطع الغيار المستوردة في المخزون الرئيسي بأسعار البيع الجديدة ومواقع تخزينها الرفوف!'
      : '🚀 Apportionment complete! All parts have been imported into the core inventory with locations and calculated selling prices!'
    );
  };

  return (
    <div className="space-y-6">
      
      {/* 🚢 HEADER BANNER & STATS */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-indigo-900 text-white rounded-2xl shadow">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-indigo-800 rounded-xl">
            <Ship className="w-6 h-6 text-indigo-200 animate-pulse" />
          </div>
          <div>
            <h3 className="text-md font-black tracking-wide">
              {isRtl ? 'إدارة الشحنات وخطوط الاستيراد البحرية' : 'Shipment Management & Customs Tracking'}
            </h3>
            <p className="text-xs text-indigo-200/80">
              {isRtl ? 'تتبع الحاويات، تسوية مصاريف التخليص الجمركي، وحساب تكلفة الوصول للقطع دقة بالمليم.' : 'Manage global containers, freight customs clearance, and apportion costs with laser accuracy.'}
            </p>
          </div>
        </div>

        <button
          onClick={handleOpenAddForm}
          className="bg-indigo-500 hover:bg-indigo-600 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-all flex items-center gap-1.5 shadow"
        >
          <Plus className="w-4 h-4" />
          <span>{isRtl ? 'تسجيل شحنة / حاوية جديدة' : 'Log New Container'}</span>
        </button>
      </div>

      {/* Grid: Left Column (Shipments List), Right Column (Apportionment Simulator) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: SHIPMENTS DIRECTORY (SPAN 4) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white dark:bg-zinc-850 rounded-2xl border border-slate-200 dark:border-zinc-800 p-4 space-y-3 shadow-sm">
            <h4 className="text-xs font-black text-slate-400 dark:text-zinc-500 uppercase tracking-widest flex items-center gap-1">
              <Layers className="w-4 h-4" />
              <span>{isRtl ? 'سجل الشحنات النشطة' : 'Active Imports Journal'}</span>
            </h4>

            <div className="space-y-2">
              {shipments.map(ship => {
                const isSelected = ship.id === activeShipmentId;
                const sup = suppliers.find(s => s.id === ship.supplierId);
                const isDraft = ship.status === 'Draft';
                const isTransit = ship.status === 'In Transit';
                const isCustoms = ship.status === 'Customs';
                const isArrived = ship.status === 'Arrived';
                const isCompleted = ship.status === 'Completed';

                return (
                  <div
                    key={ship.id}
                    onClick={() => setActiveShipmentId(ship.id)}
                    className={`p-3.5 rounded-xl border transition-all cursor-pointer select-none relative overflow-hidden flex flex-col justify-between
                      ${isSelected 
                        ? 'border-indigo-600 bg-indigo-50/35 dark:bg-indigo-950/20 shadow-sm' 
                        : 'border-slate-150 bg-slate-50/50 dark:bg-zinc-900/20 hover:bg-slate-100/50 dark:hover:bg-zinc-900/50'}`}
                  >
                    {/* Status Badge */}
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-xs font-black font-mono text-indigo-650 dark:text-indigo-400">
                        {ship.shipmentNumber}
                      </span>
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full
                        ${isCompleted ? 'bg-emerald-100 text-emerald-800' : ''}
                        ${isTransit ? 'bg-blue-100 text-blue-800' : ''}
                        ${isCustoms ? 'bg-amber-100 text-amber-800' : ''}
                        ${isArrived ? 'bg-indigo-100 text-indigo-800' : ''}
                        ${isDraft ? 'bg-slate-100 text-slate-600' : ''}
                      `}>
                        {isRtl 
                          ? isCompleted ? 'مكتملة ومصروفة' : isTransit ? 'في البحر' : isCustoms ? 'التخليص الجمركي' : isArrived ? 'وصلت الميناء' : 'مسودة'
                          : ship.status}
                      </span>
                    </div>

                    <div className="space-y-1 text-xs">
                      <p className="font-bold text-slate-800 dark:text-zinc-200">
                        {sup ? (isRtl ? sup.nameAr : sup.nameEn) : ship.supplierId}
                      </p>
                      <div className="grid grid-cols-2 gap-1 text-[10px] text-slate-400 font-mono">
                        <div>CN: {ship.containerNumber}</div>
                        <div>VAL: {ship.invoiceValue.toLocaleString()} {ship.currency}</div>
                      </div>
                    </div>

                    <div className="mt-3.5 pt-2 border-t border-slate-100 dark:border-zinc-800 flex justify-between items-center text-[10px]">
                      <span className="text-slate-400 flex items-center gap-0.5">
                        <Calendar className="w-3 h-3" />
                        <span>{ship.purchaseDate}</span>
                      </span>
                      <div className="flex gap-2">
                        <button 
                          onClick={(e) => { e.stopPropagation(); handleEditShipment(ship); }}
                          className="text-indigo-600 hover:underline"
                        >
                          {isRtl ? 'تعديل' : 'Edit'}
                        </button>
                        <button 
                          onClick={(e) => { e.stopPropagation(); handleDelete(ship.id); }}
                          className="text-rose-500 hover:underline"
                        >
                          {isRtl ? 'حذف' : 'Delete'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Apportionment & Dispersion Engine (SPAN 8) */}
        <div className="lg:col-span-8 space-y-4">
          
          {activeShipment ? (
            <div className="bg-white dark:bg-zinc-850 rounded-2xl border border-slate-200 dark:border-zinc-800 p-5 shadow-sm space-y-6">
              
              {/* Shipment Meta Details summary */}
              <div className="flex flex-wrap justify-between items-start gap-4 pb-4 border-b border-slate-150 dark:border-zinc-800">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300 font-bold px-2 py-0.5 rounded">
                      {activeShipment.shipmentNumber}
                    </span>
                    <h4 className="text-md font-bold text-slate-800 dark:text-zinc-100">
                      {isRtl ? 'تفاصيل تكاليف حاوية الاستيراد' : 'Import Shipment Allocation details'}
                    </h4>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    {isRtl ? `الناقل الملاحي: ${activeShipment.shippingCompany} | رقم بوليصة الشحن: ${activeShipment.billOfLading}` : `Freight: ${activeShipment.shippingCompany} | Bill of Lading: ${activeShipment.billOfLading}`}
                  </p>
                </div>

                <div className="text-right">
                  <span className="text-[10px] text-slate-400 block uppercase font-bold">{isRtl ? 'طريقة توزيع المصاريف:' : 'Expense Apportionment Method:'}</span>
                  <span className="inline-flex items-center gap-1 text-xs font-black text-indigo-600 bg-indigo-50 dark:bg-indigo-950/35 px-2.5 py-1 rounded-full mt-1">
                    <ArrowRightLeft className="w-3.5 h-3.5" />
                    <span>{activeShipment.expenseDistributionMethod === 'Value' ? (isRtl ? 'توزيع نسبي حسب القيمة المالي' : 'Proportional by Value') : (isRtl ? 'توزيع متساوي بالتعداد' : 'Proportional by Qty')}</span>
                  </span>
                </div>
              </div>

              {/* Total Costs Breakdown Dashboard Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-3 bg-slate-50 dark:bg-zinc-900 border border-slate-200/60 dark:border-zinc-850 rounded-xl">
                  <span className="text-[10px] text-slate-400 font-bold block">{isRtl ? 'قيمة الفاتورة الأصلية:' : 'Invoice Purchase Value:'}</span>
                  <strong className="text-sm font-mono text-slate-700 dark:text-zinc-200">{activeShipment.invoiceValue.toLocaleString()} {activeShipment.currency}</strong>
                  <span className="text-[9px] text-slate-400 block border-t border-slate-100 mt-1 pt-1">
                    ≈ {calcs.invoiceCostSDG.toLocaleString('en-US', { maximumFractionDigits: 0 })} SDG
                  </span>
                </div>

                <div className="p-3 bg-rose-50/50 dark:bg-zinc-900 border border-rose-100 dark:border-zinc-850 rounded-xl">
                  <span className="text-[10px] text-rose-600 font-bold block">{isRtl ? 'إجمالي مصاريف الشحن والجمارك:' : 'Apportionable Expenses:'}</span>
                  <strong className="text-sm font-mono text-rose-600 dark:text-rose-400">{calcs.totalExpensesSDG.toLocaleString()} SDG</strong>
                  <span className="text-[9px] text-slate-400 block border-t border-slate-150 mt-1 pt-1">
                    {isRtl ? 'شحن، تأمين، جمارك وأرضيات' : 'Freight + Customs + Port charges'}
                  </span>
                </div>

                <div className="p-3 bg-indigo-50/40 dark:bg-zinc-900 border border-indigo-100 dark:border-zinc-850 rounded-xl">
                  <span className="text-[10px] text-indigo-600 font-bold block">{isRtl ? 'التكلفة الكلية للوصول (Landed):' : 'Total Landed Shipment Cost:'}</span>
                  <strong className="text-sm font-mono text-indigo-600 dark:text-indigo-300">{calcs.totalShipmentCostSDG.toLocaleString()} SDG</strong>
                  <span className="text-[9px] text-slate-400 block border-t border-slate-150 mt-1 pt-1">
                    {isRtl ? 'التكلفة المجمعة بالكامل للشركة' : 'Combined invoice + delivery costs'}
                  </span>
                </div>
              </div>

              {/* Expense items breakdown disclosure */}
              <div className="bg-slate-50 dark:bg-zinc-900 p-4 rounded-xl border border-slate-200/60 dark:border-zinc-800 space-y-3">
                <h5 className="text-[11px] font-black text-slate-500 uppercase tracking-wider">{isRtl ? 'تفصيل مصفوفة المصاريف المصاحبة (SDG):' : 'Accompanying Expense Array (SDG):'}</h5>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                  <div className="border-r border-slate-200 pr-2">
                    <span className="text-slate-400 block text-[10px]">{isRtl ? 'الشحن البحري:' : 'Sea Freight:'}</span>
                    <span className="font-mono font-bold">{activeShipment.shippingCost.toLocaleString()} SDG</span>
                  </div>
                  <div className="border-r border-slate-200 pr-2">
                    <span className="text-slate-400 block text-[10px]">{isRtl ? 'الجمارك وتخليص:' : 'Customs Duty:'}</span>
                    <span className="font-mono font-bold">{activeShipment.customs.toLocaleString()} SDG</span>
                  </div>
                  <div className="border-r border-slate-200 pr-2">
                    <span className="text-slate-400 block text-[10px]">{isRtl ? 'نقل وتخزين:' : 'Storage & Land:'}</span>
                    <span className="font-mono font-bold">{(activeShipment.transportation + activeShipment.storage).toLocaleString()} SDG</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">{isRtl ? 'تأمين ومصاريف بنك:' : 'Insurance & Bank:'}</span>
                    <span className="font-mono font-bold">{(activeShipment.insurance + activeShipment.otherExpenses).toLocaleString()} SDG</span>
                  </div>
                </div>
              </div>

              {/* Apportionment Output & Repricing Matrix */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <h5 className="text-xs font-black text-slate-700 dark:text-zinc-300">
                    {isRtl ? 'محاكاة توزيع التكلفة وأسعار البيع المستهدفة' : 'Cost Apportionment & Smart Repricing Matrix'}
                  </h5>
                  <span className="text-[10px] text-slate-400">
                    {isRtl ? 'يمكنك ضبط هوامش الربح لكل صنف لمشاهدة التغير مباشرة.' : 'Adjust margins below to reprice the imported parts instantly.'}
                  </span>
                </div>

                <div className="overflow-x-auto border border-slate-200 dark:border-zinc-800 rounded-xl">
                  <table className="w-full text-left font-sans text-xs">
                    <thead>
                      <tr className="bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-350 border-b border-slate-200">
                        <th className="p-2">{isRtl ? 'الصنف ورقمه' : 'Item & Part Number'}</th>
                        <th className="p-2 text-center">{isRtl ? 'الكمية' : 'Qty'}</th>
                        <th className="p-2 text-center">{isRtl ? 'التكلفة بالعملة' : 'FOB Price'}</th>
                        <th className="p-2 text-center">{isRtl ? 'حصة الشحن والجمارك' : 'Port Apportioned'}</th>
                        <th className="p-2 text-center bg-indigo-50 dark:bg-zinc-900">{isRtl ? 'سعر الوصول (SDG)' : 'Landed Cost (SDG)'}</th>
                        <th className="p-2 text-center">{isRtl ? 'هامش الجملة / البيع' : 'Margins (W / R)'}</th>
                        <th className="p-2 text-right">{isRtl ? 'سعر التجزئة المقترح' : 'Retail Price'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {calcs.items.map((item, idx) => {
                        const totalPartLanded = item.landedCostSDG;
                        const proposedRetail = totalPartLanded * (1 + item.profitMarginRetail / 100);

                        return (
                          <tr key={idx} className="border-b border-slate-150 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-900">
                            <td className="p-2">
                              <span className="font-bold text-slate-800 dark:text-zinc-250 block">{isRtl ? item.nameAr : item.nameEn}</span>
                              <span className="text-[10px] text-slate-400 font-mono block">{item.partNumber}</span>
                            </td>
                            <td className="p-2 text-center font-mono font-bold">{item.quantity}</td>
                            <td className="p-2 text-center font-mono">{item.originalPrice} {activeShipment.currency}</td>
                            <td className="p-2 text-center font-mono text-rose-600 font-bold">+{Math.round(item.apportionedExpenseSDG).toLocaleString()} SDG</td>
                            <td className="p-2 text-center font-mono bg-indigo-50 dark:bg-zinc-900/40 text-indigo-750 dark:text-indigo-400 font-black">
                              {Math.round(totalPartLanded).toLocaleString()} SDG
                            </td>
                            <td className="p-2 text-center">
                              <div className="flex flex-col gap-1 items-center">
                                <div className="flex items-center gap-1">
                                  <span className="text-[10px] text-slate-400">W:</span>
                                  <input 
                                    type="number" 
                                    value={item.profitMarginWholesale} 
                                    onChange={(e) => handleUpdateMargin(idx, 'wholesale', parseFloat(e.target.value) || 0)}
                                    className="w-10 text-center font-mono p-0.5 border border-slate-200 bg-white text-xs text-slate-700 dark:bg-zinc-800 dark:text-zinc-200"
                                  />
                                  <span className="text-[9px]">%</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <span className="text-[10px] text-slate-400">R:</span>
                                  <input 
                                    type="number" 
                                    value={item.profitMarginRetail} 
                                    onChange={(e) => handleUpdateMargin(idx, 'retail', parseFloat(e.target.value) || 0)}
                                    className="w-10 text-center font-mono p-0.5 border border-slate-200 bg-white text-xs text-slate-700 dark:bg-zinc-800 dark:text-zinc-200"
                                  />
                                  <span className="text-[9px]">%</span>
                                </div>
                              </div>
                            </td>
                            <td className="p-2 text-right font-mono font-black text-indigo-650 dark:text-indigo-400">
                              {Math.round(proposedRetail).toLocaleString()} SDG
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Disperse & Add to Inventory Trigger Panel */}
              <div className="pt-4 border-t border-slate-150 dark:border-zinc-800 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-emerald-600" />
                  <span className="text-xs text-slate-400">
                    {isRtl 
                      ? 'سيتم توليد قطع الغيار هذه بالباركودات الذكية في المستودعات الرئيسية عند كبسة زر التوزيع.'
                      : 'These imported spare parts will be fully instantiated into the live database.'}
                  </span>
                </div>

                <button
                  onClick={handleDisperseInventory}
                  disabled={activeShipment.status === 'Completed'}
                  className={`font-bold text-xs py-2.5 px-6 rounded-xl shadow transition-all flex items-center gap-1.5
                    ${activeShipment.status === 'Completed'
                      ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white hover:scale-105 active:scale-95 cursor-pointer'}`}
                >
                  <Check className="w-4 h-4" />
                  <span>{activeShipment.status === 'Completed' ? (isRtl ? 'تم صرف الشحنة للمخزون' : 'Apportioned & Dispersed') : (isRtl ? 'صرف الشحنة للمخازن وتعديل الأسعار' : 'Disperse & Apportion to Inventory')}</span>
                </button>
              </div>

            </div>
          ) : (
            <div className="p-8 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl text-center text-slate-400">
              <Ship className="w-12 h-12 mx-auto text-slate-300 animate-bounce mb-3" />
              <p className="text-sm font-bold">{isRtl ? 'لا توجد شحنات مسجلة حالياً!' : 'No shipments registered yet.'}</p>
              <button 
                onClick={handleOpenAddForm}
                className="mt-4 bg-indigo-600 text-white font-bold text-xs px-4 py-2 rounded-lg"
              >
                {isRtl ? 'إضافة شحنة أولى' : 'Add First Shipment'}
              </button>
            </div>
          )}

        </div>

      </div>

      {/* MODAL DRAWER FORM: ADD / EDIT SHIPMENT */}
      {showAddForm && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-zinc-800 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-5 border-b border-slate-100 dark:border-zinc-800 flex justify-between items-center">
              <h4 className="text-sm font-black text-slate-800 dark:text-zinc-100 flex items-center gap-2">
                <Ship className="w-5 h-5 text-indigo-600" />
                <span>{editingShipment ? (isRtl ? 'تعديل الشحنة الاستيرادية' : 'Edit Import Shipment') : (isRtl ? 'تسجيل شحنة استيرادية وحاوية جديدة' : 'Log New Import Shipment')}</span>
              </h4>
              <button onClick={() => setShowAddForm(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              
              {/* SECTION 1: Shipment Logistics */}
              <div className="space-y-4">
                <h5 className="text-[11px] font-black text-indigo-600 uppercase tracking-widest">{isRtl ? '1. معلومات الاستيراد واللوجستيات' : '1. Logistics & Container Information'}</h5>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-zinc-400 mb-1">{isRtl ? 'رقم الشحنة المرجعي:' : 'Shipment Number:'}</label>
                    <input 
                      type="text" 
                      required 
                      value={shipmentNumber} 
                      onChange={(e) => setShipmentNumber(e.target.value)}
                      className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-750 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-zinc-400 mb-1">{isRtl ? 'رقم الحاوية (Container No):' : 'Container Number:'}</label>
                    <input 
                      type="text" 
                      required 
                      value={containerNumber} 
                      onChange={(e) => setContainerNumber(e.target.value)}
                      className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-750 rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-zinc-400 mb-1">{isRtl ? 'المورد المصدر:' : 'Exporter Supplier:'}</label>
                    <select 
                      value={supplierId} 
                      onChange={(e) => setSupplierId(e.target.value)}
                      className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-750 rounded-lg text-slate-800 dark:text-zinc-200"
                    >
                      {suppliers.map(s => (
                        <option key={s.id} value={s.id}>{isRtl ? s.nameAr : s.nameEn}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-zinc-400 mb-1">{isRtl ? 'بلد التصدير:' : 'Origin Country:'}</label>
                    <input 
                      type="text" 
                      required 
                      value={country} 
                      onChange={(e) => setCountry(e.target.value)}
                      className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-750 rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-zinc-400 mb-1">{isRtl ? 'شركة الشحن:' : 'Shipping Line:'}</label>
                    <input 
                      type="text" 
                      value={shippingCompany} 
                      onChange={(e) => setShippingCompany(e.target.value)}
                      className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-750 rounded-lg"
                      placeholder="e.g. Maersk"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-zinc-400 mb-1">{isRtl ? 'رقم بوليصة الشحن (BOL):' : 'Bill of Lading:'}</label>
                    <input 
                      type="text" 
                      value={billOfLading} 
                      onChange={(e) => setBillOfLading(e.target.value)}
                      className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-750 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-zinc-400 mb-1">{isRtl ? 'رقم الفاتورة:' : 'Invoice Ref:'}</label>
                    <input 
                      type="text" 
                      value={invoiceNumber} 
                      onChange={(e) => setInvoiceNumber(e.target.value)}
                      className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-750 rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1">{isRtl ? 'تاريخ الشراء:' : 'Purchase Date:'}</label>
                    <input type="date" value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} className="w-full text-[10px] p-2 bg-slate-50 dark:bg-zinc-950 border border-slate-200 rounded" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1">{isRtl ? 'تاريخ الإبحار:' : 'Shipping Date:'}</label>
                    <input type="date" value={shippingDate} onChange={(e) => setShippingDate(e.target.value)} className="w-full text-[10px] p-2 bg-slate-50 dark:bg-zinc-950 border border-slate-200 rounded" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1">{isRtl ? 'تاريخ الوصول المتوقع:' : 'Arrival Date:'}</label>
                    <input type="date" value={arrivalDate} onChange={(e) => setArrivalDate(e.target.value)} className="w-full text-[10px] p-2 bg-slate-50 dark:bg-zinc-950 border border-slate-200 rounded" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1">{isRtl ? 'حالة الشحنة:' : 'Status:'}</label>
                    <select value={status} onChange={(e) => setStatus(e.target.value as Shipment['status'])} className="w-full text-[10px] p-2 bg-slate-50 dark:bg-zinc-950 border border-slate-200 rounded">
                      <option value="Draft">{isRtl ? 'مسودة' : 'Draft'}</option>
                      <option value="In Transit">{isRtl ? 'في البحر (In Transit)' : 'In Transit'}</option>
                      <option value="Customs">{isRtl ? 'في الجمارك والتخليص' : 'Customs'}</option>
                      <option value="Arrived">{isRtl ? 'وصلت المستودعات' : 'Arrived'}</option>
                      <option value="Completed">{isRtl ? 'مكتملة ومصروفة' : 'Completed'}</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* SECTION 2: Costs & Apportionment Parameters */}
              <div className="space-y-4">
                <h5 className="text-[11px] font-black text-rose-600 uppercase tracking-widest">{isRtl ? '2. التكاليف وتناسب التوزيع' : '2. Cost Apportionment Parameters'}</h5>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-zinc-400 mb-1">{isRtl ? 'قيمة فاتورة البضائع:' : 'Goods Invoice Value:'}</label>
                    <input 
                      type="number" 
                      required 
                      value={invoiceValue} 
                      onChange={(e) => setInvoiceValue(parseFloat(e.target.value) || 0)}
                      className="w-full text-xs p-2.5 bg-yellow-50 dark:bg-yellow-950/25 border border-amber-300 rounded-lg text-slate-800 font-bold dark:text-zinc-100"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-zinc-400 mb-1">{isRtl ? 'عملة الشراء:' : 'Invoice Currency:'}</label>
                    <select 
                      value={currency} 
                      onChange={(e) => setCurrency(e.target.value as any)}
                      className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-750 rounded-lg"
                    >
                      <option value="AED">AED (درهم إماراتي)</option>
                      <option value="USD">USD (دولار أمريكي)</option>
                      <option value="SAR">SAR (ريال سعودي)</option>
                      <option value="SDG">SDG (جنيه سوداني)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1">{isRtl ? 'تكلفة الشحن البحري (SDG):' : 'Ocean Freight (SDG):'}</label>
                    <input type="number" value={shippingCost} onChange={(e) => setShippingCost(parseFloat(e.target.value) || 0)} className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 rounded" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1">{isRtl ? 'رسوم التخليص والجمارك (SDG):' : 'Customs & Port Fees (SDG):'}</label>
                    <input type="number" value={customs} onChange={(e) => setCustoms(parseFloat(e.target.value) || 0)} className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 rounded" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1">{isRtl ? 'التأمين البحري (SDG):' : 'Marine Insurance (SDG):'}</label>
                    <input type="number" value={insurance} onChange={(e) => setInsurance(parseFloat(e.target.value) || 0)} className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 rounded" />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1">{isRtl ? 'النقل البري الداخلي (SDG):' : 'Local Transportation (SDG):'}</label>
                    <input type="number" value={transportation} onChange={(e) => setTransportation(parseFloat(e.target.value) || 0)} className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 rounded" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1">{isRtl ? 'أرضيات الحاويات ومخازن (SDG):' : 'Port Storage Fees (SDG):'}</label>
                    <input type="number" value={storage} onChange={(e) => setStorage(parseFloat(e.target.value) || 0)} className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 rounded" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1">{isRtl ? 'مصاريف أخرى (البنك/تراخيص):' : 'Misc Bank Charges (SDG):'}</label>
                    <input type="number" value={otherExpenses} onChange={(e) => setOtherExpenses(parseFloat(e.target.value) || 0)} className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 rounded" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-zinc-400 mb-1">{isRtl ? 'أسلوب توزيع المصاريف المفضل:' : 'Expense Apportionment Protocol:'}</label>
                    <select 
                      value={expenseDistributionMethod} 
                      onChange={(e) => setExpenseDistributionMethod(e.target.value as any)}
                      className="w-full text-xs p-2.5 bg-slate-100 dark:bg-zinc-800 border border-slate-250 dark:border-zinc-700 rounded-lg text-indigo-700 dark:text-indigo-400 font-bold"
                    >
                      <option value="Value">{isRtl ? 'التوزيع حسب القيمة المالية (بأعلى دقة)' : 'Proportional by Item Value (Standard)'}</option>
                      <option value="Quantity">{isRtl ? 'التوزيع بالتساوي حسب التعداد والكميات' : 'Proportional by Quantity'}</option>
                      <option value="Weight">{isRtl ? 'التوزيع حسب الوزن الإجمالي الفعلي' : 'Proportional by Weight'}</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-zinc-400 mb-1">{isRtl ? 'إجمالي كرتونات / التعداد المجمع للقطع:' : 'Total Cartons & Quantity:'}</label>
                    <div className="flex gap-2">
                      <input type="number" placeholder="Cartons" value={numberOfCartons} onChange={(e) => setNumberOfCartons(parseInt(e.target.value) || 1)} className="w-1/2 text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 rounded" />
                      <input type="number" placeholder="Parts Count" value={numberOfParts} onChange={(e) => setNumberOfParts(parseInt(e.target.value) || 1)} className="w-1/2 text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 rounded" />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-zinc-400 mb-1">{isRtl ? 'ملاحظات وتفاصيل المستودع:' : 'Shipment notes & warehouse allocation:'}</label>
                  <textarea 
                    value={notes} 
                    onChange={(e) => setNotes(e.target.value)}
                    rows={2}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 rounded-lg"
                    placeholder={isRtl ? 'سجل هنا تفاصيل إضافية عن شحنة قطع الغيار والمخازن...' : 'Log secondary shipment parameters, carrier routes or customs notes...'}
                  />
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-150">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg"
                >
                  {isRtl ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow-md"
                >
                  <Check className="w-4 h-4 inline mr-1" />
                  <span>{editingShipment ? (isRtl ? 'تحديث الشحنة المحددة' : 'Update Shipment') : (isRtl ? 'حفظ وإدراج الشحنة' : 'Log Shipment')}</span>
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}
