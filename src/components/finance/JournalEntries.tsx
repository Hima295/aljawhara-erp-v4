import React, { useState } from 'react';
import { JournalEntry, JournalEntryLine, Account, CostCenter, CurrencyType } from '../../types';
import { Plus, Trash, Eye, Printer, AlertCircle, FileSpreadsheet, X } from 'lucide-react';
import { generateId, getTodayDate } from '../../lib/accountingEngine';

interface JournalEntriesProps {
  journalEntries: JournalEntry[];
  accounts: Account[];
  costCenters: CostCenter[];
  isRtl: boolean;
  onAddJournalEntry: (jv: JournalEntry) => void;
  currentUserRole: string;
  focusedDocumentId?: string;
  onClearFocusedDocumentId?: () => void;
}

export default function JournalEntries({
  journalEntries,
  accounts,
  costCenters,
  isRtl,
  onAddJournalEntry,
  currentUserRole,
  focusedDocumentId,
  onClearFocusedDocumentId
}: JournalEntriesProps) {
  const [isCreatorOpen, setIsCreatorOpen] = useState(false);
  const [selectedJV, setSelectedJV] = useState<JournalEntry | null>(null);

  React.useEffect(() => {
    if (focusedDocumentId) {
      const matchingJV = journalEntries.find(jv => jv.id === focusedDocumentId || jv.entryNumber === focusedDocumentId);
      if (matchingJV) {
        setSelectedJV(matchingJV);
      }
    }
  }, [focusedDocumentId, journalEntries]);

  // Form states
  const [ref, setRef] = useState(`JV-MAN-${Date.now().toString().slice(-4)}`);
  const [date, setDate] = useState(getTodayDate());
  const [postingDate, setPostingDate] = useState(getTodayDate());
  const [notes, setNotes] = useState('');
  const [costCenterId, setCostCenterId] = useState<string | undefined>(undefined);
  const [jvType, setJvType] = useState<'Manual' | 'Recurring' | 'Adjustment' | 'Reversing'>('Manual');

  // Multi-line JVs
  const [lines, setLines] = useState<JournalEntryLine[]>([
    { id: generateId('jvl'), accountId: '', debitSDG: 0, creditSDG: 0, debitOriginal: 0, creditOriginal: 0, currency: 'SDG', exchangeRate: 1 },
    { id: generateId('jvl'), accountId: '', debitSDG: 0, creditSDG: 0, debitOriginal: 0, creditOriginal: 0, currency: 'SDG', exchangeRate: 1 }
  ]);

  const addLine = () => {
    setLines(prev => [
      ...prev,
      { id: generateId('jvl'), accountId: '', debitSDG: 0, creditSDG: 0, debitOriginal: 0, creditOriginal: 0, currency: 'SDG', exchangeRate: 1 }
    ]);
  };

  const removeLine = (idx: number) => {
    if (lines.length <= 2) return;
    setLines(prev => prev.filter((_, i) => i !== idx));
  };

  const updateLine = (idx: number, field: keyof JournalEntryLine, value: any) => {
    setLines(prev => prev.map((line, i) => {
      if (i === idx) {
        const updated = { ...line, [field]: value };
        // If account changes, pre-fill currency and rate
        if (field === 'accountId') {
          const acc = accounts.find(a => a.id === value);
          updated.currency = acc?.currency || 'SDG';
          updated.exchangeRate = 1; // standard
        }
        // Calculate SDG equivalent
        if (field === 'debitOriginal' || field === 'exchangeRate') {
          updated.debitSDG = updated.debitOriginal * (updated.exchangeRate || 1);
        }
        if (field === 'creditOriginal' || field === 'exchangeRate') {
          updated.creditSDG = updated.creditOriginal * (updated.exchangeRate || 1);
        }
        // Standard SDG direct fields
        if (field === 'debitSDG') {
          updated.debitSDG = Number(value);
          if (updated.currency === 'SDG') updated.debitOriginal = Number(value);
        }
        if (field === 'creditSDG') {
          updated.creditSDG = Number(value);
          if (updated.currency === 'SDG') updated.creditOriginal = Number(value);
        }
        return updated;
      }
      return line;
    }));
  };

  const totalDebitSDG = lines.reduce((sum, l) => sum + Number(l.debitSDG || 0), 0);
  const totalCreditSDG = lines.reduce((sum, l) => sum + Number(l.creditSDG || 0), 0);
  const diffSDG = Math.abs(totalDebitSDG - totalCreditSDG);
  const isBalanced = diffSDG < 0.05 && totalDebitSDG > 0;

  const handlePostJV = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isBalanced) return;

    // Accountant/Owner authorization check
    const isAuthorized = currentUserRole === 'Owner' || currentUserRole === 'Accountant' || currentUserRole === 'Manager';
    if (!isAuthorized) {
      alert(isRtl ? 'عذراً! المحاسب أو المدير المالي فقط مخولين لترحيل قيود اليومية اليدوية.' : 'Unauthorized! Only Accountants or Owners can post manual Journal Entries.');
      return;
    }

    const newJV: JournalEntry = {
      id: generateId('jv'),
      entryNumber: ref,
      date,
      postingDate,
      reference: ref,
      notes,
      isAutomatic: false,
      status: 'Posted',
      lines: lines.map(l => ({ ...l, costCenterId })),
      user: 'إبراهيم سليمان (المدير المالي)',
      type: jvType
    };

    onAddJournalEntry(newJV);
    setIsCreatorOpen(false);
    // Reset
    setNotes('');
    setRef(`JV-MAN-${Date.now().toString().slice(-4)}`);
    setLines([
      { id: generateId('jvl'), accountId: '', debitSDG: 0, creditSDG: 0, debitOriginal: 0, creditOriginal: 0, currency: 'SDG', exchangeRate: 1 },
      { id: generateId('jvl'), accountId: '', debitSDG: 0, creditSDG: 0, debitOriginal: 0, creditOriginal: 0, currency: 'SDG', exchangeRate: 1 }
    ]);
  };

  const handleTriggerPrint = (jv: JournalEntry) => {
    setSelectedJV(jv);
    setTimeout(() => {
      window.print();
    }, 200);
  };

  return (
    <div className="space-y-6">
      {/* List Header */}
      <div className="flex justify-between items-center bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 shadow-sm">
        <div className="space-y-1">
          <h4 className="text-xs font-black text-slate-800 dark:text-zinc-100 uppercase tracking-wide">
            {isRtl ? 'دفتر اليومية العامة والقيود المزدوجة' : 'Double-Entry General Journal Entries'}
          </h4>
          <p className="text-[10px] text-slate-400">
            {isRtl ? 'استعراض قيود الترحيل التلقائي لعمليات البيع والشراء والقيود اليدوية المصححة والافتتاحية' : 'List and manage opening, adjusting, and operation-linked journal entries'}
          </p>
        </div>
        <button 
          onClick={() => setIsCreatorOpen(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] px-4 py-2.5 rounded-xl flex items-center gap-1.5 transition-all shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>{isRtl ? 'تسجيل قيد محاسبي يدوي' : 'Create Journal Entry'}</span>
        </button>
      </div>

      {/* Manual JV Creator overlay */}
      {isCreatorOpen && (
        <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 shadow-md space-y-4">
          <div className="flex justify-between items-center border-b pb-2">
            <h5 className="text-xs font-black uppercase text-slate-800 dark:text-zinc-200">
              {isRtl ? 'إنشاء قيد محاسبي يدوي جديد' : 'New Manual Double-Entry Journal Voucher'}
            </h5>
            <button onClick={() => setIsCreatorOpen(false)} className="text-slate-400 hover:text-slate-600">
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handlePostJV} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">{isRtl ? 'المرجع / القيد' : 'JV Reference'}</label>
                <input type="text" required value={ref} onChange={e => setRef(e.target.value)} className="w-full text-xs bg-slate-50 border p-2 rounded-lg font-mono" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">{isRtl ? 'تاريخ التحرير' : 'Voucher Date'}</label>
                <input type="date" required value={date} onChange={e => setDate(e.target.value)} className="w-full text-xs bg-slate-50 border p-2 rounded-lg" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">{isRtl ? 'تاريخ الترحيل' : 'Posting Date'}</label>
                <input type="date" required value={postingDate} onChange={e => setPostingDate(e.target.value)} className="w-full text-xs bg-slate-50 border p-2 rounded-lg" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">{isRtl ? 'نوع القيد' : 'Entry Classification'}</label>
                <select value={jvType} onChange={e => setJvType(e.target.value as any)} className="w-full text-xs bg-slate-50 border p-2 rounded-lg">
                  <option value="Manual">Manual Entry</option>
                  <option value="Recurring">Recurring Entry</option>
                  <option value="Adjustment">Adjustment Entry</option>
                  <option value="Reversing">Reversing Entry</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">{isRtl ? 'مركز التكلفة للمشروع/الفرع' : 'Cost Center Branch Link'}</label>
                <select value={costCenterId} onChange={e => setCostCenterId(e.target.value || undefined)} className="w-full text-xs bg-slate-50 border p-2 rounded-lg">
                  <option value="">-- No Cost Center --</option>
                  {costCenters.map(cc => (
                    <option key={cc.id} value={cc.id}>{cc.code} - {isRtl ? cc.nameAr : cc.nameEn}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">{isRtl ? 'البيان وشرح القيد' : 'JV Notes & Explanation'}</label>
                <input type="text" required value={notes} onChange={e => setNotes(e.target.value)} placeholder="Explanation" className="w-full text-xs bg-slate-50 border p-2 rounded-lg" />
              </div>
            </div>

            {/* JV lines builder table */}
            <div className="overflow-x-auto border rounded-xl">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 border-b">
                  <tr>
                    <th className="p-2">{isRtl ? 'الحساب المالي للدليل' : 'Ledger Account'}</th>
                    <th className="p-2 text-center">{isRtl ? 'العملة والنسبة' : 'Currency'}</th>
                    <th className="p-2 text-right">{isRtl ? 'مدين (الأصلي)' : 'Debit (Orig)'}</th>
                    <th className="p-2 text-right">{isRtl ? 'دائن (الأصلي)' : 'Credit (Orig)'}</th>
                    <th className="p-2 text-right">{isRtl ? 'مدين (ج.س)' : 'Debit (SDG)'}</th>
                    <th className="p-2 text-right">{isRtl ? 'دائن (ج.س)' : 'Credit (SDG)'}</th>
                    <th className="p-2 text-center"></th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {lines.map((line, idx) => (
                    <tr key={line.id} className="hover:bg-slate-50/50">
                      <td className="p-2 min-w-[220px]">
                        <select required value={line.accountId} onChange={e => updateLine(idx, 'accountId', e.target.value)} className="w-full bg-transparent p-1 border rounded focus:ring-1">
                          <option value="">-- Choose Account --</option>
                          {accounts.map(a => (
                            <option key={a.id} value={a.id}>{a.code} - {isRtl ? a.nameAr : a.nameEn}</option>
                          ))}
                        </select>
                      </td>
                      <td className="p-2 text-center">
                        <div className="flex gap-1 justify-center">
                          <span className="font-bold bg-slate-100 text-slate-600 rounded px-1.5 py-0.5 text-[9px] uppercase">{line.currency}</span>
                          {line.currency !== 'SDG' && (
                            <input type="number" step="0.01" value={line.exchangeRate} onChange={e => updateLine(idx, 'exchangeRate', Number(e.target.value))} className="w-12 bg-transparent border rounded text-[10px] text-center" />
                          )}
                        </div>
                      </td>
                      <td className="p-2 text-right">
                        <input type="number" step="0.01" value={line.debitOriginal || ''} onChange={e => updateLine(idx, 'debitOriginal', Number(e.target.value))} className="w-20 bg-transparent text-right border rounded p-1 font-mono" />
                      </td>
                      <td className="p-2 text-right">
                        <input type="number" step="0.01" value={line.creditOriginal || ''} onChange={e => updateLine(idx, 'creditOriginal', Number(e.target.value))} className="w-20 bg-transparent text-right border rounded p-1 font-mono" />
                      </td>
                      <td className="p-2 text-right font-mono font-bold text-slate-700 bg-slate-50/30">
                        {line.debitSDG.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="p-2 text-right font-mono font-bold text-slate-700 bg-slate-50/30">
                        {line.creditSDG.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="p-2 text-center">
                        <button type="button" onClick={() => removeLine(idx)} className="p-1 hover:text-rose-600 rounded">
                          <Trash className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-between items-center">
              <button type="button" onClick={addLine} className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[10px] px-3 py-1.5 rounded-lg">
                + Add Entry Line
              </button>

              <div className="flex gap-6 items-center text-xs font-mono font-bold bg-slate-50/70 p-3 rounded-lg border">
                <div>
                  <span className="text-slate-400">Total Debits: </span>
                  <span className="text-indigo-600">{totalDebitSDG.toLocaleString()} SDG</span>
                </div>
                <div>
                  <span className="text-slate-400">Total Credits: </span>
                  <span className="text-emerald-600">{totalCreditSDG.toLocaleString()} SDG</span>
                </div>
                {diffSDG > 0 && (
                  <div className="text-rose-500 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>Out of balance: {diffSDG.toLocaleString()} SDG</span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex gap-2 pt-2 border-t">
              <button type="button" onClick={() => setIsCreatorOpen(false)} className="flex-1 bg-slate-100 py-2 rounded-lg text-slate-600 text-xs font-bold">
                Cancel
              </button>
              <button type="submit" disabled={!isBalanced} className={`flex-1 py-2 rounded-lg text-white text-xs font-bold ${isBalanced ? 'bg-indigo-600 hover:bg-indigo-700 shadow-sm' : 'bg-slate-300 cursor-not-allowed'}`}>
                Post balanced Journal Entry
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Grid records */}
      <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b">
              <tr>
                <th className="p-3">{isRtl ? 'رقم القيد المحاسبي' : 'Voucher Number'}</th>
                <th className="p-3">{isRtl ? 'التاريخ' : 'Date'}</th>
                <th className="p-3">{isRtl ? 'المرجع والبيان' : 'Reference & Notes'}</th>
                <th className="p-3 text-center">{isRtl ? 'التصنيف' : 'Type'}</th>
                <th className="p-3 text-right">{isRtl ? 'المبلغ الإجمالي' : 'Total Balance'}</th>
                <th className="p-3 text-center">{isRtl ? 'إجراءات' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y font-sans">
              {journalEntries.map((jv) => {
                const totalAmount = jv.lines.reduce((sum, l) => sum + l.debitSDG, 0);
                const isFocused = focusedDocumentId === jv.id || focusedDocumentId === jv.entryNumber;
                return (
                  <tr 
                    key={jv.id} 
                    className={`hover:bg-slate-50/50 transition-all ${isFocused ? 'bg-indigo-50/40 dark:bg-indigo-950/20 font-bold ring-2 ring-indigo-500' : ''}`}
                  >
                    <td className="p-3 font-mono font-bold text-slate-700 flex items-center gap-1.5">
                      {isFocused && <span className="w-2 h-2 rounded-full bg-indigo-600 dark:bg-indigo-400 block shrink-0 animate-ping" />}
                      <span>{jv.entryNumber}</span>
                    </td>
                    <td className="p-3">{jv.date}</td>
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-slate-800 dark:text-zinc-200">{jv.reference}</p>
                        {isFocused && onClearFocusedDocumentId && (
                          <button
                            onClick={onClearFocusedDocumentId}
                            className="bg-indigo-600 text-white font-sans text-[8px] px-1 rounded hover:bg-indigo-800"
                            title={isRtl ? 'إلغاء التحديد' : 'Clear highlight'}
                          >
                            ✕ {isRtl ? 'تصفية' : 'Clear'}
                          </button>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-400 max-w-[300px] truncate">{jv.notes}</p>
                    </td>
                    <td className="p-3 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${jv.isAutomatic ? 'bg-emerald-50 text-emerald-600' : 'bg-indigo-50 text-indigo-600'}`}>
                        {jv.type || (jv.isAutomatic ? 'Automatic' : 'Manual')}
                      </span>
                    </td>
                    <td className="p-3 text-right font-mono font-bold text-slate-800 dark:text-zinc-200">
                      {totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })} SDG
                    </td>
                    <td className="p-3 text-center">
                      <div className="flex gap-1.5 justify-center">
                        <button onClick={() => setSelectedJV(jv)} title="View ledger" className="p-1.5 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-700 dark:hover:bg-zinc-700">
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => handleTriggerPrint(jv)} title="Print Standard JV" className="p-1.5 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-700 dark:hover:bg-zinc-700">
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* JV details modal */}
      {selectedJV && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4 no-print">
          <div className="bg-white dark:bg-zinc-900 border rounded-2xl p-6 max-w-3xl w-full space-y-4 shadow-xl">
            <div className="flex justify-between items-center border-b pb-2">
              <h5 className="text-xs font-black uppercase text-slate-800">Journal Voucher Detail: {selectedJV.entryNumber}</h5>
              <button onClick={() => setSelectedJV(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 text-xs">
              <p><strong>Date:</strong> {selectedJV.date}</p>
              <p><strong>Posting Date:</strong> {selectedJV.postingDate}</p>
              <p><strong>Ref / Origin:</strong> {selectedJV.reference}</p>
              <p><strong>Creator:</strong> {selectedJV.user}</p>
            </div>
            <p className="text-xs italic bg-slate-50 p-2.5 rounded-lg border">{selectedJV.notes}</p>

            <table className="w-full text-xs text-left">
              <thead className="bg-slate-100">
                <tr>
                  <th className="p-2">Account ID/Name</th>
                  <th className="p-2 text-right">Debit (SDG)</th>
                  <th className="p-2 text-right">Credit (SDG)</th>
                </tr>
              </thead>
              <tbody className="divide-y font-mono">
                {selectedJV.lines.map((line, i) => {
                  const targetAcc = accounts.find(a => a.id === line.accountId);
                  return (
                    <tr key={i}>
                      <td className="p-2">
                        {targetAcc?.code} - {isRtl ? targetAcc?.nameAr : targetAcc?.nameEn}
                        <p className="text-[9px] text-slate-400 font-sans italic">{line.notes}</p>
                      </td>
                      <td className="p-2 text-right">{line.debitSDG > 0 ? line.debitSDG.toLocaleString(undefined, { minimumFractionDigits: 2 }) : '-'}</td>
                      <td className="p-2 text-right">{line.creditSDG > 0 ? line.creditSDG.toLocaleString(undefined, { minimumFractionDigits: 2 }) : '-'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <div className="flex gap-2 justify-end border-t pt-4">
              <button onClick={() => setSelectedJV(null)} className="bg-slate-100 hover:bg-slate-200 text-xs px-4 py-2 rounded-lg font-bold">Close</button>
              <button onClick={() => handleTriggerPrint(selectedJV)} className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs px-4 py-2 rounded-lg font-bold flex items-center gap-1">
                <Printer className="w-3.5 h-3.5" />
                <span>Print</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
