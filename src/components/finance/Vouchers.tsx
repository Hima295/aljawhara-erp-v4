import React, { useState } from 'react';
import { ReceiptVoucher, PaymentVoucher, Customer, Supplier, CashBankAccount, Account } from '../../types';
import { Plus, Printer, Landmark, Sparkles, Check, FileText, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import { generateId, getTodayDate } from '../../lib/accountingEngine';

interface VouchersProps {
  receiptVouchers: ReceiptVoucher[];
  paymentVouchers: PaymentVoucher[];
  customers: Customer[];
  suppliers: Supplier[];
  cashBankAccounts: CashBankAccount[];
  isRtl: boolean;
  onAddReceiptVoucher: (rv: ReceiptVoucher) => void;
  onAddPaymentVoucher: (pv: PaymentVoucher) => void;
}

export default function Vouchers({
  receiptVouchers,
  paymentVouchers,
  customers,
  suppliers,
  cashBankAccounts,
  isRtl,
  onAddReceiptVoucher,
  onAddPaymentVoucher
}: VouchersProps) {
  const [activeMode, setActiveMode] = useState<'receipt' | 'payment'>('receipt');

  // Creator state
  const [isCreatorOpen, setIsCreatorOpen] = useState(false);

  // Form states
  const [date, setDate] = useState(getTodayDate());
  const [partnerId, setPartnerId] = useState('');
  const [cashBankId, setCashBankId] = useState('');
  const [amountOrig, setAmountOrig] = useState(0);
  const [refDoc, setRefDoc] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'Bank Transfer' | 'Cheque'>('Cash');
  const [notes, setNotes] = useState('');

  const handleCreateVoucher = (e: React.FormEvent) => {
    e.preventDefault();
    const cbAcc = cashBankAccounts.find(c => c.id === cashBankId);
    if (!cbAcc || amountOrig <= 0) return;

    const rate = cbAcc.currency === 'SDG' ? 1 : 5500;
    const amountSDG = amountOrig * rate;

    if (activeMode === 'receipt') {
      const targetCustomer = customers.find(c => c.id === partnerId);
      const newRV: ReceiptVoucher = {
        id: generateId('rv'),
        voucherNumber: `RV-${Date.now().toString().slice(-4)}`,
        date,
        customerId: partnerId,
        receivedFrom: targetCustomer ? (isRtl ? targetCustomer.nameAr : targetCustomer.nameEn) : 'Walk-in Client',
        cashBankAccount: cashBankId,
        amountOriginal: amountOrig,
        currency: cbAcc.currency,
        exchangeRate: rate,
        amountSDG,
        paymentMethod: paymentMethod === 'Cheque' ? 'Cheque' : paymentMethod === 'Bank Transfer' ? 'Bank Transfer' : 'Cash',
        referenceNumber: refDoc,
        notes,
        status: 'Posted',
        type: 'Customer Receipt',
        user: 'إبراهيم سليمان (المدير المالي)'
      };
      onAddReceiptVoucher(newRV);
    } else {
      const targetSupplier = suppliers.find(s => s.id === partnerId);
      const newPV: PaymentVoucher = {
        id: generateId('pv'),
        voucherNumber: `PV-${Date.now().toString().slice(-4)}`,
        date,
        supplierId: partnerId,
        paidTo: targetSupplier ? (isRtl ? targetSupplier.nameAr : targetSupplier.nameEn) : 'Cash Expense Vendor',
        cashBankAccount: cashBankId,
        amountOriginal: amountOrig,
        currency: cbAcc.currency,
        exchangeRate: rate,
        amountSDG,
        paymentMethod: paymentMethod === 'Cheque' ? 'Cheque' : paymentMethod === 'Bank Transfer' ? 'Bank Transfer' : 'Cash',
        referenceNumber: refDoc,
        notes,
        status: 'Posted',
        type: 'Supplier Payment',
        user: 'إبراهيم سليمان (المدير المالي)'
      };
      onAddPaymentVoucher(newPV);
    }

    setIsCreatorOpen(false);
    // Reset Form
    setPartnerId('');
    setCashBankId('');
    setAmountOrig(0);
    setRefDoc('');
    setNotes('');
  };

  return (
    <div className="space-y-6">
      {/* Tab Select & Header */}
      <div className="flex justify-between items-center bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 shadow-sm flex-wrap gap-4">
        <div className="flex gap-2">
          <button 
            onClick={() => { setActiveMode('receipt'); setIsCreatorOpen(false); }}
            className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 transition-all ${activeMode === 'receipt' ? 'bg-emerald-600 text-white shadow-sm' : 'bg-slate-50 text-slate-500'}`}
          >
            <ArrowDownLeft className="w-4 h-4" />
            <span>{isRtl ? 'سندات القبض والمتحصلات' : 'Receipt Vouchers (Collections)'}</span>
          </button>
          <button 
            onClick={() => { setActiveMode('payment'); setIsCreatorOpen(false); }}
            className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 transition-all ${activeMode === 'payment' ? 'bg-rose-600 text-white shadow-sm' : 'bg-slate-50 text-slate-500'}`}
          >
            <ArrowUpRight className="w-4 h-4" />
            <span>{isRtl ? 'سندات الصرف والمدفوعات' : 'Payment Vouchers (Disbursements)'}</span>
          </button>
        </div>

        <button 
          onClick={() => setIsCreatorOpen(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] px-4 py-2.5 rounded-xl flex items-center gap-1.5 transition-all shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>{activeMode === 'receipt' ? (isRtl ? 'تحرير سند قبض جديد' : 'New Receipt Voucher') : (isRtl ? 'تحرير سند صرف جديد' : 'New Payment Voucher')}</span>
        </button>
      </div>

      {/* Voucher Form Sheet */}
      {isCreatorOpen && (
        <form onSubmit={handleCreateVoucher} className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 shadow-md space-y-4">
          <h4 className="text-xs font-black uppercase text-slate-800 dark:text-zinc-200 border-b pb-2 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-indigo-500" />
            <span>{activeMode === 'receipt' ? (isRtl ? 'تحصيل رصيد من عميل / دفعة مقدمة' : 'Receive Client Payment / Advance Deposit') : (isRtl ? 'صرف مبالغ لمورد / دفع مصاريف' : 'Supplier Settlement / Cash Expense')}</span>
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="text-[10px] text-slate-400 font-bold block uppercase">{isRtl ? 'التاريخ' : 'Voucher Date'}</label>
              <input type="date" required value={date} onChange={e => setDate(e.target.value)} className="w-full bg-slate-50 border p-2 rounded-lg" />
            </div>

            <div>
              <label className="text-[10px] text-slate-400 font-bold block uppercase">{activeMode === 'receipt' ? (isRtl ? 'العميل' : 'Customer Account') : (isRtl ? 'المورد' : 'Supplier/Expense Beneficiary')}</label>
              <select required value={partnerId} onChange={e => setPartnerId(e.target.value)} className="w-full bg-slate-50 border p-2 rounded-lg">
                <option value="">{activeMode === 'receipt' ? '-- Choose Client --' : '-- Choose Supplier --'}</option>
                {activeMode === 'receipt' ? (
                  customers.map(c => (
                    <option key={c.id} value={c.id}>{isRtl ? c.nameAr : c.nameEn} (Bal: {c.currentBalanceSDG.toLocaleString()} SDG)</option>
                  ))
                ) : (
                  suppliers.map(s => (
                    <option key={s.id} value={s.id}>{isRtl ? s.nameAr : s.nameEn} (Spent: {s.totalSpentSDG.toLocaleString()} SDG)</option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="text-[10px] text-slate-400 font-bold block uppercase">{isRtl ? 'صندوق الصرف / حساب الإيداع' : 'Cash Box / Bank Destination'}</label>
              <select required value={cashBankId} onChange={e => setCashBankId(e.target.value)} className="w-full bg-slate-50 border p-2 rounded-lg">
                <option value="">-- Choose Register --</option>
                {cashBankAccounts.map(cb => (
                  <option key={cb.id} value={cb.id}>{isRtl ? cb.nameAr : cb.nameEn} ({cb.currentBalanceOriginal.toLocaleString()} {cb.currency})</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="text-[10px] text-slate-400 font-bold block uppercase">{isRtl ? 'المبلغ الأصلي' : 'Voucher Amount'}</label>
              <input type="number" step="0.01" required value={amountOrig || ''} onChange={e => setAmountOrig(Number(e.target.value))} className="w-full bg-slate-50 border p-2 rounded-lg font-mono text-sm font-bold" />
            </div>

            <div>
              <label className="text-[10px] text-slate-400 font-bold block uppercase">{isRtl ? 'رقم الفاتورة / مرجع السند' : 'Ref Document / Invoice Link'}</label>
              <input type="text" value={refDoc} onChange={e => setRefDoc(e.target.value)} placeholder="INV-2026-X" className="w-full bg-slate-50 border p-2 rounded-lg" />
            </div>

            <div>
              <label className="text-[10px] text-slate-400 font-bold block uppercase">{isRtl ? 'طريقة الدفع' : 'Payment Instrument'}</label>
              <select value={paymentMethod} onChange={e => setPaymentMethod(e.target.value as any)} className="w-full bg-slate-50 border p-2 rounded-lg">
                <option value="Cash">Cash Drawer</option>
                <option value="Bank Transfer">Bank Transfer / Online</option>
                <option value="Cheque">Commercial Cheque</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-[10px] text-slate-400 font-bold block uppercase">{isRtl ? 'البيان وملاحظات السند' : 'Notes & Explanation'}</label>
            <input type="text" required value={notes} onChange={e => setNotes(e.target.value)} placeholder="For order payment..." className="w-full bg-slate-50 border p-2 rounded-lg text-xs" />
          </div>

          <div className="flex gap-2 pt-2 border-t">
            <button type="button" onClick={() => setIsCreatorOpen(false)} className="flex-1 bg-slate-100 py-2 rounded-lg text-xs font-bold text-slate-600">Cancel</button>
            <button type="submit" className={`flex-1 py-2 rounded-lg text-white text-xs font-bold ${activeMode === 'receipt' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'}`}>
              Post {activeMode === 'receipt' ? 'Receipt (RV)' : 'Payment (PV)'}
            </button>
          </div>
        </form>
      )}

      {/* Grid Record list */}
      <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 shadow-sm">
        <div className="overflow-x-auto">
          {activeMode === 'receipt' ? (
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b">
                <tr>
                  <th className="p-3">Receipt ID</th>
                  <th className="p-3">Date</th>
                  <th className="p-3">Customer Client</th>
                  <th className="p-3">Instrument</th>
                  <th className="p-3 text-right">Received (Original)</th>
                  <th className="p-3 text-right">SDG Equivalent</th>
                  <th className="p-3">Reference</th>
                </tr>
              </thead>
              <tbody className="divide-y font-mono text-slate-700">
                {receiptVouchers.map(rv => (
                  <tr key={rv.id} className="hover:bg-slate-50/50">
                    <td className="p-3 font-bold text-indigo-600">{rv.voucherNumber}</td>
                    <td className="p-3">{rv.date}</td>
                    <td className="p-3 font-sans font-bold">{rv.receivedFrom}</td>
                    <td className="p-3 font-sans">{rv.paymentMethod}</td>
                    <td className="p-3 text-right font-bold text-slate-800">{rv.amountOriginal.toLocaleString()} {rv.currency}</td>
                    <td className="p-3 text-right text-emerald-600 font-bold">{rv.amountSDG.toLocaleString()} SDG</td>
                    <td className="p-3">{rv.referenceNumber || '-'}</td>
                  </tr>
                ))}
                {receiptVouchers.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-6 text-center text-slate-400 font-sans">{isRtl ? 'لا توجد سندات قبض مسجلة' : 'No Receipt Vouchers logged yet.'}</td>
                  </tr>
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b">
                <tr>
                  <th className="p-3">Payment ID</th>
                  <th className="p-3">Date</th>
                  <th className="p-3">Supplier / Beneficiary</th>
                  <th className="p-3">Instrument</th>
                  <th className="p-3 text-right">Paid (Original)</th>
                  <th className="p-3 text-right">SDG Equivalent</th>
                  <th className="p-3">Reference</th>
                </tr>
              </thead>
              <tbody className="divide-y font-mono text-slate-700">
                {paymentVouchers.map(pv => (
                  <tr key={pv.id} className="hover:bg-slate-50/50">
                    <td className="p-3 font-bold text-rose-600">{pv.voucherNumber}</td>
                    <td className="p-3">{pv.date}</td>
                    <td className="p-3 font-sans font-bold">{pv.paidTo}</td>
                    <td className="p-3 font-sans">{pv.paymentMethod}</td>
                    <td className="p-3 text-right font-bold text-slate-800">{pv.amountOriginal.toLocaleString()} {pv.currency}</td>
                    <td className="p-3 text-right text-rose-600 font-bold">{pv.amountSDG.toLocaleString()} SDG</td>
                    <td className="p-3">{pv.referenceNumber || '-'}</td>
                  </tr>
                ))}
                {paymentVouchers.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-6 text-center text-slate-400 font-sans">{isRtl ? 'لا توجد سندات صرف مسجلة' : 'No Payment Vouchers logged yet.'}</td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
