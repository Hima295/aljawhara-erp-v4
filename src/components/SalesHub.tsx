/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Product, 
  Customer, 
  Quotation, 
  SaleOrder, 
  SalesInvoice, 
  SalesPayment, 
  DeliveryRecord,
  StockMovement
} from '../types';
import DocLink from './DocLink';
import { 
  FileText, 
  Plus, 
  TrendingUp, 
  User, 
  Check, 
  ArrowRight, 
  CreditCard, 
  Truck, 
  Printer, 
  Trash2,
  DollarSign,
  AlertCircle,
  FileCheck2,
  Bookmark
} from 'lucide-react';

interface SalesHubProps {
  products: Product[];
  customers: Customer[];
  quotations: Quotation[];
  saleOrders: SaleOrder[];
  salesInvoices: SalesInvoice[];
  salesPayments: SalesPayment[];
  deliveryRecords: DeliveryRecord[];
  isRtl: boolean;
  onAddQuotation: (q: Quotation) => void;
  onAddSaleOrder: (so: SaleOrder) => void;
  onUpdateSaleOrder: (so: SaleOrder) => void;
  onAddSalesInvoice: (si: SalesInvoice) => void;
  onUpdateSalesInvoice: (si: SalesInvoice) => void;
  onAddSalesPayment: (sp: SalesPayment) => void;
  onAddDeliveryRecord: (dr: DeliveryRecord) => void;
  onUpdateDeliveryRecord: (dr: DeliveryRecord) => void;
  onAddStockMovement: (sm: StockMovement) => void;
  onUpdateProductStock: (productId: string, diff: number) => void;
  onUpdateCustomerBalance: (customerId: string, amountDiff: number, profitDiff: number, purchasesDiff: number, isNewOrder?: boolean) => void;
  activeSubTab?: string;
  onNavigateTo?: (tab: string, subTab?: string, documentId?: string) => void;
  focusedDocumentId?: string;
  onClearFocusedDocumentId?: () => void;
}

