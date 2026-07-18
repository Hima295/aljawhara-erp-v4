/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Product, 
  Supplier, 
  PurchaseRequest, 
  PurchaseOrder, 
  Shipment, 
  GoodsReceipt, 
  StockMovement,
  CurrencyType,
  ExchangeRates,
  PurchaseInvoice
} from '../types';
import DocLink from './DocLink';
import { 
  ShoppingCart, 
  Plus, 
  TrendingUp, 
  User, 
  Check, 
  ArrowRight, 
  Truck, 
  Printer, 
  Trash2,
  AlertCircle,
  FileText,
  BadgeAlert,
  Ship,
  Anchor,
  Activity,
  X,
  FileSpreadsheet,
  Copy,
  Undo2
} from 'lucide-react';

interface PurchaseHubProps {
  products: Product[];
  suppliers: Supplier[];
  purchaseRequests: PurchaseRequest[];
  purchaseOrders: PurchaseOrder[];
  shipments: Shipment[];
  purchaseInvoices: PurchaseInvoice[];
  isRtl: boolean;
  exchangeRates: ExchangeRates;
  onAddPurchaseRequest: (pr: PurchaseRequest) => void;
  onUpdatePurchaseRequest: (pr: PurchaseRequest) => void;
  onAddPurchaseOrder: (po: PurchaseOrder) => void;
  onUpdatePurchaseOrder: (po: PurchaseOrder) => void;
  onAddShipment: (ship: Shipment) => void;
  onUpdateShipment: (ship: Shipment) => void;
  onAddStockMovement: (sm: StockMovement) => void;
  onUpdateProductStock: (productId: string, diff: number) => void;
  onUpdateSupplierBalance: (supplierId: string, spentDiff: number, isNewOrder?: boolean) => void;
  onUpdateProductCosts: (productId: string, priceOriginal: number, currency: CurrencyType, landedCostSDG: number) => void;
  onAddPurchaseInvoice: (pi: PurchaseInvoice) => void;
  onUpdatePurchaseInvoice: (pi: PurchaseInvoice) => void;
  onNavigateTo?: (tab: string, subTab?: string, docId?: string) => void;
  focusedDocumentId?: string;
  onClearFocusedDocumentId?: () => void;
  activeSubTab?: string;
}

