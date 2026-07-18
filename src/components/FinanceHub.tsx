import React, { useState, useEffect } from 'react';
import { 
  Account, JournalEntry, CashBankAccount, CashBankTransfer, 
  BankReconciliation, ReceiptVoucher, PaymentVoucher, CostCenter, 
  FiscalYear, EnterpriseAuditTrail, UserRole, Customer, Supplier, 
  SaleOrder, SalesInvoice, PurchaseOrder, Expense 
} from '../types';

import FinanceDashboard from './finance/FinanceDashboard';
import ChartOfAccounts from './finance/ChartOfAccounts';
import JournalEntries from './finance/JournalEntries';
import CashAndBank from './finance/CashAndBank';
import Vouchers from './finance/Vouchers';
import BusinessLedgers from './finance/BusinessLedgers';
import FinancialReports from './finance/FinancialReports';
import FinanceSettings from './finance/FinanceSettings';
import AuditTrailView from './finance/AuditTrailView';

import { 
  BarChart3, Layers, BookOpen, Landmark, FileCheck, 
  Users, FileBarChart, Settings, History 
} from 'lucide-react';

interface FinanceHubProps {
  products: any[];
  suppliers: Supplier[];
  customers: Customer[];
  saleOrders: SaleOrder[];
  salesInvoices: SalesInvoice[];
  purchaseOrders: PurchaseOrder[];
  expenses: Expense[];
  isRtl: boolean;
  exchangeRates: any;
  accounts: Account[];
  journalEntries: JournalEntry[];
  cashBankAccounts: CashBankAccount[];
  cashBankTransfers: CashBankTransfer[];
  bankReconciliations: BankReconciliation[];
  receiptVouchers: ReceiptVoucher[];
  paymentVouchers: PaymentVoucher[];
  costCenters: CostCenter[];
  fiscalYears: FiscalYear[];
  enterpriseAuditTrail: EnterpriseAuditTrail[];
  currentUserRole: UserRole;
  setCurrentUserRole: (r: UserRole) => void;
  onAddAccount: (acc: Account) => void;
  onUpdateAccount: (acc: Account) => void;
  onAddJournalEntry: (jv: JournalEntry) => void;
  onAddCashBankAccount: (cb: CashBankAccount) => void;
  onAddCashBankTransfer: (t: CashBankTransfer) => void;
  onAddBankReconciliation: (r: BankReconciliation) => void;
  onUpdateCashBankAccount: (cb: CashBankAccount) => void;
  onAddReceiptVoucher: (rv: ReceiptVoucher) => void;
  onAddPaymentVoucher: (pv: PaymentVoucher) => void;
  onAddCostCenter: (cc: CostCenter) => void;
  onAddFiscalYear: (fy: FiscalYear) => void;
  onUpdateFiscalYear: (fy: FiscalYear) => void;
  activeSubTab?: string;
  focusedDocumentId?: string;
  onClearFocusedDocumentId?: () => void;
}

