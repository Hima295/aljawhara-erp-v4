/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Product, 
  WarehouseTransfer, 
  StockMovement 
} from '../types';
import { 
  Layers, 
  ArrowLeftRight, 
  History, 
  Plus, 
  AlertTriangle, 
  Settings, 
  Search, 
  Filter, 
  Trash2,
  ThumbsDown,
  Wrench,
  Check
} from 'lucide-react';

interface WarehouseHubProps {
  products: Product[];
  warehouseTransfers: WarehouseTransfer[];
  stockMovements: StockMovement[];
  isRtl: boolean;
  onAddWarehouseTransfer: (wt: WarehouseTransfer) => void;
  onAddStockMovement: (sm: StockMovement) => void;
  onUpdateProductStock: (productId: string, diff: number) => void;
  onUpdateProductWarehouse: (productId: string, warehouse: string) => void;
  activeSubTab?: string;
}

export default function WarehouseHub({
  products,
  warehouseTransfers,
  stockMovements,
  isRtl,
  onAddWarehouseTransfer,
  onAddStockMovement,
  onUpdateProductStock,
  onUpdateProductWarehouse,
  activeSubTab,
}: WarehouseHubProps) {
  const [activeTab, setActiveTab] = useState<'transfers' | 'adjustments' | 'movements'>('transfers');

  useEffect(() => {
    if (activeSubTab) {
      const validTabs = ['transfers', 'adjustments', 'movements'];
      if (validTabs.includes(activeSubTab)) {
        setActiveTab(activeSubTab as any);
      }
    }
  }, [activeSubTab]);

  // Transfer Form State
  const [productId, setProductId] = useState(products[0]?.id || '');
  const [fromWarehouse, setFromWarehouse] = useState<'Warehouse A' | 'Warehouse B' | 'Warehouse C'>('Warehouse A');
  const [toWarehouse, setToWarehouse] = useState<'Warehouse A' | 'Warehouse B' | 'Warehouse C'>('Warehouse B');
  const [transferQty, setTransferQty] = useState(5);
  const [transferNotes, setTransferNotes] = useState('');

  // Adjustment Form State
  const [adjProductId, setAdjProductId] = useState(products[0]?.id || '');
  const [adjType, setAdjType] = useState<'Adjustment' | 'Damage' | 'Loss' | 'Manual'>('Adjustment');
  const [adjQty, setAdjQty] = useState(1); // can be negative for deduction, positive for addition
  const [adjNotes, setAdjNotes] = useState('');

  // Search & Filter Movements State
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<string>('ALL');

  // Execute Stock Transfer between Warehouse A, B, C
  const handleExecuteTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (fromWarehouse === toWarehouse) {
      alert(isRtl ? 'تحذير: لا يمكن التحويل لنفس المستودع المصدر!' : 'Warning: Source and destination warehouses must be different!');
      return;
    }

    const prod = products.find(p => p.id === productId);
    if (!prod) return;

    if (prod.currentStock < transferQty) {
      alert(isRtl 
        ? `عجز مخزني: الكمية المتوفرة حالياً هي ${prod.currentStock} فقط!` 
        : `Insufficient stock: Only ${prod.currentStock} pieces are available in stock!`);
      return;
    }

    // Execute transfer
    const transferNo = `TRF-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const newTransfer: WarehouseTransfer = {
      id: `trf-${Date.now()}`,
      transferNumber: transferNo,
      transferDate: new Date().toISOString().split('T')[0],
      productId,
      quantity: transferQty,
      fromWarehouse,
      toWarehouse,
      status: 'Completed',
      notes: transferNotes,
      user: 'Operations Supervisor'
    };

    onAddWarehouseTransfer(newTransfer);

    // Auto record two stock movements (deduction in source, addition in destination)
    // For simplicity, we also record a unified Transfer movement log
    onAddStockMovement({
      id: `move-${Date.now()}-1`,
      productId,
      type: 'Transfer',
      quantity: -transferQty,
      sourceWarehouse: fromWarehouse,
      destinationWarehouse: toWarehouse,
      date: new Date().toISOString().split('T')[0],
      user: 'Operations Supervisor',
      notes: isRtl 
        ? `تحويل بضائع صادر من ${fromWarehouse} إلى ${toWarehouse} بموجب مستند رقم ${transferNo}`
        : `Transfer departure from ${fromWarehouse} to ${toWarehouse} under document ${transferNo}`,
      referenceId: newTransfer.id
    });

    onAddStockMovement({
      id: `move-${Date.now()}-2`,
      productId,
      type: 'Transfer',
      quantity: transferQty,
      sourceWarehouse: fromWarehouse,
      destinationWarehouse: toWarehouse,
      date: new Date().toISOString().split('T')[0],
      user: 'Operations Supervisor',
      notes: isRtl 
        ? `تحويل بضائع وارد إلى ${toWarehouse} من ${fromWarehouse} بموجب مستند رقم ${transferNo}`
        : `Transfer arrival in ${toWarehouse} from ${fromWarehouse} under document ${transferNo}`,
      referenceId: newTransfer.id
    });

    // Update Product's current Warehouse location tag to destination (or keep track of multi-warehouses)
    onUpdateProductWarehouse(productId, toWarehouse);

    setTransferNotes('');
    alert(isRtl ? 'تم تنفيذ تحويل المخزون اللوجستي وتحديث مواقع الفرز!' : 'Warehouse stock transfer executed successfully!');
  };

  // Execute Stock Adjustment / Damage / Loss
  const handleExecuteAdjustment = (e: React.FormEvent) => {
    e.preventDefault();
    const prod = products.find(p => p.id === adjProductId);
    if (!prod) return;

    if (adjQty < 0 && prod.currentStock < Math.abs(adjQty)) {
      alert(isRtl ? 'عجز مخزني: لا يمكن تسوية كمية بالسالب تتجاوز المتوفر!' : 'Negative stock adjustment exceeds available inventory!');
      return;
    }

    // Update Stock
    onUpdateProductStock(adjProductId, adjQty);

    // Record Movement
    onAddStockMovement({
      id: `move-${Date.now()}`,
      productId: adjProductId,
      type: adjType,
      quantity: adjQty,
      sourceWarehouse: prod.warehouse || 'Warehouse A',
      date: new Date().toISOString().split('T')[0],
      user: 'Audit Inspector',
      notes: adjNotes || (isRtl ? 'تسوية مخزنية جردية مباشرة' : 'Direct manual inventory audit adjustment'),
    });

    setAdjNotes('');
    alert(isRtl ? 'تم تقييد التسوية المخزنية وتحديث رصيد الصنف المتوفر!' : 'Stock adjustment recorded successfully!');
  };

  // Filter movements
  const filteredMovements = stockMovements.filter(move => {
    const p = products.find(prod => prod.id === move.productId);
    const matchesSearch = p && (
      p.partNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.nameAr.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.nameEn.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const matchesType = filterType === 'ALL' || move.type === filterType;

    return matchesSearch && matchesType;
  });

  return (
    <div className="space-y-6">
      
      {/* Tab Nav Bar */}
      <div className="flex border-b border-slate-200 dark:border-zinc-800 no-print">
        <button
          onClick={() => setActiveTab('transfers')}
          className={`px-4 py-3 text-xs font-bold transition-all flex items-center gap-1.5 border-b-2
            ${activeTab === 'transfers' 
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400' 
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200'}`}
        >
          <ArrowLeftRight className="w-4 h-4" />
          <span>{isRtl ? 'تحويلات الفروع والمستودعات' : 'Warehouse Stock Transfers'}</span>
        </button>

        <button
          onClick={() => setActiveTab('adjustments')}
          className={`px-4 py-3 text-xs font-bold transition-all flex items-center gap-1.5 border-b-2
            ${activeTab === 'adjustments' 
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400' 
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200'}`}
        >
          <AlertTriangle className="w-4 h-4" />
          <span>{isRtl ? 'تسويات التالف والمفقود والفاقد' : 'Inventory Adjustments & Damages'}</span>
        </button>

        <button
          onClick={() => setActiveTab('movements')}
          className={`px-4 py-3 text-xs font-bold transition-all flex items-center gap-1.5 border-b-2
            ${activeTab === 'movements' 
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400' 
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200'}`}
        >
          <History className="w-4 h-4" />
          <span>{isRtl ? 'سجل الحركات التفصيلي الكامل' : 'Stock Movements History Ledger'}</span>
        </button>
      </div>

      {/* 1. WAREHOUSE TRANSFERS */}
      {activeTab === 'transfers' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Transfer formulation pane */}
          <div className="lg:col-span-1 bg-white dark:bg-zinc-900 border rounded-2xl p-5 space-y-4 shadow-sm h-fit">
            <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <ArrowLeftRight className="w-4 h-4 text-indigo-600" />
              <span>{isRtl ? 'ترحيل بضائع بين الفروع' : 'Dispatch Stock Transfer'}</span>
            </h4>

            <form onSubmit={handleExecuteTransfer} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">{isRtl ? 'صنف قطع الغيار المطلوب نقله:' : 'Part to Transfer:'}</label>
                <select
                  value={productId}
                  onChange={(e) => setProductId(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                >
                  {products.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.partNumber} - {isRtl ? p.nameAr : p.nameEn} (Stock: {p.currentStock})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">{isRtl ? 'من مستودع:' : 'From Site:'}</label>
                  <select
                    value={fromWarehouse}
                    onChange={(e) => setFromWarehouse(e.target.value as any)}
                    className="w-full text-xs p-2 bg-slate-50 border rounded-lg"
                  >
                    <option value="Warehouse A">{isRtl ? 'المستودع الرئيسي (أ)' : 'Warehouse A'}</option>
                    <option value="Warehouse B">{isRtl ? 'مستودع بحري (ب)' : 'Warehouse B'}</option>
                    <option value="Warehouse C">{isRtl ? 'مستودع أمدرمان (ج)' : 'Warehouse C'}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">{isRtl ? 'إلى مستودع:' : 'To Site:'}</label>
                  <select
                    value={toWarehouse}
                    onChange={(e) => setToWarehouse(e.target.value as any)}
                    className="w-full text-xs p-2 bg-slate-50 border rounded-lg"
                  >
                    <option value="Warehouse A">{isRtl ? 'المستودع الرئيسي (أ)' : 'Warehouse A'}</option>
                    <option value="Warehouse B">{isRtl ? 'مستودع بحري (ب)' : 'Warehouse B'}</option>
                    <option value="Warehouse C">{isRtl ? 'مستودع أمدرمان (ج)' : 'Warehouse C'}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">{isRtl ? 'الكمية المطلوب تحويلها:' : 'Transfer Quantity:'}</label>
                <input
                  type="number"
                  value={transferQty}
                  onChange={(e) => setTransferQty(parseInt(e.target.value) || 1)}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg"
                  min={1}
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">{isRtl ? 'ملاحظات وبطاقة الشحن والناقل:' : 'Transport & Driver Notes:'}</label>
                <textarea
                  value={transferNotes}
                  onChange={(e) => setTransferNotes(e.target.value)}
                  className="w-full text-xs p-2 bg-slate-50 border rounded-lg h-16"
                  placeholder={isRtl ? 'رقم المركبة، اسم السائق وتوقيته' : 'e.g. driver name, license plate...'}
                />
              </div>

              <button
                type="submit"
                className="w-full bg-indigo-650 hover:bg-indigo-750 text-white font-bold text-xs py-3 rounded-xl flex items-center justify-center gap-1.5 shadow"
              >
                <ArrowLeftRight className="w-4 h-4" />
                <span>{isRtl ? 'اعتماد ونقل الكميات فورا' : 'Confirm Stock Transfer'}</span>
              </button>
            </form>
          </div>

          {/* Transfers History list */}
          <div className="lg:col-span-2 space-y-4">
            <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'سجل ترحيل بضائع الاستيراد الداخلي' : 'Internal Transfer Documents History'}</h4>
            
            <div className="bg-white dark:bg-zinc-900 border rounded-2xl overflow-hidden shadow-sm">
              <table className="w-full text-left font-sans text-xs">
                <thead className="bg-slate-50 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 font-bold border-b">
                  <tr>
                    <th className="p-3">{isRtl ? 'مستند النقل' : 'Transfer No'}</th>
                    <th className="p-3">{isRtl ? 'التاريخ' : 'Date'}</th>
                    <th className="p-3">{isRtl ? 'الصنف ورقم القطعة' : 'Part No'}</th>
                    <th className="p-3 text-center">{isRtl ? 'الكمية' : 'Qty'}</th>
                    <th className="p-3">{isRtl ? 'المسار الجغرافي' : 'Route'}</th>
                    <th className="p-3 text-center">{isRtl ? 'الحالة اللوجستية' : 'Logistics Status'}</th>
                  </tr>
                </thead>
                <tbody>
                  {warehouseTransfers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-400">
                        {isRtl ? 'لم يتم إجراء أي عملية ترحيل مخزني اليوم.' : 'No transfer records logged yet.'}
                      </td>
                    </tr>
                  ) : (
                    warehouseTransfers.map(tr => {
                      const prod = products.find(p => p.id === tr.productId);
                      return (
                        <tr key={tr.id} className="border-b hover:bg-slate-50/50">
                          <td className="p-3 font-bold text-indigo-650 font-mono">{tr.transferNumber}</td>
                          <td className="p-3 text-slate-500 font-mono">{tr.transferDate}</td>
                          <td className="p-3">
                            <span className="font-bold block">{prod ? prod.partNumber : tr.productId}</span>
                          </td>
                          <td className="p-3 text-center font-bold font-mono text-indigo-600">{tr.quantity} pcs</td>
                          <td className="p-3 text-slate-650 font-semibold text-[10px] truncate">
                            {tr.fromWarehouse} &rarr; {tr.toWarehouse}
                          </td>
                          <td className="p-3 text-center">
                            <span className="bg-emerald-100 text-emerald-800 font-bold text-[9px] px-2 py-0.5 rounded-full flex items-center justify-center gap-1 w-fit mx-auto">
                              <Check className="w-3 h-3" />
                              <span>{isRtl ? 'تمت بنجاح' : tr.status}</span>
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* 2. INVENTORY ADJUSTMENTS & DAMAGES */}
      {activeTab === 'adjustments' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Direct Adjustment formulation pane */}
          <div className="lg:col-span-1 bg-white dark:bg-zinc-900 border rounded-2xl p-5 space-y-4 shadow-sm h-fit">
            <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>{isRtl ? 'تقييد تسوية / تلف وضياع' : 'File Stock Adjustment'}</span>
            </h4>

            <form onSubmit={handleExecuteAdjustment} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">{isRtl ? 'صنف قطع الغيار:' : 'Target Spare Part:'}</label>
                <select
                  value={adjProductId}
                  onChange={(e) => setAdjProductId(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                >
                  {products.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.partNumber} - {isRtl ? p.nameAr : p.nameEn} (Stock: {p.currentStock})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">{isRtl ? 'طبيعة التسوية والسبب الرئيسي:' : 'Adjustment Type:'}</label>
                <select
                  value={adjType}
                  onChange={(e) => setAdjType(e.target.value as any)}
                  className="w-full text-xs p-2.5 bg-slate-50 border rounded-lg"
                >
                  <option value="Adjustment">{isRtl ? 'تسوية جردية (زيادة أو نقصان)' : 'Inventory Adjustment'}</option>
                  <option value="Damage">{isRtl ? 'قطع غيار تالفة / كسر بالعلبة' : 'Damaged Goods'}</option>
                  <option value="Loss">{isRtl ? 'ضياع أو عجز أثناء الشحن البحري' : 'Lost Inventory'}</option>
                  <option value="Manual">{isRtl ? 'تعديل يدوي إداري مباشر' : 'Direct Manual override'}</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">{isRtl ? 'الكمية المتأثرة (موجب للزيادة، سالب للنقصان):' : 'Adjustment Qty (Negative to deduct, Positive to add):'}</label>
                <input
                  type="number"
                  value={adjQty}
                  onChange={(e) => setAdjQty(parseInt(e.target.value) || 1)}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">{isRtl ? 'تقرير الفحص الفني والمبرر الدقيق:' : 'Audit justification / Inspector remarks:'}</label>
                <textarea
                  value={adjNotes}
                  onChange={(e) => setAdjNotes(e.target.value)}
                  className="w-full text-xs p-2 bg-slate-50 border rounded-lg h-20"
                  placeholder={isRtl ? 'أسباب الجرد أو الكسر الفني بالصندوق' : 'e.g. cracked during warehouse reorganization...'}
                />
              </div>

              <button
                type="submit"
                className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs py-3 rounded-xl flex items-center justify-center gap-1.5 shadow"
              >
                <AlertTriangle className="w-4 h-4" />
                <span>{isRtl ? 'قيد التسوية وتصحيح الأرصدة' : 'Record Audit Adjustment'}</span>
              </button>
            </form>
          </div>

          <div className="lg:col-span-2 space-y-4">
            <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'إشعارات العجز والتلفيات الأخيرة بالشركة' : 'Recent Damaged / Lost & Adjustment Ledger Entries'}</h4>
            
            <div className="bg-white dark:bg-zinc-900 border rounded-2xl overflow-hidden shadow-sm">
              <table className="w-full text-left font-sans text-xs">
                <thead className="bg-slate-50 dark:bg-zinc-800 text-slate-600 dark:text-zinc-350 font-bold border-b">
                  <tr>
                    <th className="p-3">{isRtl ? 'التاريخ' : 'Date'}</th>
                    <th className="p-3">{isRtl ? 'الصنف المتأثر' : 'Part Affected'}</th>
                    <th className="p-3 text-center">{isRtl ? 'كمية التسوية' : 'Qty Adjusted'}</th>
                    <th className="p-3 text-center">{isRtl ? 'التصنيف' : 'Classification'}</th>
                    <th className="p-3">{isRtl ? 'البيان والمبررات الفنية والمصحح' : 'Audit justification'}</th>
                  </tr>
                </thead>
                <tbody>
                  {stockMovements.filter(m => ['Adjustment', 'Damage', 'Loss'].includes(m.type)).length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-slate-400">
                        {isRtl ? 'لا توجد قيود تسوية تالف أو عجز جرد مسجلة.' : 'No damage or loss adjustments logged recently.'}
                      </td>
                    </tr>
                  ) : (
                    stockMovements.filter(m => ['Adjustment', 'Damage', 'Loss'].includes(m.type)).map(m => {
                      const prod = products.find(p => p.id === m.productId);
                      return (
                        <tr key={m.id} className="border-b hover:bg-slate-50/50">
                          <td className="p-3 font-mono text-slate-500">{m.date}</td>
                          <td className="p-3 font-bold text-slate-800 dark:text-zinc-200">
                            {prod ? prod.partNumber : m.productId}
                          </td>
                          <td className={`p-3 text-center font-bold font-mono ${m.quantity < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                            {m.quantity > 0 ? `+${m.quantity}` : m.quantity} pcs
                          </td>
                          <td className="p-3 text-center">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold
                              ${m.type === 'Damage' ? 'bg-red-100 text-red-800' : ''}
                              ${m.type === 'Loss' ? 'bg-amber-100 text-amber-800' : ''}
                              ${m.type === 'Adjustment' ? 'bg-indigo-100 text-indigo-800' : ''}
                            `}>
                              {isRtl 
                                ? (m.type === 'Damage' ? 'تالف تصفية' : m.type === 'Loss' ? 'ضياع شحن' : 'تسوية جردية') 
                                : m.type}
                            </span>
                          </td>
                          <td className="p-3 text-slate-550 max-w-[200px] truncate">{m.notes}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* 3. COMPLETE HISTORY OF MOVEMENT */}
      {activeTab === 'movements' && (
        <div className="space-y-4">
          
          {/* Movement search filters */}
          <div className="bg-white dark:bg-zinc-900 p-4 border rounded-2xl shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between no-print">
            <div className="relative w-full md:w-72">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                <Search className="w-4 h-4" />
              </span>
              <input
                type="text"
                placeholder={isRtl ? 'بحث برقم الجزء أو اسم الصنف...' : 'Search by part number or keyword...'}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full text-xs p-2.5 pl-9 bg-slate-50 dark:bg-zinc-950 border rounded-lg"
              />
            </div>

            <div className="flex gap-2 w-full md:w-auto">
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border rounded-lg font-semibold"
              >
                <option value="ALL">{isRtl ? '-- تصفية حسب نوع الحركة --' : 'ALL Movement Types'}</option>
                <option value="Purchase">{isRtl ? 'مشتريات استيراد' : 'Purchase Receivals'}</option>
                <option value="Sale">{isRtl ? 'مبيعات لعميل' : 'Sales Shipments'}</option>
                <option value="Return">{isRtl ? 'مرتجعات قطع غيار' : 'Customer Returns'}</option>
                <option value="Transfer">{isRtl ? 'تحويلات الفروع' : 'Warehouse Transfers'}</option>
                <option value="Adjustment">{isRtl ? 'تسوية جردية' : 'Adjustments'}</option>
                <option value="Damage">{isRtl ? 'تلفيات' : 'Damages'}</option>
                <option value="Loss">{isRtl ? 'مفقودات' : 'Losses'}</option>
              </select>
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-900 border rounded-2xl overflow-hidden shadow-sm">
            <table className="w-full text-left font-sans text-xs">
              <thead className="bg-slate-50 dark:bg-zinc-800 text-slate-600 dark:text-zinc-350 border-b font-bold">
                <tr>
                  <th className="p-3">{isRtl ? 'تاريخ الحركة' : 'Movement Date'}</th>
                  <th className="p-3">{isRtl ? 'رقم الجزء والصنف' : 'Part No & Description'}</th>
                  <th className="p-3 text-center">{isRtl ? 'نوع الحركة' : 'Movement Type'}</th>
                  <th className="p-3 text-center">{isRtl ? 'التغيير المخزني' : 'Quantity change'}</th>
                  <th className="p-3">{isRtl ? 'موقع مستودع الصرف / الوارد' : 'Warehouse Site'}</th>
                  <th className="p-3">{isRtl ? 'المشرف وملاحظات القيد' : 'Auditor Notes & References'}</th>
                </tr>
              </thead>
              <tbody>
                {filteredMovements.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400">
                      {isRtl ? 'لا توجد حركات مخزنية تطابق الفلاتر المحددة.' : 'No stock movements matching filters found.'}
                    </td>
                  </tr>
                ) : (
                  filteredMovements.map(m => {
                    const prod = products.find(p => p.id === m.productId);
                    return (
                      <tr key={m.id} className="border-b hover:bg-slate-50/50">
                        <td className="p-3 font-mono text-slate-500">{m.date}</td>
                        <td className="p-3">
                          <span className="font-bold text-slate-800 dark:text-zinc-200 block">{prod ? prod.partNumber : m.productId}</span>
                          <span className="text-[10px] text-slate-400 block">{prod ? (isRtl ? prod.nameAr : prod.nameEn) : ''}</span>
                        </td>
                        <td className="p-3 text-center">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold
                            ${m.type === 'Purchase' ? 'bg-emerald-100 text-emerald-800' : ''}
                            ${m.type === 'Sale' ? 'bg-rose-100 text-rose-800' : ''}
                            ${m.type === 'Transfer' ? 'bg-blue-100 text-blue-800' : ''}
                            ${['Damage', 'Loss'].includes(m.type) ? 'bg-red-100 text-red-800' : ''}
                            ${m.type === 'Adjustment' ? 'bg-indigo-100 text-indigo-800' : ''}
                            ${m.type === 'Return' ? 'bg-teal-100 text-teal-800' : ''}
                          `}>
                            {isRtl 
                              ? (m.type === 'Purchase' ? 'مشتريات واردة' : m.type === 'Sale' ? 'صرف مبيعات' : m.type === 'Transfer' ? 'تحويل فروع' : m.type === 'Return' ? 'مرتجع عملاء' : 'تسوية') 
                              : m.type}
                          </span>
                        </td>
                        <td className={`p-3 text-center font-bold font-mono text-xs ${m.quantity < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                          {m.quantity > 0 ? `+${m.quantity}` : m.quantity} pcs
                        </td>
                        <td className="p-3 font-semibold text-slate-600 dark:text-zinc-350 text-[10px]">
                          {m.sourceWarehouse || 'Warehouse A'} {m.destinationWarehouse ? `\u2192 ${m.destinationWarehouse}` : ''}
                        </td>
                        <td className="p-3 text-slate-550 max-w-[280px] truncate" title={m.notes}>
                          <span className="text-[10px] text-slate-400 font-mono mr-1">By: {m.user} |</span>
                          <span>{m.notes}</span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
}
