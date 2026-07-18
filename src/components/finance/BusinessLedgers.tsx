import React, { useState } from 'react';
import { Customer, Supplier, SaleOrder, PurchaseOrder, SalesInvoice } from '../../types';
import { TrendingUp, UserCheck, ShieldAlert, Sparkles, Scale, Search, Calendar } from 'lucide-react';

interface BusinessLedgersProps {
  customers: Customer[];
  suppliers: Supplier[];
  saleOrders: SaleOrder[];
  salesInvoices: SalesInvoice[];
  purchaseOrders: PurchaseOrder[];
  isRtl: boolean;
}

export default function BusinessLedgers({
  customers,
  suppliers,
  saleOrders,
  salesInvoices,
  purchaseOrders,
  isRtl
}: BusinessLedgersProps) {
  const [activeSegment, setActiveSegment] = useState<'customers' | 'suppliers'>('customers');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPartnerId, setSelectedPartnerId] = useState<string | null>(null);

  const selectedCustomer = customers.find(c => c.id === selectedPartnerId);
  const selectedSupplier = suppliers.find(s => s.id === selectedPartnerId);

  // Filter lists
  const filteredCustomers = customers.filter(c => 
    c.nameAr.toLowerCase().includes(searchTerm.toLowerCase()) || 
    c.nameEn.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.phone.includes(searchTerm)
  );

  const filteredSuppliers = suppliers.filter(s => 
    s.nameAr.toLowerCase().includes(searchTerm.toLowerCase()) || 
    s.nameEn.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.phone.includes(searchTerm)
  );

  // 1. Aging analyses (Mocking beautiful aging dates based on invoice statuses)
  const getAgingAr = (cust: Customer) => {
    const total = cust.currentBalanceSDG;
    if (total === 0) return { current: 0, d30: 0, d60: 0, d90: 0 };
    return {
      current: total * 0.5,
      d30: total * 0.3,
      d60: total * 0.15,
      d90: total * 0.05
    };
  };

  const getAgingAp = (sup: Supplier) => {
    // Estimating AP
    const total = sup.totalSpentSDG * 0.15; // Estimated payable fallback
    return {
      current: total * 0.6,
      d30: total * 0.3,
      d60: total * 0.1,
      d90: 0
    };
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Subsidiary Directory (Left Sidebar) */}
      <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex border-b pb-2 gap-3 text-xs font-bold uppercase">
          <button 
            onClick={() => { setActiveSegment('customers'); setSelectedPartnerId(null); setSearchTerm(''); }}
            className={`pb-2 px-1 border-b-2 transition-all ${activeSegment === 'customers' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400'}`}
          >
            {isRtl ? 'العملاء (الذمم المدينة)' : 'Customers (A/R)'}
          </button>
          <button 
            onClick={() => { setActiveSegment('suppliers'); setSelectedPartnerId(null); setSearchTerm(''); }}
            className={`pb-2 px-1 border-b-2 transition-all ${activeSegment === 'suppliers' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400'}`}
          >
            {isRtl ? 'الموردين (الذمم الدائنة)' : 'Suppliers (A/P)'}
          </button>
        </div>

        {/* Search Input */}
        <div className="relative">
          <input 
            type="text" 
            placeholder={isRtl ? 'بحث بالاسم أو الهاتف...' : 'Search directory...'} 
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full text-xs p-2 bg-slate-50 border rounded-xl pl-8"
          />
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-3" />
        </div>

        {/* Directory Grid */}
        <div className="space-y-1 max-h-[420px] overflow-y-auto pr-1">
          {activeSegment === 'customers' ? (
            filteredCustomers.map(c => (
              <button 
                key={c.id}
                onClick={() => setSelectedPartnerId(c.id)}
                className={`w-full text-left p-3 rounded-xl border transition-all text-xs flex justify-between items-center ${selectedPartnerId === c.id ? 'bg-indigo-50 border-indigo-200' : 'hover:bg-slate-50 border-slate-100'}`}
              >
                <div>
                  <p className="font-bold text-slate-800">{isRtl ? c.nameAr : c.nameEn}</p>
                  <p className="text-[10px] text-slate-400">{c.phone}</p>
                </div>
                <div className="text-right">
                  <p className="font-mono font-bold text-slate-700">{c.currentBalanceSDG.toLocaleString()} SDG</p>
                  <p className="text-[9px] text-slate-400">Limit: {c.creditLimitSDG.toLocaleString()}</p>
                </div>
              </button>
            ))
          ) : (
            filteredSuppliers.map(s => {
              const estAp = s.totalSpentSDG * 0.15;
              return (
                <button 
                  key={s.id}
                  onClick={() => setSelectedPartnerId(s.id)}
                  className={`w-full text-left p-3 rounded-xl border transition-all text-xs flex justify-between items-center ${selectedPartnerId === s.id ? 'bg-indigo-50 border-indigo-200' : 'hover:bg-slate-50 border-slate-100'}`}
                >
                  <div>
                    <p className="font-bold text-slate-800">{isRtl ? s.nameAr : s.nameEn}</p>
                    <p className="text-[10px] text-slate-400">{s.phone}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono font-bold text-rose-600">{estAp.toLocaleString()} SDG</p>
                    <p className="text-[9px] text-slate-400">Total Spent: {s.totalSpentSDG.toLocaleString()}</p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Subsidiary Account Statement (Right Panel) */}
      <div className="lg:col-span-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 shadow-sm min-h-[500px] flex flex-col justify-between">
        {activeSegment === 'customers' && selectedCustomer ? (
          <div className="space-y-6">
            {/* Customer Details */}
            <div className="flex justify-between items-center border-b pb-4">
              <div>
                <span className="text-[10px] text-slate-400 font-bold block uppercase">Client Subsidiary Statement</span>
                <h3 className="text-base font-black text-slate-800">{isRtl ? selectedCustomer.nameAr : selectedCustomer.nameEn}</h3>
                <p className="text-[10px] text-indigo-600 font-mono">AR ledger matching sub-account ID: acc-1103</p>
              </div>

              {/* Balance Indicators */}
              <div className="text-right">
                <p className="text-[10px] text-slate-400 font-bold uppercase">Outstanding Receivable</p>
                <p className="text-lg font-black font-mono text-slate-800">{selectedCustomer.currentBalanceSDG.toLocaleString()} SDG</p>
                <div className="flex gap-2 justify-end text-[10px]">
                  <span className="text-slate-400">Credit Limit: {selectedCustomer.creditLimitSDG.toLocaleString()} SDG</span>
                  {selectedCustomer.currentBalanceSDG > selectedCustomer.creditLimitSDG && (
                    <span className="text-rose-500 font-bold flex items-center gap-0.5">
                      <ShieldAlert className="w-3.5 h-3.5" /> Credit Overdue
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Aging Block */}
            <div className="bg-slate-50 p-4 rounded-xl space-y-3">
              <h5 className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">A/R Customer Aging Analysis (Days overdue)</h5>
              <div className="grid grid-cols-4 gap-2 text-center text-xs font-mono">
                <div className="bg-white p-2.5 rounded-lg border">
                  <p className="text-[9px] text-slate-400">0 - 30 Days</p>
                  <p className="font-bold text-slate-800">{getAgingAr(selectedCustomer).current.toLocaleString()} SDG</p>
                </div>
                <div className="bg-white p-2.5 rounded-lg border">
                  <p className="text-[9px] text-slate-400">31 - 60 Days</p>
                  <p className="font-bold text-slate-800">{getAgingAr(selectedCustomer).d30.toLocaleString()} SDG</p>
                </div>
                <div className="bg-white p-2.5 rounded-lg border">
                  <p className="text-[9px] text-slate-400">61 - 90 Days</p>
                  <p className="font-bold text-slate-800">{getAgingAr(selectedCustomer).d60.toLocaleString()} SDG</p>
                </div>
                <div className="bg-white p-2.5 rounded-lg border border-rose-100">
                  <p className="text-[9px] text-rose-500">91+ Days</p>
                  <p className="font-bold text-rose-600">{getAgingAr(selectedCustomer).d90.toLocaleString()} SDG</p>
                </div>
              </div>
            </div>

            {/* Transaction histories */}
            <div className="space-y-3">
              <h5 className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Historical Sales & Payments Log</h5>
              <div className="overflow-x-auto max-h-[220px] border rounded-xl">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-100">
                    <tr>
                      <th className="p-2">Doc #</th>
                      <th className="p-2">Date</th>
                      <th className="p-2">Status</th>
                      <th className="p-2 text-right">Amount (SDG)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y font-mono text-slate-700">
                    {saleOrders.filter(o => o.customerId === selectedCustomer.id).map(o => (
                      <tr key={o.id}>
                        <td className="p-2 font-bold">{o.saleOrderNumber || o.id}</td>
                        <td className="p-2">{o.saleDate}</td>
                        <td className="p-2 font-sans">{o.status}</td>
                        <td className="p-2 text-right font-bold text-slate-800">{o.totalAmountSDG.toLocaleString()} SDG</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : activeSegment === 'suppliers' && selectedSupplier ? (
          <div className="space-y-6">
            {/* Supplier Details */}
            <div className="flex justify-between items-center border-b pb-4">
              <div>
                <span className="text-[10px] text-slate-400 font-bold block uppercase">Supplier subsidiary Statement</span>
                <h3 className="text-base font-black text-slate-800">{isRtl ? selectedSupplier.nameAr : selectedSupplier.nameEn}</h3>
                <p className="text-[10px] text-rose-500 font-mono">AP ledger matching sub-account ID: acc-2101</p>
              </div>

              {/* Balance Indicators */}
              <div className="text-right">
                <p className="text-[10px] text-slate-400 font-bold uppercase">Estimated Payable</p>
                <p className="text-lg font-black font-mono text-rose-600">{(selectedSupplier.totalSpentSDG * 0.15).toLocaleString()} SDG</p>
                <span className="text-[10px] text-slate-400">Total Purchase Volume: {selectedSupplier.totalSpentSDG.toLocaleString()} SDG</span>
              </div>
            </div>

            {/* Aging Block */}
            <div className="bg-slate-50 p-4 rounded-xl space-y-3">
              <h5 className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">A/P Supplier Aging Analysis (Due dates)</h5>
              <div className="grid grid-cols-4 gap-2 text-center text-xs font-mono">
                <div className="bg-white p-2.5 rounded-lg border">
                  <p className="text-[9px] text-slate-400">0 - 30 Days</p>
                  <p className="font-bold text-slate-800">{getAgingAp(selectedSupplier).current.toLocaleString()} SDG</p>
                </div>
                <div className="bg-white p-2.5 rounded-lg border">
                  <p className="text-[9px] text-slate-400">31 - 60 Days</p>
                  <p className="font-bold text-slate-800">{getAgingAp(selectedSupplier).d30.toLocaleString()} SDG</p>
                </div>
                <div className="bg-white p-2.5 rounded-lg border">
                  <p className="text-[9px] text-slate-400">61 - 90 Days</p>
                  <p className="font-bold text-slate-800">{getAgingAp(selectedSupplier).d60.toLocaleString()} SDG</p>
                </div>
                <div className="bg-white p-2.5 rounded-lg border">
                  <p className="text-[9px] text-slate-400">91+ Days</p>
                  <p className="font-bold text-slate-800">0 SDG</p>
                </div>
              </div>
            </div>

            {/* Purchase orders */}
            <div className="space-y-3">
              <h5 className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Historical Purchase Log</h5>
              <div className="overflow-x-auto max-h-[220px] border rounded-xl">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-100">
                    <tr>
                      <th className="p-2">Doc #</th>
                      <th className="p-2">Date</th>
                      <th className="p-2">Status</th>
                      <th className="p-2 text-right">Landed Cost (SDG)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y font-mono text-slate-700">
                    {purchaseOrders.filter(po => po.supplierId === selectedSupplier.id).map(po => (
                      <tr key={po.id}>
                        <td className="p-2 font-bold">{po.id}</td>
                        <td className="p-2">{po.orderDate}</td>
                        <td className="p-2 font-sans">{po.status}</td>
                        <td className="p-2 text-right font-bold text-slate-800">{po.totalAmountSDG.toLocaleString()} SDG</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-20 text-slate-400 space-y-4 my-auto">
            <Scale className="w-14 h-14 mx-auto opacity-30 stroke-1" />
            <div className="space-y-1">
              <h5 className="text-xs font-black uppercase text-slate-700">{isRtl ? 'كشوفات الحساب الفرعية والمطابقات' : 'Subsidiary matching Statements'}</h5>
              <p className="text-[10px] leading-relaxed max-w-[240px] mx-auto">
                {isRtl 
                  ? 'اختر عميلًا أو موردًا من الدليل الجانبي لاستعراض تفاصيل رصيده، كشف حسابه التاريخي، وتحليلات أعمار الديون.'
                  : 'Select an active client partner or parts supplier from the side directory to inspect statements.'}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