export default function SalesHub({
  products,
  customers,
  quotations,
  saleOrders,
  salesInvoices,
  salesPayments,
  deliveryRecords,
  isRtl,
  onAddQuotation,
  onAddSaleOrder,
  onUpdateSaleOrder,
  onAddSalesInvoice,
  onUpdateSalesInvoice,
  onAddSalesPayment,
  onAddDeliveryRecord,
  onUpdateDeliveryRecord,
  onAddStockMovement,
  onUpdateProductStock,
  onUpdateCustomerBalance,
  activeSubTab,
  onNavigateTo,
  focusedDocumentId,
  onClearFocusedDocumentId,
}: SalesHubProps) {
  const [activeTab, setActiveTab] = useState<'quotations' | 'orders' | 'invoices' | 'deliveries' | 'statements'>('quotations');

  useEffect(() => {
    if (focusedDocumentId && (focusedDocumentId.startsWith('inv-') || focusedDocumentId.startsWith('sales-inv-'))) {
      setActiveTab('invoices');
      const cleanId = focusedDocumentId.startsWith('sales-inv-') ? focusedDocumentId.replace('sales-inv-', 'inv-') : focusedDocumentId;
      const invoice = salesInvoices.find(i => i.id === cleanId || i.id === focusedDocumentId);
      if (invoice) {
        setSelectedInvoice(invoice);
      }
    } else if (activeSubTab) {
      const validTabs = ['quotations', 'orders', 'invoices', 'deliveries', 'statements'];
      if (validTabs.includes(activeSubTab)) {
        setActiveTab(activeSubTab as any);
      }
    }
  }, [activeSubTab, focusedDocumentId, salesInvoices]);
  const [showAddQuote, setShowAddQuote] = useState(false);
  const [showAddPayment, setShowAddPayment] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<SalesInvoice | null>(null);

  // New Direct Sales Invoice states
  const [showAddInvoice, setShowAddInvoice] = useState(false);
  const [invCustomerId, setInvCustomerId] = useState(customers[0]?.id || '');
  const [invPriceList, setInvPriceList] = useState<'Retail' | 'Wholesale'>('Retail');
  const [invWarehouse, setInvWarehouse] = useState<'Warehouse A' | 'Warehouse B' | 'Warehouse C'>('Warehouse A');
  const [invSalesperson, setInvSalesperson] = useState('Ahmed Ali (Manager)');
  const [invItems, setInvItems] = useState<{ productId: string; quantity: number; discountPercent: number; taxPercent: number }[]>([]);
  const [invPaymentMethod, setInvPaymentMethod] = useState<'Cash' | 'Bank Transfer' | 'POS' | 'Deferred Credit'>('Cash');
  const [invNotes, setInvNotes] = useState('');
  const [invBarcode, setInvBarcode] = useState('');

  // New Quotation form state
  const [customerId, setCustomerId] = useState(customers[0]?.id || '');
  const [quoteItems, setQuoteItems] = useState<{ productId: string; quantity: number }[]>([]);
  const [notes, setNotes] = useState('');
  const [validDays, setValidDays] = useState(15);

  // Print template selection
  const [printObject, setPrintObject] = useState<{ type: 'invoice' | 'quotation' | 'statement'; id: string } | null>(null);

  // Selected Customer for Customer Statement
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(customers[0]?.id || '');

  // Add Item to Quotation builder
  const handleAddItem = (prodId: string) => {
    const existing = quoteItems.find(item => item.productId === prodId);
    if (existing) {
      setQuoteItems(quoteItems.map(item => item.productId === prodId ? { ...item, quantity: item.quantity + 1 } : item));
    } else {
      setQuoteItems([...quoteItems, { productId: prodId, quantity: 1 }]);
    }
  };

  const handleRemoveItem = (prodId: string) => {
    setQuoteItems(quoteItems.filter(item => item.productId !== prodId));
  };

  const handleUpdateItemQty = (prodId: string, qty: number) => {
    if (qty <= 0) return;
    setQuoteItems(quoteItems.map(item => item.productId === prodId ? { ...item, quantity: qty } : item));
  };

  const handleReturnInvoice = (inv: SalesInvoice) => {
    if (confirm(isRtl ? `هل أنت متأكد من رغبتك في إرجاع الفاتورة ${inv.invoiceNumber} بالكامل وإرجاع البضاعة للمخزن؟` : `Are you sure you want to return Sales Invoice ${inv.invoiceNumber} entirely and replenish warehouse stock?`)) {
      // replenish stock for items
      inv.items.forEach(it => {
        onUpdateProductStock(it.productId, it.quantity);
      });
      // adjust customer balance back
      const isCredit = inv.status === 'Unpaid';
      if (isCredit) {
        onUpdateCustomerBalance(inv.customerId, -inv.totalAmountSDG, 0, -inv.totalAmountSDG);
      } else {
        onUpdateCustomerBalance(inv.customerId, 0, 0, -inv.totalAmountSDG);
      }
      
      // Mark invoice as returned in the parent state
      const updatedInvoice: SalesInvoice = {
        ...inv,
        status: 'Paid',
        notes: `[RETURNED/REFUNDED] ${inv.notes}`
      };
      onUpdateSalesInvoice(updatedInvoice);
      alert(isRtl ? 'تمت عملية الإرجاع وتحديث الكميات بنجاح.' : 'Return completed and warehouse stock replenished successfully.');
      setSelectedInvoice(null);
    }
  };

  const handleDuplicateInvoice = (inv: SalesInvoice) => {
    setInvCustomerId(inv.customerId);
    const isWholesale = inv.notes?.includes('Price List: Wholesale') || false;
    setInvPriceList(isWholesale ? 'Wholesale' : 'Retail');
    const isB = inv.notes?.includes('Warehouse: Warehouse B') || false;
    const isC = inv.notes?.includes('Warehouse: Warehouse C') || false;
    setInvWarehouse(isB ? 'Warehouse B' : isC ? 'Warehouse C' : 'Warehouse A');
    setInvItems(inv.items.map(it => ({
      productId: it.productId,
      quantity: it.quantity,
      discountPercent: 0,
      taxPercent: 15
    })));
    setShowAddInvoice(true);
    setSelectedInvoice(null);
  };

  const handleBarcodeScan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!invBarcode.trim()) return;
    // Match against partNumber, id, or barcode
    const found = products.find(p => p.partNumber === invBarcode.trim() || p.id === invBarcode.trim() || p.barcode === invBarcode.trim());
    if (found) {
      const existing = invItems.find(it => it.productId === found.id);
      if (existing) {
        setInvItems(invItems.map(it => it.productId === found.id ? { ...it, quantity: it.quantity + 1 } : it));
      } else {
        setInvItems([...invItems, { productId: found.id, quantity: 1, discountPercent: 0, taxPercent: 15 }]);
      }
      setInvBarcode('');
    } else {
      alert(isRtl ? `لم يتم العثور على أي قطعة غيار بهذا الرمز: ${invBarcode}` : `No spare part found with barcode/SKU: ${invBarcode}`);
    }
  };

  const calculateSalesInvoiceTotals = () => {
    let subtotal = 0;
    let totalDiscount = 0;
    let totalTax = 0;

    invItems.forEach(item => {
      const p = products.find(prod => prod.id === item.productId);
      if (!p) return;
      const unitPrice = invPriceList === 'Retail' ? p.sellingPriceRetailSDG : p.sellingPriceWholesaleSDG;
      const itemSubtotal = unitPrice * item.quantity;
      const disc = itemSubtotal * (item.discountPercent / 100);
      const tax = (itemSubtotal - disc) * (item.taxPercent / 100);

      subtotal += itemSubtotal;
      totalDiscount += disc;
      totalTax += tax;
    });

    const grandTotal = subtotal - totalDiscount + totalTax;

    return {
      subtotal,
      totalDiscount,
      totalTax,
      grandTotal
    };
  };

  const handleSubmitSalesInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (invItems.length === 0) {
      alert(isRtl ? 'الرجاء إضافة صنف واحد على الأقل لفاتورة المبيعات!' : 'Please add at least one item to the sales invoice!');
      return;
    }

    const { grandTotal } = calculateSalesInvoiceTotals();

    const newInvoice: SalesInvoice = {
      id: `inv-${Date.now()}`,
      invoiceNumber: `SINV-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      invoiceDate: new Date().toISOString().split('T')[0],
      dueDate: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0], // default 15 days credit
      customerId: invCustomerId,
      saleOrderId: 'direct',
      items: invItems.map(it => {
        const p = products.find(prod => prod.id === it.productId);
        const unitPrice = invPriceList === 'Retail' ? (p?.sellingPriceRetailSDG || 10) : (p?.sellingPriceWholesaleSDG || 8);
        return {
          productId: it.productId,
          quantity: Number(it.quantity),
          unitPriceSDG: unitPrice,
          discountPercent: Number(it.discountPercent),
          taxPercent: Number(it.taxPercent)
        };
      }),
      totalAmountSDG: grandTotal,
      status: invPaymentMethod === 'Deferred Credit' ? 'Unpaid' : 'Paid',
      notes: `${invNotes}. Payment Method: ${invPaymentMethod}. Price List: ${invPriceList}. Salesperson: ${invSalesperson}. Warehouse: ${invWarehouse}`
    };

    onAddSalesInvoice(newInvoice);
    setShowAddInvoice(false);
    
    // reset states
    setInvItems([]);
    setInvNotes('');
    setInvBarcode('');
  };

  const calculateTotal = (items: { productId: string; quantity: number }[]) => {
    return items.reduce((sum, item) => {
      const p = products.find(prod => prod.id === item.productId);
      if (!p) return sum;
      return sum + (p.sellingPriceRetailSDG * item.quantity);
    }, 0);
  };

  // Submit Quotation Creation
  const handleCreateQuotation = (e: React.FormEvent) => {
    e.preventDefault();
    if (quoteItems.length === 0) {
      alert(isRtl ? 'الرجاء إضافة صنف واحد على الأقل للمسودة!' : 'Please add at least one item to the draft!');
      return;
    }

    const total = calculateTotal(quoteItems);
    const newQuote: Quotation = {
      id: `quote-${Date.now()}`,
      quoteNumber: `QT-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      quoteDate: new Date().toISOString().split('T')[0],
      customerId,
      status: 'Draft',
      items: quoteItems.map(item => {
        const p = products.find(prod => prod.id === item.productId);
        return {
          productId: item.productId,
          quantity: item.quantity,
          sellingPriceSDG: p ? p.sellingPriceRetailSDG : 0
        };
      }),
      totalAmountSDG: total,
      validUntil: new Date(Date.now() + validDays * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      notes
    };

    onAddQuotation(newQuote);
    setShowAddQuote(false);
    setQuoteItems([]);
    setNotes('');
    alert(isRtl ? 'تم حفظ مسودة عِرض السعر بنجاح!' : 'Quotation draft saved successfully!');
  };

  // 1. Convert Quotation -> Sales Order
  const handleConvertToOrder = (quote: Quotation) => {
    const quoteOrderNumber = `SO-2026-${quote.quoteNumber.split('-')[2] || Math.floor(1000 + Math.random() * 9000)}`;
    
    // Check Stock
    let stockAlert = false;
    quote.items.forEach(item => {
      const p = products.find(prod => prod.id === item.productId);
      if (p && p.currentStock < item.quantity) {
        stockAlert = true;
      }
    });

    if (stockAlert) {
      if (!confirm(isRtl 
        ? 'تحذير: الكمية المطلوبة غير متوفرة في بعض الأصناف بالمستودع! هل تود الاستمرار وتسجيل الطلبية كطلب معلق؟' 
        : 'Warning: Some items lack sufficient warehouse stock! Convert as a pending backorder anyway?')) {
        return;
      }
    }

    const totalCost = quote.items.reduce((sum, item) => {
      const p = products.find(prod => prod.id === item.productId);
      const landed = p ? p.landedCostSDG : 0;
      return sum + (landed * item.quantity);
    }, 0);

    const profit = quote.totalAmountSDG - totalCost;

    const newSO: SaleOrder = {
      id: `so-${Date.now()}`,
      saleOrderNumber: quoteOrderNumber,
      saleDate: new Date().toISOString().split('T')[0],
      customerId: quote.customerId,
      quotationId: quote.id,
      status: 'Draft',
      items: quote.items.map(item => {
        const p = products.find(prod => prod.id === item.productId);
        return {
          productId: item.productId,
          quantity: item.quantity,
          sellingPriceSDG: item.sellingPriceSDG,
          purchaseCostSDG: p ? p.landedCostSDG : 0
        };
      }),
      totalAmountSDG: quote.totalAmountSDG,
      totalProfitSDG: profit,
      paymentMethod: 'Credit',
      currency: 'SDG'
    };

    onAddSaleOrder(newSO);
    // Mark quote as Ordered
    quote.status = 'Ordered';
    setActiveTab('orders');
    alert(isRtl ? 'تم تحويل عِرض السعر إلى طلب مبيعات بنجاح!' : 'Quotation successfully converted to Sales Order!');
  };

  // 2. Approve Sales Order -> Stock Deduction, Financial Ledger
  const handleApproveOrder = (so: SaleOrder) => {
    // Deduct stock and record movements
    so.items.forEach(item => {
      onUpdateProductStock(item.productId, -item.quantity);
      
      const p = products.find(prod => prod.id === item.productId);
      const moveName = p ? (isRtl ? p.nameAr : p.nameEn) : item.productId;

      onAddStockMovement({
        id: `move-${Date.now()}-${item.productId}`,
        productId: item.productId,
        type: 'Sale',
        quantity: -item.quantity,
        sourceWarehouse: 'Warehouse A', // default main
        date: new Date().toISOString().split('T')[0],
        user: 'ERP System',
        notes: isRtl 
          ? `صرف مبيعات بموجب طلب رقم ${so.saleOrderNumber}` 
          : `Sales shipment for order ${so.saleOrderNumber}`,
        referenceId: so.id
      });
    });

    // Update Sales Order status
    const updatedSO: SaleOrder = { ...so, status: 'Approved' };
    onUpdateSaleOrder(updatedSO);

    // Auto update customer's purchases metrics and balance (if credit)
    const isCredit = so.paymentMethod === 'Credit';
    const profit = so.totalProfitSDG;
    onUpdateCustomerBalance(so.customerId, isCredit ? so.totalAmountSDG : 0, profit, so.totalAmountSDG, true);

    alert(isRtl ? 'تم تعميد طلب المبيعات، خصم البضائع من المستودع، وتحديث حساب العميل!' : 'Sales Order approved! Stock deducted and accounts adjusted.');
  };

  // 3. Sales Order -> Create Invoice
  const handleCreateInvoice = (so: SaleOrder) => {
    const invNo = `INV-2026-${so.saleOrderNumber.split('-')[2] || Math.floor(1000 + Math.random() * 9000)}`;
    const newInv: SalesInvoice = {
      id: `inv-${Date.now()}`,
      invoiceNumber: invNo,
      invoiceDate: new Date().toISOString().split('T')[0],
      saleOrderId: so.id,
      customerId: so.customerId,
      status: so.paymentMethod === 'Credit' ? 'Unpaid' : 'Paid',
      items: so.items.map(item => ({
        productId: item.productId,
        quantity: item.quantity,
        sellingPriceSDG: item.sellingPriceSDG
      })),
      totalAmountSDG: so.totalAmountSDG,
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] // 30 days due
    };

    onAddSalesInvoice(newInv);
    
    // Auto-create Delivery record
    const delNo = `DL-2026-${so.saleOrderNumber.split('-')[2] || Math.floor(1000 + Math.random() * 9000)}`;
    const newDel: DeliveryRecord = {
      id: `del-${Date.now()}`,
      deliveryNumber: delNo,
      deliveryDate: new Date().toISOString().split('T')[0],
      saleOrderId: so.id,
      customerId: so.customerId,
      status: 'Pending',
      carrierName: isRtl ? 'شركة نقل بري وطني' : 'National Land Carrier',
      trackingNumber: `TRK-${Math.floor(100000 + Math.random() * 900000)}`,
      warehouse: 'Warehouse A',
      items: so.items.map(item => ({
        productId: item.productId,
        quantity: item.quantity
      }))
    };
    onAddDeliveryRecord(newDel);

    // Link SO as invoiced
    onUpdateSaleOrder({ ...so, status: 'Invoiced' });

    setActiveTab('invoices');
    alert(isRtl ? 'تم إصدار الفاتورة الضريبية وتوليد مستند تسليم للمستودعات!' : 'Tax Invoice issued and Delivery dispatch sheet generated!');
  };

  // 4. Record Payment against Invoice
  const handleOpenPaymentModal = (inv: SalesInvoice) => {
    setSelectedInvoice(inv);
    setShowAddPayment(true);
  };

  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice) return;

    const newPay: SalesPayment = {
      id: `pay-${Date.now()}`,
      paymentNumber: `RCV-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      paymentDate: new Date().toISOString().split('T')[0],
      invoiceId: selectedInvoice.id,
      customerId: selectedInvoice.customerId,
      amountPaidSDG: selectedInvoice.totalAmountSDG, // pay in full for simplicity
      paymentMethod: 'Cash',
    };

    onAddSalesPayment(newPay);

    // Update Invoice to Paid
    onUpdateSalesInvoice({ ...selectedInvoice, status: 'Paid' });

    // Deduct from customer's outstanding balance
    onUpdateCustomerBalance(selectedInvoice.customerId, -selectedInvoice.totalAmountSDG, 0, 0, false);

    setShowAddPayment(false);
    setSelectedInvoice(null);
    alert(isRtl ? 'تم استلام الدفعة النقدية وتصفية مديونية الفاتورة بنجاح!' : 'Payment received! Customer outstanding balance cleared.');
  };

  // 5. Update Delivery Status to Delivered
  const handleDeliverDispatch = (del: DeliveryRecord) => {
    const updatedDel: DeliveryRecord = { ...del, status: 'Delivered' };
    onUpdateDeliveryRecord(updatedDel);
    alert(isRtl ? 'تم تسليم الشحنة ليد العميل وتوثيق الاستلام!' : 'Dispatch marked as Delivered to customer!');
  };

  // Customer Statement Data aggregator
  const getCustomerTransactions = (custId: string) => {
    const custQuots = quotations.filter(q => q.customerId === custId);
    const custOrders = saleOrders.filter(o => o.customerId === custId);
    const custInvoices = salesInvoices.filter(i => i.customerId === custId);
    const custPayments = salesPayments.filter(p => p.customerId === custId);

    const txs: { date: string; ref: string; type: string; amount: number; balanceImpact: number }[] = [];

    custInvoices.forEach(inv => {
      txs.push({
        date: inv.invoiceDate,
        ref: inv.invoiceNumber,
        type: isRtl ? 'فاتورة مبيعات آجل' : 'Sales Invoice (Debit)',
        amount: inv.totalAmountSDG,
        balanceImpact: inv.totalAmountSDG
      });
    });

    custPayments.forEach(pay => {
      txs.push({
        date: pay.paymentDate,
        ref: pay.paymentNumber,
        type: isRtl ? 'سند قبض / دفعة' : 'Payment Receipt (Credit)',
        amount: pay.amountPaidSDG,
        balanceImpact: -pay.amountPaidSDG
      });
    });

    // Sort by date
    return txs.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  };

  const selectedCust = customers.find(c => c.id === selectedCustomerId) || customers[0];
  const custTxHistory = selectedCust ? getCustomerTransactions(selectedCust.id) : [];

  return (
    <div className="space-y-6">
      
      {/* Sales Workflows Navigation */}
      <div className="flex border-b border-slate-200 dark:border-zinc-800 no-print">
        <button
          onClick={() => setActiveTab('quotations')}
          className={`px-4 py-3 text-xs font-bold transition-all flex items-center gap-1.5 border-b-2
            ${activeTab === 'quotations' 
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400' 
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200'}`}
        >
          <FileText className="w-4 h-4" />
          <span>{isRtl ? '1. عروض الأسعار' : '1. Quotations'}</span>
        </button>

        <button
          onClick={() => setActiveTab('orders')}
          className={`px-4 py-3 text-xs font-bold transition-all flex items-center gap-1.5 border-b-2
            ${activeTab === 'orders' 
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400' 
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200'}`}
        >
          <FileCheck2 className="w-4 h-4" />
          <span>{isRtl ? '2. طلبات المبيعات' : '2. Sales Orders'}</span>
        </button>

        <button
          onClick={() => setActiveTab('invoices')}
          className={`px-4 py-3 text-xs font-bold transition-all flex items-center gap-1.5 border-b-2
            ${activeTab === 'invoices' 
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400' 
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200'}`}
        >
          <CreditCard className="w-4 h-4" />
          <span>{isRtl ? '3. الفواتير والمدفوعات' : '3. Invoices & Cash'}</span>
        </button>

        <button
          onClick={() => setActiveTab('deliveries')}
          className={`px-4 py-3 text-xs font-bold transition-all flex items-center gap-1.5 border-b-2
            ${activeTab === 'deliveries' 
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400' 
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200'}`}
        >
          <Truck className="w-4 h-4" />
          <span>{isRtl ? '4. مستندات التسليم' : '4. Deliveries'}</span>
        </button>

        <button
          onClick={() => setActiveTab('statements')}
          className={`px-4 py-3 text-xs font-bold transition-all flex items-center gap-1.5 border-b-2
            ${activeTab === 'statements' 
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400' 
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200'}`}
        >
          <User className="w-4 h-4" />
          <span>{isRtl ? 'كشف حساب عميل ملخص' : 'Customer Statements'}</span>
        </button>
      </div>

      {/* TAB CONTENTS */}

      {/* 1. QUOTATIONS */}
      {activeTab === 'quotations' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center no-print">
            <h4 className="text-xs font-black text-slate-400 dark:text-zinc-500 uppercase tracking-widest">
              {isRtl ? 'إدارة عروض أسعار قطع غيار المستوردة' : 'Import Parts Quotations List'}
            </h4>
            <button
              onClick={() => { setShowAddQuote(true); setQuoteItems([]); }}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2 rounded-xl flex items-center gap-1 shadow"
            >
              <Plus className="w-4 h-4" />
              <span>{isRtl ? 'إنشاء عِرض سعر جديد' : 'New Quotation'}</span>
            </button>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-sm">
            <table className="w-full text-left font-sans text-xs">
              <thead className="bg-slate-50 dark:bg-zinc-800 text-slate-600 dark:text-zinc-350 border-b border-slate-200 dark:border-zinc-800 font-bold">
                <tr>
                  <th className="p-3">{isRtl ? 'رقم العِرض' : 'Quotation No'}</th>
                  <th className="p-3">{isRtl ? 'التاريخ' : 'Date'}</th>
                  <th className="p-3">{isRtl ? 'العميل' : 'Customer'}</th>
                  <th className="p-3 text-center">{isRtl ? 'عدد المواد' : 'Items Count'}</th>
                  <th className="p-3 text-right">{isRtl ? 'القيمة الإجمالية (SDG)' : 'Total value (SDG)'}</th>
                  <th className="p-3 text-center">{isRtl ? 'الحالة' : 'Status'}</th>
                  <th className="p-3 text-center print:hidden">{isRtl ? 'الإجراء المباشر' : 'Workflow Actions'}</th>
                </tr>
              </thead>
              <tbody>
                {quotations.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400">
                      {isRtl ? 'لا توجد عروض أسعار نشطة حالياً.' : 'No quotations logged yet.'}
                    </td>
                  </tr>
                ) : (
                  quotations.map(q => {
                    const cust = customers.find(c => c.id === q.customerId);
                    return (
                      <tr key={q.id} className="border-b border-slate-150 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-800/50">
                        <td className="p-3 font-bold text-indigo-600 font-mono">{q.quoteNumber}</td>
                        <td className="p-3 text-slate-550">{q.quoteDate}</td>
                        <td className="p-3 font-semibold text-slate-800 dark:text-zinc-250">
                          {cust ? (isRtl ? cust.nameAr : cust.nameEn) : q.customerId}
                        </td>
                        <td className="p-3 text-center font-mono">{q.items.length}</td>
                        <td className="p-3 text-right font-black text-slate-700 dark:text-zinc-150 font-mono">
                          {q.totalAmountSDG.toLocaleString()} SDG
                        </td>
                        <td className="p-3 text-center">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold
                            ${q.status === 'Draft' ? 'bg-slate-100 text-slate-600' : ''}
                            ${q.status === 'Sent' ? 'bg-indigo-100 text-indigo-800' : ''}
                            ${q.status === 'Ordered' ? 'bg-emerald-100 text-emerald-800' : ''}
                          `}>
                            {isRtl ? (q.status === 'Draft' ? 'مسودة' : q.status === 'Sent' ? 'مرسل' : 'تحول لطلب مبيعات') : q.status}
                          </span>
                        </td>
                        <td className="p-3 text-center print:hidden">
                          <div className="flex justify-center gap-2">
                            {q.status === 'Draft' && (
                              <button
                                onClick={() => handleConvertToOrder(q)}
                                className="bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-950 dark:text-indigo-300 px-2 py-1 rounded text-[10px] font-bold flex items-center gap-1"
                              >
                                <ArrowRight className="w-3 h-3" />
                                <span>{isRtl ? 'تعميد وتحويل لطلب' : 'Convert to Order'}</span>
                              </button>
                            )}
                            <button
                              onClick={() => setPrintObject({ type: 'quotation', id: q.id })}
                              className="text-slate-550 hover:text-slate-800 p-1"
                              title={isRtl ? 'طباعة عِرض السعر' : 'Print Quotation'}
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

      {/* 2. SALES ORDERS */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          <h4 className="text-xs font-black text-slate-400 dark:text-zinc-500 uppercase tracking-widest no-print">
            {isRtl ? 'إدارة طلبات المبيعات وحجز البضائع' : 'Sales Orders & Inventory Booking'}
          </h4>

          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-sm">
            <table className="w-full text-left font-sans text-xs">
              <thead className="bg-slate-50 dark:bg-zinc-800 text-slate-600 dark:text-zinc-350 border-b border-slate-200 dark:border-zinc-800 font-bold">
                <tr>
                  <th className="p-3">{isRtl ? 'رقم الطلب' : 'Sales Order No'}</th>
                  <th className="p-3">{isRtl ? 'التاريخ' : 'Date'}</th>
                  <th className="p-3">{isRtl ? 'العميل' : 'Customer'}</th>
                  <th className="p-3 text-right">{isRtl ? 'القيمة' : 'Total Amount'}</th>
                  <th className="p-3 text-right">{isRtl ? 'الأرباح المحتسبة' : 'Projected Profit'}</th>
                  <th className="p-3 text-center">{isRtl ? 'الحالة والخطوة' : 'Status'}</th>
                  <th className="p-3 text-center print:hidden">{isRtl ? 'التعميد والفوترة' : 'Action'}</th>
                </tr>
              </thead>
              <tbody>
                {saleOrders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400">
                      {isRtl ? 'لا توجد طلبات مبيعات معلقة.' : 'No Sales Orders found.'}
                    </td>
                  </tr>
                ) : (
                  saleOrders.map(so => {
                    const cust = customers.find(c => c.id === so.customerId);
                    return (
                      <tr key={so.id} className="border-b border-slate-150 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-800/50">
                        <td className="p-3 font-bold text-indigo-600 font-mono">{so.saleOrderNumber}</td>
                        <td className="p-3 text-slate-550 font-mono">{so.saleDate}</td>
                        <td className="p-3 font-bold text-slate-800 dark:text-zinc-200">
                          {cust ? (isRtl ? cust.nameAr : cust.nameEn) : so.customerId}
                        </td>
                        <td className="p-3 text-right font-black font-mono">{so.totalAmountSDG.toLocaleString()} SDG</td>
                        <td className="p-3 text-right text-emerald-600 font-bold font-mono">+{so.totalProfitSDG.toLocaleString()} SDG</td>
                        <td className="p-3 text-center">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold
                            ${so.status === 'Draft' ? 'bg-slate-100 text-slate-600' : ''}
                            ${so.status === 'Approved' ? 'bg-blue-100 text-blue-800 animate-pulse' : ''}
                            ${so.status === 'Invoiced' ? 'bg-emerald-100 text-emerald-800' : ''}
                          `}>
                            {isRtl 
                              ? (so.status === 'Draft' ? 'بانتظار التعميد' : so.status === 'Approved' ? 'معتمد ومحجوز' : 'تمت الفوترة والتسليم') 
                              : so.status}
                          </span>
                        </td>
                        <td className="p-3 text-center print:hidden">
                          <div className="flex justify-center gap-2">
                            {so.status === 'Draft' && (
                              <button
                                onClick={() => handleApproveOrder(so)}
                                className="bg-emerald-600 text-white hover:bg-emerald-700 px-2.5 py-1 rounded text-[10px] font-bold flex items-center gap-1"
                              >
                                <Check className="w-3 h-3" />
                                <span>{isRtl ? 'تعميد وخصم المخزن' : 'Approve & Book'}</span>
                              </button>
                            )}
                            {so.status === 'Approved' && (
                              <button
                                onClick={() => handleCreateInvoice(so)}
                                className="bg-indigo-600 text-white hover:bg-indigo-700 px-2.5 py-1 rounded text-[10px] font-bold flex items-center gap-1"
                              >
                                <FileText className="w-3 h-3" />
                                <span>{isRtl ? 'إصدار الفاتورة والمستند' : 'Issue Invoice'}</span>
                              </button>
                            )}
                            <span className="text-slate-400 text-[10px]">
                              {so.status === 'Invoiced' && (isRtl ? 'مكتمل' : 'Completed')}
                            </span>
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

      {/* 3. INVOICES & PAYMENTS */}
      {activeTab === 'invoices' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center no-print">
            <h4 className="text-xs font-black text-slate-400 dark:text-zinc-500 uppercase tracking-widest">
              {isRtl ? 'الفواتير الضريبية وتدفقات السيولة' : 'Tax Invoices & Cash Flows'}
            </h4>
            <button
              onClick={() => {
                setShowAddInvoice(true);
                setInvItems([]);
                setInvCustomerId(customers[0]?.id || '');
              }}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2 rounded-xl flex items-center gap-1.5 shadow"
            >
              <Plus className="w-4 h-4" />
              <span>{isRtl ? 'إنشاء فاتورة مبيعات مباشرة' : 'Direct Sales Invoice'}</span>
            </button>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-sm">
            <table className="w-full text-left font-sans text-xs">
              <thead className="bg-slate-50 dark:bg-zinc-800 text-slate-600 dark:text-zinc-350 border-b border-slate-200 dark:border-zinc-800 font-bold">
                <tr>
                  <th className="p-3">{isRtl ? 'رقم الفاتورة' : 'Invoice No'}</th>
                  <th className="p-3">{isRtl ? 'التاريخ' : 'Date'}</th>
                  <th className="p-3">{isRtl ? 'العميل' : 'Customer'}</th>
                  <th className="p-3 text-right">{isRtl ? 'مستحق الدفع' : 'Due Amount'}</th>
                  <th className="p-3">{isRtl ? 'تاريخ الاستحقاق' : 'Due Date'}</th>
                  <th className="p-3 text-center">{isRtl ? 'الحالة المالي' : 'Fin Status'}</th>
                  <th className="p-3 text-center print:hidden">{isRtl ? 'الدفع والطباعة' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody>
                {salesInvoices.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400">
                      {isRtl ? 'لا توجد فواتير مبيعات صادرة.' : 'No invoices issued.'}
                    </td>
                  </tr>
                ) : (
                  salesInvoices.map(inv => {
                    const cust = customers.find(c => c.id === inv.customerId);
                    return (
                      <tr key={inv.id} className="border-b border-slate-150 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-800/50">
                        <td className="p-3 font-bold text-indigo-600 font-mono">
                          <button
                            onClick={() => setSelectedInvoice(inv)}
                            className="text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300 font-mono font-bold hover:underline"
                          >
                            {inv.invoiceNumber}
                          </button>
                        </td>
                        <td className="p-3 text-slate-550 font-mono">{inv.invoiceDate}</td>
                        <td className="p-3 font-bold text-slate-800 dark:text-zinc-200">
                          {cust ? (isRtl ? cust.nameAr : cust.nameEn) : inv.customerId}
                        </td>
                        <td className="p-3 text-right font-black font-mono">{inv.totalAmountSDG.toLocaleString()} SDG</td>
                        <td className="p-3 text-slate-500 font-mono">{inv.dueDate}</td>
                        <td className="p-3 text-center">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold
                            ${inv.status === 'Paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800 animate-pulse'}
                          `}>
                            {isRtl ? (inv.status === 'Paid' ? 'مسددة بالكامل' : 'ذمم آجل مستحقة') : inv.status}
                          </span>
                        </td>
                        <td className="p-3 text-center print:hidden">
                          <div className="flex justify-center gap-2">
                            <button
                              onClick={() => setSelectedInvoice(inv)}
                              className="text-slate-550 hover:text-indigo-600 p-1 text-[11px] font-bold hover:underline"
                            >
                              {isRtl ? 'عرض التفاصيل' : 'View'}
                            </button>
                            {inv.status === 'Unpaid' && (
                              <button
                                onClick={() => handleOpenPaymentModal(inv)}
                                className="bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-950 dark:text-indigo-300 px-2 py-1 rounded text-[10px] font-bold flex items-center gap-1"
                              >
                                <DollarSign className="w-3 h-3" />
                                <span>{isRtl ? 'قبض' : 'Collect'}</span>
                              </button>
                            )}
                            <button
                              onClick={() => setPrintObject({ type: 'invoice', id: inv.id })}
                              className="text-slate-550 hover:text-slate-800 p-1"
                              title={isRtl ? 'طباعة الفاتورة' : 'Print Invoice'}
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

      {/* 4. DELIVERIES */}
      {activeTab === 'deliveries' && (
        <div className="space-y-4">
          <h4 className="text-xs font-black text-slate-400 dark:text-zinc-500 uppercase tracking-widest no-print">
            {isRtl ? 'تتبع الشحنات ومستندات صرف البضاعة' : 'Delivery Dispatch Sheets & Trackers'}
          </h4>

          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-sm">
            <table className="w-full text-left font-sans text-xs">
              <thead className="bg-slate-50 dark:bg-zinc-800 text-slate-600 dark:text-zinc-350 border-b border-slate-200 dark:border-zinc-800 font-bold">
                <tr>
                  <th className="p-3">{isRtl ? 'رقم مستند الصرف' : 'Dispatch No'}</th>
                  <th className="p-3">{isRtl ? 'التاريخ' : 'Date'}</th>
                  <th className="p-3">{isRtl ? 'العميل المستلم' : 'Recipient Customer'}</th>
                  <th className="p-3">{isRtl ? 'مستودع الصرف' : 'Source Warehouse'}</th>
                  <th className="p-3">{isRtl ? 'بيانات الناقل' : 'Logistics Carrier'}</th>
                  <th className="p-3 text-center">{isRtl ? 'حالة التوصيل' : 'Status'}</th>
                  <th className="p-3 text-center print:hidden">{isRtl ? 'الإجراء' : 'Action'}</th>
                </tr>
              </thead>
              <tbody>
                {deliveryRecords.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400">
                      {isRtl ? 'لا توجد مستندات توصيل صادرة.' : 'No delivery dispatches logged.'}
                    </td>
                  </tr>
                ) : (
                  deliveryRecords.map(del => {
                    const cust = customers.find(c => c.id === del.customerId);
                    return (
                      <tr key={del.id} className="border-b border-slate-150 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-800/50">
                        <td className="p-3 font-bold text-indigo-600 font-mono">{del.deliveryNumber}</td>
                        <td className="p-3 text-slate-550 font-mono">{del.deliveryDate}</td>
                        <td className="p-3 font-bold text-slate-800 dark:text-zinc-200">
                          {cust ? (isRtl ? cust.nameAr : cust.nameEn) : del.customerId}
                        </td>
                        <td className="p-3 font-semibold text-slate-600 dark:text-zinc-300">
                          {isRtl ? 'المستودع الرئيسي (أ)' : del.warehouse}
                        </td>
                        <td className="p-3 text-slate-500 font-mono">{del.carrierName} ({del.trackingNumber})</td>
                        <td className="p-3 text-center">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold
                            ${del.status === 'Delivered' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800 animate-pulse'}
                          `}>
                            {isRtl ? (del.status === 'Delivered' ? 'تم استلامها' : 'بانتظار خروج الشاحنة') : del.status}
                          </span>
                        </td>
                        <td className="p-3 text-center print:hidden">
                          {del.status === 'Pending' ? (
                            <button
                              onClick={() => handleDeliverDispatch(del)}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1 rounded text-[10px] font-bold flex items-center gap-1 mx-auto"
                            >
                              <Check className="w-3 h-3" />
                              <span>{isRtl ? 'تأكيد التسليم للعميل' : 'Mark Delivered'}</span>
                            </button>
                          ) : (
                            <span className="text-slate-400 text-[10px]">{isRtl ? 'مكتمل' : 'Received'}</span>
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

      {/* 5. CUSTOMER STATEMENTS */}
      {activeTab === 'statements' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center no-print">
            <div className="flex items-center gap-3">
              <label className="text-xs font-black text-slate-600 dark:text-zinc-400">{isRtl ? 'اختر العميل لمشاهدة وتصدير كشف الحساب:' : 'Select Customer to view / print Statement:'}</label>
              <select
                value={selectedCustomerId}
                onChange={(e) => setSelectedCustomerId(e.target.value)}
                className="text-xs p-2.5 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg font-bold text-slate-800 dark:text-zinc-150"
              >
                {customers.map(c => (
                  <option key={c.id} value={c.id}>{isRtl ? c.nameAr : c.nameEn}</option>
                ))}
              </select>
            </div>

            <button
              onClick={() => setPrintObject({ type: 'statement', id: selectedCustomerId })}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2 rounded-xl flex items-center gap-1.5 shadow"
            >
              <Printer className="w-4 h-4" />
              <span>{isRtl ? 'طباعة كشف الحساب المعتمد' : 'Print Statement'}</span>
            </button>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-5 space-y-6 shadow-sm">
            
            {/* Customer Details banner */}
            {selectedCust && (
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 p-4 bg-slate-50 dark:bg-zinc-800/40 border border-slate-200/50 dark:border-zinc-800 rounded-xl">
                <div>
                  <span className="text-[10px] text-slate-400 block font-bold uppercase">{isRtl ? 'اسم العميل' : 'Customer Name'}</span>
                  <strong className="text-sm text-slate-800 dark:text-zinc-200 block mt-1">{isRtl ? selectedCust.nameAr : selectedCust.nameEn}</strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-bold uppercase">{isRtl ? 'الرصيد القائم الحالي (SDG)' : 'Outstanding Balance'}</span>
                  <strong className="text-sm text-rose-600 dark:text-rose-400 block mt-1">{selectedCust.currentBalanceSDG.toLocaleString()} SDG</strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-bold uppercase">{isRtl ? 'السقف الائتماني المتاح' : 'Available Credit Limit'}</span>
                  <strong className="text-sm text-slate-700 dark:text-zinc-200 block mt-1">{(selectedCust.creditLimitSDG - selectedCust.currentBalanceSDG).toLocaleString()} SDG</strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-bold uppercase">{isRtl ? 'إجمالي المشتريات التراكمية' : 'Total Sales generated'}</span>
                  <strong className="text-sm text-indigo-600 dark:text-indigo-400 block mt-1">{selectedCust.totalPurchasesSDG.toLocaleString()} SDG</strong>
                </div>
              </div>
            )}

            {/* Statement Ledger List */}
            <div className="space-y-3">
              <h5 className="text-[11px] font-black text-slate-500 uppercase tracking-widest">{isRtl ? 'كشف حركة المعاملات التفصيلية' : 'Transactions Ledger details'}</h5>
              
              <div className="border border-slate-150 dark:border-zinc-800 rounded-xl overflow-hidden">
                <table className="w-full text-left font-sans text-xs">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-zinc-850 border-b border-slate-150 text-slate-550 dark:text-zinc-350">
                      <th className="p-3">{isRtl ? 'التاريخ' : 'Date'}</th>
                      <th className="p-3">{isRtl ? 'الرقم المرجعي' : 'Ref Code'}</th>
                      <th className="p-3">{isRtl ? 'نوع القيد' : 'Transaction Type'}</th>
                      <th className="p-3 text-right">{isRtl ? 'القيمة (مدين)' : 'Debit (Invoice)'}</th>
                      <th className="p-3 text-right">{isRtl ? 'القيمة (دائن)' : 'Credit (Receipt)'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {custTxHistory.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-6 text-center text-slate-400">
                          {isRtl ? 'لا توجد قيود مسجلة لهذا العميل.' : 'No posted transactions found.'}
                        </td>
                      </tr>
                    ) : (
                      custTxHistory.map((tx, idx) => (
                        <tr key={idx} className="border-b border-slate-150 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-800/20">
                          <td className="p-3 font-mono text-slate-500">{tx.date}</td>
                          <td className="p-3 font-mono font-bold text-indigo-650 dark:text-indigo-400">{tx.ref}</td>
                          <td className="p-3 text-slate-700 dark:text-zinc-300 font-semibold">{tx.type}</td>
                          <td className="p-3 text-right text-rose-600 font-bold font-mono">
                            {tx.balanceImpact > 0 ? `+${tx.amount.toLocaleString()} SDG` : '-'}
                          </td>
                          <td className="p-3 text-right text-emerald-600 font-bold font-mono">
                            {tx.balanceImpact < 0 ? `-${tx.amount.toLocaleString()} SDG` : '-'}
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

      {/* CREATE QUOTATION POPUP MODAL */}
      {showAddQuote && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-zinc-800 max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-5 border-b border-slate-100 dark:border-zinc-800 flex justify-between items-center">
              <h4 className="text-sm font-black text-slate-800 dark:text-zinc-100 flex items-center gap-2">
                <FileText className="w-5 h-5 text-indigo-600" />
                <span>{isRtl ? 'توليد مسودة عِرض سعر جديد' : 'Compose New Quotation'}</span>
              </h4>
              <button onClick={() => setShowAddQuote(false)} className="text-slate-400 hover:text-slate-600">
                <span>&times;</span>
              </button>
            </div>

            <form onSubmit={handleCreateQuotation} className="p-6 space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">{isRtl ? 'العميل المستهدف:' : 'Recipient Customer:'}</label>
                  <select
                    value={customerId}
                    onChange={(e) => setCustomerId(e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-750 rounded-lg"
                  >
                    {customers.map(c => (
                      <option key={c.id} value={c.id}>{isRtl ? c.nameAr : c.nameEn}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">{isRtl ? 'فترة الصلاحية (أيام):' : 'Quotation Validity Days:'}</label>
                  <input
                    type="number"
                    value={validDays}
                    onChange={(e) => setValidDays(parseInt(e.target.value) || 15)}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-750 rounded-lg"
                  />
                </div>
              </div>

              {/* Items List in Quotation */}
              <div className="space-y-3">
                <label className="block text-[11px] font-bold text-slate-500">{isRtl ? 'أصناف قطع الغيار المستهدفة:' : 'Selected Spare Parts:'}</label>
                
                {/* Search / Add select dropdown */}
                <div className="flex gap-2">
                  <select
                    id="quote-product-selector"
                    className="flex-1 text-xs p-2 bg-slate-50 dark:bg-zinc-950 border border-slate-200 rounded-lg text-slate-800 dark:text-zinc-200"
                    onChange={(e) => {
                      if (e.target.value) {
                        handleAddItem(e.target.value);
                        e.target.value = '';
                      }
                    }}
                  >
                    <option value="">{isRtl ? '-- اختر صنف لإضافته للعِرض --' : '-- Choose a part to add --'}</option>
                    {products.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.partNumber} - {isRtl ? p.nameAr : p.nameEn} (Stock: {p.currentStock}) - {p.sellingPriceRetailSDG.toLocaleString()} SDG
                      </option>
                    ))}
                  </select>
                </div>

                <div className="border border-slate-200 rounded-xl overflow-hidden max-h-[250px] overflow-y-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="p-2">{isRtl ? 'رقم القطعة والصنف' : 'Part Number & Name'}</th>
                        <th className="p-2 text-center">{isRtl ? 'الكمية' : 'Qty'}</th>
                        <th className="p-2 text-right">{isRtl ? 'سعر البيع المقترح' : 'Retail Price'}</th>
                        <th className="p-2 text-right">{isRtl ? 'الإجمالي الفرعي' : 'Subtotal'}</th>
                        <th className="p-2 text-center">{isRtl ? 'حذف' : 'Remove'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {quoteItems.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="p-4 text-center text-slate-400">
                            {isRtl ? 'لا توجد بنود مضافة حالياً.' : 'No items added yet.'}
                          </td>
                        </tr>
                      ) : (
                        quoteItems.map(item => {
                          const p = products.find(prod => prod.id === item.productId);
                          if (!p) return null;
                          const subtotal = p.sellingPriceRetailSDG * item.quantity;

                          return (
                            <tr key={item.productId} className="border-b">
                              <td className="p-2">
                                <span className="font-bold block">{p.partNumber}</span>
                                <span className="text-[10px] text-slate-400 block">{isRtl ? p.nameAr : p.nameEn}</span>
                              </td>
                              <td className="p-2 text-center">
                                <input
                                  type="number"
                                  value={item.quantity}
                                  onChange={(e) => handleUpdateItemQty(item.productId, parseInt(e.target.value) || 1)}
                                  className="w-12 text-center border rounded p-0.5"
                                  min={1}
                                />
                              </td>
                              <td className="p-2 text-right font-mono">{p.sellingPriceRetailSDG.toLocaleString()} SDG</td>
                              <td className="p-2 text-right font-mono font-bold">{subtotal.toLocaleString()} SDG</td>
                              <td className="p-2 text-center">
                                <button
                                  type="button"
                                  onClick={() => handleRemoveItem(item.productId)}
                                  className="text-rose-500 hover:text-rose-700"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Total */}
                <div className="text-right font-bold text-sm p-2 text-indigo-700">
                  {isRtl ? 'إجمالي قيمة عِرض السعر:' : 'Total Quotation Value:'} {calculateTotal(quoteItems).toLocaleString()} SDG
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">{isRtl ? 'شروط وملاحظات عِرض السعر:' : 'Terms & Remarks:'}</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg h-20"
                  placeholder={isRtl ? 'مثال: أسعار معتمدة ليوم غدٍ فقط وتخضع لسعر الصرف بالدرهم' : 'e.g. valid based on current spot exchange rate only.'}
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={() => setShowAddQuote(false)}
                  className="border border-slate-250 text-slate-700 font-bold text-xs px-4 py-2.5 rounded-xl"
                >
                  {isRtl ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-6 py-2.5 rounded-xl shadow"
                >
                  {isRtl ? 'حفظ وتصدير عِرض السعر' : 'Save Quotation Draft'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* RECORD PAYMENT BACKDROP MODAL */}
      {showAddPayment && selectedInvoice && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 max-w-md w-full p-6 space-y-6">
            <h4 className="text-sm font-black text-slate-800 dark:text-zinc-100 flex items-center gap-1.5">
              <DollarSign className="w-5 h-5 text-emerald-600" />
              <span>{isRtl ? 'تحصيل دفعة نقدية وسند قبض' : 'Collect Cash & Issue Receipt'}</span>
            </h4>

            <form onSubmit={handleRecordPayment} className="space-y-4">
              <div className="p-3 bg-slate-50 dark:bg-zinc-800/40 border rounded-lg text-xs space-y-1">
                <p className="text-slate-400">{isRtl ? 'الفاتورة المستهدفة:' : 'Target Invoice:'} <strong className="text-slate-800 dark:text-zinc-200 font-mono">{selectedInvoice.invoiceNumber}</strong></p>
                <p className="text-slate-400">{isRtl ? 'قيمة مديونية الفاتورة:' : 'Total Owed Amount:'} <strong className="text-rose-600 font-mono">{selectedInvoice.totalAmountSDG.toLocaleString()} SDG</strong></p>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">{isRtl ? 'المبلغ المحصل (سوداني):' : 'Amount Collected (SDG):'}</label>
                <input
                  type="number"
                  disabled
                  value={selectedInvoice.totalAmountSDG}
                  className="w-full text-xs p-2.5 bg-yellow-50 font-bold font-mono border border-amber-300 rounded-lg text-slate-800"
                />
                <span className="text-[9px] text-slate-400 block mt-1">{isRtl ? 'ملاحظة: السند يقوم بتسوية كامل مديونية الفاتورة المحددة.' : 'Note: Receipt will clear full outstanding dues.'}</span>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={() => { setShowAddPayment(false); setSelectedInvoice(null); }}
                  className="border border-slate-250 text-slate-700 text-xs px-4 py-2 rounded-lg"
                >
                  {isRtl ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-6 py-2 rounded-lg"
                >
                  {isRtl ? 'تأكيد التسوية النقدية' : 'Post Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 🖨️ PRINT DIALOG OVERLAY (PDF-Ready Templates) */}
      {printObject && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto no-print">
          <div className="bg-white text-black p-8 rounded-xl max-w-4xl w-full relative print:p-0 shadow-2xl space-y-6">
            
            <button
              onClick={() => setPrintObject(null)}
              className="absolute top-4 right-4 bg-rose-500 hover:bg-rose-600 text-white p-1.5 rounded-full shadow"
            >
              <X className="w-4 h-4" />
            </button>

            {/* PRINT BAR CONTROL PANEL */}
            <div className="flex justify-between items-center bg-slate-50 p-3 rounded-lg border">
              <span className="text-xs text-slate-500 font-bold">
                {isRtl ? 'مستند الطباعة جاهز للطباعة أو الحفظ كملف PDF:' : 'Document preview ready to print or save to PDF:'}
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
              
              {/* Header with Company Logo / Title */}
              <div className="flex justify-between items-start border-b pb-4">
                <div>
                  <h2 className="text-lg font-black">{isRtl ? 'شركة الفجر لقطع غيار تويوتا الأصلية' : 'AL-FAJR TOYOTA GENUINE PARTS'}</h2>
                  <p className="text-[10px] text-slate-550">
                    {isRtl ? 'السوق المحلي، الخرطوم، السودان' : 'Local Market, Khartoum, Sudan'}<br />
                    {isRtl ? 'رقم ضريبي: 30048192-001' : 'Tax Reg: 30048192-001'} | Phone: +249 912 345678
                  </p>
                </div>
                <div className="text-right text-[10px] text-slate-550">
                  <h3 className="text-sm font-bold text-indigo-700 uppercase">
                    {printObject.type === 'invoice' && (isRtl ? 'فاتورة مبيعات ضريبية' : 'TAX INVOICE')}
                    {printObject.type === 'quotation' && (isRtl ? 'مسودة عِرض سعر فني' : 'TECHNICAL QUOTATION')}
                    {printObject.type === 'statement' && (isRtl ? 'كشف حساب عميل معتمد' : 'CUSTOMER STATEMENT OF ACCOUNT')}
                  </h3>
                  <p className="font-mono mt-1">Date: {new Date().toISOString().split('T')[0]}</p>
                  <p className="font-mono">Ref Code: {printObject.id}</p>
                </div>
              </div>

              {/* 1. PRINT INVOICE */}
              {printObject.type === 'invoice' && (() => {
                const inv = salesInvoices.find(i => i.id === printObject.id);
                if (!inv) return null;
                const cust = customers.find(c => c.id === inv.customerId);

                return (
                  <div className="space-y-4 mt-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <strong className="text-[10px] text-slate-400 block uppercase">{isRtl ? 'فاتورة موجهة إلى:' : 'Billed To:'}</strong>
                        <p className="font-bold text-sm text-slate-800">{cust ? (isRtl ? cust.nameAr : cust.nameEn) : inv.customerId}</p>
                        <p className="text-[10px] text-slate-500">Phone: {cust ? cust.phone : '-'}</p>
                      </div>
                      <div className="text-right">
                        <strong className="text-[10px] text-slate-400 block uppercase">{isRtl ? 'تفاصيل الفاتورة:' : 'Invoice Summary:'}</strong>
                        <p className="font-mono">No: {inv.invoiceNumber}</p>
                        <p className="font-mono text-rose-600 font-bold">Status: {inv.status}</p>
                      </div>
                    </div>

                    <table className="w-full text-left mt-6 border-t">
                      <thead>
                        <tr className="bg-slate-50 font-bold border-b text-[10px] text-slate-500 uppercase">
                          <th className="p-2">{isRtl ? 'المادة ورقم القطعة' : 'Item Description & Part No'}</th>
                          <th className="p-2 text-center">{isRtl ? 'الكمية' : 'Qty'}</th>
                          <th className="p-2 text-right">{isRtl ? 'سعر الوحدة' : 'Unit Price'}</th>
                          <th className="p-2 text-right">{isRtl ? 'الإجمالي الفرعي' : 'Subtotal'}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {inv.items.map((item, idx) => {
                          const p = products.find(prod => prod.id === item.productId);
                          return (
                            <tr key={idx} className="border-b">
                              <td className="p-2">
                                <span className="font-bold">{p ? p.partNumber : item.productId}</span>
                                <span className="text-[10px] text-slate-400 block">{p ? (isRtl ? p.nameAr : p.nameEn) : ''}</span>
                              </td>
                              <td className="p-2 text-center font-mono">{item.quantity}</td>
                              <td className="p-2 text-right font-mono">{item.sellingPriceSDG.toLocaleString()} SDG</td>
                              <td className="p-2 text-right font-mono">{(item.sellingPriceSDG * item.quantity).toLocaleString()} SDG</td>
                            </tr>
                          );
                        })}
                        <tr className="bg-slate-50 font-black">
                          <td colSpan={3} className="p-2 text-right">{isRtl ? 'القيمة الإجمالية النهائية:' : 'Invoice Grand Total:'}</td>
                          <td className="p-2 text-right font-mono text-indigo-700 text-sm">{inv.totalAmountSDG.toLocaleString()} SDG</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                );
              })()}

              {/* 2. PRINT QUOTATION */}
              {printObject.type === 'quotation' && (() => {
                const q = quotations.find(qt => qt.id === printObject.id);
                if (!q) return null;
                const cust = customers.find(c => c.id === q.customerId);

                return (
                  <div className="space-y-4 mt-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <strong className="text-[10px] text-slate-400 block uppercase">{isRtl ? 'مقدم إلى:' : 'Prepared For:'}</strong>
                        <p className="font-bold text-sm text-slate-800">{cust ? (isRtl ? cust.nameAr : cust.nameEn) : q.customerId}</p>
                      </div>
                      <div className="text-right">
                        <strong className="text-[10px] text-slate-400 block uppercase">{isRtl ? 'تفاصيل عِرض السعر:' : 'Quotation Details:'}</strong>
                        <p className="font-mono">Ref: {q.quoteNumber}</p>
                        <p className="font-mono">Valid Until: {q.validUntil}</p>
                      </div>
                    </div>

                    <table className="w-full text-left mt-6 border-t">
                      <thead>
                        <tr className="bg-slate-50 font-bold border-b text-[10px] text-slate-500 uppercase">
                          <th className="p-2">{isRtl ? 'المادة ورقم القطعة' : 'Item Description & Part No'}</th>
                          <th className="p-2 text-center">{isRtl ? 'الكمية المطلوبة' : 'Qty'}</th>
                          <th className="p-2 text-right">{isRtl ? 'سعر الوحدة المقترح' : 'Unit Price'}</th>
                          <th className="p-2 text-right">{isRtl ? 'الإجمالي الفرعي' : 'Subtotal'}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {q.items.map((item, idx) => {
                          const p = products.find(prod => prod.id === item.productId);
                          return (
                            <tr key={idx} className="border-b">
                              <td className="p-2">
                                <span className="font-bold">{p ? p.partNumber : item.productId}</span>
                                <span className="text-[10px] text-slate-400 block">{p ? (isRtl ? p.nameAr : p.nameEn) : ''}</span>
                              </td>
                              <td className="p-2 text-center font-mono">{item.quantity}</td>
                              <td className="p-2 text-right font-mono">{item.sellingPriceSDG.toLocaleString()} SDG</td>
                              <td className="p-2 text-right font-mono">{(item.sellingPriceSDG * item.quantity).toLocaleString()} SDG</td>
                            </tr>
                          );
                        })}
                        <tr className="bg-slate-50 font-black">
                          <td colSpan={3} className="p-2 text-right">{isRtl ? 'القيمة الإجمالية للعِرض:' : 'Quotation Total:'}</td>
                          <td className="p-2 text-right font-mono text-indigo-700 text-sm">{q.totalAmountSDG.toLocaleString()} SDG</td>
                        </tr>
                      </tbody>
                    </table>

                    <div className="pt-6 text-[10px] text-slate-500 italic space-y-1 leading-normal">
                      <p>{isRtl ? '* ملاحظة: يخضع السعر للتغيير اللحظي تماشياً مع تحركات أسعار الصرف.' : '* Note: Prices are subject to immediate adjustments matching Spot FX trends.'}</p>
                      <p>{q.notes}</p>
                    </div>
                  </div>
                );
              })()}

              {/* 3. PRINT CUSTOMER STATEMENT */}
              {printObject.type === 'statement' && (() => {
                const cust = customers.find(c => c.id === printObject.id);
                if (!cust) return null;
                const txs = getCustomerTransactions(cust.id);

                return (
                  <div className="space-y-4 mt-4">
                    <div className="p-4 bg-slate-50 border rounded-xl grid grid-cols-3 gap-4">
                      <div>
                        <strong className="text-[9px] text-slate-400 block uppercase">{isRtl ? 'العميل' : 'Customer:'}</strong>
                        <p className="font-bold">{isRtl ? cust.nameAr : cust.nameEn}</p>
                      </div>
                      <div>
                        <strong className="text-[9px] text-slate-400 block uppercase">{isRtl ? 'الرصيد القائم المستحق' : 'Receivable Balance:'}</strong>
                        <p className="font-bold text-rose-600">{cust.currentBalanceSDG.toLocaleString()} SDG</p>
                      </div>
                      <div className="text-right">
                        <strong className="text-[9px] text-slate-400 block uppercase">{isRtl ? 'سقف الائتمان المسموح' : 'Credit limit:'}</strong>
                        <p className="font-bold text-slate-700">{cust.creditLimitSDG.toLocaleString()} SDG</p>
                      </div>
                    </div>

                    <h4 className="text-xs font-bold pt-4 text-indigo-800 border-b pb-2 uppercase">{isRtl ? 'سجل المعاملات والمدفوعات:' : 'Transactions & Receipt ledger:'}</h4>
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="bg-slate-100 font-bold text-slate-600">
                          <th className="p-2">{isRtl ? 'التاريخ' : 'Date'}</th>
                          <th className="p-2">{isRtl ? 'الرقم المرجعي' : 'Ref Code'}</th>
                          <th className="p-2">{isRtl ? 'البيان والقيد' : 'Description'}</th>
                          <th className="p-2 text-right">{isRtl ? 'القيمة (مدين)' : 'Debit'}</th>
                          <th className="p-2 text-right">{isRtl ? 'القيمة (دائن)' : 'Credit'}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {txs.map((tx, idx) => (
                          <tr key={idx} className="border-b">
                            <td className="p-2 font-mono">{tx.date}</td>
                            <td className="p-2 font-mono font-bold text-indigo-700">{tx.ref}</td>
                            <td className="p-2 font-semibold text-slate-700">{tx.type}</td>
                            <td className="p-2 text-right text-rose-600 font-mono font-bold">
                              {tx.balanceImpact > 0 ? `+${tx.amount.toLocaleString()} SDG` : '-'}
                            </td>
                            <td className="p-2 text-right text-emerald-600 font-mono font-bold">
                              {tx.balanceImpact < 0 ? `-${tx.amount.toLocaleString()} SDG` : '-'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
              })()}

              {/* Signatures Footer */}
              <div className="mt-12 pt-8 border-t grid grid-cols-2 gap-4 text-center text-[10px] text-slate-500">
                <div>
                  <p>{isRtl ? 'توقيع المحاسب / المبيعات' : 'Accountant / Sales Officer Signature'}</p>
                  <div className="h-10 border-b max-w-[150px] mx-auto mt-4"></div>
                </div>
                <div>
                  <p>{isRtl ? 'الختم الرسمي للشركة' : 'Official Corporate Stamp'}</p>
                  <div className="h-10 border-b max-w-[150px] mx-auto mt-4"></div>
                </div>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* DIRECT SALES INVOICE CREATION MODAL */}
      {showAddInvoice && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto no-print">
          <div className="bg-white dark:bg-zinc-950 rounded-2xl w-full max-w-4xl shadow-2xl border border-slate-100 dark:border-zinc-800 flex flex-col max-h-[90vh]">
            <div className="p-4 border-b border-slate-200 dark:border-zinc-800 flex justify-between items-center bg-slate-50 dark:bg-zinc-900/50 rounded-t-2xl">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-950 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-800 dark:text-zinc-150">
                    {isRtl ? 'إنشاء فاتورة مبيعات مباشرة' : 'Issue Direct Tax Sales Invoice'}
                  </h3>
                  <p className="text-[10px] text-slate-400">
                    {isRtl ? 'تنزيل فوري من المخزون وتحديث ذمم العميل والقيود المحاسبية التلقائية' : 'Instant warehouse stock deduction, customer ledger post & automatic double-entry booking'}
                  </p>
                </div>
              </div>
              <button onClick={() => setShowAddInvoice(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6 flex-1">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {/* Customer */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">{isRtl ? 'العميل المستهدف' : 'Target Customer'}</label>
                  <select
                    value={invCustomerId}
                    onChange={(e) => setInvCustomerId(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs font-semibold focus:ring-2 focus:ring-indigo-500 text-slate-800 dark:text-zinc-200"
                  >
                    {customers.map(c => (
                      <option key={c.id} value={c.id}>{isRtl ? c.nameAr : c.nameEn} ({isRtl ? 'الرصيد: ' : 'Balance: '} {c.currentBalanceSDG.toLocaleString()} SDG)</option>
                    ))}
                  </select>
                </div>

                {/* Price List */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">{isRtl ? 'قائمة الأسعار مبيعات' : 'Pricing Scheme'}</label>
                  <select
                    value={invPriceList}
                    onChange={(e) => setInvPriceList(e.target.value as 'Retail' | 'Wholesale')}
                    className="w-full bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs font-semibold focus:ring-2 focus:ring-indigo-500 text-slate-800 dark:text-zinc-200"
                  >
                    <option value="Retail">{isRtl ? 'مبيعات التجزئة (Retail Price)' : 'Retail Outlets Price'}</option>
                    <option value="Wholesale">{isRtl ? 'مبيعات الجملة (Wholesale Price)' : 'Wholesale Distribution Price'}</option>
                  </select>
                </div>

                {/* Warehouse */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">{isRtl ? 'مستودع الصرف الرئيسي' : 'Disbursement Warehouse'}</label>
                  <select
                    value={invWarehouse}
                    onChange={(e) => setInvWarehouse(e.target.value as any)}
                    className="w-full bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs font-semibold focus:ring-2 focus:ring-indigo-500 text-slate-800 dark:text-zinc-200"
                  >
                    <option value="Warehouse A">{isRtl ? 'المستودع الرئيسي (الخرطوم أ)' : 'Main Stockroom A'}</option>
                    <option value="Warehouse B">{isRtl ? 'مخزن بحري الفرعي (ب)' : 'Secondary Outlet B'}</option>
                    <option value="Warehouse C">{isRtl ? 'مستودع بورتسودان (ج)' : 'Port Sudan Terminal C'}</option>
                  </select>
                </div>

                {/* Salesperson */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">{isRtl ? 'مسؤول المبيعات' : 'Responsible Salesperson'}</label>
                  <select
                    value={invSalesperson}
                    onChange={(e) => setInvSalesperson(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs font-semibold focus:ring-2 focus:ring-indigo-500 text-slate-800 dark:text-zinc-200"
                  >
                    <option value="Ahmed Ali (Manager)">Ahmed Ali (Manager)</option>
                    <option value="Ibrahim Suleiman">Ibrahim Suleiman</option>
                    <option value="Fatima Al-Hassan">Fatima Al-Hassan</option>
                  </select>
                </div>
              </div>

              {/* Barcode Simulator Row */}
              <div className="bg-slate-50 dark:bg-zinc-900/40 p-4 rounded-xl border border-dashed border-slate-200 dark:border-zinc-800 space-y-3">
                <div className="flex items-center gap-2">
                  <Bookmark className="w-4 h-4 text-indigo-600" />
                  <span className="text-xs font-black text-slate-700 dark:text-zinc-300">
                    {isRtl ? 'محاكي جهاز مسح الباركود السريع' : 'High-Speed Barcode Gun Simulation'}
                  </span>
                </div>
                <form onSubmit={handleBarcodeScan} className="flex gap-2">
                  <input
                    type="text"
                    value={invBarcode}
                    onChange={(e) => setInvBarcode(e.target.value)}
                    placeholder={isRtl ? "امسح الباركود أو أدخل رقم الجزء هنا (مثال: Brake-Toyota-Hilux) ثم اضغط Enter..." : "Scan barcode, SKU or part number here (e.g. Brake-Toyota-Hilux) and press Enter..."}
                    className="flex-1 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs font-mono focus:ring-2 focus:ring-indigo-500 text-slate-800 dark:text-zinc-200"
                  />
                  <button
                    type="submit"
                    className="bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs px-5 rounded-xl transition-all"
                  >
                    {isRtl ? 'قراءة الباركود' : 'Simulate Scan'}
                  </button>
                </form>

                {/* Manual Dropdown as fallback */}
                <div className="flex gap-2 pt-2 border-t border-slate-150 dark:border-zinc-800/60">
                  <select
                    id="manual-invoice-prod-select"
                    className="flex-1 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-2 text-xs font-semibold text-slate-800 dark:text-zinc-200"
                  >
                    <option value="">{isRtl ? '-- أو اختر قطعة الغيار يدوياً من هنا لإضافتها للفاتورة --' : '-- Or select spare part manually to append --'}</option>
                    {products.map(p => (
                      <option key={p.id} value={p.id}>
                        [{p.partNumber}] - {isRtl ? p.nameAr : p.nameEn} ({isRtl ? 'المخزون المتوفر: ' : 'Stock: '} {p.currentStock}) - {invPriceList === 'Retail' ? p.sellingPriceRetailSDG.toLocaleString() : p.sellingPriceWholesaleSDG.toLocaleString()} SDG
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      const sel = document.getElementById('manual-invoice-prod-select') as HTMLSelectElement;
                      if (sel && sel.value) {
                        const pid = sel.value;
                        const existing = invItems.find(it => it.productId === pid);
                        if (existing) {
                          setInvItems(invItems.map(it => it.productId === pid ? { ...it, quantity: it.quantity + 1 } : it));
                        } else {
                          setInvItems([...invItems, { productId: pid, quantity: 1, discountPercent: 0, taxPercent: 15 }]);
                        }
                        sel.value = '';
                      }
                    }}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 rounded-xl transition-all"
                  >
                    {isRtl ? 'إضافة للفاتورة' : 'Add Item'}
                  </button>
                </div>
              </div>

              {/* Added items list */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider">{isRtl ? 'البنود والقطع المضافة للفاتورة' : 'Invoice Items & Lines'}</h4>
                {invItems.length === 0 ? (
                  <div className="p-8 text-center text-slate-400 border border-dashed rounded-xl">
                    {isRtl ? 'لا توجد بنود مضافة بعد. امسح باركود أو اختر قطع غيار أعلاه.' : 'No lines added yet. Scan barcodes or select parts above.'}
                  </div>
                ) : (
                  <div className="border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden">
                    <table className="w-full text-left text-xs font-sans">
                      <thead className="bg-slate-50 dark:bg-zinc-900 text-slate-600 dark:text-zinc-350 border-b border-slate-200 dark:border-zinc-800 font-bold">
                        <tr>
                          <th className="p-2.5">{isRtl ? 'رقم الجزء والوصف' : 'Part & Description'}</th>
                          <th className="p-2.5 text-center">{isRtl ? 'المتاح بالمخزن' : 'Avail Stock'}</th>
                          <th className="p-2.5 text-center w-20">{isRtl ? 'الكمية' : 'Qty'}</th>
                          <th className="p-2.5 text-right">{isRtl ? 'سعر الوحدة (SDG)' : 'Unit Price (SDG)'}</th>
                          <th className="p-2.5 text-center w-20">{isRtl ? 'الخصم %' : 'Disc %'}</th>
                          <th className="p-2.5 text-center w-20">{isRtl ? 'الضريبة %' : 'Tax %'}</th>
                          <th className="p-2.5 text-right">{isRtl ? 'الإجمالي الصافي' : 'Net Line Total'}</th>
                          <th className="p-2.5 text-center print:hidden"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {invItems.map((item, idx) => {
                          const p = products.find(prod => prod.id === item.productId);
                          if (!p) return null;
                          const unitPrice = invPriceList === 'Retail' ? p.sellingPriceRetailSDG : p.sellingPriceWholesaleSDG;
                          const lineTotal = (unitPrice * item.quantity * (1 - item.discountPercent / 100)) * (1 + item.taxPercent / 100);

                          return (
                            <tr key={idx} className="border-b border-slate-100 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-900/30">
                              <td className="p-2.5">
                                <span className="font-bold font-mono text-indigo-600 block">{p.partNumber}</span>
                                <span className="text-slate-550 dark:text-zinc-400 font-semibold">{isRtl ? p.nameAr : p.nameEn}</span>
                              </td>
                              <td className="p-2.5 text-center font-mono font-semibold text-slate-500">
                                {p.currentStock}
                              </td>
                              <td className="p-2.5 text-center">
                                <input
                                  type="number"
                                  min="1"
                                  value={item.quantity}
                                  onChange={(e) => {
                                    const val = Math.max(1, parseInt(e.target.value) || 1);
                                    setInvItems(invItems.map((it, i) => i === idx ? { ...it, quantity: val } : it));
                                  }}
                                  className="w-16 bg-white dark:bg-zinc-900 border text-center rounded p-1 font-mono font-bold"
                                />
                              </td>
                              <td className="p-2.5 text-right font-mono font-bold text-slate-700 dark:text-zinc-300">
                                {unitPrice.toLocaleString()} SDG
                              </td>
                              <td className="p-2.5 text-center">
                                <input
                                  type="number"
                                  min="0"
                                  max="100"
                                  value={item.discountPercent}
                                  onChange={(e) => {
                                    const val = Math.min(100, Math.max(0, parseFloat(e.target.value) || 0));
                                    setInvItems(invItems.map((it, i) => i === idx ? { ...it, discountPercent: val } : it));
                                  }}
                                  className="w-14 bg-white dark:bg-zinc-900 border text-center rounded p-1 font-mono text-xs"
                                />
                              </td>
                              <td className="p-2.5 text-center">
                                <input
                                  type="number"
                                  min="0"
                                  max="100"
                                  value={item.taxPercent}
                                  onChange={(e) => {
                                    const val = Math.min(100, Math.max(0, parseFloat(e.target.value) || 0));
                                    setInvItems(invItems.map((it, i) => i === idx ? { ...it, taxPercent: val } : it));
                                  }}
                                  className="w-14 bg-white dark:bg-zinc-900 border text-center rounded p-1 font-mono text-xs"
                                />
                              </td>
                              <td className="p-2.5 text-right font-mono font-bold text-indigo-600">
                                {lineTotal.toLocaleString(undefined, { maximumFractionDigits: 0 })} SDG
                              </td>
                              <td className="p-2.5 text-center print:hidden">
                                <button
                                  type="button"
                                  onClick={() => setInvItems(invItems.filter((_, i) => i !== idx))}
                                  className="text-rose-600 hover:text-rose-800 p-1"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Payment details and totals calculations */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-100 dark:border-zinc-800">
                <div className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">{isRtl ? 'طريقة سداد الفاتورة وعقد التمويل' : 'Payment Method & Terms'}</label>
                    <select
                      value={invPaymentMethod}
                      onChange={(e) => setInvPaymentMethod(e.target.value as any)}
                      className="w-full bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs font-semibold focus:ring-2 focus:ring-indigo-500 text-slate-800 dark:text-zinc-200"
                    >
                      <option value="Cash">{isRtl ? 'سداد نقدي فوري - خزينة المبيعات' : 'Cash Immediate Settlement'}</option>
                      <option value="Bank Transfer">{isRtl ? 'تحويل بنكي مباشر (تطبيق بنكك)' : 'Direct Bank Transfer (BOK)'}</option>
                      <option value="POS">{isRtl ? 'نقطة بيع بطاقة دفع (POS)' : 'POS Terminal Card Payment'}</option>
                      <option value="Deferred Credit">{isRtl ? 'شراء آجِل ذمم مبيعات (Credit Account)' : 'Deferred Credit Account (Receivables)'}</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">{isRtl ? 'ملاحظات وتفاصيل الفاتورة' : 'Invoice Terms / Internal Notes'}</label>
                    <textarea
                      value={invNotes}
                      onChange={(e) => setInvNotes(e.target.value)}
                      rows={3}
                      placeholder={isRtl ? "شروط التسليم الضريبية، تفاصيل لوحة السيارة، أو مرجع الشراء الفيدرالي..." : "Enter warranty details, vehicle chassis/plate reference or additional terms..."}
                      className="w-full bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs focus:ring-2 focus:ring-indigo-500 text-slate-800 dark:text-zinc-200"
                    />
                  </div>
                </div>

                <div className="bg-indigo-50/50 dark:bg-indigo-950/20 p-5 rounded-2xl border border-indigo-100/50 dark:border-indigo-950/60 space-y-3">
                  <h4 className="text-xs font-black text-indigo-950 dark:text-indigo-350 uppercase tracking-widest">{isRtl ? 'ملخص الاحتسابات والضرائب الفيدرالية' : 'Calculation & Fee Recapitulation'}</h4>
                  {(() => {
                    const { subtotal, totalDiscount, totalTax, grandTotal } = calculateSalesInvoiceTotals();
                    return (
                      <div className="space-y-2 text-xs">
                        <div className="flex justify-between text-slate-550 dark:text-zinc-400">
                          <span>{isRtl ? 'المجموع الأساسي الإجمالي:' : 'Gross Subtotal:'}</span>
                          <span className="font-mono font-bold">{subtotal.toLocaleString()} SDG</span>
                        </div>
                        <div className="flex justify-between text-rose-600 font-semibold">
                          <span>{isRtl ? 'إجمالي الخصومات الممنوحة:' : 'Total Discount Value:'}</span>
                          <span className="font-mono font-bold">-{totalDiscount.toLocaleString()} SDG</span>
                        </div>
                        <div className="flex justify-between text-slate-550 dark:text-zinc-400">
                          <span>{isRtl ? 'ضريبة القيمة المضافة المحسوبة (15%):' : 'Calculated VAT Total:'}</span>
                          <span className="font-mono font-bold">+{totalTax.toLocaleString()} SDG</span>
                        </div>
                        <div className="h-px bg-slate-200 dark:bg-zinc-800 my-2"></div>
                        <div className="flex justify-between items-center text-base font-black text-indigo-600 dark:text-indigo-400">
                          <span>{isRtl ? 'الصافي مستحق التحصيل:' : 'Net Invoice Payable:'}</span>
                          <span className="font-mono">{grandTotal.toLocaleString()} SDG</span>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/50 flex justify-end gap-2 rounded-b-2xl no-print">
              <button
                type="button"
                onClick={() => setShowAddInvoice(false)}
                className="bg-white hover:bg-slate-100 border text-slate-700 font-bold text-xs px-5 py-2.5 rounded-xl transition-all"
              >
                {isRtl ? 'إلغاء الأمر' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleSubmitSalesInvoice}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-6 py-2.5 rounded-xl shadow-lg transition-all"
              >
                {isRtl ? 'ترحيل وإصدار الفاتورة فوراً' : 'Post & Generate Sales Invoice'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DETAILED INTERACTIVE SALES INVOICE DRILL-DOWN MODAL */}
      {selectedInvoice && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto no-print">
          <div className="bg-white dark:bg-zinc-950 rounded-2xl w-full max-w-3xl shadow-2xl border border-slate-200 dark:border-zinc-800 flex flex-col max-h-[90vh]">
            <div className="p-4 border-b border-slate-200 dark:border-zinc-800 flex justify-between items-center bg-slate-50 dark:bg-zinc-900/60 rounded-t-2xl">
              <div className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-indigo-600" />
                <div>
                  <h3 className="text-sm font-black text-slate-800 dark:text-zinc-150 font-mono">
                    {selectedInvoice.invoiceNumber}
                  </h3>
                  <p className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">
                    {isRtl ? 'تفاصيل الفاتورة الضريبية والمستند المصدّر' : 'Tax Invoice & Posted Voucher Record'}
                  </p>
                </div>
              </div>
              <button onClick={() => setSelectedInvoice(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6 flex-1 text-slate-800 dark:text-zinc-200">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-slate-50 dark:bg-zinc-900/40 rounded-xl border">
                <div>
                  <span className="block text-[9px] text-slate-400 font-black uppercase tracking-wider">{isRtl ? 'اسم العميل' : 'Customer:'}</span>
                  <p className="text-xs font-bold">
                    {(() => {
                      const c = customers.find(cust => cust.id === selectedInvoice.customerId);
                      return c ? (isRtl ? c.nameAr : c.nameEn) : selectedInvoice.customerId;
                    })()}
                  </p>
                </div>
                <div>
                  <span className="block text-[9px] text-slate-400 font-black uppercase tracking-wider">{isRtl ? 'تاريخ التحرير' : 'Issue Date:'}</span>
                  <p className="text-xs font-mono font-bold">{selectedInvoice.invoiceDate}</p>
                </div>
                <div>
                  <span className="block text-[9px] text-slate-400 font-black uppercase tracking-wider">{isRtl ? 'تاريخ الاستحقاق' : 'Due Date:'}</span>
                  <p className="text-xs font-mono font-bold">{selectedInvoice.dueDate}</p>
                </div>
                <div>
                  <span className="block text-[9px] text-slate-400 font-black uppercase tracking-wider">{isRtl ? 'حالة السداد والسيولة' : 'Payment Status:'}</span>
                  <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase font-mono
                    ${selectedInvoice.status === 'Paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}
                  `}>
                    {isRtl ? (selectedInvoice.status === 'Paid' ? 'مسددة' : 'آجلة مستحقة الدفع') : selectedInvoice.status}
                  </span>
                </div>
              </div>

              {/* Items grid */}
              <div className="space-y-2">
                <h4 className="text-xs font-black text-slate-500 uppercase tracking-widest">{isRtl ? 'بنود قطع الغيار المبيعة' : 'Sold Spare Parts & Services'}</h4>
                <div className="border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs font-sans">
                    <thead className="bg-slate-50 dark:bg-zinc-900 text-slate-600 dark:text-zinc-350 border-b font-bold">
                      <tr>
                        <th className="p-2.5">{isRtl ? 'رقم الجزء والاسم' : 'Part Code & Name'}</th>
                        <th className="p-2.5 text-center">{isRtl ? 'الكمية' : 'Qty'}</th>
                        <th className="p-2.5 text-right">{isRtl ? 'سعر الوحدة' : 'Unit Price'}</th>
                        <th className="p-2.5 text-center">{isRtl ? 'الخصم' : 'Disc'}</th>
                        <th className="p-2.5 text-center">{isRtl ? 'الضريبة' : 'VAT'}</th>
                        <th className="p-2.5 text-right">{isRtl ? 'الصافي' : 'Line Net'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedInvoice.items.map((item, idx) => {
                        const p = products.find(prod => prod.id === item.productId);
                        const grossLine = item.unitPriceSDG * item.quantity;
                        const discVal = grossLine * (item.discountPercent / 100);
                        const netLine = (grossLine - discVal) * (1 + item.taxPercent / 100);

                        return (
                          <tr key={idx} className="border-b border-slate-100 dark:border-zinc-800/60 hover:bg-slate-50">
                            <td className="p-2.5">
                              <span className="font-mono font-bold text-indigo-600 block">{p?.partNumber || item.productId}</span>
                              <span className="font-semibold text-slate-700 dark:text-zinc-300">{p ? (isRtl ? p.nameAr : p.nameEn) : ''}</span>
                            </td>
                            <td className="p-2.5 text-center font-mono font-bold">{item.quantity}</td>
                            <td className="p-2.5 text-right font-mono">{item.unitPriceSDG.toLocaleString()} SDG</td>
                            <td className="p-2.5 text-center font-mono text-rose-600">-{item.discountPercent}%</td>
                            <td className="p-2.5 text-center font-mono text-slate-500">+{item.taxPercent}%</td>
                            <td className="p-2.5 text-right font-mono font-black text-indigo-600">
                              {netLine.toLocaleString(undefined, { maximumFractionDigits: 0 })} SDG
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Total Summary */}
              <div className="flex justify-end pt-2">
                <div className="w-full md:w-1/2 p-4 bg-slate-50 dark:bg-zinc-900/40 rounded-xl border border-slate-200 dark:border-zinc-800 space-y-2 text-xs">
                  <div className="flex justify-between font-bold text-indigo-600 text-sm">
                    <span>{isRtl ? 'الصافي الإجمالي المفوتر:' : 'Total Amount SDG:'}</span>
                    <span className="font-mono">{selectedInvoice.totalAmountSDG.toLocaleString()} SDG</span>
                  </div>
                </div>
              </div>

              {/* Notes */}
              {selectedInvoice.notes && (
                <div className="p-4 bg-yellow-50/50 dark:bg-zinc-900 border border-yellow-100/50 rounded-xl">
                  <strong className="text-[10px] uppercase text-amber-800 dark:text-amber-400 block tracking-wider mb-1">{isRtl ? 'ملاحظات المعاملة وشروط السداد' : 'Transaction Notes & Terms:'}</strong>
                  <p className="text-xs text-slate-700 dark:text-zinc-300 font-medium leading-relaxed">{selectedInvoice.notes}</p>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/60 flex flex-wrap justify-between items-center gap-2 rounded-b-2xl no-print">
              {/* Destructive / Adjusting triggers */}
              <div className="flex gap-2">
                <button
                  onClick={() => handleReturnInvoice(selectedInvoice)}
                  className="bg-orange-50 hover:bg-orange-100 text-orange-800 border border-orange-200 font-bold text-xs px-4 py-2 rounded-xl transition-all flex items-center gap-1"
                >
                  {isRtl ? 'إرجاع الفاتورة (Return)' : 'Initiate Return / Refund'}
                </button>
              </div>

              {/* Printing and copying workflow triggers */}
              <div className="flex gap-2">
                <button
                  onClick={() => handleDuplicateInvoice(selectedInvoice)}
                  className="bg-white hover:bg-slate-100 border text-slate-700 font-bold text-xs px-4 py-2 rounded-xl transition-all"
                >
                  {isRtl ? 'نسخ الفاتورة (Duplicate)' : 'Duplicate Invoice'}
                </button>
                <button
                  onClick={() => {
                    setSelectedInvoice(null);
                    setPrintObject({ type: 'invoice', id: selectedInvoice.id });
                  }}
                  className="bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs px-4 py-2 rounded-xl transition-all flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{isRtl ? 'معاينة الطباعة / PDF' : 'Print Tax Invoice'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

interface XProps {
  className?: string;
}
function X({ className }: XProps) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
    </svg>
  );
}