export default function PurchaseHub({
  products,
  suppliers,
  purchaseRequests,
  purchaseOrders,
  shipments,
  purchaseInvoices,
  isRtl,
  exchangeRates,
  onAddPurchaseRequest,
  onUpdatePurchaseRequest,
  onAddPurchaseOrder,
  onUpdatePurchaseOrder,
  onAddShipment,
  onUpdateShipment,
  onAddStockMovement,
  onUpdateProductStock,
  onUpdateSupplierBalance,
  onUpdateProductCosts,
  onAddPurchaseInvoice,
  onUpdatePurchaseInvoice,
  onNavigateTo,
  focusedDocumentId,
  onClearFocusedDocumentId,
  activeSubTab,
}: PurchaseHubProps) {
  const [activeTab, setActiveTab] = useState<'requests' | 'orders' | 'receiving' | 'statements' | 'invoices'>('requests');

  useEffect(() => {
    if (focusedDocumentId && focusedDocumentId.startsWith('pinv-')) {
      setActiveTab('invoices');
    } else if (activeSubTab) {
      const validTabs = ['requests', 'orders', 'receiving', 'statements', 'invoices'];
      if (validTabs.includes(activeSubTab)) {
        setActiveTab(activeSubTab as any);
      }
    }
  }, [activeSubTab, focusedDocumentId]);
  const [showAddReq, setShowAddReq] = useState(false);

  // Purchase Invoice states
  const [showAddInvoice, setShowAddInvoice] = useState(false);
  const [invSupplierId, setInvSupplierId] = useState(suppliers[0]?.id || '');
  const [invPurchaseDate, setInvPurchaseDate] = useState(new Date().toISOString().split('T')[0]);
  const [invDueDate, setInvDueDate] = useState(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);
  const [invCurrency, setInvCurrency] = useState<CurrencyType>('USD');
  const [invExchangeRate, setInvExchangeRate] = useState(exchangeRates.USD_to_SDG || 5500);
  const [invWarehouse, setInvWarehouse] = useState<'Warehouse A' | 'Warehouse B' | 'Warehouse C'>('Warehouse A');
  const [invItems, setInvItems] = useState<{ productId: string; quantity: number; unitCostOriginal: number; discountPercent: number; taxPercent: number; shippingAllocationSDG: number; customsAllocationSDG: number; }[]>([]);
  const [invNotes, setInvNotes] = useState('');
  const [invAttachmentInput, setInvAttachmentInput] = useState('');
  const [invAttachments, setInvAttachments] = useState<string[]>([]);
  const [selectedInvoice, setSelectedInvoice] = useState<PurchaseInvoice | null>(null);

  // Watch for focusedDocumentId to open invoice detail modal if matching
  useEffect(() => {
    if (focusedDocumentId && focusedDocumentId.startsWith('pinv-')) {
      const pinv = purchaseInvoices.find(pi => pi.id === focusedDocumentId);
      if (pinv) {
        setSelectedInvoice(pinv);
      }
    }
  }, [focusedDocumentId, purchaseInvoices]);

  // Adjust exchange rate automatically when currency changes
  useEffect(() => {
    if (invCurrency === 'USD') setInvExchangeRate(exchangeRates.USD_to_SDG);
    else if (invCurrency === 'SAR') setInvExchangeRate(exchangeRates.SAR_to_SDG);
    else if (invCurrency === 'AED') setInvExchangeRate(exchangeRates.AED_to_SDG);
    else setInvExchangeRate(1);
  }, [invCurrency, exchangeRates]);

  // New Request Form State
  const [productId, setProductId] = useState(products[0]?.id || '');
  const [quantity, setQuantity] = useState(10);
  const [notes, setNotes] = useState('');

  const [printObject, setPrintObject] = useState<{ type: 'po' | 'statement' | 'purchase_invoice'; id: string } | null>(null);
  const [selectedSupplierId, setSelectedSupplierId] = useState<string>(suppliers[0]?.id || '');

  // 1. Submit Purchase Request
  const handleCreateRequest = (e: React.FormEvent) => {
    e.preventDefault();
    const newPR: PurchaseRequest = {
      id: `pr-${Date.now()}`,
      requestNumber: `PR-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      requestDate: new Date().toISOString().split('T')[0],
      productId,
      quantity,
      requestedBy: 'Warehouse Manager',
      status: 'Draft',
      notes
    };
    onAddPurchaseRequest(newPR);
    setShowAddReq(false);
    setNotes('');
    alert(isRtl ? 'تم رفع طلب الشراء للمراجعة والتصديق!' : 'Purchase Request submitted for review!');
  };

  // 2. Approve Request & Convert to Purchase Order
  const handleApproveRequest = (pr: PurchaseRequest) => {
    const prod = products.find(p => p.id === pr.productId);
    const supplierId = prod?.supplierId || suppliers[0]?.id || '';
    
    const rate = prod ? (Number(exchangeRates[`${prod.purchaseCurrency}_to_SDG` as keyof ExchangeRates]) || 1) : 1;
    const unitPriceSDG = prod ? prod.purchasePriceOriginal * rate : 1000;
    const totalSDG = unitPriceSDG * pr.quantity;

    const newPO: PurchaseOrder = {
      id: `po-${Date.now()}`,
      orderDate: new Date().toISOString().split('T')[0],
      supplierId,
      status: 'Draft',
      items: [{
        productId: pr.productId,
        quantity: pr.quantity,
        purchasePriceOriginal: prod ? prod.purchasePriceOriginal : 100,
        purchaseCurrency: prod ? prod.purchaseCurrency : 'AED'
      }],
      totalAmountSDG: totalSDG,
      purchaseRequestId: pr.id
    };

    onAddPurchaseOrder(newPO);
    onUpdatePurchaseRequest({ ...pr, status: 'Approved' });
    setActiveTab('orders');
    alert(isRtl ? 'تم تصديق الطلب وإصدار أمر الشراء (PO)!' : 'Purchase Request approved & PO generated!');
  };

  // 3. Purchase Order -> Link to New Container Shipment
  const handleCreateShipmentFromPO = (po: PurchaseOrder) => {
    const newShip: Shipment = {
      id: `ship-${Date.now()}`,
      shipmentNumber: `SHP-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      containerNumber: `MSCU-${Math.floor(100000 + Math.random() * 900000)}`,
      supplierId: po.supplierId,
      country: isRtl ? 'دبي، الإمارات' : 'Dubai, UAE',
      shippingCompany: 'MSC Logistics',
      billOfLading: `BL-${Math.floor(1000000 + Math.random() * 9000000)}`,
      invoiceNumber: `INV-${Math.floor(10000 + Math.random() * 90000)}`,
      purchaseDate: po.orderDate,
      shippingDate: new Date().toISOString().split('T')[0],
      arrivalDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 15 days transit
      customsClearanceDate: '',
      status: 'In Transit',
      invoiceValue: po.totalAmountSDG / (exchangeRates.AED_to_SDG || 1), // in AED approx
      currency: 'AED',
      shippingCost: 800, // AED
      insurance: 150,
      customs: 2500, // SDG clearance
      transportation: 1200,
      storage: 0,
      otherExpenses: 300,
      numberOfCartons: 15,
      numberOfParts: po.items.reduce((sum, i) => sum + i.quantity, 0),
      notes: `Linked to PO for conversion.`,
      expenseDistributionMethod: 'Quantity'
    };

    onAddShipment(newShip);
    onUpdatePurchaseOrder({ ...po, status: 'Shipped' });
    alert(isRtl ? 'تم شحن الطلبية وربطها بحاوية استيراد نشطة!' : 'PO marked as Shipped! Created corresponding container import shipment.');
  };

  // 4. Custom Clearance & Receival -> Cost Distribution & Stock Add
  const handleReceiveShipmentInventory = (po: PurchaseOrder) => {
    // 1. Increase inventory stock
    po.items.forEach(item => {
      onUpdateProductStock(item.productId, item.quantity);

      const p = products.find(prod => prod.id === item.productId);
      const rate = Number(exchangeRates[`${item.purchaseCurrency}_to_SDG` as keyof ExchangeRates]) || 1;
      
      // Calculate distributed landed cost (including some dummy clearance expenses, e.g. +10% for transport/customs)
      const distributedLandedSDG = Math.ceil(item.purchasePriceOriginal * rate * 1.15);

      onUpdateProductCosts(item.productId, item.purchasePriceOriginal, item.purchaseCurrency, distributedLandedSDG);

      onAddStockMovement({
        id: `move-${Date.now()}-${item.productId}`,
        productId: item.productId,
        type: 'Purchase',
        quantity: item.quantity,
        sourceWarehouse: 'Warehouse A',
        date: new Date().toISOString().split('T')[0],
        user: 'Warehouse Apportionment Engine',
        notes: isRtl 
          ? `استلام شحنة استيراد وتوزيع مصاريف الجمارك والتخليص بموجب PO` 
          : `Received purchase order items with clearance apportionment`,
        referenceId: po.id
      });
    });

    onUpdatePurchaseOrder({ ...po, status: 'Completed' });
    onUpdateSupplierBalance(po.supplierId, po.totalAmountSDG, true);

    alert(isRtl ? 'تم استلام الحاوية بنجاح، وتوزيع مصاريف الميناء والتخليص، وإيداع البضائع بالمستودعات!' : 'Shipment clearing completed! Costs apportioned and parts received into Warehouse A.');
  };

  const calculateInvoiceTotals = () => {
    let subtotalSDG = 0;
    let totalDiscountSDG = 0;
    let totalTaxSDG = 0;
    let totalShippingSDG = 0;
    let totalCustomsSDG = 0;

    invItems.forEach(item => {
      const lineCostSDG = item.quantity * item.unitCostOriginal * invExchangeRate;
      const lineDiscountSDG = lineCostSDG * (item.discountPercent / 100);
      const taxedCostSDG = (lineCostSDG - lineDiscountSDG);
      const lineTaxSDG = taxedCostSDG * (item.taxPercent / 100);

      subtotalSDG += lineCostSDG;
      totalDiscountSDG += lineDiscountSDG;
      totalTaxSDG += lineTaxSDG;
      totalShippingSDG += item.shippingAllocationSDG;
      totalCustomsSDG += item.customsAllocationSDG;
    });

    const netAmountSDG = subtotalSDG - totalDiscountSDG + totalTaxSDG + totalShippingSDG + totalCustomsSDG;

    return {
      subtotalSDG,
      totalDiscountSDG,
      totalTaxSDG,
      totalShippingSDG,
      totalCustomsSDG,
      netAmountSDG,
      grandTotalSDG: netAmountSDG
    };
  };

  const handleAddInvoiceItem = (prodId: string) => {
    if (!prodId) return;
    const existing = invItems.find(it => it.productId === prodId);
    if (existing) {
      setInvItems(invItems.map(it => it.productId === prodId ? { ...it, quantity: it.quantity + 1 } : it));
    } else {
      const prod = products.find(p => p.id === prodId);
      const costOrig = prod ? prod.purchasePriceOriginal : 0;
      setInvItems([...invItems, {
        productId: prodId,
        quantity: 1,
        unitCostOriginal: costOrig,
        discountPercent: 0,
        taxPercent: 15,
        shippingAllocationSDG: 0,
        customsAllocationSDG: 0
      }]);
    }
  };

  const handleSubmitInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (invItems.length === 0) {
      alert(isRtl ? 'الرجاء إضافة صنف واحد على الأقل للفاتورة' : 'Please add at least one item to the invoice.');
      return;
    }

    const { netAmountSDG } = calculateInvoiceTotals();

    const newInvoice: PurchaseInvoice = {
      id: `pinv-${Date.now()}`,
      invoiceNumber: `PINV-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      supplierId: invSupplierId,
      purchaseDate: invPurchaseDate,
      dueDate: invDueDate,
      currency: invCurrency,
      exchangeRate: invExchangeRate,
      warehouse: invWarehouse,
      items: invItems.map(it => ({ ...it })),
      notes: invNotes,
      attachments: invAttachments,
      totalAmountSDG: netAmountSDG,
      status: 'Unpaid'
    };

    onAddPurchaseInvoice(newInvoice);

    invItems.forEach(it => {
      onUpdateProductStock(it.productId, it.quantity);
      const prod = products.find(p => p.id === it.productId);
      if (prod) {
        const rate = invExchangeRate;
        const lineBaseCostSDG = it.unitCostOriginal * rate;
        const allocatedExpensesPerUnit = (it.shippingAllocationSDG + it.customsAllocationSDG) / it.quantity;
        const newLandedCostSDG = Math.ceil(lineBaseCostSDG + allocatedExpensesPerUnit);
        
        onUpdateProductCosts(it.productId, it.unitCostOriginal, invCurrency, newLandedCostSDG);
      }

      onAddStockMovement({
        id: `move-${Date.now()}-${it.productId}`,
        productId: it.productId,
        type: 'Purchase',
        quantity: it.quantity,
        sourceWarehouse: invWarehouse,
        date: invPurchaseDate,
        user: 'Purchase Invoice Submission Engine',
        notes: `Purchase invoice entry ${newInvoice.invoiceNumber}`,
        referenceId: newInvoice.id
      });
    });

    onUpdateSupplierBalance(invSupplierId, netAmountSDG, true);

    setShowAddInvoice(false);
    setInvItems([]);
    setInvNotes('');
    setInvAttachments([]);
    alert(isRtl ? 'تم تسجيل فاتورة المشتريات وتحديث حسابات الموردين والكميات!' : 'Purchase Invoice created successfully! Inventory increased, supplier balance adjusted, and G/L accounts posted.');
  };

  // Supplier Statement Transactions
  const getSupplierTransactions = (supId: string) => {
    const supOrders = purchaseOrders.filter(o => o.supplierId === supId);
    const supShipments = shipments.filter(s => s.supplierId === supId);

    const txs: { date: string; ref: string; type: string; amount: number; balanceImpact: number }[] = [];

    supOrders.forEach(po => {
      txs.push({
        date: po.orderDate,
        ref: po.id.substring(0, 8),
        type: isRtl ? 'قيد شراء بضائع استيراد' : 'Purchase Order Booking',
        amount: po.totalAmountSDG,
        balanceImpact: po.totalAmountSDG
      });
    });

    return txs.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  };

  const selectedSup = suppliers.find(s => s.id === selectedSupplierId) || suppliers[0];
  const supTxHistory = selectedSup ? getSupplierTransactions(selectedSup.id) : [];

  return (
    <div className="space-y-6">
      
      {/* Purchase Navigation Tabs */}
      <div className="flex border-b border-slate-200 dark:border-zinc-800 no-print">
        <button
          onClick={() => setActiveTab('requests')}
          className={`px-4 py-3 text-xs font-bold transition-all flex items-center gap-1.5 border-b-2
            ${activeTab === 'requests' 
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400' 
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200'}`}
        >
          <ShoppingCart className="w-4 h-4" />
          <span>{isRtl ? '1. طلبات الاحتياج والمشتريات' : '1. Purchase Requests'}</span>
        </button>

        <button
          onClick={() => setActiveTab('orders')}
          className={`px-4 py-3 text-xs font-bold transition-all flex items-center gap-1.5 border-b-2
            ${activeTab === 'orders' 
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400' 
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200'}`}
        >
          <FileText className="w-4 h-4" />
          <span>{isRtl ? '2. أوامر الشراء المعتمدة' : '2. Purchase Orders'}</span>
        </button>

        <button
          onClick={() => setActiveTab('receiving')}
          className={`px-4 py-3 text-xs font-bold transition-all flex items-center gap-1.5 border-b-2
            ${activeTab === 'receiving' 
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400' 
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200'}`}
        >
          <Truck className="w-4 h-4" />
          <span>{isRtl ? '3. تخليص واستلام المخزون' : '3. Customs & Receiving'}</span>
        </button>

        <button
          onClick={() => setActiveTab('invoices')}
          className={`px-4 py-3 text-xs font-bold transition-all flex items-center gap-1.5 border-b-2
            ${activeTab === 'invoices' 
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400' 
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200'}`}
        >
          <FileText className="w-4 h-4 text-emerald-500 animate-pulse" />
          <span>{isRtl ? '4. فواتير الشراء والتوريد' : '4. Purchase Invoices'}</span>
        </button>

        <button
          onClick={() => setActiveTab('statements')}
          className={`px-4 py-3 text-xs font-bold transition-all flex items-center gap-1.5 border-b-2
            ${activeTab === 'statements' 
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400' 
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200'}`}
        >
          <User className="w-4 h-4" />
          <span>{isRtl ? 'كشف حساب الموردين' : 'Supplier Statements'}</span>
        </button>
      </div>

      {/* 1. PURCHASE REQUESTS */}
      {activeTab === 'requests' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center no-print">
            <h4 className="text-xs font-black text-slate-400 dark:text-zinc-500 uppercase tracking-widest">
              {isRtl ? 'طلبات توفير النواقص وقطع الغيار المعتمدة' : 'Warehouse Inventory Purchase Requests'}
            </h4>
            <button
              onClick={() => setShowAddReq(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2 rounded-xl flex items-center gap-1 shadow"
            >
              <Plus className="w-4 h-4" />
              <span>{isRtl ? 'إنشاء طلب احتياج جديد' : 'New Request'}</span>
            </button>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-sm">
            <table className="w-full text-left font-sans text-xs">
              <thead className="bg-slate-50 dark:bg-zinc-800 text-slate-600 dark:text-zinc-350 border-b border-slate-200 dark:border-zinc-800 font-bold">
                <tr>
                  <th className="p-3">{isRtl ? 'رقم الطلب الداخلي' : 'Request No'}</th>
                  <th className="p-3">{isRtl ? 'التاريخ' : 'Date'}</th>
                  <th className="p-3">{isRtl ? 'رقم القطعة والصنف' : 'Part No & Name'}</th>
                  <th className="p-3 text-center">{isRtl ? 'الكمية المطلوبة' : 'Requested Qty'}</th>
                  <th className="p-3">{isRtl ? 'بواسطة' : 'Requested By'}</th>
                  <th className="p-3 text-center">{isRtl ? 'الحالة والموافقة' : 'Status'}</th>
                  <th className="p-3 text-center print:hidden">{isRtl ? 'الإجراء المباشر' : 'Workflow Actions'}</th>
                </tr>
              </thead>
              <tbody>
                {purchaseRequests.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400">
                      {isRtl ? 'لا توجد طلبات احتياج معلقة.' : 'No purchase requests active.'}
                    </td>
                  </tr>
                ) : (
                  purchaseRequests.map(pr => {
                    const prod = products.find(p => p.id === pr.productId);
                    return (
                      <tr key={pr.id} className="border-b border-slate-150 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-800/50">
                        <td className="p-3 font-bold text-indigo-600 font-mono">{pr.requestNumber}</td>
                        <td className="p-3 text-slate-550">{pr.requestDate}</td>
                        <td className="p-3">
                          <span className="font-bold block">{prod ? prod.partNumber : pr.productId}</span>
                          <span className="text-[10px] text-slate-400 block">{prod ? (isRtl ? prod.nameAr : prod.nameEn) : ''}</span>
                        </td>
                        <td className="p-3 text-center font-mono font-bold">{pr.quantity} pcs</td>
                        <td className="p-3 text-slate-650">{pr.requestedBy}</td>
                        <td className="p-3 text-center">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold
                            ${pr.status === 'Draft' ? 'bg-amber-100 text-amber-800' : ''}
                            ${pr.status === 'Approved' ? 'bg-emerald-100 text-emerald-800' : ''}
                          `}>
                            {isRtl ? (pr.status === 'Draft' ? 'تحت الدراسة' : 'مصدق ومعمد للطلب') : pr.status}
                          </span>
                        </td>
                        <td className="p-3 text-center print:hidden">
                          {pr.status === 'Draft' && (
                            <button
                              onClick={() => handleApproveRequest(pr)}
                              className="bg-indigo-600 hover:bg-indigo-700 text-white px-2.5 py-1 rounded text-[10px] font-bold flex items-center gap-1 mx-auto"
                            >
                              <Check className="w-3 h-3" />
                              <span>{isRtl ? 'تعميد وتحويل لـ PO' : 'Approve & Create PO'}</span>
                            </button>
                          )}
                          {pr.status === 'Approved' && (
                            <span className="text-slate-400 text-[10px]">{isRtl ? 'مكتمل' : 'PO Active'}</span>
                          )}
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

      {/* 2. PURCHASE ORDERS */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          <h4 className="text-xs font-black text-slate-400 dark:text-zinc-500 uppercase tracking-widest no-print">
            {isRtl ? 'أوامر الشراء الرسمية الموجهة للموردين الخارجيين' : 'Official External Suppliers Purchase Orders'}
          </h4>

          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-sm">
            <table className="w-full text-left font-sans text-xs">
              <thead className="bg-slate-50 dark:bg-zinc-800 text-slate-600 dark:text-zinc-350 border-b border-slate-200 dark:border-zinc-800 font-bold">
                <tr>
                  <th className="p-3">{isRtl ? 'رقم PO المرجعي' : 'Purchase Order ID'}</th>
                  <th className="p-3">{isRtl ? 'التاريخ' : 'Order Date'}</th>
                  <th className="p-3">{isRtl ? 'المورد الخارجي' : 'Supplier'}</th>
                  <th className="p-3 text-right">{isRtl ? 'القيمة التقديرية' : 'Estimated Value'}</th>
                  <th className="p-3 text-center">{isRtl ? 'حالة الشحن' : 'Status'}</th>
                  <th className="p-3 text-center print:hidden">{isRtl ? 'ربط لوجستي' : 'Logistics Action'}</th>
                </tr>
              </thead>
              <tbody>
                {purchaseOrders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400">
                      {isRtl ? 'لا توجد أوامر شراء نشطة.' : 'No Purchase Orders generated yet.'}
                    </td>
                  </tr>
                ) : (
                  purchaseOrders.map(po => {
                    const sup = suppliers.find(s => s.id === po.supplierId);
                    return (
                      <tr key={po.id} className="border-b border-slate-150 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-800/50">
                        <td className="p-3 font-bold text-indigo-600 font-mono">PO-{po.id.substring(0, 8).toUpperCase()}</td>
                        <td className="p-3 text-slate-550 font-mono">{po.orderDate}</td>
                        <td className="p-3 font-semibold text-slate-800 dark:text-zinc-250">
                          {sup ? (isRtl ? sup.nameAr : sup.nameEn) : po.supplierId}
                        </td>
                        <td className="p-3 text-right font-black font-mono">{po.totalAmountSDG.toLocaleString()} SDG</td>
                        <td className="p-3 text-center">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold
                            ${po.status === 'Draft' ? 'bg-slate-100 text-slate-600' : ''}
                            ${po.status === 'Pending' ? 'bg-yellow-100 text-yellow-800' : ''}
                            ${po.status === 'Shipped' ? 'bg-blue-100 text-blue-800 animate-pulse' : ''}
                            ${po.status === 'Completed' ? 'bg-emerald-100 text-emerald-800' : ''}
                          `}>
                            {isRtl 
                              ? (po.status === 'Draft' ? 'مسودة' : po.status === 'Shipped' ? 'مشحون بحراً' : po.status === 'Completed' ? 'تم الاستلام والتخليص' : 'نشط') 
                              : po.status}
                          </span>
                        </td>
                        <td className="p-3 text-center print:hidden">
                          <div className="flex justify-center gap-2">
                            {po.status === 'Draft' && (
                              <button
                                onClick={() => handleCreateShipmentFromPO(po)}
                                className="bg-indigo-600 hover:bg-indigo-700 text-white px-2.5 py-1 rounded text-[10px] font-bold flex items-center gap-1"
                              >
                                <Ship className="w-3 h-3" />
                                <span>{isRtl ? 'جدولة لشحنة بحرية' : 'Link to Shipment'}</span>
                              </button>
                            )}
                            <button
                              onClick={() => setPrintObject({ type: 'po', id: po.id })}
                              className="text-slate-550 hover:text-slate-800 p-1"
                              title={isRtl ? 'طباعة أمر الشراء' : 'Print PO'}
                            >
                              <Printer className="w-4 h-4" />
                            </button>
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
      )}

      {/* 3. CUSTOMS CLEARANCE & RECEIVING */}
      {activeTab === 'receiving' && (
        <div className="space-y-4">
          <h4 className="text-xs font-black text-slate-400 dark:text-zinc-500 uppercase tracking-widest no-print">
            {isRtl ? 'عمليات التوزيع والتحقق النهائي للمخازن' : 'Port Clearance, Landed Cost distribution & Receivals'}
          </h4>

          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-sm">
            <table className="w-full text-left font-sans text-xs">
              <thead className="bg-slate-50 dark:bg-zinc-800 text-slate-600 dark:text-zinc-350 border-b border-slate-200 dark:border-zinc-800 font-bold">
                <tr>
                  <th className="p-3">{isRtl ? 'الطلب المشحون' : 'Shipped Order'}</th>
                  <th className="p-3">{isRtl ? 'المورد الخارجي' : 'Origin Supplier'}</th>
                  <th className="p-3 text-center">{isRtl ? 'الكمية الإجمالية' : 'Total Pieces'}</th>
                  <th className="p-3 text-center">{isRtl ? 'حالة الشحنة اللوجستية' : 'Shipment Status'}</th>
                  <th className="p-3 text-center print:hidden">{isRtl ? 'التخليص الجمركي وإدخال المخزن' : 'Apportionment Action'}</th>
                </tr>
              </thead>
              <tbody>
                {purchaseOrders.filter(o => o.status === 'Shipped').length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-slate-400">
                      {isRtl ? 'لا توجد حاويات استيراد بانتظار التخليص والاستلام حالياً.' : 'No shipped containers currently waiting for customs clearance.'}
                    </td>
                  </tr>
                ) : (
                  purchaseOrders.filter(o => o.status === 'Shipped').map(po => {
                    const sup = suppliers.find(s => s.id === po.supplierId);
                    return (
                      <tr key={po.id} className="border-b border-slate-150 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-800/50">
                        <td className="p-3 font-bold text-indigo-600 font-mono">PO-{po.id.substring(0, 8).toUpperCase()}</td>
                        <td className="p-3 font-semibold text-slate-800 dark:text-zinc-250">
                          {sup ? (isRtl ? sup.nameAr : sup.nameEn) : po.supplierId}
                        </td>
                        <td className="p-3 text-center font-mono font-bold">
                          {po.items.reduce((sum, i) => sum + i.quantity, 0)} pcs
                        </td>
                        <td className="p-3 text-center">
                          <span className="bg-yellow-100 text-yellow-800 font-bold text-[10px] px-2.5 py-1 rounded-full animate-pulse flex items-center gap-1 justify-center w-fit mx-auto">
                            <Anchor className="w-3.5 h-3.5" />
                            <span>{isRtl ? 'بانتظار الرصيف والمخلص' : 'Arrived / Port Clears'}</span>
                          </span>
                        </td>
                        <td className="p-3 text-center print:hidden">
                          <button
                            onClick={() => handleReceiveShipmentInventory(po)}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-4 py-1.5 rounded-lg flex items-center gap-1 mx-auto shadow-sm"
                          >
                            <Check className="w-4 h-4" />
                            <span>{isRtl ? 'استلام وتوزيع المصاريف جمركياً' : 'Apportion Costs & Receive'}</span>
                          </button>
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

      {/* 4. SUPPLIER STATEMENTS */}
      {activeTab === 'statements' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center no-print">
            <div className="flex items-center gap-3">
              <label className="text-xs font-black text-slate-600 dark:text-zinc-400">{isRtl ? 'اختر المورد لمشاهدة كشف الحساب والمديونية:' : 'Select Supplier to view Ledger:'}</label>
              <select
                value={selectedSupplierId}
                onChange={(e) => setSelectedSupplierId(e.target.value)}
                className="text-xs p-2.5 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg font-bold text-slate-800 dark:text-zinc-150"
              >
                {suppliers.map(s => (
                  <option key={s.id} value={s.id}>{isRtl ? s.nameAr : s.nameEn}</option>
                ))}
              </select>
            </div>

            <button
              onClick={() => setPrintObject({ type: 'statement', id: selectedSupplierId })}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2 rounded-xl flex items-center gap-1.5 shadow"
            >
              <Printer className="w-4 h-4" />
              <span>{isRtl ? 'طباعة كشف المورد المعتمد' : 'Print Statement'}</span>
            </button>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-5 space-y-6 shadow-sm">
            
            {/* Supplier Details card */}
            {selectedSup && (
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 p-4 bg-slate-50 dark:bg-zinc-800/40 border border-slate-200/50 dark:border-zinc-800 rounded-xl">
                <div>
                  <span className="text-[10px] text-slate-400 block font-bold uppercase">{isRtl ? 'اسم المورد الرئيسي' : 'Supplier Name'}</span>
                  <strong className="text-sm text-slate-800 dark:text-zinc-200 block mt-1">{isRtl ? selectedSup.nameAr : selectedSup.nameEn}</strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-bold uppercase">{isRtl ? 'إجمالي المشتريات (SDG)' : 'Total Purchases (SDG)'}</span>
                  <strong className="text-sm text-indigo-600 block mt-1">{selectedSup.totalSpentSDG.toLocaleString()} SDG</strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-bold uppercase">{isRtl ? 'معدل التوريد والوصول' : 'Avg Lead Time'}</span>
                  <strong className="text-sm text-slate-700 dark:text-zinc-200 block mt-1">{selectedSup.deliverySpeedDays} {isRtl ? 'أيام' : 'Days'}</strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-bold uppercase">{isRtl ? 'تقييم كفاءة التوريد' : 'Supplier Rating'}</span>
                  <strong className="text-sm text-amber-500 block mt-1">{'★'.repeat(selectedSup.rating)}{'☆'.repeat(5 - selectedSup.rating)}</strong>
                </div>
              </div>
            )}

            {/* Statement Ledger list */}
            <div className="space-y-3">
              <h5 className="text-[11px] font-black text-slate-500 uppercase tracking-widest">{isRtl ? 'تفاصيل سجل الديون والتوريد' : 'Supplier Purchases and Dues details'}</h5>
              
              <div className="border border-slate-150 dark:border-zinc-800 rounded-xl overflow-hidden">
                <table className="w-full text-left font-sans text-xs">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-zinc-850 border-b border-slate-150 text-slate-550 dark:text-zinc-350">
                      <th className="p-3">{isRtl ? 'التاريخ' : 'Date'}</th>
                      <th className="p-3">{isRtl ? 'رقم القيد' : 'Ref Code'}</th>
                      <th className="p-3">{isRtl ? 'القيد والبيان الصادر' : 'Transaction description'}</th>
                      <th className="p-3 text-right">{isRtl ? 'القيمة الإجمالية (SDG)' : 'Total Purchase Value'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {supTxHistory.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="p-6 text-center text-slate-400">
                          {isRtl ? 'لا توجد قيود مسجلة لهذا المورد.' : 'No transactions recorded.'}
                        </td>
                      </tr>
                    ) : (
                      supTxHistory.map((tx, idx) => (
                        <tr key={idx} className="border-b border-slate-150 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-800/20">
                          <td className="p-3 font-mono text-slate-500">{tx.date}</td>
                          <td className="p-3 font-mono font-bold text-indigo-650 dark:text-indigo-400">PO-{tx.ref.toUpperCase()}</td>
                          <td className="p-3 text-slate-700 dark:text-zinc-300 font-semibold">{tx.type}</td>
                          <td className="p-3 text-right font-bold font-mono text-slate-800 dark:text-zinc-200">
                            {tx.amount.toLocaleString()} SDG
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* 4. PURCHASE INVOICES */}
      {activeTab === 'invoices' && (
        <div className="space-y-4 animate-fade-in">
          <div className="flex justify-between items-center no-print">
            <h4 className="text-xs font-black text-slate-400 dark:text-zinc-500 uppercase tracking-widest">
              {isRtl ? 'فواتير الشراء والواردات الضريبية' : 'Tax Purchase Invoices & Stock Ingestions'}
            </h4>
            <button
              onClick={() => {
                setShowAddInvoice(true);
                setInvItems([]);
                setInvNotes('');
                setInvAttachments([]);
              }}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl flex items-center gap-1.5 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>{isRtl ? 'إصدار فاتورة توريد مباشرة' : 'Direct Purchase Invoice'}</span>
            </button>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-sm">
            <table className="w-full text-left font-sans text-xs">
              <thead className="bg-slate-50 dark:bg-zinc-800 text-slate-600 dark:text-zinc-350 border-b border-slate-200 dark:border-zinc-800 font-bold">
                <tr>
                  <th className="p-3">{isRtl ? 'رقم الفاتورة' : 'Invoice No'}</th>
                  <th className="p-3">{isRtl ? 'التاريخ' : 'Date'}</th>
                  <th className="p-3">{isRtl ? 'المورد' : 'Supplier'}</th>
                  <th className="p-3">{isRtl ? 'مستودع الاستلام' : 'Warehouse'}</th>
                  <th className="p-3 text-right">{isRtl ? 'القيمة الأصلية' : 'Original Amount'}</th>
                  <th className="p-3 text-right">{isRtl ? 'القيمة الإجمالية (ج.س)' : 'Total (SDG)'}</th>
                  <th className="p-3 text-center">{isRtl ? 'الحالة' : 'Status'}</th>
                  <th className="p-3 text-center print:hidden">{isRtl ? 'تحكم وإجراءات' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody>
                {purchaseInvoices.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-slate-400">
                      {isRtl ? 'لا توجد فواتير شراء مسجلة حالياً.' : 'No purchase invoices logged yet.'}
                    </td>
                  </tr>
                ) : (
                  purchaseInvoices.map(pi => {
                    const sup = suppliers.find(s => s.id === pi.supplierId);
                    
                    const origAmount = pi.items.reduce((sum, item) => {
                      const itemTotal = item.unitCostOriginal * item.quantity;
                      const disc = (item.discountPercent / 100) * itemTotal;
                      const tax = (item.taxPercent / 100) * (itemTotal - disc);
                      return sum + (itemTotal - disc + tax);
                    }, 0);

                    return (
                      <tr key={pi.id} className="border-b border-slate-150 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-800/50">
                        <td className="p-3 font-bold text-indigo-600 font-mono">
                          <DocLink id={pi.id} type="purchase_invoice" label={pi.invoiceNumber} onNavigate={onNavigateTo} />
                        </td>
                        <td className="p-3 text-slate-550 font-mono">{pi.purchaseDate}</td>
                        <td className="p-3 font-semibold text-slate-800 dark:text-zinc-250">
                          {sup ? (isRtl ? sup.nameAr : sup.nameEn) : pi.supplierId}
                        </td>
                        <td className="p-3 font-mono text-slate-500">{pi.warehouse}</td>
                        <td className="p-3 text-right font-mono font-bold text-slate-600">
                          {origAmount.toLocaleString()} {pi.currency}
                        </td>
                        <td className="p-3 text-right font-black font-mono text-indigo-700 dark:text-indigo-400">
                          {pi.totalAmountSDG.toLocaleString()} SDG
                        </td>
                        <td className="p-3 text-center">
                          <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold
                            ${pi.status === 'Paid' ? 'bg-emerald-100 text-emerald-800' : ''}
                            ${pi.status === 'Unpaid' ? 'bg-rose-100 text-rose-800 animate-pulse' : ''}
                            ${pi.status === 'Cancelled' ? 'bg-slate-100 text-slate-600 line-through' : ''}
                            ${pi.status === 'Returned' ? 'bg-amber-100 text-amber-800' : ''}
                          `}>
                            {isRtl ? (pi.status === 'Paid' ? 'مسددة' : pi.status === 'Unpaid' ? 'آجل غير مسدد' : pi.status === 'Cancelled' ? 'ملغاة' : 'مرتجع') : pi.status}
                          </span>
                        </td>
                        <td className="p-3 text-center print:hidden">
                          <div className="flex justify-center gap-3">
                            <button
                              onClick={() => setSelectedInvoice(pi)}
                              className="text-indigo-600 hover:text-indigo-800 font-bold hover:underline"
                            >
                              {isRtl ? 'عرض التفاصيل' : 'View Detail'}
                            </button>
                            <button
                              onClick={() => {
                                setShowAddInvoice(true);
                                setInvSupplierId(pi.supplierId);
                                setInvCurrency(pi.currency);
                                setInvExchangeRate(pi.exchangeRate);
                                setInvWarehouse(pi.warehouse);
                                setInvNotes(`Copy of ${pi.invoiceNumber}. ${pi.notes || ''}`);
                                setInvItems(pi.items.map(it => ({ ...it })));
                                setInvAttachments([...(pi.attachments || [])]);
                              }}
                              className="text-slate-550 hover:text-slate-800 hover:underline"
                              title={isRtl ? 'تكرار الفاتورة' : 'Duplicate Invoice'}
                            >
                              {isRtl ? 'تكرار' : 'Duplicate'}
                            </button>
                            {pi.status !== 'Cancelled' && pi.status !== 'Returned' && (
                              <>
                                <button
                                  onClick={() => {
                                    if (confirm(isRtl ? 'هل أنت متأكد من إلغاء هذه الفاتورة وعكس القيود المحاسبية؟' : 'Are you sure you want to cancel this invoice and reverse ledger entries?')) {
                                      onUpdatePurchaseInvoice({ ...pi, status: 'Cancelled' });
                                    }
                                  }}
                                  className="text-rose-600 hover:text-rose-800 hover:underline"
                                >
                                  {isRtl ? 'إلغاء' : 'Cancel'}
                                </button>
                                <button
                                  onClick={() => {
                                    if (confirm(isRtl ? 'هل تريد تسجيل مرتجع كلي للمواد على هذه الفاتورة؟' : 'Do you want to log a product return for this purchase invoice?')) {
                                      onUpdatePurchaseInvoice({ ...pi, status: 'Returned' });
                                      pi.items.forEach(it => onUpdateProductStock(it.productId, -it.quantity));
                                      onUpdateSupplierBalance(pi.supplierId, -pi.totalAmountSDG);
                                    }
                                  }}
                                  className="text-amber-600 hover:text-amber-800 hover:underline"
                                >
                                  {isRtl ? 'إرجاع' : 'Return'}
                                </button>
                              </>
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
      )}

      {/* CREATE PURCHASE REQUEST MODAL */}
      {showAddReq && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-zinc-800 max-w-md w-full p-6 space-y-6">
            <h4 className="text-sm font-black text-slate-800 dark:text-zinc-100 flex items-center gap-1.5">
              <ShoppingCart className="w-5 h-5 text-indigo-600" />
              <span>{isRtl ? 'رفع طلب احتياج مخزني داخلي' : 'Raise Inventory Purchase Request'}</span>
            </h4>

            <form onSubmit={handleCreateRequest} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">{isRtl ? 'صنف قطع الغيار الناقص:' : 'Target Spare Part:'}</label>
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

              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">{isRtl ? 'الكمية المطلوبة لتغطية العجز:' : 'Quantity needed:'}</label>
                <input
                  type="number"
                  value={quantity}
                  onChange={(e) => setQuantity(parseInt(e.target.value) || 10)}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg"
                  min={1}
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">{isRtl ? 'ملاحظات وتوجيهات الاستيراد:' : 'Import Notes:'}</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg h-20"
                  placeholder={isRtl ? 'مثال: مطلوب شحن جوي سريع لتغطية عجز طلبيات تويوتا هايلوكس' : 'e.g. required for pending Hilux fleet client requests'}
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={() => setShowAddReq(false)}
                  className="border border-slate-250 text-slate-700 text-xs px-4 py-2 rounded-lg"
                >
                  {isRtl ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-6 py-2 rounded-lg shadow"
                >
                  {isRtl ? 'تقديم طلب الاحتياج' : 'Submit Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 🖨️ PRINT DIALOG OVERLAY */}
      {printObject && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto no-print">
          <div className="bg-white text-black p-8 rounded-xl max-w-4xl w-full relative shadow-2xl space-y-6">
            
            <button
              onClick={() => setPrintObject(null)}
              className="absolute top-4 right-4 bg-rose-500 hover:bg-rose-600 text-white p-1.5 rounded-full shadow"
            >
              <X className="w-4 h-4" />
            </button>

            {/* PRINT BAR CONTROL PANEL */}
            <div className="flex justify-between items-center bg-slate-50 p-3 rounded-lg border">
              <span className="text-xs text-slate-500 font-bold">
                {isRtl ? 'أمر الشراء جاهز للطباعة وتوجيهه للمورد الخارجي:' : 'Purchase document preview ready to print:'}
              </span>
              <button
                onClick={() => window.print()}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-5 py-2 rounded-lg flex items-center gap-1 shadow"
              >
                <Printer className="w-4 h-4" />
                <span>{isRtl ? 'اطبع الآن' : 'Print Now'}</span>
              </button>
            </div>

            {/* PRINT SHEET CONTENT */}
            <div className="bg-white p-6 border rounded-lg shadow-sm font-sans text-xs">
              
              <div className="flex justify-between items-start border-b pb-4">
                <div>
                  <h2 className="text-lg font-black">{isRtl ? 'شركة الفجر لقطع غيار تويوتا الأصلية' : 'AL-FAJR TOYOTA GENUINE PARTS'}</h2>
                  <p className="text-[10px] text-slate-550">
                    {isRtl ? 'السوق المحلي، الخرطوم، السودان' : 'Local Market, Khartoum, Sudan'}<br />
                    {isRtl ? 'رقم ضريبي: 30048192-001' : 'Tax Reg: 30048192-001'}
                  </p>
                </div>
                <div className="text-right text-[10px] text-slate-550">
                  <h3 className="text-sm font-bold text-indigo-700 uppercase">
                    {printObject.type === 'po' 
                      ? (isRtl ? 'أمر شراء رسمي خارجي' : 'OFFICIAL PURCHASE ORDER') 
                      : printObject.type === 'purchase_invoice'
                      ? (isRtl ? 'فاتورة شراء ضريبية رسمية' : 'OFFICIAL TAX PURCHASE INVOICE')
                      : (isRtl ? 'كشف حساب مورد معتمد' : 'SUPPLIER LEDGER STATEMENT')}
                  </h3>
                  <p className="font-mono mt-1">Date: {new Date().toISOString().split('T')[0]}</p>
                </div>
              </div>

              {/* PRINT CONTENT BUILDERS */}
              {printObject.type === 'po' && (() => {
                const po = purchaseOrders.find(o => o.id === printObject.id);
                if (!po) return null;
                const sup = suppliers.find(s => s.id === po.supplierId);

                return (
                  <div className="space-y-4 mt-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <strong className="text-[10px] text-slate-400 block uppercase">{isRtl ? 'أمر موجه إلى المورد:' : 'Order Issued To Supplier:'}</strong>
                        <p className="font-bold text-sm text-slate-800">{sup ? (isRtl ? sup.nameAr : sup.nameEn) : po.supplierId}</p>
                        <p className="text-[10px] text-slate-550">Country: {sup ? sup.address : ''}</p>
                      </div>
                      <div className="text-right">
                        <strong className="text-[10px] text-slate-400 block uppercase">{isRtl ? 'معلومات التوريد:' : 'PO Reference Details:'}</strong>
                        <p className="font-mono">ID: PO-{po.id.substring(0, 8).toUpperCase()}</p>
                        <p className="font-mono text-indigo-700 font-bold">Status: {po.status}</p>
                      </div>
                    </div>

                    <table className="w-full text-left mt-6 border-t">
                      <thead>
                        <tr className="bg-slate-50 font-bold border-b text-[10px] text-slate-500 uppercase">
                          <th className="p-2">{isRtl ? 'رقم الجزء والوصف الفني' : 'Part Number & Description'}</th>
                          <th className="p-2 text-center">{isRtl ? 'الكمية المطلوبة' : 'Qty'}</th>
                          <th className="p-2 text-right">{isRtl ? 'سعر الاستيراد الاصلي' : 'Original Unit Price'}</th>
                          <th className="p-2 text-right">{isRtl ? 'الإجمالي التقديري (SDG)' : 'Total value (SDG)'}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {po.items.map((item, idx) => {
                          const p = products.find(prod => prod.id === item.productId);
                          return (
                            <tr key={idx} className="border-b">
                              <td className="p-2">
                                <span className="font-bold">{p ? p.partNumber : item.productId}</span>
                                <span className="text-[10px] text-slate-400 block">{p ? (isRtl ? p.nameAr : p.nameEn) : ''}</span>
                              </td>
                              <td className="p-2 text-center font-mono">{item.quantity}</td>
                              <td className="p-2 text-right font-mono">{item.purchasePriceOriginal.toLocaleString()} {item.purchaseCurrency}</td>
                              <td className="p-2 text-right font-mono">{(item.purchasePriceOriginal * (Number(exchangeRates[`${item.purchaseCurrency}_to_SDG` as keyof ExchangeRates]) || 1) * item.quantity).toLocaleString()} SDG</td>
                            </tr>
                          );
                        })}
                        <tr className="bg-slate-50 font-black">
                          <td colSpan={3} className="p-2 text-right">{isRtl ? 'القيمة التقديرية الإجمالية للمطالبة:' : 'Total Apportioned Value:'}</td>
                          <td className="p-2 text-right font-mono text-indigo-700 text-sm">{po.totalAmountSDG.toLocaleString()} SDG</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                );
              })()}

              {printObject.type === 'statement' && (() => {
                const sup = suppliers.find(s => s.id === printObject.id);
                if (!sup) return null;
                const txs = getSupplierTransactions(sup.id);

                return (
                  <div className="space-y-4 mt-4">
                    <div className="p-4 bg-slate-50 border rounded-xl grid grid-cols-2 gap-4">
                      <div>
                        <strong className="text-[9px] text-slate-400 block uppercase">{isRtl ? 'المورد الخارجي' : 'Origin Supplier:'}</strong>
                        <p className="font-bold">{isRtl ? sup.nameAr : sup.nameEn}</p>
                      </div>
                      <div className="text-right">
                        <strong className="text-[9px] text-slate-400 block uppercase">{isRtl ? 'إجمالي المشتريات التراكمية' : 'Lifetime Spent Amount:'}</strong>
                        <p className="font-bold text-indigo-600">{sup.totalSpentSDG.toLocaleString()} SDG</p>
                      </div>
                    </div>

                    <table className="w-full text-left text-xs mt-6">
                      <thead>
                        <tr className="bg-slate-100 font-bold text-slate-600">
                          <th className="p-2">{isRtl ? 'التاريخ' : 'Date'}</th>
                          <th className="p-2">{isRtl ? 'رقم القيد' : 'Ref PO'}</th>
                          <th className="p-2">{isRtl ? 'البيان' : 'Description'}</th>
                          <th className="p-2 text-right">{isRtl ? 'قيمة المشتريات المستحقة' : 'Amount'}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {txs.map((tx, idx) => (
                          <tr key={idx} className="border-b">
                            <td className="p-2 font-mono">{tx.date}</td>
                            <td className="p-2 font-mono font-bold text-indigo-700">PO-{tx.ref.toUpperCase()}</td>
                            <td className="p-2 font-semibold text-slate-700">{tx.type}</td>
                            <td className="p-2 text-right font-mono font-bold">
                              {tx.amount.toLocaleString()} SDG
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
              })()}

              {printObject.type === 'purchase_invoice' && (() => {
                const pinv = purchaseInvoices.find(v => v.id === printObject.id);
                if (!pinv) return null;
                const sup = suppliers.find(s => s.id === pinv.supplierId);

                return (
                  <div className="space-y-6 mt-4 text-xs">
                    <div className="grid grid-cols-2 gap-4 border-b pb-4">
                      <div>
                        <strong className="text-[9px] text-slate-400 block uppercase">{isRtl ? 'بيانات المورد التابع:' : 'SUPPLIER CREDENTIALS:'}</strong>
                        <p className="font-bold">{sup ? (isRtl ? sup.nameAr : sup.nameEn) : pinv.supplierId}</p>
                        <p className="text-[10px] text-slate-400">ID: {sup?.id} | Email: {sup?.email || 'N/A'}</p>
                      </div>
                      <div className="text-right">
                        <strong className="text-[9px] text-slate-400 block uppercase">{isRtl ? 'تفاصيل السند المالي:' : 'FINANCIAL VOUCHER DETAILS:'}</strong>
                        <p className="font-bold font-mono">No: {pinv.invoiceNumber}</p>
                        <p className="text-[10px] text-slate-400 font-mono">Date: {pinv.purchaseDate} | Due: {pinv.dueDate}</p>
                        <p className="text-[10px] font-bold text-indigo-700 font-mono">Warehouse: {pinv.warehouse}</p>
                      </div>
                    </div>

                    <table className="w-full text-left text-xs border-b">
                      <thead>
                        <tr className="bg-slate-50 font-bold text-slate-600 border-b">
                          <th className="p-2">{isRtl ? 'الرقم والاسم' : 'Part Code & Name'}</th>
                          <th className="p-2 text-center">{isRtl ? 'الكمية' : 'Qty'}</th>
                          <th className="p-2 text-right">{isRtl ? 'سعر الوحدة الأصلي' : 'Orig Cost'}</th>
                          <th className="p-2 text-center">{isRtl ? 'خصم / ضريبة' : 'Disc/Tax %'}</th>
                          <th className="p-2 text-right">{isRtl ? 'أعباء إضافية' : 'Accruals'}</th>
                          <th className="p-2 text-right">{isRtl ? 'الصافي (ج.س)' : 'Net Total (SDG)'}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {pinv.items.map((it, idx) => {
                          const p = products.find(prod => prod.id === it.productId);
                          const baseCostSDG = it.unitCostOriginal * pinv.exchangeRate;
                          const baseLineTotalSDG = baseCostSDG * it.quantity;
                          const discSDG = baseLineTotalSDG * (it.discountPercent / 100);
                          const taxSDG = (baseLineTotalSDG - discSDG) * (it.taxPercent / 100);
                          const lineLandedAccrualSDG = (it.shippingAllocationSDG || 0) + (it.customsAllocationSDG || 0);
                          const finalLineTotalSDG = baseLineTotalSDG - discSDG + taxSDG + lineLandedAccrualSDG;

                          return (
                            <tr key={idx} className="border-b">
                              <td className="p-2">
                                <span className="font-bold">{p ? p.partNumber : it.productId}</span>
                                <span className="text-[10px] text-slate-400 block">{p ? (isRtl ? p.nameAr : p.nameEn) : ''}</span>
                              </td>
                              <td className="p-2 text-center font-mono">{it.quantity}</td>
                              <td className="p-2 text-right font-mono">{it.unitCostOriginal.toLocaleString()} {pinv.currency}</td>
                              <td className="p-2 text-center font-mono text-[10px]">-{it.discountPercent}% / +{it.taxPercent}%</td>
                              <td className="p-2 text-right font-mono text-[10px] text-amber-600">+{lineLandedAccrualSDG.toLocaleString()} SDG</td>
                              <td className="p-2 text-right font-mono font-bold">{finalLineTotalSDG.toLocaleString()} SDG</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>

                    <div className="flex justify-between items-center bg-slate-50 p-3 rounded-lg">
                      <div>
                        <p className="text-[10px] text-slate-400 font-bold uppercase">{isRtl ? 'ملاحظات وبنود التسوية:' : 'CONSIGNMENT NOTES & COMPLIANCE:'}</p>
                        <p className="font-semibold text-slate-600 mt-0.5">{pinv.notes || 'N/A'}</p>
                      </div>
                      <div className="text-right">
                        <span className="text-[9px] text-slate-400 block font-bold uppercase">{isRtl ? 'إجمالي رصيد الدائنية (ج.س)' : 'GRAND TOTAL INWARD (SDG)'}</span>
                        <strong className="text-sm font-mono text-indigo-700">{pinv.totalAmountSDG.toLocaleString()} SDG</strong>
                      </div>
                    </div>
                  </div>
                );
              })()}

              <div className="mt-12 pt-8 border-t grid grid-cols-2 gap-4 text-center text-[10px] text-slate-550">
                <div>
                  <p>{isRtl ? 'توقيع مدير المشتريات والتخليص' : 'Procurement & Logistics Director Signature'}</p>
                  <div className="h-10 border-b max-w-[150px] mx-auto mt-4"></div>
                </div>
                <div>
                  <p>{isRtl ? 'الختم الرسمي للمؤسسة' : 'Authorized Corporate Stamp'}</p>
                  <div className="h-10 border-b max-w-[150px] mx-auto mt-4"></div>
                </div>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* 🧾 NEW PURCHASE INVOICE MODAL */}
      {showAddInvoice && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto no-print">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-zinc-800 max-w-4xl w-full p-6 space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-4 border-b">
              <h4 className="text-sm font-black text-slate-800 dark:text-zinc-100 flex items-center gap-1.5">
                <FileText className="w-5 h-5 text-emerald-600 animate-pulse" />
                <span>{isRtl ? 'إصدار فاتورة شراء وتوريد مخزني مباشرة' : 'Direct Tax Purchase Invoice & Ingestion'}</span>
              </h4>
              <button
                onClick={() => setShowAddInvoice(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-full hover:bg-slate-100 dark:hover:bg-zinc-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitInvoice} className="space-y-6">
              
              {/* Top metadata grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">{isRtl ? 'المورد الخارجي / المحلي:' : 'Supplier:'}</label>
                  <select
                    value={invSupplierId}
                    onChange={(e) => setInvSupplierId(e.target.value)}
                    required
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-850 border border-slate-200 dark:border-zinc-750 rounded-lg text-slate-800 dark:text-zinc-150 font-bold"
                  >
                    <option value="">-- {isRtl ? 'اختر المورد' : 'Select Supplier'} --</option>
                    {suppliers.map(s => (
                      <option key={s.id} value={s.id}>{isRtl ? s.nameAr : s.nameEn}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">{isRtl ? 'تاريخ الفاتورة:' : 'Invoice Date:'}</label>
                  <input
                    type="date"
                    value={invPurchaseDate}
                    onChange={(e) => setInvPurchaseDate(e.target.value)}
                    required
                    className="w-full text-xs p-2 bg-slate-50 dark:bg-zinc-850 border border-slate-200 dark:border-zinc-750 rounded-lg text-slate-800 dark:text-zinc-150 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">{isRtl ? 'تاريخ الاستحقاق (آجل):' : 'Due Date:'}</label>
                  <input
                    type="date"
                    value={invDueDate}
                    onChange={(e) => setInvDueDate(e.target.value)}
                    required
                    className="w-full text-xs p-2 bg-slate-50 dark:bg-zinc-850 border border-slate-200 dark:border-zinc-750 rounded-lg text-slate-800 dark:text-zinc-150 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">{isRtl ? 'عملة الفاتورة المرجعية:' : 'Currency:'}</label>
                  <select
                    value={invCurrency}
                    onChange={(e) => setInvCurrency(e.target.value as CurrencyType)}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-850 border border-slate-200 dark:border-zinc-750 rounded-lg text-slate-800 dark:text-zinc-150 font-bold"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="SDG">SDG (ج.س)</option>
                    <option value="SAR">SAR (ر.س)</option>
                    <option value="AED">AED (د.إ)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">{isRtl ? 'سعر الصرف المعتمد (إلى ج.س):' : 'Exchange Rate:'}</label>
                  <input
                    type="number"
                    value={invExchangeRate}
                    onChange={(e) => setInvExchangeRate(Number(e.target.value))}
                    required
                    disabled={invCurrency === 'SDG'}
                    className="w-full text-xs p-2 bg-slate-50 dark:bg-zinc-850 border border-slate-200 dark:border-zinc-750 rounded-lg text-slate-800 dark:text-zinc-150 font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">{isRtl ? 'مستودع الاستلام وتعديل التقييم:' : 'Storage Warehouse:'}</label>
                  <select
                    value={invWarehouse}
                    onChange={(e) => setInvWarehouse(e.target.value as any)}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-850 border border-slate-200 dark:border-zinc-750 rounded-lg text-slate-800 dark:text-zinc-150 font-bold"
                  >
                    <option value="Warehouse A">{isRtl ? 'مستودع أ (الرئيسي)' : 'Warehouse A (Primary)'}</option>
                    <option value="Warehouse B">{isRtl ? 'مستودع ب (بحري)' : 'Warehouse B (Bahri)'}</option>
                    <option value="Warehouse C">{isRtl ? 'مستودع ج (أمدرمان)' : 'Warehouse C (Omdurman)'}</option>
                  </select>
                </div>
              </div>

              {/* Multiple Products Grid Block */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <h5 className="text-[11px] font-black text-slate-500 uppercase tracking-wider">{isRtl ? 'بنود الفاتورة وتوزيع التكاليف:' : 'Invoice Items & Cost Apportionment:'}</h5>
                  <button
                    type="button"
                    onClick={handleAddInvoiceItem}
                    className="bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold text-[11px] px-3 py-1.5 rounded-lg flex items-center gap-1 border border-indigo-200/50"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isRtl ? 'إضافة جزء غيار جديد' : 'Add Spare Part Item'}</span>
                  </button>
                </div>

                <div className="border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden overflow-x-auto">
                  <table className="w-full text-left font-sans text-xs min-w-[800px]">
                    <thead className="bg-slate-50 dark:bg-zinc-800 text-slate-550 border-b">
                      <tr>
                        <th className="p-2.5 w-[25%]">{isRtl ? 'جزء الغيار' : 'Spare Part'}</th>
                        <th className="p-2.5 text-center w-[10%]">{isRtl ? 'الكمية' : 'Qty'}</th>
                        <th className="p-2.5 text-right w-[15%]">{isRtl ? 'سعر الوحدة الأصلي' : 'Unit Cost (Original)'}</th>
                        <th className="p-2.5 text-center w-[10%]">{isRtl ? 'الخصم %' : 'Disc %'}</th>
                        <th className="p-2.5 text-center w-[10%]">{isRtl ? 'الضريبة %' : 'Tax %'}</th>
                        <th className="p-2.5 text-right w-[15%]">{isRtl ? 'شحن إضافي (ج.س)' : 'Shipping (SDG)'}</th>
                        <th className="p-2.5 text-right w-[15%]">{isRtl ? 'جمرك إضافي (ج.س)' : 'Customs (SDG)'}</th>
                        <th className="p-2.5 text-center print:hidden w-[5%]"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {invItems.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="p-6 text-center text-slate-400">
                            {isRtl ? 'لم يتم إضافة أي قطع غيار للفاتورة بعد.' : 'No parts added yet. Click the button above to add.'}
                          </td>
                        </tr>
                      ) : (
                        invItems.map((item, index) => {
                          const p = products.find(prod => prod.id === item.productId);
                          return (
                            <tr key={index} className="border-b border-slate-100 hover:bg-slate-50/50">
                              <td className="p-2">
                                <select
                                  value={item.productId}
                                  onChange={(e) => {
                                    const selectedId = e.target.value;
                                    const prodObj = products.find(prod => prod.id === selectedId);
                                    setInvItems(prev => prev.map((it, idx) => idx === index ? {
                                      ...it,
                                      productId: selectedId,
                                      unitCostOriginal: prodObj?.purchasePriceOriginal || 10
                                    } : it));
                                  }}
                                  className="w-full text-xs p-1.5 bg-white border border-slate-250 rounded focus:ring-1 focus:ring-indigo-500"
                                >
                                  {products.map(prod => (
                                    <option key={prod.id} value={prod.id}>
                                      {prod.partNumber} - {isRtl ? prod.nameAr : prod.nameEn}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="p-2 text-center">
                                <input
                                  type="number"
                                  min="1"
                                  value={item.quantity}
                                  onChange={(e) => {
                                    const val = Number(e.target.value);
                                    setInvItems(prev => prev.map((it, idx) => idx === index ? { ...it, quantity: val } : it));
                                  }}
                                  className="w-16 text-xs text-center p-1 border rounded font-mono"
                                />
                              </td>
                              <td className="p-2">
                                <div className="flex items-center gap-1">
                                  <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={item.unitCostOriginal}
                                    onChange={(e) => {
                                      const val = Number(e.target.value);
                                      setInvItems(prev => prev.map((it, idx) => idx === index ? { ...it, unitCostOriginal: val } : it));
                                    }}
                                    className="w-24 text-xs text-right p-1 border rounded font-mono"
                                  />
                                  <span className="text-[10px] text-slate-400">{invCurrency}</span>
                                </div>
                              </td>
                              <td className="p-2 text-center">
                                <input
                                  type="number"
                                  min="0"
                                  max="100"
                                  value={item.discountPercent}
                                  onChange={(e) => {
                                    const val = Number(e.target.value);
                                    setInvItems(prev => prev.map((it, idx) => idx === index ? { ...it, discountPercent: val } : it));
                                  }}
                                  className="w-12 text-xs text-center p-1 border rounded font-mono"
                                />
                              </td>
                              <td className="p-2 text-center">
                                <input
                                  type="number"
                                  min="0"
                                  max="100"
                                  value={item.taxPercent}
                                  onChange={(e) => {
                                    const val = Number(e.target.value);
                                    setInvItems(prev => prev.map((it, idx) => idx === index ? { ...it, taxPercent: val } : it));
                                  }}
                                  className="w-12 text-xs text-center p-1 border rounded font-mono"
                                />
                              </td>
                              <td className="p-2 text-center">
                                <input
                                  type="number"
                                  min="0"
                                  value={item.shippingAllocationSDG}
                                  onChange={(e) => {
                                    const val = Number(e.target.value);
                                    setInvItems(prev => prev.map((it, idx) => idx === index ? { ...it, shippingAllocationSDG: val } : it));
                                  }}
                                  className="w-20 text-xs text-right p-1 border rounded font-mono"
                                />
                              </td>
                              <td className="p-2 text-center">
                                <input
                                  type="number"
                                  min="0"
                                  value={item.customsAllocationSDG}
                                  onChange={(e) => {
                                    const val = Number(e.target.value);
                                    setInvItems(prev => prev.map((it, idx) => idx === index ? { ...it, customsAllocationSDG: val } : it));
                                  }}
                                  className="w-20 text-xs text-right p-1 border rounded font-mono"
                                />
                              </td>
                              <td className="p-2 text-center">
                                <button
                                  type="button"
                                  onClick={() => setInvItems(prev => prev.filter((_, idx) => idx !== index))}
                                  className="text-rose-500 hover:text-rose-700 p-1 hover:bg-rose-50 rounded"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Notes and Attachments split */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">{isRtl ? 'ملاحظات وتوجيهات الفاتورة:' : 'Invoice Notes / General terms:'}</label>
                  <textarea
                    rows={3}
                    value={invNotes}
                    onChange={(e) => setInvNotes(e.target.value)}
                    placeholder={isRtl ? 'أدخل ملاحظات التوريد أو تعليمات الدفع...' : 'Enter payment details, consignment terms or delivery notes...'}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-850 border border-slate-200 dark:border-zinc-750 rounded-lg text-slate-800 dark:text-zinc-150"
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase">{isRtl ? 'المرفقات والملفات الثبوتية (بيان التخليص، بوليصة الشحن...):' : 'Consignee Documents & Attachments:'}</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={invAttachmentInput}
                      onChange={(e) => setInvAttachmentInput(e.target.value)}
                      placeholder={isRtl ? 'مثال: BL-2026-9481.pdf' : 'e.g. Customs_Clearance_Doc.pdf'}
                      className="flex-1 text-xs p-2 bg-slate-50 dark:bg-zinc-850 border border-slate-200 dark:border-zinc-750 rounded-lg text-slate-800 dark:text-zinc-150 font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (invAttachmentInput.trim()) {
                          setInvAttachments(prev => [...prev, invAttachmentInput.trim()]);
                          setInvAttachmentInput('');
                        }
                      }}
                      className="bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold text-xs px-3 py-2 rounded-lg border border-indigo-150"
                    >
                      {isRtl ? 'إضافة مرفق' : 'Add file'}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {invAttachments.map((f, i) => (
                      <span key={i} className="bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-250 text-[10px] px-2.5 py-1 rounded-md flex items-center gap-1 border border-slate-200">
                        <span className="font-mono">{f}</span>
                        <button
                          type="button"
                          onClick={() => setInvAttachments(prev => prev.filter((_, idx) => idx !== i))}
                          className="text-rose-500 hover:text-rose-700 font-bold text-[9px]"
                        >
                          ✕
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Totals Summary Card with live valuation updates */}
              {invItems.length > 0 && (() => {
                const { subtotalSDG, totalDiscountSDG, totalTaxSDG, totalShippingSDG, totalCustomsSDG, grandTotalSDG } = calculateInvoiceTotals();
                return (
                  <div className="bg-slate-50 dark:bg-zinc-850/40 p-4 rounded-xl border grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div>
                      <span className="text-[9px] text-slate-400 block font-bold uppercase">{isRtl ? 'قيمة البضاعة المجرّدة' : 'Base Spare Parts Subtotal'}</span>
                      <strong className="text-sm font-mono">{subtotalSDG.toLocaleString()} SDG</strong>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-400 block font-bold uppercase">{isRtl ? 'الخصومات والضرائب (صافي)' : 'Net Discs & Taxes'}</span>
                      <strong className="text-sm text-indigo-650 font-mono">
                        -{totalDiscountSDG.toLocaleString()} + {totalTaxSDG.toLocaleString()} SDG
                      </strong>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-400 block font-bold uppercase">{isRtl ? 'أعباء جمركية وشحن إضافية' : 'Apportioned Landed Cost'}</span>
                      <strong className="text-sm text-yellow-600 font-mono">
                        +{(totalShippingSDG + totalCustomsSDG).toLocaleString()} SDG
                      </strong>
                    </div>
                    <div className="border-l pl-4 border-slate-200">
                      <span className="text-[10px] text-emerald-600 dark:text-emerald-400 block font-bold uppercase">{isRtl ? 'القيمة الإجمالية وتعديل المديونية:' : 'Grand Total (SDG Ledger Balance):'}</span>
                      <strong className="text-lg text-emerald-700 dark:text-emerald-400 font-black font-mono">
                        {grandTotalSDG.toLocaleString()} SDG
                      </strong>
                    </div>
                  </div>
                );
              })()}

              {/* Submit / Cancel Buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={() => setShowAddInvoice(false)}
                  className="bg-slate-100 hover:bg-slate-250 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 font-bold text-xs px-5 py-2.5 rounded-lg border"
                >
                  {isRtl ? 'إلغاء وإغلاق' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-6 py-2.5 rounded-lg shadow"
                >
                  {isRtl ? 'ترحيل الفاتورة وتثبيت القيود المخزنية' : 'Post Invoice & Ingest Stock'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* 🔍 DETAILED INVOICE DRILL-DOWN / DIALOG */}
      {selectedInvoice && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto no-print">
          <div className="bg-white dark:bg-zinc-900 text-slate-800 dark:text-zinc-200 rounded-2xl p-6 max-w-3xl w-full relative shadow-2xl space-y-6 border">
            
            <button
              onClick={() => {
                setSelectedInvoice(null);
                if (onClearFocusedDocumentId) onClearFocusedDocumentId();
              }}
              className="absolute top-4 right-4 bg-slate-100 dark:bg-zinc-800 hover:bg-rose-500 hover:text-white p-1.5 rounded-full transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Title / Status */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b pb-4 gap-2">
              <div>
                <h4 className="text-md font-black text-indigo-650 flex items-center gap-1.5 font-mono">
                  <FileText className="w-5 h-5 text-emerald-500" />
                  <span>{selectedInvoice.invoiceNumber}</span>
                </h4>
                <p className="text-[11px] text-slate-400 font-mono mt-0.5">ID: {selectedInvoice.id}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-[10px] font-black px-3 py-1 rounded-full uppercase
                  ${selectedInvoice.status === 'Paid' ? 'bg-emerald-100 text-emerald-800' : ''}
                  ${selectedInvoice.status === 'Unpaid' ? 'bg-rose-100 text-rose-800 animate-pulse' : ''}
                  ${selectedInvoice.status === 'Cancelled' ? 'bg-slate-100 text-slate-600 line-through' : ''}
                  ${selectedInvoice.status === 'Returned' ? 'bg-amber-100 text-amber-800' : ''}
                `}>
                  {isRtl ? (selectedInvoice.status === 'Paid' ? 'مسددة بالكامل' : selectedInvoice.status === 'Unpaid' ? 'ذمة غير مسددة' : selectedInvoice.status === 'Cancelled' ? 'ملغاة محاسبياً' : 'مرتجع توريد كلي') : selectedInvoice.status}
                </span>
                <span className="bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 text-[10px] font-bold px-3 py-1 rounded-full font-mono">
                  {selectedInvoice.warehouse}
                </span>
              </div>
            </div>

            {/* Info table */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 bg-slate-50 dark:bg-zinc-850 rounded-xl border border-slate-100">
              <div>
                <span className="text-[10px] text-slate-400 block font-bold uppercase">{isRtl ? 'المورد:' : 'Supplier:'}</span>
                <span className="text-xs font-black block mt-0.5">
                  {suppliers.find(s => s.id === selectedInvoice.supplierId)?.nameEn || selectedInvoice.supplierId}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block font-bold uppercase">{isRtl ? 'تاريخ التوريد:' : 'Inward Date:'}</span>
                <span className="text-xs font-semibold block mt-0.5 font-mono">{selectedInvoice.purchaseDate}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block font-bold uppercase">{isRtl ? 'تاريخ الاستحقاق:' : 'Due Date:'}</span>
                <span className="text-xs font-semibold block mt-0.5 font-mono">{selectedInvoice.dueDate}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block font-bold uppercase">{isRtl ? 'العملة المرجعية:' : 'FX Reference:'}</span>
                <span className="text-xs font-black block mt-0.5 font-mono">
                  {selectedInvoice.currency} @ {selectedInvoice.exchangeRate} SDG
                </span>
              </div>
            </div>

            {/* Itemized list of parts */}
            <div className="space-y-2">
              <h5 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'بنود قطع الغيار المستلمة وتوزيع قيمها:' : 'Inwarded Spare Parts & Cost Allocation Detail:'}</h5>
              <div className="border rounded-xl overflow-hidden max-h-[220px] overflow-y-auto">
                <table className="w-full text-left text-xs font-sans">
                  <thead className="bg-slate-50 dark:bg-zinc-800 text-slate-550 border-b">
                    <tr>
                      <th className="p-2">{isRtl ? 'رقم الجزء والوصف' : 'Part Code & Name'}</th>
                      <th className="p-2 text-center">{isRtl ? 'الكمية' : 'Qty'}</th>
                      <th className="p-2 text-right">{isRtl ? 'سعر الوحدة الأصلي' : 'Original Cost'}</th>
                      <th className="p-2 text-center">{isRtl ? 'الخصم / الضريبة' : 'Disc/Tax %'}</th>
                      <th className="p-2 text-right">{isRtl ? 'تكلفة جمرك وشحن' : 'Landed Accrual'}</th>
                      <th className="p-2 text-right">{isRtl ? 'الإجمالي الصافي (ج.س)' : 'Total (SDG)'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedInvoice.items.map((it, idx) => {
                      const p = products.find(prod => prod.id === it.productId);
                      const baseCostSDG = it.unitCostOriginal * selectedInvoice.exchangeRate;
                      const baseLineTotalSDG = baseCostSDG * it.quantity;
                      const discSDG = baseLineTotalSDG * (it.discountPercent / 100);
                      const taxSDG = (baseLineTotalSDG - discSDG) * (it.taxPercent / 100);
                      const lineLandedAccrualSDG = (it.shippingAllocationSDG || 0) + (it.customsAllocationSDG || 0);
                      const finalLineTotalSDG = baseLineTotalSDG - discSDG + taxSDG + lineLandedAccrualSDG;

                      return (
                        <tr key={idx} className="border-b hover:bg-slate-50/50">
                          <td className="p-2">
                            <span className="font-bold block">{p ? p.partNumber : it.productId}</span>
                            <span className="text-[10px] text-slate-400 block">{p ? (isRtl ? p.nameAr : p.nameEn) : ''}</span>
                          </td>
                          <td className="p-2 text-center font-mono font-bold">{it.quantity}</td>
                          <td className="p-2 text-right font-mono">{it.unitCostOriginal.toLocaleString()} {selectedInvoice.currency}</td>
                          <td className="p-2 text-center font-mono text-[10px] text-slate-550">-{it.discountPercent}% / +{it.taxPercent}%</td>
                          <td className="p-2 text-right font-mono text-[11px] text-amber-600">+{lineLandedAccrualSDG.toLocaleString()} SDG</td>
                          <td className="p-2 text-right font-mono font-bold text-slate-700">{finalLineTotalSDG.toLocaleString()} SDG</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Notes & Attachments viewer */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="bg-slate-50 dark:bg-zinc-850 p-3 rounded-lg">
                <span className="text-[9px] text-slate-400 block font-bold uppercase">{isRtl ? 'ملاحظات وبنود مخصصة:' : 'Invoice Consignment Notes:'}</span>
                <p className="mt-1 font-semibold text-slate-700 dark:text-zinc-300">{selectedInvoice.notes || (isRtl ? 'لا توجد ملاحظات.' : 'No notes entered.')}</p>
              </div>

              <div className="bg-slate-50 dark:bg-zinc-850 p-3 rounded-lg space-y-1.5">
                <span className="text-[9px] text-slate-400 block font-bold uppercase">{isRtl ? 'المستندات والمرفقات الرسمية:' : 'Consolidated Inward Documents:'}</span>
                {(!selectedInvoice.attachments || selectedInvoice.attachments.length === 0) ? (
                  <p className="text-slate-400 text-[10px]">{isRtl ? 'لا توجد مستندات مرفقة.' : 'No attachments listed.'}</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedInvoice.attachments.map((f, i) => (
                      <span
                        key={i}
                        onClick={() => alert(isRtl ? `فتح وتحميل المستند: ${f}` : `Downloading/Viewing reference document: ${f}`)}
                        className="bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950 dark:text-indigo-300 text-indigo-800 text-[10px] px-2.5 py-1 rounded border border-indigo-150 font-mono flex items-center gap-1 cursor-pointer"
                      >
                        📄 {f}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Large Total display */}
            <div className="flex justify-between items-center p-3.5 bg-emerald-50 dark:bg-zinc-850 rounded-xl border border-emerald-100">
              <span className="text-xs font-black text-emerald-800 dark:text-emerald-400 uppercase tracking-widest">{isRtl ? 'القيمة الإجمالية المصادق عليها' : 'Total Certified Amount (SDG Ledger):'}</span>
              <strong className="text-xl font-black font-mono text-emerald-700 dark:text-emerald-400">
                {selectedInvoice.totalAmountSDG.toLocaleString()} SDG
              </strong>
            </div>

            {/* Action buttons bar */}
            <div className="flex flex-wrap justify-between gap-3 pt-4 border-t">
              <div className="flex gap-2">
                <button
                  onClick={() => setPrintObject({ type: 'purchase_invoice', id: selectedInvoice.id })}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2 rounded-lg flex items-center gap-1.5 shadow"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{isRtl ? 'طباعة الفاتورة' : 'Print Voucher'}</span>
                </button>
                <button
                  onClick={() => {
                    alert(isRtl ? `تصدير الفاتورة ${selectedInvoice.invoiceNumber} كملف Microsoft Excel (.xlsx)...` : `Successfully exported invoice ${selectedInvoice.invoiceNumber} as Microsoft Excel worksheet.`);
                  }}
                  className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-xs px-3.5 py-2 rounded-lg border border-emerald-150 flex items-center gap-1"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Excel</span>
                </button>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setShowAddInvoice(true);
                    setInvSupplierId(selectedInvoice.supplierId);
                    setInvCurrency(selectedInvoice.currency);
                    setInvExchangeRate(selectedInvoice.exchangeRate);
                    setInvWarehouse(selectedInvoice.warehouse);
                    setInvNotes(`Duplicate of ${selectedInvoice.invoiceNumber}. ${selectedInvoice.notes || ''}`);
                    setInvItems(selectedInvoice.items.map(it => ({ ...it })));
                    setInvAttachments([...(selectedInvoice.attachments || [])]);
                    setSelectedInvoice(null);
                  }}
                  className="bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 font-bold text-xs px-4 py-2 rounded-lg border"
                >
                  {isRtl ? 'تكرار الفاتورة' : 'Duplicate'}
                </button>
                {selectedInvoice.status !== 'Cancelled' && selectedInvoice.status !== 'Returned' && (
                  <>
                    <button
                      onClick={() => {
                        if (confirm(isRtl ? 'هل أنت متأكد من إلغاء الفاتورة بالكامل وعكس قيود اليومية؟' : 'Are you sure you want to cancel this invoice and reverse general ledger posts?')) {
                          onUpdatePurchaseInvoice({ ...selectedInvoice, status: 'Cancelled' });
                          setSelectedInvoice(null);
                        }
                      }}
                      className="bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs px-4 py-2 rounded-lg border border-rose-250"
                    >
                      {isRtl ? 'إلغاء محاسبي' : 'Cancel Post'}
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(isRtl ? 'هل تود معالجة وإثبات إرجاع المواد الموردة في هذه الفاتورة؟' : 'Do you want to authorize inventory returns for items on this invoice?')) {
                          onUpdatePurchaseInvoice({ ...selectedInvoice, status: 'Returned' });
                          selectedInvoice.items.forEach(it => onUpdateProductStock(it.productId, -it.quantity));
                          onUpdateSupplierBalance(selectedInvoice.supplierId, -selectedInvoice.totalAmountSDG);
                          setSelectedInvoice(null);
                        }
                      }}
                      className="bg-amber-50 hover:bg-amber-100 text-amber-700 font-bold text-xs px-4 py-2 rounded-lg border border-amber-250"
                    >
                      {isRtl ? 'إرجاع المواد' : 'Return Stock'}
                    </button>
                  </>
                )}
              </div>
            </div>

          </div>
        </div>
      )}


    </div>
  );
}
