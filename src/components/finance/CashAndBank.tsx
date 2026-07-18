import React, { useState } from 'react';
import { CashBankAccount, CashBankTransfer, BankReconciliation, Account } from '../../types';
import { Landmark, ArrowLeftRight, CheckSquare, ShieldAlert, Check, Plus, DollarSign, Calendar } from 'lucide-react';

interface CashAndBankProps {
  cashBankAccounts: CashBankAccount[];
  cashBankTransfers: CashBankTransfer[];
  bankReconciliations: BankReconciliation[];
  accounts: Account[];
  isRtl: boolean;
  onAddCashBankAccount: (cb: CashBankAccount) => void;
  onAddCashBankTransfer: (t: CashBankTransfer) => void;
  onAddBankReconciliation: (r: BankReconciliation) => void;
  onUpdateCashBankAccount: (cb: CashBankAccount) => void;
}

export default function CashAndBank({
  cashBankAccounts,
  cashBankTransfers,
  bankReconciliations,
  accounts,
  isRtl,
  onAddCashBankAccount,
  onAddCashBankTransfer,
  onAddBankReconciliation,
  onUpdateCashBankAccount
}: CashAndBankProps) {
  const [activeSubTab, setActiveSubTab] = useState<'registers' | 'transfers' | 'reconciliations' | 'closing'>('registers');

  // 1. Account Form states
  const [showAddAccount, setShowAddAccount] = useState(false);
  const [accName, setAccName] = useState('');
  const [accType, setAccType] = useState<'Cash' | 'Bank'>('Cash');
  const [accCurrency, setAccCurrency] = useState<'SDG' | 'USD' | 'AED' | 'SAR'>('SDG');
  const [accBalance, setAccBalance] = useState(0);

  // 2. Transfer Form states
  const [showAddTransfer, setShowAddTransfer] = useState(false);
  const [fromAcc, setFromAcc] = useState('');
  const [toAcc, setToAcc] = useState('');
  const [trfAmount, setTrfAmount] = useState(0);
  const [trfRate, setTrfRate] = useState(1);
  const [trfNotes, setTrfNotes] = useState('');

  // 3. Bank Reconciliation Form states
  const [showAddReconcile, setShowAddReconcile] = useState(false);
  const [reconAccId, setReconAccId] = useState('');
  const [bankBalance, setBankBalance] = useState(0);
  const [feeAmount, setFeeAmount] = useState(0);
  const [unmatchedDebit, setUnmatchedDebit] = useState(0);
  const [unmatchedCredit, setUnmatchedCredit] = useState(0);

  // 4. Daily Cash Closing Form states
  const [cashierName, setCashierName] = useState('Cashier A');
  const [openingFloat, setOpeningFloat] = useState(100000);
  const [actualDrawer, setActualDrawer] = useState(0);
  const [closingNotes, setClosingNotes] = useState('');
  const [closingOutput, setClosingOutput] = useState<any>(null);

  const handleCreateAccount = (e: React.FormEvent) => {
    e.preventDefault();
    const newAcc: CashBankAccount = {
      id: `cb-${Date.now()}`,
      nameAr: accName,
      nameEn: accName,
      type: accType,
      currency: accCurrency,
      currentBalanceOriginal: accBalance,
      currentBalanceSDG: accBalance * (accCurrency === 'SDG' ? 1 : 5500), // simplistic multiplier
      ledgerAccountId: accType === 'Cash' ? 'acc-1101' : 'acc-1102'
    };
    onAddCashBankAccount(newAcc);
    setShowAddAccount(false);
    setAccName('');
  };

  const handleCreateTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    const source = cashBankAccounts.find(a => a.id === fromAcc);
    const dest = cashBankAccounts.find(a => a.id === toAcc);
    if (!source || !dest || trfAmount <= 0) return;

    if (source.currentBalanceOriginal < trfAmount) {
      alert(isRtl ? 'عذراً! رصيد الحساب المصدر غير كافٍ لإتمام التحويل.' : 'Insufficient funds in source account!');
      return;
    }

    // Process Transfer
    const sourceRate = source.currency === 'SDG' ? 1 : 5500;
    const destRate = dest.currency === 'SDG' ? 1 : 5500;

    const sourceAmount = trfAmount;
    const destAmount = (sourceAmount * sourceRate) / destRate;

    const newTransfer: CashBankTransfer = {
      id: `trf-${Date.now()}`,
      transferNumber: `TRF-${Date.now().toString().slice(-4)}`,
      date: new Date().toISOString().split('T')[0],
      fromAccountId: fromAcc,
      toAccountId: toAcc,
      amountOriginal: sourceAmount,
      fromCurrency: source.currency,
      toCurrency: dest.currency,
      exchangeRate: trfRate,
      amountSDG: sourceAmount * sourceRate,
      reference: `TRF-${Date.now().toString().slice(-4)}`,
      status: 'Completed',
      notes: trfNotes || 'Cash Transfer',
      user: 'إبراهيم سليمان (المدير المالي)'
    };

    onAddCashBankTransfer(newTransfer);

    // Update balances
    onUpdateCashBankAccount({
      ...source,
      currentBalanceOriginal: source.currentBalanceOriginal - sourceAmount,
      currentBalanceSDG: source.currentBalanceSDG - (sourceAmount * sourceRate)
    });

    onUpdateCashBankAccount({
      ...dest,
      currentBalanceOriginal: dest.currentBalanceOriginal + destAmount,
      currentBalanceSDG: dest.currentBalanceSDG + (destAmount * destRate)
    });

    setShowAddTransfer(false);
    setTrfAmount(0);
    setTrfNotes('');
  };

  const handleCreateReconciliation = (e: React.FormEvent) => {
    e.preventDefault();
    const cbAcc = cashBankAccounts.find(a => a.id === reconAccId);
    if (!cbAcc) return;

    const systemBalance = cbAcc.currentBalanceOriginal;
    const adjustedSystemBalance = systemBalance - feeAmount;
    const diff = adjustedSystemBalance - bankBalance - unmatchedDebit + unmatchedCredit;
    const matched = Math.abs(diff) < 0.05;

    const newRecon: BankReconciliation = {
      id: `recon-${Date.now()}`,
      bankAccountId: reconAccId,
      statementDate: new Date().toISOString().split('T')[0],
      statementBalance: bankBalance,
      bookBalance: systemBalance,
      difference: diff,
      reconciledLines: [],
      notes: `Bank reconciliation for ${cbAcc.nameEn}`,
      status: matched ? 'Completed' : 'Draft',
      user: 'إبراهيم سليمان'
    };

    onAddBankReconciliation(newRecon);
    setShowAddReconcile(false);
  };

  const handlePerformCashClosing = (e: React.FormEvent) => {
    e.preventDefault();
    // Sum all Cash Receipts for the day
    const expectedDrawer = openingFloat + 275000 - 15000; // Mock sales/payouts calculations
    const variance = actualDrawer - expectedDrawer;

    setClosingOutput({
      date: new Date().toISOString().split('T')[0],
      expectedDrawer,
      actualDrawer,
      variance,
      notes: closingNotes,
      status: variance === 0 ? 'Balanced' : 'Discrepancy'
    });
  };

  return (
    <div className="space-y-6">
      {/* Sub Tabs Bar */}
      <div className="flex border-b border-slate-200 dark:border-zinc-800 gap-4 text-xs font-bold font-sans">
        <button 
          onClick={() => setActiveSubTab('registers')}
          className={`pb-2.5 px-1 border-b-2 transition-all flex items-center gap-2 ${activeSubTab === 'registers' ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
        >
          <Landmark className="w-4 h-4" />
          <span>{isRtl ? 'الخزائن والحسابات المصرفية' : 'Cash & Bank registers'}</span>
        </button>
        <button 
          onClick={() => setActiveSubTab('transfers')}
          className={`pb-2.5 px-1 border-b-2 transition-all flex items-center gap-2 ${activeSubTab === 'transfers' ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
        >
          <ArrowLeftRight className="w-4 h-4" />
          <span>{isRtl ? 'عمليات تحويل السيولة الداخلي' : 'Liquidity Transfers'}</span>
        </button>
        <button 
          onClick={() => setActiveSubTab('reconciliations')}
          className={`pb-2.5 px-1 border-b-2 transition-all flex items-center gap-2 ${activeSubTab === 'reconciliations' ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
        >
          <CheckSquare className="w-4 h-4" />
          <span>{isRtl ? 'مطابقة ومطالعة كشوفات البنوك' : 'Bank Reconciliation'}</span>
        </button>
        <button 
          onClick={() => setActiveSubTab('closing')}
          className={`pb-2.5 px-1 border-b-2 transition-all flex items-center gap-2 ${activeSubTab === 'closing' ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
        >
          <Calendar className="w-4 h-4" />
          <span>{isRtl ? 'إغلاق ومراجعة الصندوق اليومي' : 'Daily Cash Closing'}</span>
        </button>
      </div>

      {/* A. Registers Grid View */}
      {activeSubTab === 'registers' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 shadow-sm">
            <div className="space-y-0.5">
              <h4 className="text-xs font-black text-slate-800 dark:text-zinc-100 uppercase tracking-wide">
                {isRtl ? 'الخزائن النقدية والحسابات الجارية' : 'Operational Cash & Bank registers'}
              </h4>
              <p className="text-[10px] text-slate-400">
                {isRtl ? 'إدارة الخزن الفرعية وحسابات العملات الصعبة والجنيه بالبنوك المحلية' : 'Overview of petty cash, main treasury registers, and bank balances'}
              </p>
            </div>
            <button 
              onClick={() => setShowAddAccount(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] px-3.5 py-2.5 rounded-xl flex items-center gap-1.5 transition-all shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>{isRtl ? 'إضافة خزانة / بنك' : 'Add Register / Bank'}</span>
            </button>
          </div>

          {showAddAccount && (
            <form onSubmit={handleCreateAccount} className="bg-white dark:bg-zinc-900 border p-5 rounded-2xl space-y-4 max-w-md">
              <h5 className="text-xs font-black uppercase text-slate-700">{isRtl ? 'إضافة سجل خزانة أو حساب بنكي جديد' : 'New Cash Drawer or Bank Ledger Account'}</h5>
              <div className="space-y-2">
                <input type="text" placeholder="Register Name (e.g. Faisal Bank SDG)" required value={accName} onChange={e => setAccName(e.target.value)} className="w-full text-xs p-2 bg-slate-50 border rounded-lg" />
                <div className="grid grid-cols-2 gap-2">
                  <select value={accType} onChange={e => setAccType(e.target.value as any)} className="w-full text-xs p-2 bg-slate-50 border rounded-lg">
                    <option value="Cash">Cash / Petty Drawer</option>
                    <option value="Bank">Bank Current Account</option>
                  </select>
                  <select value={accCurrency} onChange={e => setAccCurrency(e.target.value as any)} className="w-full text-xs p-2 bg-slate-50 border rounded-lg">
                    <option value="SDG">SDG</option>
                    <option value="USD">USD</option>
                    <option value="AED">AED</option>
                    <option value="SAR">SAR</option>
                  </select>
                </div>
                <input type="number" placeholder="Initial Balance" value={accBalance} onChange={e => setAccBalance(Number(e.target.value))} className="w-full text-xs p-2 bg-slate-50 border rounded-lg font-mono" />
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setShowAddAccount(false)} className="flex-1 text-xs bg-slate-100 py-2 rounded-lg">Cancel</button>
                <button type="submit" className="flex-1 text-xs bg-indigo-600 text-white py-2 rounded-lg">Create</button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {cashBankAccounts.map(cb => (
              <div key={cb.id} className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm space-y-3">
                <div className="flex justify-between items-center">
                  <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${cb.type === 'Cash' ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'}`}>
                    {cb.type}
                  </span>
                  <span className="font-sans font-bold text-[10px] text-slate-400 uppercase">{cb.currency}</span>
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-800 dark:text-zinc-50">{isRtl ? cb.nameAr : cb.nameEn}</h3>
                  <p className="text-[10px] text-slate-400">Linked Account: <span className="font-mono font-bold text-indigo-500">{cb.ledgerAccountId}</span></p>
                </div>
                <div className="border-t pt-2.5 flex justify-between items-baseline">
                  <span className="text-xs text-slate-400 font-bold">{isRtl ? 'الرصيد:' : 'Balance:'}</span>
                  <div className="text-right">
                    <p className="text-lg font-black font-mono text-slate-800 dark:text-zinc-50">
                      {cb.currentBalanceOriginal.toLocaleString()} <span className="text-xs uppercase">{cb.currency}</span>
                    </p>
                    {cb.currency !== 'SDG' && (
                      <p className="text-[10px] font-mono font-bold text-slate-400">
                        ≈ {cb.currentBalanceSDG.toLocaleString()} SDG
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* B. Transfers View */}
      {activeSubTab === 'transfers' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 shadow-sm">
            <div className="space-y-0.5">
              <h4 className="text-xs font-black text-slate-800 dark:text-zinc-100 uppercase tracking-wide">
                {isRtl ? 'تحويلات السيولة النقدية البينية' : 'Inter-register Liquidity Transfers'}
              </h4>
              <p className="text-[10px] text-slate-400">
                {isRtl ? 'إيداع نقدي بالبنوك أو سحب سيولة لتغذية الخزن الفرعية للمبيعات' : 'Log deposits, petty cash distributions, and currency conversions'}
              </p>
            </div>
            <button 
              onClick={() => setShowAddTransfer(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] px-3.5 py-2.5 rounded-xl flex items-center gap-1.5 transition-all shadow-sm"
            >
              <ArrowLeftRight className="w-4 h-4" />
              <span>{isRtl ? 'تسجيل تحويل سيولة داخلي' : 'New Transfer'}</span>
            </button>
          </div>

          {showAddTransfer && (
            <form onSubmit={handleCreateTransfer} className="bg-white dark:bg-zinc-900 border p-5 rounded-2xl space-y-4 max-w-md">
              <h5 className="text-xs font-black uppercase text-slate-700">{isRtl ? 'تحويل نقدية بين الخزائن والبنوك' : 'Internal Transfer Form'}</h5>
              <div className="space-y-2 text-xs">
                <div>
                  <label className="text-[10px] text-slate-400 font-bold block uppercase">From Source Register</label>
                  <select required value={fromAcc} onChange={e => setFromAcc(e.target.value)} className="w-full p-2 bg-slate-50 border rounded-lg">
                    <option value="">-- Choose Source --</option>
                    {cashBankAccounts.map(a => (
                      <option key={a.id} value={a.id}>{isRtl ? a.nameAr : a.nameEn} ({a.currentBalanceOriginal.toLocaleString()} {a.currency})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 font-bold block uppercase">To Destination Register</label>
                  <select required value={toAcc} onChange={e => setToAcc(e.target.value)} className="w-full p-2 bg-slate-50 border rounded-lg">
                    <option value="">-- Choose Destination --</option>
                    {cashBankAccounts.map(a => (
                      <option key={a.id} value={a.id}>{isRtl ? a.nameAr : a.nameEn} ({a.currentBalanceOriginal.toLocaleString()} {a.currency})</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-400 font-bold block uppercase">Transfer Amount (Orig)</label>
                    <input type="number" step="0.01" required value={trfAmount || ''} onChange={e => setTrfAmount(Number(e.target.value))} className="w-full p-2 bg-slate-50 border rounded-lg font-mono" />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 font-bold block uppercase">Conversion rate (if multi-currency)</label>
                    <input type="number" step="0.01" value={trfRate} onChange={e => setTrfRate(Number(e.target.value))} className="w-full p-2 bg-slate-50 border rounded-lg font-mono" />
                  </div>
                </div>
                <input type="text" placeholder="Transfer Notes" value={trfNotes} onChange={e => setTrfNotes(e.target.value)} className="w-full p-2 bg-slate-50 border rounded-lg text-xs" />
              </div>
              <div className="flex gap-2 text-xs">
                <button type="button" onClick={() => setShowAddTransfer(false)} className="flex-1 bg-slate-100 py-2 rounded-lg">Cancel</button>
                <button type="submit" className="flex-1 bg-indigo-600 text-white py-2 rounded-lg">Post Liquidity Transfer</button>
              </div>
            </form>
          )}

          <div className="bg-white dark:bg-zinc-900 border rounded-2xl p-6 shadow-sm">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b">
                <tr>
                  <th className="p-3">Reference</th>
                  <th className="p-3">Date</th>
                  <th className="p-3">From A/C</th>
                  <th className="p-3">To A/C</th>
                  <th className="p-3 text-right">Amount (Original)</th>
                  <th className="p-3 text-right">SDG Equivalent</th>
                  <th className="p-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y font-mono">
                {cashBankTransfers.map(tr => {
                  const fromA = cashBankAccounts.find(a => a.id === tr.fromAccountId);
                  const toA = cashBankAccounts.find(a => a.id === tr.toAccountId);
                  return (
                    <tr key={tr.id}>
                      <td className="p-3 font-bold">{tr.transferNumber}</td>
                      <td className="p-3">{tr.date}</td>
                      <td className="p-3 text-slate-600">{fromA ? (isRtl ? fromA.nameAr : fromA.nameEn) : tr.fromAccountId}</td>
                      <td className="p-3 text-slate-600">{toA ? (isRtl ? toA.nameAr : toA.nameEn) : tr.toAccountId}</td>
                      <td className="p-3 text-right font-bold">{tr.amountOriginal.toLocaleString()} {tr.fromCurrency}</td>
                      <td className="p-3 text-right text-slate-500">{tr.amountSDG.toLocaleString()} SDG</td>
                      <td className="p-3 text-center">
                        <span className="bg-emerald-50 text-emerald-600 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase">Completed</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* C. Reconciliations View */}
      {activeSubTab === 'reconciliations' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 shadow-sm">
            <div className="space-y-0.5">
              <h4 className="text-xs font-black text-slate-800 dark:text-zinc-100 uppercase tracking-wide">
                {isRtl ? 'مطابقة ومطالعة كشوفات الحسابات البنكية' : 'Bank Reconciliation & Audits'}
              </h4>
              <p className="text-[10px] text-slate-400">
                {isRtl ? 'مقارنة أرصدة النظام المحاسبي مع كشوفات البنك الفعلية وتعديل العمولات والمصاريف البنكية' : 'Match system ledger balance with bank statements, logging fees and adjustments'}
              </p>
            </div>
            <button 
              onClick={() => setShowAddReconcile(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] px-3.5 py-2.5 rounded-xl flex items-center gap-1.5 transition-all shadow-sm"
            >
              <CheckSquare className="w-4 h-4" />
              <span>{isRtl ? 'تسجيل مطابقة كشف بنكي' : 'New Reconciliation'}</span>
            </button>
          </div>

          {showAddReconcile && (
            <form onSubmit={handleCreateReconciliation} className="bg-white dark:bg-zinc-900 border p-5 rounded-2xl space-y-4 max-w-md text-xs">
              <h5 className="text-xs font-black uppercase text-slate-700">{isRtl ? 'مطابقة الحساب البنكي' : 'Perform Bank Reconciliation'}</h5>
              <div className="space-y-2">
                <div>
                  <label className="text-[10px] text-slate-400 font-bold block uppercase">Bank Account</label>
                  <select required value={reconAccId} onChange={e => setReconAccId(e.target.value)} className="w-full p-2 bg-slate-50 border rounded-lg">
                    <option value="">-- Choose Account --</option>
                    {cashBankAccounts.filter(a => a.type === 'Bank').map(a => (
                      <option key={a.id} value={a.id}>{isRtl ? a.nameAr : a.nameEn}</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-400 font-bold block uppercase">Actual Statement Balance</label>
                    <input type="number" required value={bankBalance || ''} onChange={e => setBankBalance(Number(e.target.value))} className="w-full p-2 bg-slate-50 border rounded-lg font-mono" />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 font-bold block uppercase">Bank Commissions/Fees (deduct)</label>
                    <input type="number" value={feeAmount || ''} onChange={e => setFeeAmount(Number(e.target.value))} className="w-full p-2 bg-slate-50 border rounded-lg font-mono" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-400 font-bold block uppercase">Uncleared Withdrawals</label>
                    <input type="number" value={unmatchedDebit || ''} onChange={e => setUnmatchedDebit(Number(e.target.value))} className="w-full p-2 bg-slate-50 border rounded-lg font-mono" />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 font-bold block uppercase">Uncleared Deposits</label>
                    <input type="number" value={unmatchedCredit || ''} onChange={e => setUnmatchedCredit(Number(e.target.value))} className="w-full p-2 bg-slate-50 border rounded-lg font-mono" />
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setShowAddReconcile(false)} className="flex-1 bg-slate-100 py-2 rounded-lg">Cancel</button>
                <button type="submit" className="flex-1 bg-indigo-600 text-white py-2 rounded-lg">Submit Reconciliation</button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {bankReconciliations.map(recon => {
              const bAcc = cashBankAccounts.find(a => a.id === recon.bankAccountId);
              const matched = recon.difference === 0;
              return (
                <div key={recon.id} className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm space-y-3 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-800 dark:text-zinc-100 text-sm">{bAcc ? (isRtl ? bAcc.nameAr : bAcc.nameEn) : recon.bankAccountId}</span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase ${matched ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
                      {matched ? 'Balanced' : 'Reconciling'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-y-1.5 font-mono">
                    <p className="text-slate-400">System Balance:</p>
                    <p className="text-right font-bold">{recon.bookBalance.toLocaleString()} {bAcc?.currency}</p>

                    <p className="text-slate-400">Statement Balance:</p>
                    <p className="text-right font-bold">{recon.statementBalance.toLocaleString()} {bAcc?.currency}</p>

                    <p className="text-slate-400">Discrepancy Variance:</p>
                    <p className={`text-right font-bold ${recon.difference === 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {recon.difference.toLocaleString()} {bAcc?.currency}
                    </p>
                  </div>
                  <p className="text-[10px] italic text-slate-400 border-t pt-2">{recon.notes}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* D. Cash Closing / Close Day */}
      {activeSubTab === 'closing' && (
        <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 shadow-sm space-y-6">
          <div className="space-y-0.5 border-b pb-3">
            <h4 className="text-xs font-black text-slate-800 dark:text-zinc-100 uppercase tracking-wide">
              {isRtl ? 'إغلاق وتسوية الخزائن اليومية ومطابقة النقدية' : 'Daily Cash closing & Drawer variance audits'}
            </h4>
            <p className="text-[10px] text-slate-400">
              {isRtl ? 'إغلاق درج اليومية والمبيعات النقدية ومطابقة النقد الفعلي مع أرصدة المنظومة واكتشاف الفروقات' : 'Audit cash drawers at shift end, capturing float, actual cash, and variance logs'}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form onSubmit={handlePerformCashClosing} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] text-slate-400 font-bold block uppercase">Cashier</label>
                  <select value={cashierName} onChange={e => setCashierName(e.target.value)} className="w-full p-2 bg-slate-50 border rounded-lg">
                    <option value="Cashier A">Ahmed (Cashier A)</option>
                    <option value="Cashier B">Mustafa (Cashier B)</option>
                    <option value="General Manager">Ibrahim (Finance)</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 font-bold block uppercase">Opening Float (SDG)</label>
                  <input type="number" value={openingFloat} onChange={e => setOpeningFloat(Number(e.target.value))} className="w-full p-2 bg-slate-50 border rounded-lg font-mono" />
                </div>
              </div>

              <div>
                <label className="text-[10px] text-slate-400 font-bold block uppercase">Actual Cash in Drawer (Physical Count SDG)</label>
                <input type="number" required value={actualDrawer || ''} onChange={e => setActualDrawer(Number(e.target.value))} className="w-full p-2.5 bg-slate-50 border rounded-lg font-mono text-sm font-bold" />
              </div>

              <div>
                <label className="text-[10px] text-slate-400 font-bold block uppercase">Closing notes / shift anomalies</label>
                <textarea rows={2} value={closingNotes} onChange={e => setClosingNotes(e.target.value)} placeholder="E.g. small change missing, rebalancing..." className="w-full p-2 bg-slate-50 border rounded-lg text-xs" />
              </div>

              <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 rounded-lg transition-all shadow-sm">
                Perform Drawer Reconciliation
              </button>
            </form>

            <div className="bg-slate-50 dark:bg-zinc-800/60 p-5 rounded-2xl border flex flex-col justify-between">
              {closingOutput ? (
                <div className="space-y-4 text-xs">
                  <div className="flex justify-between items-center border-b pb-2">
                    <h5 className="font-bold uppercase text-slate-700">{isRtl ? 'تقرير تسوية الوردية' : 'Drawer closing outcome'}</h5>
                    <span className={`px-2.5 py-0.5 rounded text-[9px] font-bold ${closingOutput.variance === 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                      {closingOutput.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-y-2 font-mono">
                    <p className="text-slate-500">Expected Cash:</p>
                    <p className="text-right font-bold">{closingOutput.expectedDrawer.toLocaleString()} SDG</p>

                    <p className="text-slate-500">Actual Counted:</p>
                    <p className="text-right font-bold">{closingOutput.actualDrawer.toLocaleString()} SDG</p>

                    <p className="text-slate-500">Variance Surplus/Loss:</p>
                    <p className={`text-right font-bold ${closingOutput.variance >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {closingOutput.variance.toLocaleString()} SDG
                    </p>
                  </div>

                  {closingOutput.variance !== 0 && (
                    <div className="bg-amber-50 text-amber-800 p-2.5 rounded-lg border border-amber-200 flex items-start gap-1.5 text-[10px]">
                      <ShieldAlert className="w-4 h-4 shrink-0" />
                      <span>{isRtl ? 'تنبيه: يوجد فروقات نقدية بالصندوق! سيتم توجيه المصاريف الفروقية لـ (حساب فروق تقريب وفروقات صندوق) وتنبيه الإدارة المالية.' : 'Attention: Drawer variance logged! Discrepancy will be directed to Acc-5204 for review.'}</span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-12 text-slate-400 space-y-2">
                  <DollarSign className="w-10 h-10 mx-auto opacity-40 stroke-1" />
                  <p className="text-[10px] leading-normal max-w-[220px] mx-auto">
                    {isRtl ? 'قم بملء حقول التصفية واضغط تسجيل التسوية للحصول على النتيجة النهائية لليوم.' : 'Enter drawer count values on the left to review closing indicators and lock balances.'}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
