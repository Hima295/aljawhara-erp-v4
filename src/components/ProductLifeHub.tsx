/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Product, 
  PurchaseOrder, 
  SaleOrder, 
  WarehouseTransfer, 
  StockMovement, 
  ExchangeRates 
} from '../types';
import { 
  Activity, 
  Search, 
  Plus, 
  ShoppingCart, 
  Ship, 
  CheckCircle, 
  ArrowRight, 
  TrendingDown, 
  AlertTriangle, 
  DollarSign, 
  RefreshCw 
} from 'lucide-react';

interface ProductLifeHubProps {
  products: Product[];
  purchaseOrders: PurchaseOrder[];
  saleOrders: SaleOrder[];
  warehouseTransfers: WarehouseTransfer[];
  stockMovements: StockMovement[];
  isRtl: boolean;
  exchangeRates: ExchangeRates;
}

export default function ProductLifeHub({
  products,
  purchaseOrders,
  saleOrders,
  warehouseTransfers,
  stockMovements,
  isRtl,
  exchangeRates,
}: ProductLifeHubProps) {
  const [selectedProductId, setSelectedProductId] = useState<string>(products[0]?.id || '');

  // Find targeted product
  const product = products.find(p => p.id === selectedProductId) || products[0];

  // Compile a highly detailed timeline of everything that happened to this product!
  const getProductTimelineEvents = (prod: Product) => {
    if (!prod) return [];

    const events: { 
      date: string; 
      type: 'Created' | 'Purchased' | 'Shipment' | 'Received' | 'Moved' | 'Sold' | 'Returned' | 'Price Changed' | 'Exchange Rate Changed';
      title: string;
      desc: string;
      user: string;
    }[] = [];

    // 1. Initial Creation
    events.push({
      date: '2026-07-01', // assume a baseline creation date
      type: 'Created',
      title: isRtl ? 'إدخال الصنف للمستند الرئيسي' : 'Part Registered in Product Master',
      desc: isRtl 
        ? `تم فرز وتعريف الصنف بالرقم ${prod.partNumber} باسم ${prod.nameAr} في المستودع الرئيسي.` 
        : `Part registered with number ${prod.partNumber} and categorized in warehouse locator.`,
      user: 'Operations Officer'
    });

    // 2. Purchase Orders
    purchaseOrders.forEach(po => {
      const item = po.items.find(i => i.productId === prod.id);
      if (item) {
        events.push({
          date: po.orderDate,
          type: 'Purchased',
          title: isRtl ? `طلب شراء خارجي معمد` : `Purchase Order Issued`,
          desc: isRtl 
            ? `تم تعميد شراء كمية ${item.quantity} قطعة بقيمة استيراد أولية ${item.purchasePriceOriginal} ${item.purchaseCurrency}.` 
            : `Issued PO to supplier for ${item.quantity} pieces at original cost of ${item.purchasePriceOriginal} ${item.purchaseCurrency}.`,
          user: 'Procurement Specialist'
        });

        if (po.status === 'Shipped' || po.status === 'Completed') {
          events.push({
            date: po.orderDate, // same date approx
            type: 'Shipment',
            title: isRtl ? `شحن بحري - حاوية استيراد` : `Sea Freight Container Dispatched`,
            desc: isRtl 
              ? `تم تحميل الصنف في الحاوية المغلقة متجهة إلى ميناء بورتسودان.` 
              : `Dispatched in ocean container. Bill of Lading assigned.`,
            user: 'MSC Logistics Coordinator'
          });
        }

        if (po.status === 'Completed') {
          events.push({
            date: new Date(new Date(po.orderDate).getTime() + 5*24*60*60*1000).toISOString().split('T')[0],
            type: 'Received',
            title: isRtl ? `تخليص جمركي واستلام` : `Port Clearance & Warehousing`,
            desc: isRtl 
              ? `تم تخليص الحاوية من الرسوم الجمركية والميناء، وتوزيع النفقات وتفريع البضاعة بالمخزن.` 
              : `Cleared customs, apportioned landed costs, and items received into main racks.`,
            user: 'Port Liaison Agent'
          });
        }
      }
    });

    // 3. Sales History
    saleOrders.forEach(so => {
      const item = so.items.find(i => i.productId === prod.id);
      if (item) {
        events.push({
          date: so.saleDate,
          type: 'Sold',
          title: isRtl ? `صرف مبيعات - معتمد` : `Parts Sold & Dispatched`,
          desc: isRtl 
            ? `بيع كمية ${item.quantity} قطعة للعميل بسعر بيع ${item.sellingPriceSDG.toLocaleString()} ج.س للقطعة بموجب طلب رقم ${so.saleOrderNumber || so.id}.` 
            : `Dispatched ${item.quantity} pieces to customer under order ${so.saleOrderNumber || so.id} at ${item.sellingPriceSDG.toLocaleString()} SDG/unit.`,
          user: 'Sales Desk clerk'
        });
      }
    });

    // 4. Warehouse transfers
    warehouseTransfers.filter(t => t.productId === prod.id).forEach(t => {
      events.push({
        date: t.transferDate,
        type: 'Moved',
        title: isRtl ? `ترحيل مخزني داخلي` : `Internal Site Transfer`,
        desc: isRtl 
          ? `نقل كمية ${t.quantity} قطعة من ${t.fromWarehouse} إلى ${t.toWarehouse} لتلبية النقص الميداني.` 
          : `Transferred ${t.quantity} pieces from ${t.fromWarehouse} to ${t.toWarehouse} for rebalancing.`,
        user: t.user
      });
    });

    // 5. Stock movements adjustments
    stockMovements.filter(m => m.productId === prod.id && ['Damage', 'Loss', 'Adjustment'].includes(m.type)).forEach(m => {
      const label = m.type === 'Damage' ? (isRtl ? 'قطع تالفة ومعدومة' : 'Damaged Stock Write-off') : m.type === 'Loss' ? (isRtl ? 'عجز وفقد مخزني' : 'Inventory Shortage Write-off') : (isRtl ? 'تسوية جردية دورية' : 'Periodic Audit Adjustment');
      events.push({
        date: m.date,
        type: m.type as any,
        title: label,
        desc: isRtl ? `قيد تصحيح بقيمة ${m.quantity} قطع. السبب: ${m.notes}` : `Adjusted stock count by ${m.quantity} units. Reason: ${m.notes}`,
        user: 'Audit Inspector'
      });
    });

    // 6. Price History
    if (prod.priceHistory) {
      prod.priceHistory.forEach(h => {
        events.push({
          date: h.date,
          type: 'Price Changed',
          title: isRtl ? 'تعديل أسعار وهامش الربح' : 'Retail Pricing Modified',
          desc: isRtl 
            ? `تعديل سعر البيع من ${h.oldPriceRetail.toLocaleString()} ج.س إلى ${h.newPriceRetail.toLocaleString()} ج.س. المبرر: ${h.reason}` 
            : `Adjusted retail price from ${h.oldPriceRetail.toLocaleString()} to ${h.newPriceRetail.toLocaleString()} SDG. Reason: ${h.reason}`,
          user: h.user
        });
      });
    }

    // 7. Exchange Rate Change impacts
    events.push({
      date: new Date().toISOString().split('T')[0],
      type: 'Exchange Rate Changed',
      title: isRtl ? 'تأثير تذبذب أسعار صرف النقد' : 'Currency Fluctuations Evaluated',
      desc: isRtl 
        ? `تم تحديث سعر صرف الدرهم الحالي في السوق ليصبح ${exchangeRates.AED_to_SDG} ج.س، مما غير قيمة تكلفة الاستبدال التقديرية.` 
        : `Current spot exchange rate evaluated at AED/SDG ${exchangeRates.AED_to_SDG}. Landed valuation recalculated.`,
      user: 'Automated ERP Engine'
    });

    // Sort by date descending (latest events first)
    return events.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  };

  const timelineEvents = product ? getProductTimelineEvents(product) : [];

  return (
    <div className="space-y-6">
      
      {/* Product Selector with Search and details */}
      <div className="bg-white dark:bg-zinc-900 border rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
          <div className="space-y-1">
            <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'تتبع دورة حياة قطع الغيار' : 'Spare Parts Lifecycle Ledger'}</h4>
            <p className="text-[11px] text-slate-450">{isRtl ? 'اختر أي قطعة لمعاينة جدول زمني متكامل للمشتريات، الشحن، الاستلام والبيع.' : 'Audit physical movements, purchase transactions, price updates and sales lifelines.'}</p>
          </div>

          <div className="w-full md:w-96">
            <select
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border rounded-lg font-bold text-slate-800"
            >
              {products.map(p => (
                <option key={p.id} value={p.id}>
                  {p.partNumber} - {isRtl ? p.nameAr : p.nameEn} (Stock: {p.currentStock})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Selected Product specs card */}
        {product && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-slate-50 dark:bg-zinc-800/20 border border-slate-100 rounded-xl text-xs">
            <div>
              <span className="text-[10px] text-slate-400 block font-bold uppercase">{isRtl ? 'رقم قطعة الغيار' : 'Part Number:'}</span>
              <strong className="text-slate-800 dark:text-zinc-200 block font-mono mt-1 text-sm">{product.partNumber}</strong>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block font-bold uppercase">{isRtl ? 'الرصيد المتاح حالياً' : 'Warehouse Inventory:'}</span>
              <strong className="text-indigo-600 block mt-1 text-sm">{product.currentStock} {isRtl ? 'قطع' : 'pcs'}</strong>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block font-bold uppercase">{isRtl ? 'تكلفة الهبوط الفعلية' : 'Distributed Landed Cost:'}</span>
              <strong className="text-slate-800 dark:text-zinc-200 block font-mono mt-1 text-sm">{product.landedCostSDG.toLocaleString()} SDG</strong>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block font-bold uppercase">{isRtl ? 'سعر البيع المعتمد تجزئة' : 'Active Retail Price:'}</span>
              <strong className="text-emerald-600 block mt-1 text-sm">{product.sellingPriceRetailSDG.toLocaleString()} SDG</strong>
            </div>
          </div>
        )}
      </div>

      {/* Vertical Timeline Ledger Display */}
      <div className="bg-white dark:bg-zinc-900 border rounded-2xl p-6 space-y-6 shadow-sm">
        <h5 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5 pb-2 border-b">
          <Activity className="w-4 h-4 text-indigo-600" />
          <span>{isRtl ? 'سجل تتبع الحركة التراكمي التاريخي' : 'Complete Lifetime Timeline Timeline Logs'}</span>
        </h5>

        {timelineEvents.length === 0 ? (
          <div className="p-8 text-center text-slate-400">
            {isRtl ? 'لا توجد سجلات كافية لهذا الصنف.' : 'No timeline logs calculated yet.'}
          </div>
        ) : (
          <div className="relative pl-6 border-l-2 border-slate-100 dark:border-zinc-800 ml-4 space-y-8">
            
            {timelineEvents.map((ev, idx) => {
              // Icon and color mapping based on event type
              let color = 'bg-slate-500 text-white';
              if (ev.type === 'Created') color = 'bg-blue-500 text-white';
              if (ev.type === 'Purchased') color = 'bg-amber-500 text-white';
              if (ev.type === 'Shipment') color = 'bg-cyan-500 text-white';
              if (ev.type === 'Received') color = 'bg-emerald-500 text-white';
              if (ev.type === 'Moved') color = 'bg-indigo-500 text-white';
              if (ev.type === 'Sold') color = 'bg-rose-500 text-white';
              if (ev.type === 'Price Changed') color = 'bg-teal-500 text-white';
              if (ev.type === 'Exchange Rate Changed') color = 'bg-purple-500 text-white';

              return (
                <div key={idx} className="relative">
                  
                  {/* Timeline Dot with matching icon style */}
                  <div className={`absolute -left-[35px] top-1.5 w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${color}`}>
                    {ev.type.substring(0, 1)}
                  </div>

                  <div className="space-y-1 pl-2">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <h6 className="text-xs font-bold text-slate-800 dark:text-zinc-200 flex items-center gap-2">
                        <span>{ev.title}</span>
                        <span className="text-[9px] font-black uppercase bg-slate-50 dark:bg-zinc-800 px-2 py-0.5 rounded text-slate-500 font-mono">
                          {ev.type}
                        </span>
                      </h6>
                      <span className="text-[10px] text-slate-450 font-mono font-semibold">{ev.date}</span>
                    </div>
                    
                    <p className="text-[11px] text-slate-550 dark:text-zinc-400 leading-normal">{ev.desc}</p>
                    
                    <div className="text-[9px] text-slate-400 italic">
                      {isRtl ? 'المشغل المسؤول: ' : 'Log Auditor: '} {ev.user}
                    </div>
                  </div>

                </div>
              );
            })}

          </div>
        )}
      </div>

    </div>
  );
}
