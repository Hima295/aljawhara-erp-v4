import React, { useState } from 'react';
import { EnterpriseAuditTrail } from '../../types';
import { Search, ShieldAlert, History } from 'lucide-react';

interface AuditTrailViewProps {
  auditTrail: EnterpriseAuditTrail[];
  isRtl: boolean;
}

export default function AuditTrailView({
  auditTrail,
  isRtl
}: AuditTrailViewProps) {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredLogs = auditTrail.filter(log => 
    log.user.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.module.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.newValue.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (log.reason && log.reason.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 shadow-sm space-y-6">
      
      {/* Title block */}
      <div className="flex justify-between items-center border-b pb-3 flex-wrap gap-4">
        <div className="space-y-0.5">
          <h4 className="text-xs font-black text-slate-800 dark:text-zinc-100 uppercase tracking-wide flex items-center gap-1.5">
            <History className="w-4 h-4 text-rose-500" />
            <span>{isRtl ? 'سجل الرقابة المالية والتدقيق الإداري' : 'Enterprise Audit Trail & Security logs'}</span>
          </h4>
          <p className="text-[10px] text-slate-400">
            {isRtl ? 'تتبع تاريخي غير قابل للتعديل لكافة العمليات الحساسة، الترحيلات، وتغيير صلاحيات الصناديق والأسعار' : 'Immutable sequential ledger of pricing, stock adjustments, JVs, and workflow overrides'}
          </p>
        </div>

        {/* Search */}
        <div className="relative text-xs">
          <input 
            type="text" 
            placeholder={isRtl ? 'بحث في سجلات التدقيق...' : 'Search logs...'} 
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="p-2 bg-slate-50 border rounded-xl pl-8 font-sans w-56"
          />
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-3" />
        </div>
      </div>

      {/* Grid listing */}
      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 border-b">
            <tr>
              <th className="p-3">Timestamp</th>
              <th className="p-3">User & Session</th>
              <th className="p-3 text-center">Module</th>
              <th className="p-3">Action logged</th>
              <th className="p-3">Changes Summary</th>
              <th className="p-3">Justification Reason</th>
            </tr>
          </thead>
          <tbody className="divide-y font-mono text-slate-700">
            {filteredLogs.map(log => (
              <tr key={log.id} className="hover:bg-slate-50/50">
                <td className="p-3 text-slate-400 text-[10px] whitespace-nowrap">
                  {new Date(log.timestamp).toLocaleString()}
                </td>
                <td className="p-3 font-sans">
                  <p className="font-bold text-slate-800">{log.user}</p>
                  <p className="text-[9px] text-indigo-600 bg-indigo-50/50 rounded px-1 w-fit font-bold">{log.role}</p>
                </td>
                <td className="p-3 text-center font-sans">
                  <span className="bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded text-[9px] font-semibold uppercase">
                    {log.module}
                  </span>
                </td>
                <td className="p-3 font-bold text-slate-800 font-sans">
                  {log.action}
                </td>
                <td className="p-3 font-sans text-slate-600 max-w-[280px]">
                  {log.newValue}
                </td>
                <td className="p-3 font-sans italic text-slate-400 text-[10px]">
                  {log.reason || '-'}
                </td>
              </tr>
            ))}
            {filteredLogs.length === 0 && (
              <tr>
                <td colSpan={6} className="p-12 text-center text-slate-400 font-sans">
                  {isRtl ? 'لا يوجد نتائج تطابق البحث' : 'No audit trail logs recorded yet.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