export default function FinanceHub({
  products,
  suppliers,
  customers,
  saleOrders,
  salesInvoices,
  purchaseOrders,
  expenses,
  isRtl,
  exchangeRates,
  accounts,
  journalEntries,
  cashBankAccounts,
  cashBankTransfers,
  bankReconciliations,
  receiptVouchers,
  paymentVouchers,
  costCenters,
  fiscalYears,
  enterpriseAuditTrail,
  currentUserRole,
  setCurrentUserRole,
  onAddAccount,
  onUpdateAccount,
  onAddJournalEntry,
  onAddCashBankAccount,
  onAddCashBankTransfer,
  onAddBankReconciliation,
  onUpdateCashBankAccount,
  onAddReceiptVoucher,
  onAddPaymentVoucher,
  onAddCostCenter,
  onAddFiscalYear,
  onUpdateFiscalYear,
  activeSubTab,
  focusedDocumentId,
  onClearFocusedDocumentId,
}: FinanceHubProps) {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'coa' | 'journal' | 'cash' | 'vouchers' | 'ledgers' | 'reports' | 'settings' | 'audit'>('dashboard');

  useEffect(() => {
    if (activeSubTab) {
      const validTabs = ['dashboard', 'coa', 'journal', 'cash', 'vouchers', 'ledgers', 'reports', 'settings', 'audit'];
      if (validTabs.includes(activeSubTab)) {
        setActiveTab(activeSubTab as any);
      }
    }
  }, [activeSubTab]);

  const menuItems = [
    { id: 'dashboard', labelEn: 'Financial Dashboard', labelAr: 'لوحة التحكم المالية', icon: BarChart3 },
    { id: 'coa', labelEn: 'Chart of Accounts', labelAr: 'دليل الحسابات', icon: Layers },
    { id: 'journal', labelEn: 'Journal Entries', labelAr: 'قيود اليومية العامة', icon: BookOpen },
    { id: 'cash', labelEn: 'Cash & Bank Manager', labelAr: 'الخزائن والبنوك', icon: Landmark },
    { id: 'vouchers', labelEn: 'Receipt & Payout Vouchers', labelAr: 'السندات والتحصيل', icon: FileCheck },
    { id: 'ledgers', labelEn: 'Subsidiary Ledgers', labelAr: 'الأستاذ المساعد', icon: Users },
    { id: 'reports', labelEn: 'GAAP Reports & GL', labelAr: 'القوائم والتقارير المالية', icon: FileBarChart },
    { id: 'settings', labelEn: 'Financial Control', labelAr: 'مراكز التكلفة والسنوات', icon: Settings },
    { id: 'audit', labelEn: 'Audit Trail logs', labelAr: 'سجل التدقيق والرقابة', icon: History }
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 align-start">
      {/* Side Hub Navigation */}
      <div className="col-span-1 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-4 shadow-sm space-y-1.5 h-fit no-print">
        <div className="border-b pb-2 mb-3">
          <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider">{isRtl ? 'المحاسبة والمالية' : 'Finance & ERP Ledger'}</span>
          <h3 className="text-xs font-black text-slate-800 dark:text-zinc-50">{isRtl ? 'مركز المحاسبة المالي المتكامل' : 'Enterprise Financial Hub'}</h3>
        </div>

        {menuItems.map(item => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id as any)}
              className={`w-full text-xs font-bold px-3 py-2.5 rounded-xl transition-all flex items-center gap-2.5
                ${isActive 
                  ? 'bg-indigo-600 text-white shadow-sm' 
                  : 'text-slate-400 hover:bg-slate-50 hover:text-slate-700 dark:text-zinc-400 dark:hover:bg-zinc-850'}`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{isRtl ? item.labelAr : item.labelEn}</span>
            </button>
          );
        })}
      </div>

      {/* Primary Sub-window view */}
      <div className="lg:col-span-4 space-y-6">
        {activeTab === 'dashboard' && (
          <FinanceDashboard
            accounts={accounts}
            cashBankAccounts={cashBankAccounts}
            customers={customers}
            suppliers={suppliers}
            saleOrders={saleOrders}
            expenses={expenses}
            isRtl={isRtl}
            exchangeRates={exchangeRates}
          />
        )}

        {activeTab === 'coa' && (
          <ChartOfAccounts
            accounts={accounts}
            onAddAccount={onAddAccount}
            onUpdateAccount={onUpdateAccount}
            isRtl={isRtl}
          />
        )}

        {activeTab === 'journal' && (
          <JournalEntries
            journalEntries={journalEntries}
            accounts={accounts}
            costCenters={costCenters}
            isRtl={isRtl}
            onAddJournalEntry={onAddJournalEntry}
            currentUserRole={currentUserRole}
            focusedDocumentId={focusedDocumentId}
            onClearFocusedDocumentId={onClearFocusedDocumentId}
          />
        )}

        {activeTab === 'cash' && (
          <CashAndBank
            cashBankAccounts={cashBankAccounts}
            cashBankTransfers={cashBankTransfers}
            bankReconciliations={bankReconciliations}
            accounts={accounts}
            isRtl={isRtl}
            onAddCashBankAccount={onAddCashBankAccount}
            onAddCashBankTransfer={onAddCashBankTransfer}
            onAddBankReconciliation={onAddBankReconciliation}
            onUpdateCashBankAccount={onUpdateCashBankAccount}
          />
        )}

        {activeTab === 'vouchers' && (
          <Vouchers
            receiptVouchers={receiptVouchers}
            paymentVouchers={paymentVouchers}
            customers={customers}
            suppliers={suppliers}
            cashBankAccounts={cashBankAccounts}
            isRtl={isRtl}
            onAddReceiptVoucher={onAddReceiptVoucher}
            onAddPaymentVoucher={onAddPaymentVoucher}
          />
        )}

        {activeTab === 'ledgers' && (
          <BusinessLedgers
            customers={customers}
            suppliers={suppliers}
            saleOrders={saleOrders}
            salesInvoices={salesInvoices}
            purchaseOrders={purchaseOrders}
            isRtl={isRtl}
          />
        )}

        {activeTab === 'reports' && (
          <FinancialReports
            accounts={accounts}
            journalEntries={journalEntries}
            costCenters={costCenters}
            customers={customers}
            suppliers={suppliers}
            saleOrders={saleOrders}
            expenses={expenses}
            isRtl={isRtl}
          />
        )}

        {activeTab === 'settings' && (
          <FinanceSettings
            costCenters={costCenters}
            fiscalYears={fiscalYears}
            currentUserRole={currentUserRole}
            setCurrentUserRole={setCurrentUserRole}
            isRtl={isRtl}
            onAddCostCenter={onAddCostCenter}
            onAddFiscalYear={onAddFiscalYear}
            onUpdateFiscalYear={onUpdateFiscalYear}
          />
        )}

        {activeTab === 'audit' && (
          <AuditTrailView
            auditTrail={enterpriseAuditTrail}
            isRtl={isRtl}
          />
        )}
      </div>
    </div>
  );
}
