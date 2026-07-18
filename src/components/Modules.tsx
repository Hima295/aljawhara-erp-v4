/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Supplier, Customer, Vehicle, Product, ProductCategory, Shipment, ExchangeRates } from '../types';
import { generateBarcodePattern } from '../utils/pricing';
import ShipmentManager from './ShipmentManager';
import { 
  Users, 
  Truck, 
  Car, 
  FolderHeart, 
  Search, 
  ScanLine, 
  Printer, 
  CheckCircle, 
  Coins, 
  ShieldAlert, 
  Plus, 
  Eye, 
  PlusCircle, 
  ShoppingBag, 
  Barcode,
  Ship
} from 'lucide-react';

interface ModulesProps {
  suppliers: Supplier[];
  customers: Customer[];
  vehicles: Vehicle[];
  categories: ProductCategory[];
  products: Product[];
  isRtl: boolean;
  onAddSupplier: (supplier: Supplier) => void;
  onAddCustomer: (customer: Customer) => void;
  shipments: Shipment[];
  onAddShipment: (shipment: Shipment) => void;
  onUpdateShipment: (shipment: Shipment) => void;
  onDeleteShipment: (id: string) => void;
  onAddProduct: (product: Product) => void;
  exchangeRates: ExchangeRates;
  activeSubTab?: string;
  focusedDocumentId?: string;
  onClearFocusedDocumentId?: () => void;
}

export default function Modules({
  suppliers,
  customers,
  vehicles,
  categories,
  products,
  isRtl,
  onAddSupplier,
  onAddCustomer,
  shipments,
  onAddShipment,
  onUpdateShipment,
  onDeleteShipment,
  onAddProduct,
  exchangeRates,
  activeSubTab: activeSubTabExternal,
  focusedDocumentId,
  onClearFocusedDocumentId,
}: ModulesProps) {
  // Navigation tabs within Modules
  const [activeSubTab, setActiveSubTab] = useState<'search' | 'suppliers' | 'customers' | 'vehicles' | 'barcode' | 'shipments'>('search');

  useEffect(() => {
    if (activeSubTabExternal) {
      const validSubTabs = ['search', 'suppliers', 'customers', 'vehicles', 'barcode', 'shipments'];
      if (validSubTabs.includes(activeSubTabExternal)) {
        setActiveSubTab(activeSubTabExternal as any);
      }
    }
  }, [activeSubTabExternal]);

  // Supplier form state
  const [newSupNameAr, setNewSupNameAr] = useState('');
  const [newSupNameEn, setNewSupNameEn] = useState('');
  const [newSupPhone, setNewSupPhone] = useState('');
  const [newSupEmail, setNewSupEmail] = useState('');
  const [newSupAddress, setNewSupAddress] = useState('');

  // Customer form state
  const [newCustNameAr, setNewCustNameAr] = useState('');
  const [newCustNameEn, setNewCustNameEn] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustEmail, setNewCustEmail] = useState('');
  const [newCustType, setNewCustType] = useState<'Wholesale' | 'Retail' | 'VIP'>('Wholesale');
  const [newCustLimit, setNewCustLimit] = useState(1000000);

  // Search Center states
  const [searchQuery, setSearchQuery] = useState('');
  const [searchCategory, setSearchCategory] = useState('all');
  const [searchVehicle, setSearchVehicle] = useState('all');
  const [scannedMessage, setScannedMessage] = useState('');

  // Barcode Printer simulation states
  const [barcodePrintProduct, setBarcodePrintProduct] = useState<Product | null>(products[0] || null);

  // Handle supplier submit
  const handleSupplierSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newSup: Supplier = {
      id: `sup-${Date.now()}`,
      nameAr: newSupNameAr,
      nameEn: newSupNameEn,
      phone: newSupPhone,
      email: newSupEmail,
      address: newSupAddress,
      rating: 5.0,
      deliverySpeedDays: 14,
      totalOrders: 0,
      totalSpentSDG: 0,
    };
    onAddSupplier(newSup);
    setNewSupNameAr('');
    setNewSupNameEn('');
    setNewSupPhone('');
    setNewSupEmail('');
    setNewSupAddress('');
    alert(isRtl ? 'تم إضافة المورد الجديد بنجاح!' : 'Supplier added successfully!');
  };

  // Handle customer submit
  const handleCustomerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newCust: Customer = {
      id: `cust-${Date.now()}`,
      nameAr: newCustNameAr,
      nameEn: newCustNameEn,
      phone: newCustPhone,
      email: newCustEmail,
      type: newCustType,
      creditLimitSDG: newCustLimit,
      currentBalanceSDG: 0,
      totalPurchasesSDG: 0,
      orderCount: 0,
    };
    onAddCustomer(newCust);
    setNewCustNameAr('');
    setNewCustNameEn('');
    setNewCustPhone('');
    setNewCustEmail('');
    setNewCustLimit(1000000);
    alert(isRtl ? 'تم إضافة العميل الجديد بنجاح!' : 'Customer added successfully!');
  };

  // Scanner Simulator trigger
  const handleSimulateScanner = () => {
    if (products.length === 0) return;
    const randomIndex = Math.floor(Math.random() * products.length);
    const item = products[randomIndex];
    setSearchQuery(item.barcode);
    setScannedMessage(
      isRtl 
        ? `[صوت بيب] تم مسح الباركود بنجاح! تم تحديد: ${item.nameAr}` 
        : `[BEEP] Barcode scanned successfully! Selected: ${item.nameEn}`
    );
    setTimeout(() => setScannedMessage(''), 4000);
  };

  // Smart filter calculations
  const filteredProducts = products.filter(p => {
    const q = searchQuery.toLowerCase();
    const matchesQuery = 
      p.partNumber.toLowerCase().includes(q) ||
      p.barcode.toLowerCase().includes(q) ||
      p.nameAr.toLowerCase().includes(q) ||
      p.nameEn.toLowerCase().includes(q) ||
      p.manufacturerEn.toLowerCase().includes(q);

    const matchesCategory = searchCategory === 'all' || p.categoryId === searchCategory;
    const matchesVehicle = searchVehicle === 'all' || p.vehicleId === searchVehicle;

    return matchesQuery && matchesCategory && matchesVehicle;
  });

  return (
    <div className="bg-slate-50 dark:bg-zinc-900 rounded-2xl p-4 shadow-sm border border-slate-200 dark:border-zinc-800">
      
      {/* Sub menu tabs */}
      <div className="flex border-b border-slate-200 dark:border-zinc-700 mb-6 overflow-x-auto whitespace-nowrap">
        <button
          onClick={() => setActiveSubTab('search')}
          className={`px-4 py-2.5 text-xs font-bold transition-all flex items-center gap-1.5 border-b-2
            ${activeSubTab === 'search' 
              ? 'border-indigo-600 text-indigo-600' 
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200'}`}
        >
          <Search className="w-4 h-4" />
          <span>{isRtl ? 'مركز البحث الذكي والمحاكاة' : 'Smart Search & Scanner Simulator'}</span>
        </button>

        <button
          onClick={() => setActiveSubTab('suppliers')}
          className={`px-4 py-2.5 text-xs font-bold transition-all flex items-center gap-1.5 border-b-2
            ${activeSubTab === 'suppliers' 
              ? 'border-indigo-600 text-indigo-600' 
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200'}`}
        >
          <Truck className="w-4 h-4" />
          <span>{isRtl ? 'الموردين والتحليلات' : 'Suppliers & Performance'}</span>
        </button>

        <button
          onClick={() => setActiveSubTab('customers')}
          className={`px-4 py-2.5 text-xs font-bold transition-all flex items-center gap-1.5 border-b-2
            ${activeSubTab === 'customers' 
              ? 'border-indigo-600 text-indigo-600' 
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200'}`}
        >
          <Users className="w-4 h-4" />
          <span>{isRtl ? 'العملاء والائتمان' : 'Customers & Credit'}</span>
        </button>

        <button
          onClick={() => setActiveSubTab('vehicles')}
          className={`px-4 py-2.5 text-xs font-bold transition-all flex items-center gap-1.5 border-b-2
            ${activeSubTab === 'vehicles' 
              ? 'border-indigo-600 text-indigo-600' 
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200'}`}
        >
          <Car className="w-4 h-4" />
          <span>{isRtl ? 'قاعدة بيانات المركبات' : 'Vehicle Database'}</span>
        </button>

        <button
          onClick={() => setActiveSubTab('barcode')}
          className={`px-4 py-2.5 text-xs font-bold transition-all flex items-center gap-1.5 border-b-2
            ${activeSubTab === 'barcode' 
              ? 'border-indigo-600 text-indigo-600' 
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200'}`}
        >
          <Barcode className="w-4 h-4" />
          <span>{isRtl ? 'طباعة ملصقات الباركود' : 'Barcode Labels printer'}</span>
        </button>

        <button
          onClick={() => setActiveSubTab('shipments')}
          className={`px-4 py-2.5 text-xs font-bold transition-all flex items-center gap-1.5 border-b-2
            ${activeSubTab === 'shipments' 
              ? 'border-indigo-600 text-indigo-600' 
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200'}`}
        >
          <Ship className="w-4 h-4" />
          <span>{isRtl ? '🚢 إدارة الشحنات والاستيراد' : 'Imports & Shipments'}</span>
        </button>
      </div>

      {/* RENDER ACTIVE TAB */}
      
      {/* 1. SEARCH CENTER & SCANNER SIMULATION */}
      {activeSubTab === 'search' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-zinc-800 rounded-xl p-5 border border-slate-200 dark:border-zinc-700 shadow-sm space-y-4">
            <div className="flex justify-between items-center flex-wrap gap-2">
              <div>
                <h4 className="text-sm font-bold text-slate-800 dark:text-zinc-150">
                  {isRtl ? 'مركز الاستعلام المتقدم عن قطع الغيار' : 'Advanced Spare Parts Search center'}
                </h4>
                <p className="text-xs text-slate-400">
                  {isRtl ? 'فلترة فورية وتفاعلية حسب الأرقام المصنعية، أسماء القطع، أو باركود المسح.' : 'Dynamic real-time lookup by part numbers, barcodes, vehicles, or names.'}
                </p>
              </div>

              {/* Laser Scanner simulate trigger */}
              <button
                onClick={handleSimulateScanner}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2 rounded-lg flex items-center gap-1.5 transition-all shadow-md shrink-0 animate-bounce"
              >
                <ScanLine className="w-4 h-4" />
                <span>{isRtl ? 'محاكاة ماسح الباركود' : 'Simulate Laser Scanner [BEEP]'}</span>
              </button>
            </div>

            {scannedMessage && (
              <div className="p-3 bg-indigo-50 dark:bg-indigo-950/20 text-indigo-700 dark:text-indigo-300 text-xs font-bold rounded-lg border border-indigo-200 flex items-center gap-2 animate-fade-in">
                <CheckCircle className="w-4 h-4 shrink-0" />
                <span>{scannedMessage}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Query bar */}
              <div className="relative">
                <input
                  type="text"
                  placeholder={isRtl ? 'ادخل رقم القطعة، الباركود، الاسم...' : 'Search part number, barcode, brand name...'}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-zinc-150 pl-10"
                />
                <Search className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
              </div>

              {/* Category dropdown filter */}
              <select
                value={searchCategory}
                onChange={(e) => setSearchCategory(e.target.value)}
                className="text-xs px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-zinc-150"
              >
                <option value="all">{isRtl ? 'جميع التصنيفات' : 'All Categories'}</option>
                {categories.map(c => (
                  <option key={c.id} value={c.id}>{isRtl ? c.nameAr : c.nameEn}</option>
                ))}
              </select>

              {/* Vehicle compatible dropdown filter */}
              <select
                value={searchVehicle}
                onChange={(e) => setSearchVehicle(e.target.value)}
                className="text-xs px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-zinc-150"
              >
                <option value="all">{isRtl ? 'جميع طرازات السيارات' : 'All Vehicles models'}</option>
                {vehicles.map(v => (
                  <option key={v.id} value={v.id}>
                    {isRtl ? `${v.makeAr} ${v.modelAr}` : `${v.makeEn} ${v.modelEn}`}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Grid Output */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredProducts.map(p => {
              const veh = vehicles.find(v => v.id === p.vehicleId);
              return (
                <div key={p.id} className="bg-white dark:bg-zinc-800 p-4 rounded-xl border border-slate-200 dark:border-zinc-700 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-start gap-1.5 mb-2">
                      <span className="text-[9px] bg-slate-100 dark:bg-zinc-700 text-slate-500 dark:text-zinc-400 px-2 py-0.5 rounded font-mono font-bold">
                        {p.partNumber}
                      </span>
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full 
                        ${p.velocity === 'Fast' ? 'bg-indigo-50 text-indigo-600' : 'bg-slate-100 text-slate-500'}`}>
                        {isRtl ? p.velocity === 'Fast' ? 'سريع الحركة' : 'بطيء' : p.velocity}
                      </span>
                    </div>

                    <h5 className="text-xs font-bold text-slate-800 dark:text-zinc-200 line-clamp-1">
                      {isRtl ? p.nameAr : p.nameEn}
                    </h5>

                    <p className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
                      <Car className="w-3 h-3" />
                      <span>{veh ? (isRtl ? `${veh.makeAr} ${veh.modelAr}` : `${veh.makeEn} ${veh.modelEn}`) : ''}</span>
                    </p>

                    <div className="mt-3.5 pt-2 border-t border-slate-100 dark:border-zinc-700 grid grid-cols-3 gap-1 text-center">
                      <div className="text-[10px]">
                        <span className="text-slate-400 block">{isRtl ? 'المخزون:' : 'Stock:'}</span>
                        <strong className="font-mono text-slate-700 dark:text-zinc-300">{p.currentStock}</strong>
                      </div>
                      <div className="text-[10px] col-span-2">
                        <span className="text-slate-400 block">{isRtl ? 'البيع بالتجزئة (Retail):' : 'Retail Price:'}</span>
                        <strong className="font-mono text-indigo-600 font-bold">{Math.round(p.sellingPriceRetailSDG).toLocaleString()} SDG</strong>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex justify-between items-center text-[10px]">
                    <span className="text-slate-400 font-mono">BC: {p.barcode}</span>
                    <button
                      onClick={() => {
                        setActiveSubTab('barcode');
                        setBarcodePrintProduct(p);
                      }}
                      className="text-indigo-600 hover:underline flex items-center gap-0.5"
                    >
                      <Barcode className="w-3.5 h-3.5" />
                      <span>{isRtl ? 'عرض الملصق' : 'Label'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. SUPPLIERS & PERFORMANCE ANALYTICS */}
      {activeSubTab === 'suppliers' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Supplier list */}
            <div className="lg:col-span-2 bg-white dark:bg-zinc-800 p-5 rounded-xl border border-slate-200 dark:border-zinc-700 shadow-sm space-y-4">
              <h4 className="text-sm font-bold text-slate-800 dark:text-zinc-150">
                {isRtl ? 'سجل الموردين وتقييم الأداء المالي واللوجستي' : 'Suppliers Registry & Logistical Performance'}
              </h4>

              <div className="space-y-3.5">
                {suppliers.map(sup => {
                  const isFocused = focusedDocumentId === sup.id;
                  return (
                    <div 
                      key={sup.id} 
                      className={`p-4 border rounded-xl hover:bg-slate-50/50 dark:hover:bg-zinc-900/50 transition-all flex justify-between flex-wrap gap-4 items-center relative
                        ${isFocused 
                          ? 'border-indigo-500 dark:border-indigo-400 ring-2 ring-indigo-500 bg-indigo-50/20 dark:bg-indigo-950/15 shadow-md animate-pulse' 
                          : 'border-slate-150 dark:border-zinc-700'}`}
                    >
                      {isFocused && (
                        <div className="absolute top-2 right-2 bg-indigo-600 text-white font-sans text-[8px] font-black px-1.5 py-0.5 rounded-md flex items-center gap-1">
                          <span>{isRtl ? 'مستند محدد' : 'Focused Document'}</span>
                          {onClearFocusedDocumentId && (
                            <button 
                              onClick={(e) => { e.stopPropagation(); onClearFocusedDocumentId(); }} 
                              className="bg-indigo-800 hover:bg-indigo-900 px-1 rounded ml-1 text-white font-bold"
                            >
                              ✕
                            </button>
                          )}
                        </div>
                      )}
                      <div>
                        <h5 className="text-xs font-bold text-slate-800 dark:text-zinc-200 flex items-center gap-2">
                          <Truck className="w-4 h-4 text-indigo-600" />
                          <span>{isRtl ? sup.nameAr : sup.nameEn}</span>
                        </h5>
                        <p className="text-[10px] text-slate-400 mt-1">{sup.address}</p>
                        <p className="text-[10px] text-slate-500 font-mono mt-0.5">{sup.phone} | {sup.email}</p>
                      </div>

                      <div className="flex gap-6 text-center text-[10px]">
                        <div>
                          <span className="text-slate-400 block">{isRtl ? 'سرعة التوصيل:' : 'Delivery Speed:'}</span>
                          <strong className="font-mono text-slate-700 dark:text-zinc-300">{sup.deliverySpeedDays} {isRtl ? 'يوم' : 'days'}</strong>
                        </div>
                        <div>
                          <span className="text-slate-400 block">{isRtl ? 'تقييم الجودة:' : 'Quality Rating:'}</span>
                          <strong className="font-mono text-indigo-600 font-bold">⭐ {sup.rating.toFixed(1)}</strong>
                        </div>
                        <div>
                          <span className="text-slate-400 block">{isRtl ? 'مجموع المشتريات:' : 'Total Spent:'}</span>
                          <strong className="font-mono text-slate-700 dark:text-zinc-300">{sup.totalSpentSDG.toLocaleString()} SDG</strong>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Insert supplier form */}
            <div className="bg-white dark:bg-zinc-800 p-5 rounded-xl border border-slate-200 dark:border-zinc-700 shadow-sm">
              <h4 className="text-sm font-bold text-slate-800 dark:text-zinc-150 mb-4 flex items-center gap-1.5">
                <PlusCircle className="w-4 h-4 text-indigo-600" />
                <span>{isRtl ? 'إضافة مورد دولي/محلي جديد' : 'Register New Supplier'}</span>
              </h4>

              <form onSubmit={handleSupplierSubmit} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-medium text-slate-500 mb-1">{isRtl ? 'الاسم بالعربي:' : 'Name (Arabic):'}</label>
                  <input
                    type="text"
                    required
                    value={newSupNameAr}
                    onChange={(e) => setNewSupNameAr(e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-zinc-150"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-medium text-slate-500 mb-1">{isRtl ? 'الاسم بالانجليزي:' : 'Name (English):'}</label>
                  <input
                    type="text"
                    required
                    value={newSupNameEn}
                    onChange={(e) => setNewSupNameEn(e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-zinc-150"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-medium text-slate-500 mb-1">{isRtl ? 'رقم الهاتف:' : 'Phone:'}</label>
                    <input
                      type="text"
                      required
                      value={newSupPhone}
                      onChange={(e) => setNewSupPhone(e.target.value)}
                      className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-zinc-150 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-slate-500 mb-1">{isRtl ? 'البريد الإلكتروني:' : 'Email:'}</label>
                    <input
                      type="email"
                      value={newSupEmail}
                      onChange={(e) => setNewSupEmail(e.target.value)}
                      className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-zinc-150 font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-medium text-slate-500 mb-1">{isRtl ? 'المقر / العنوان:' : 'Address / HQ:'}</label>
                  <input
                    type="text"
                    value={newSupAddress}
                    onChange={(e) => setNewSupAddress(e.target.value)}
                    placeholder="e.g. Dubai, UAE"
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-zinc-150"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2.5 rounded-lg transition-colors shadow"
                >
                  {isRtl ? 'تسجيل المورد' : 'Register Supplier'}
                </button>
              </form>
            </div>

          </div>
        </div>
      )}

      {/* 3. CUSTOMERS & CREDIT LIMIT MANAGEMENT */}
      {activeSubTab === 'customers' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Customer table list */}
            <div className="lg:col-span-2 bg-white dark:bg-zinc-800 p-5 rounded-xl border border-slate-200 dark:border-zinc-700 shadow-sm space-y-4">
              <h4 className="text-sm font-bold text-slate-800 dark:text-zinc-150">
                {isRtl ? 'سجل حسابات العملاء وإدارة الحدود الائتمانية' : 'Customers Ledger & Credit Risk Management'}
              </h4>

              <div className="space-y-3.5">
                {customers.map(cust => {
                  const riskRatio = cust.creditLimitSDG > 0 ? (cust.currentBalanceSDG / cust.creditLimitSDG) * 100 : 0;
                  const isFocused = focusedDocumentId === cust.id;
                  return (
                    <div 
                      key={cust.id} 
                      className={`p-4 border rounded-xl hover:bg-slate-50/50 dark:hover:bg-zinc-900/50 transition-all flex justify-between flex-wrap gap-4 items-center relative
                        ${isFocused 
                          ? 'border-indigo-500 dark:border-indigo-400 ring-2 ring-indigo-500 bg-indigo-50/20 dark:bg-indigo-950/15 shadow-md animate-pulse' 
                          : 'border-slate-150 dark:border-zinc-700'}`}
                    >
                      {isFocused && (
                        <div className="absolute top-2 right-2 bg-indigo-600 text-white font-sans text-[8px] font-black px-1.5 py-0.5 rounded-md flex items-center gap-1">
                          <span>{isRtl ? 'مستند محدد' : 'Focused Document'}</span>
                          {onClearFocusedDocumentId && (
                            <button 
                              onClick={(e) => { e.stopPropagation(); onClearFocusedDocumentId(); }} 
                              className="bg-indigo-800 hover:bg-indigo-900 px-1 rounded ml-1 text-white font-bold"
                            >
                              ✕
                            </button>
                          )}
                        </div>
                      )}
                      <div>
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4 text-indigo-600" />
                          <h5 className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                            {isRtl ? cust.nameAr : cust.nameEn}
                          </h5>
                          <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full 
                            ${cust.type === 'VIP' ? 'bg-amber-50 text-amber-600 border border-amber-200' : 'bg-slate-100 text-slate-500'}`}>
                            {cust.type}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-1 font-mono">{cust.phone} | {cust.email}</p>
                      </div>

                      <div className="flex gap-6 text-center text-[10px] font-mono">
                        <div>
                          <span className="text-slate-400 font-sans block">{isRtl ? 'الحد الائتماني المعتمد:' : 'Credit Limit:'}</span>
                          <span className="text-slate-700 dark:text-zinc-300 font-bold">{cust.creditLimitSDG.toLocaleString()} SDG</span>
                        </div>
                        <div>
                          <span className="text-slate-400 font-sans block">{isRtl ? 'الرصيد المفتوح الحالي:' : 'Current Balance:'}</span>
                          <span className={`font-bold ${cust.currentBalanceSDG > 0 ? 'text-rose-600' : 'text-slate-700 dark:text-zinc-300'}`}>
                            {cust.currentBalanceSDG.toLocaleString()} SDG
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 font-sans block">{isRtl ? 'قيمة المشتريات:' : 'Total Volume:'}</span>
                          <span className="text-indigo-600 font-bold">{cust.totalPurchasesSDG.toLocaleString()} SDG</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Customer registration form */}
            <div className="bg-white dark:bg-zinc-800 p-5 rounded-xl border border-slate-200 dark:border-zinc-700 shadow-sm">
              <h4 className="text-sm font-bold text-slate-800 dark:text-zinc-150 mb-4 flex items-center gap-1.5">
                <PlusCircle className="w-4 h-4 text-indigo-600" />
                <span>{isRtl ? 'إضافة وتصنيف عميل جديد' : 'Register New Client'}</span>
              </h4>

              <form onSubmit={handleCustomerSubmit} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-medium text-slate-500 mb-1">{isRtl ? 'الاسم بالعربي:' : 'Name (Arabic):'}</label>
                  <input
                    type="text"
                    required
                    value={newCustNameAr}
                    onChange={(e) => setNewCustNameAr(e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-zinc-150"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-medium text-slate-500 mb-1">{isRtl ? 'الاسم بالانجليزي:' : 'Name (English):'}</label>
                  <input
                    type="text"
                    required
                    value={newCustNameEn}
                    onChange={(e) => setNewCustNameEn(e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-zinc-150"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-medium text-slate-500 mb-1">{isRtl ? 'رقم الهاتف:' : 'Phone:'}</label>
                    <input
                      type="text"
                      required
                      value={newCustPhone}
                      onChange={(e) => setNewCustPhone(e.target.value)}
                      className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-zinc-150 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-slate-500 mb-1">{isRtl ? 'النوع / التصنيف:' : 'Type Category:'}</label>
                    <select
                      value={newCustType}
                      onChange={(e) => setNewCustType(e.target.value as any)}
                      className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg text-slate-800 font-bold"
                    >
                      <option value="Wholesale">Wholesale - جملة</option>
                      <option value="Retail">Retail - قطاعي</option>
                      <option value="VIP">VIP - وكيل مميز</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-medium text-slate-500 mb-1">
                    {isRtl ? 'الحد الائتماني الأقصى بالجنيه سوداني:' : 'Maximum Approved Credit Limit (SDG):'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={newCustLimit}
                    onChange={(e) => setNewCustLimit(parseInt(e.target.value) || 0)}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-zinc-150 font-mono"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2.5 rounded-lg transition-colors shadow"
                >
                  {isRtl ? 'تسجيل العميل' : 'Register Customer'}
                </button>
              </form>
            </div>

          </div>
        </div>
      )}

      {/* 4. VEHICLES DATABASE */}
      {activeSubTab === 'vehicles' && (
        <div className="bg-white dark:bg-zinc-800 p-5 rounded-xl border border-slate-200 dark:border-zinc-700 shadow-sm space-y-4">
          <h4 className="text-sm font-bold text-slate-800 dark:text-zinc-150">
            {isRtl ? 'دليل ملاءمة موديلات وطرازات السيارات المسجلة' : 'Registered Compatible Vehicle Database'}
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {vehicles.map(v => (
              <div key={v.id} className="p-4 bg-slate-50 dark:bg-zinc-900 border border-slate-150 dark:border-zinc-700 rounded-xl flex items-center gap-3">
                <div className="bg-indigo-50 dark:bg-indigo-950/40 p-2.5 rounded-lg text-indigo-600">
                  <Car className="w-5 h-5" />
                </div>
                <div>
                  <h5 className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                    {isRtl ? `${v.makeAr} ${v.modelAr}` : `${v.makeEn} ${v.modelEn}`}
                  </h5>
                  <p className="text-[10px] text-slate-400 mt-1">
                    {isRtl ? 'سنوات الصنع المعتمدة:' : 'Compatible Years:'} <strong className="font-mono text-slate-500">{v.years}</strong>
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. BARCODE STICKER LABEL PRINTER SIMULATOR */}
      {activeSubTab === 'barcode' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* List of items to select for printing */}
          <div className="lg:col-span-2 bg-white dark:bg-zinc-800 p-5 rounded-xl border border-slate-200 dark:border-zinc-700 shadow-sm space-y-4">
            <h4 className="text-sm font-bold text-slate-800 dark:text-zinc-150">
              {isRtl ? 'اختر قطعة الغيار لتوليد وعرض ملصق الباركود الحراري' : 'Select Spare Part to Generate Thermal Sticker'}
            </h4>

            <div className="max-h-96 overflow-y-auto space-y-2">
              {products.map(p => (
                <div
                  key={p.id}
                  onClick={() => setBarcodePrintProduct(p)}
                  className={`p-3 border rounded-xl cursor-pointer text-xs flex justify-between items-center transition-colors
                    ${barcodePrintProduct?.id === p.id 
                      ? 'border-indigo-500 bg-indigo-50/20' 
                      : 'border-slate-150 hover:bg-slate-50 dark:border-zinc-700 dark:hover:bg-zinc-800/40'}`}
                >
                  <div>
                    <span className="font-bold text-slate-800 dark:text-zinc-150">{isRtl ? p.nameAr : p.nameEn}</span>
                    <span className="text-[10px] text-slate-400 font-mono block mt-0.5">Part: {p.partNumber}</span>
                  </div>
                  <strong className="font-mono text-slate-500">BC: {p.barcode}</strong>
                </div>
              ))}
            </div>
          </div>

          {/* Sticker Preview & Simulated Thermal Printer */}
          <div className="bg-white dark:bg-zinc-800 p-5 rounded-xl border border-slate-200 dark:border-zinc-700 shadow-sm flex flex-col justify-between">
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-slate-800 dark:text-zinc-150 flex items-center gap-1.5">
                <Printer className="w-4 h-4 text-indigo-600" />
                <span>{isRtl ? 'معاينة ملصق الباركود الحراري' : 'Thermal Sticker Preview'}</span>
              </h4>

              {barcodePrintProduct ? (
                <div className="border border-slate-300 dark:border-zinc-600 p-4 bg-white text-black rounded-lg shadow-inner max-w-sm mx-auto text-center font-sans space-y-3">
                  {/* Company Name on Sticker */}
                  <h5 className="text-[10px] font-extrabold tracking-tight uppercase border-b border-black pb-1">
                    {isRtl ? 'الشركة السودانية لقطع الغيار' : 'SUDAN AUTO PARTS ERP'}
                  </h5>

                  {/* Product Metadata */}
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold truncate">{barcodePrintProduct.nameEn}</p>
                    <p className="text-[9px] font-bold text-slate-600">{barcodePrintProduct.nameAr}</p>
                    <p className="text-[10px] font-mono font-bold tracking-wider mt-1">PN: {barcodePrintProduct.partNumber}</p>
                  </div>

                  {/* Zebra code SVG visualizer */}
                  <div className="py-2.5 flex flex-col items-center justify-center bg-slate-50 border border-slate-100 rounded">
                    <svg className="w-40 h-10" viewBox="0 0 100 40" preserveAspectRatio="none">
                      {generateBarcodePattern(barcodePrintProduct.barcode).map((bar, i) => (
                        <rect
                          key={i}
                          x={`${(i / generateBarcodePattern(barcodePrintProduct.barcode).length) * 100}`}
                          y="0"
                          width={bar.width}
                          height="40"
                          fill={bar.fill}
                        />
                      ))}
                    </svg>
                    <span className="text-[10px] font-mono tracking-widest font-bold mt-1.5">
                      {barcodePrintProduct.barcode}
                    </span>
                  </div>

                  {/* Sticker suggested price */}
                  <div className="text-center font-bold border-t border-black pt-1">
                    <span className="text-[9px] block text-slate-500 uppercase">{isRtl ? 'السعر المقترح للمستهلك:' : 'Suggested Retail Price:'}</span>
                    <span className="text-sm font-mono">{Math.round(barcodePrintProduct.sellingPriceRetailSDG).toLocaleString()} SDG</span>
                  </div>
                </div>
              ) : (
                <div className="text-center text-slate-400 py-10 text-xs">
                  {isRtl ? 'اختر قطعة غيار لعرض باركود المعاينة' : 'Please select a spare part to load preview.'}
                </div>
              )}
            </div>

            {barcodePrintProduct && (
              <button
                onClick={() => {
                  alert(
                    isRtl 
                      ? `تم إرسال أمر الطباعة بنجاح لطابعة الملصقات الحرارية! الباركود: ${barcodePrintProduct.barcode}` 
                      : `Sent print job successfully to local thermal barcode printer! Barcode: ${barcodePrintProduct.barcode}`
                  );
                }}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2.5 rounded-lg transition-colors shadow mt-6 flex items-center justify-center gap-1.5"
              >
                <Printer className="w-4 h-4" />
                <span>{isRtl ? 'طباعة الملصق الآن' : 'Simulate Sticker Print'}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {activeSubTab === 'shipments' && (
        <ShipmentManager 
          shipments={shipments}
          suppliers={suppliers}
          products={products}
          exchangeRates={exchangeRates}
          isRtl={isRtl}
          onAddShipment={onAddShipment}
          onUpdateShipment={onUpdateShipment}
          onDeleteShipment={onDeleteShipment}
          onAddProduct={onAddProduct}
        />
      )}

    </div>
  );
}
