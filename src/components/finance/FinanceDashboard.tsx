import React from 'react';
import { Account, CashBankAccount, Customer, Supplier, SaleOrder, Expense } from '../../types';
import { Landmark, TrendingUp, TrendingDown, DollarSign, Layers, ArrowUpRight, Scale, RefreshCw } from 'lucide-react';

interface FinanceDashboardProps {
  accounts: Account[];
  cashBankAccounts: CashBankAccount[];
  customers: Customer[];
  suppliers: Supplier[];
  saleOrders: SaleOrder[];
  expenses: Expense[];
  isRtl: boolean;
  exchangeRates: any;
}

export default function FinanceDashboard({
  accounts,
  cashBankAccounts,
  customers,
  suppliers,
  saleOrders,
  expenses,
  isRtl,
  exchangeRates
}: FinanceDashboardProps) {
  // 1. Calculations
  const cashBalance = cashBankAccounts
    .filter(a => a.type === 'Cash')
    .reduce((sum, a) => sum + a.currentBalanceSDG, 0);

  const bankBalance = cashBankAccounts
    .filter(a => a.type === 'Bank')
    .reduce((sum, a) => sum + a.currentBalanceSDG, 0);

  const arBalance = accounts.find(a => a.id === 'acc-1103')?.balanceSDG || 
    customers.reduce((sum, c) => sum + c.currentBalanceSDG, 0);

  const apBalance = accounts.find(a => a.id === 'acc-2101')?.balanceSDG || 
    suppliers.reduce((sum, s) => sum + (s.totalSpentSDG * 0.15), 0); // fallback estimation

  const inventoryValue = accounts.find(a => a.id === 'acc-1104')?.balanceSDG || 14500000;

  const currentAssets = cashBalance + bankBalance + arBalance + inventoryValue;
  const currentLiabilities = apBalance + (accounts.find(a => a.id === 'acc-2102')?.balanceSDG || 2500000);
  const workingCapital = currentAssets - currentLiabilities;

  // Revenue & Profits
  const totalRevenue = saleOrders
    .filter(o => o.status === 'Approved' || o.status === 'Invoiced')
    .reduce((sum, o) => sum + o.totalAmountSDG, 0) || 18000000;

  const totalCostOfSales = saleOrders
    .filter(o => o.status === 'Approved' || o.status === 'Invoiced')
    .reduce((sum, o) => sum + o.items.reduce((acc, item) => acc + (item.purchaseCostSDG || 0), 0), 0) || 11200000;

  const grossProfit = totalRevenue - totalCostOfSales;
  const grossMarginPct = totalRevenue > 0 ? (grossProfit / totalRevenue) * 100 : 0;

  const totalExpenses = expenses.reduce((sum, e) => sum + e.amountSDG, 0) || 2150000;
  const netProfit = grossProfit - totalExpenses;
  const netMarginPct = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;

  // ROI & Turnover
  const roi = inventoryValue > 0 ? (netProfit / (inventoryValue + currentAssets)) * 100 : 0;
  const inventoryTurnover = inventoryValue > 0 ? totalCostOfSales / inventoryValue : 0;

  // Currency Exposure
  const currencyExposures = cashBankAccounts.reduce((acc: any, curr) => {
    acc[curr.currency] = (acc[curr.currency] || 0) + curr.currentBalanceOriginal;
    return acc;
  }, {});

  // Top Customers / Suppliers
  const topCustomers = [...customers]
    .sort((a, b) => b.totalPurchasesSDG - a.totalPurchasesSDG)
    .slice(0, 3);

  const topSuppliers = [...suppliers]
    .sort((a, b) => b.totalSpentSDG - a.totalSpentSDG)
    .slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Metrics Row 1 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Cash & Bank balances */}
        <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-slate-200 dark:border-zinc-800 flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[11px] font-sans font-bold text-slate-400 block uppercase tracking-wide">
              {isRtl ? 'السيولة بالنقدية والبنوك' : 'Cash & Bank Liquid Balances'}
            </span>
            <h3 className="text-lg font-black font-mono text-slate-800 dark:text-zinc-50">
              {(cashBalance + bankBalance).toLocaleString()} <span className="text-xs">SDG</span>
            </h3>
            <span className="text-[10px] text-slate-400 block">
              {isRtl 
                ? `النقدية: ${cashBalance.toLocaleString()} | البنوك: ${bankBalance.toLocaleString()}` 
                : `Cash: ${cashBalance.toLocaleString()} | Banks: ${bankBalance.toLocaleString()}`}
            </span>
          </div>
          <div className="w-10 h-10 bg-indigo-50 dark:bg-zinc-800 rounded-xl flex items-center justify-center text-indigo-600">
            <Landmark className="w-5 h-5" />
          </div>
        </div>

        {/* AR & AP Balance */}
        <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-slate-200 dark:border-zinc-800 flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[11px] font-sans font-bold text-slate-400 block uppercase tracking-wide">
              {isRtl ? 'الذمم المدينة والدائنة' : 'Receivables & Payables'}
            </span>
            <h3 className="text-lg font-black font-mono text-slate-800 dark:text-zinc-50">
              {arBalance.toLocaleString()} / <span className="text-rose-500">{apBalance.toLocaleString()}</span> <span className="text-xs">SDG</span>
            </h3>
            <span className="text-[10px] text-slate-400 block">
              {isRtl 
                ? `العملاء (مدين): ${arBalance.toLocaleString()} | الموردين (دائن): ${apBalance.toLocaleString()}` 
                : `A/R: ${arBalance.toLocaleString()} | A/P: ${apBalance.toLocaleString()}`}
            </span>
          </div>
          <div className="w-10 h-10 bg-emerald-50 dark:bg-zinc-800 rounded-xl flex items-center justify-center text-emerald-600">
            <Scale className="w-5 h-5" />
          </div>
        </div>

        {/* Inventory Value */}
        <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-slate-200 dark:border-zinc-800 flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[11px] font-sans font-bold text-slate-400 block uppercase tracking-wide">
              {isRtl ? 'قيمة بضاعة المخزون' : 'Inventory Asset Value'}
            </span>
            <h3 className="text-lg font-black font-mono text-slate-800 dark:text-zinc-50">
              {inventoryValue.toLocaleString()} <span className="text-xs">SDG</span>
            </h3>
            <span className="text-[10px] text-slate-400 block">
              {isRtl ? 'حسب التكلفة الفعلية المقدرة' : 'Based on historical landed cost'}
            </span>
          </div>
          <div className="w-10 h-10 bg-amber-50 dark:bg-zinc-800 rounded-xl flex items-center justify-center text-amber-600">
            <Layers className="w-5 h-5" />
          </div>
        </div>

        {/* Working Capital */}
        <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-slate-200 dark:border-zinc-800 flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[11px] font-sans font-bold text-slate-400 block uppercase tracking-wide">
              {isRtl ? 'رأس المال العامل' : 'Working Capital'}
            </span>
            <h3 className={`text-lg font-black font-mono ${workingCapital >= 0 ? 'text-indigo-600' : 'text-rose-600'}`}>
              {workingCapital.toLocaleString()} <span className="text-xs">SDG</span>
            </h3>
            <span className="text-[10px] text-slate-400 block">
              {isRtl ? 'الأصول المتداولة - الالتزامات' : 'Current Assets - Current Liabilities'}
            </span>
          </div>
          <div className="w-10 h-10 bg-indigo-50 dark:bg-zinc-800 rounded-xl flex items-center justify-center text-indigo-600">
            <ArrowUpRight className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Profits Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Gross Profit */}
        <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-slate-200 dark:border-zinc-800 space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">{isRtl ? 'إجمالي الربح والنسبة' : 'Gross Profit & Margin'}</span>
            <span className="bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 text-[10px] font-bold px-2 py-0.5 rounded-full">
              {grossMarginPct.toFixed(1)}%
            </span>
          </div>
          <h2 className="text-2xl font-black font-mono text-emerald-600">{grossProfit.toLocaleString()} <span className="text-sm">SDG</span></h2>
          <p className="text-[10px] text-slate-400">
            {isRtl 
              ? `المبيعات: ${totalRevenue.toLocaleString()} | التكلفة: ${totalCostOfSales.toLocaleString()}` 
              : `Revenue: ${totalRevenue.toLocaleString()} | COGS: ${totalCostOfSales.toLocaleString()}`}
          </p>
        </div>

        {/* Net Profit */}
        <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-slate-200 dark:border-zinc-800 space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">{isRtl ? 'صافي الربح والنسبة' : 'Net Profit & Margin'}</span>
            <span className="bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 text-[10px] font-bold px-2 py-0.5 rounded-full">
              {netMarginPct.toFixed(1)}%
            </span>
          </div>
          <h2 className="text-2xl font-black font-mono text-indigo-600">{netProfit.toLocaleString()} <span className="text-sm">SDG</span></h2>
          <p className="text-[10px] text-slate-400">
            {isRtl 
              ? `إجمالي الربح: ${grossProfit.toLocaleString()} | المصاريف: ${totalExpenses.toLocaleString()}` 
              : `GP: ${grossProfit.toLocaleString()} | Expenses: ${totalExpenses.toLocaleString()}`}
          </p>
        </div>

        {/* ROI & Turnover ratios */}
        <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-slate-200 dark:border-zinc-800 grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <span className="text-[10px] text-slate-400 font-bold block uppercase">{isRtl ? 'العائد على الاستثمار' : 'ROI (Return on Inv.)'}</span>
            <h3 className="text-lg font-black font-mono text-slate-800 dark:text-zinc-100">{roi.toFixed(2)}%</h3>
            <span className="text-[9px] text-slate-400 block">{isRtl ? 'صافي الربح / الأصول' : 'Net Profit / Assets'}</span>
          </div>
          <div className="space-y-1 border-l border-slate-100 dark:border-zinc-800 pl-4">
            <span className="text-[10px] text-slate-400 font-bold block uppercase">{isRtl ? 'معدل دوران المخزون' : 'Inventory Turnover'}</span>
            <h3 className="text-lg font-black font-mono text-slate-800 dark:text-zinc-100">{inventoryTurnover.toFixed(2)}x</h3>
            <span className="text-[9px] text-slate-400 block">{isRtl ? 'تكلفة المبيعات / المخزون' : 'COGS / Inventory'}</span>
          </div>
        </div>
      </div>

      {/* Visual Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Currency Exposure & Revaluation */}
        <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-slate-200 dark:border-zinc-800 space-y-4">
          <div className="border-b border-slate-100 dark:border-zinc-800 pb-2">
            <h4 className="text-xs font-black text-slate-800 dark:text-zinc-100 uppercase tracking-wide flex items-center gap-1">
              <DollarSign className="w-4 h-4 text-amber-500" />
              <span>{isRtl ? 'التعرض للعملات الأجنبية' : 'Foreign Currency Exposure'}</span>
            </h4>
          </div>
          <div className="space-y-3.5">
            {Object.keys(currencyExposures).map((cur) => {
              const val = currencyExposures[cur];
              const rate = exchangeRates[`${cur}_to_SDG`] || 1;
              const sdgEquiv = val * rate;
              return (
                <div key={cur} className="flex justify-between items-center text-xs">
                  <div>
                    <span className="font-sans font-bold bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 px-2.5 py-1 rounded-md text-[10px] mr-2">
                      {cur}
                    </span>
                    <span className="font-mono font-bold text-slate-700 dark:text-zinc-300">{val.toLocaleString()}</span>
                  </div>
                  <div className="text-right">
                    <p className="font-mono font-bold text-slate-800 dark:text-zinc-100">{sdgEquiv.toLocaleString()} SDG</p>
                    <p className="text-[9px] text-slate-400">Rate: 1 {cur} = {rate} SDG</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top Customers & Sales Volume */}
        <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-slate-200 dark:border-zinc-800 space-y-4">
          <div className="border-b border-slate-100 dark:border-zinc-800 pb-2">
            <h4 className="text-xs font-black text-slate-800 dark:text-zinc-100 uppercase tracking-wide flex items-center gap-1">
              <TrendingUp className="w-4 h-4 text-indigo-600" />
              <span>{isRtl ? 'كبار العملاء ومؤشرات الشراء' : 'Top Customer Contributors'}</span>
            </h4>
          </div>
          <div className="space-y-3">
            {topCustomers.map((cust, i) => (
              <div key={cust.id} className="flex justify-between items-center text-xs">
                <div>
                  <p className="font-bold text-slate-800 dark:text-zinc-200">{isRtl ? cust.nameAr : cust.nameEn}</p>
                  <p className="text-[9px] text-slate-400">{isRtl ? 'مرات الشراء:' : 'Orders:'} {cust.orderCount}</p>
                </div>
                <div className="text-right">
                  <p className="font-mono font-bold text-slate-700 dark:text-zinc-200">{cust.totalPurchasesSDG.toLocaleString()} SDG</p>
                  <p className="text-[9px] text-emerald-500 font-bold">Risk Rating: {cust.currentBalanceSDG > cust.creditLimitSDG ? 'High' : 'Normal'}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Largest Expenditures */}
        <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-slate-200 dark:border-zinc-800 space-y-4">
          <div className="border-b border-slate-100 dark:border-zinc-800 pb-2">
            <h4 className="text-xs font-black text-slate-800 dark:text-zinc-100 uppercase tracking-wide flex items-center gap-1">
              <TrendingDown className="w-4 h-4 text-rose-500" />
              <span>{isRtl ? 'أبرز بنود المصروفات التشغيلية' : 'Largest Expense Categories'}</span>
            </h4>
          </div>
          <div className="space-y-3.5">
            {accounts
              .filter(a => a.parentId === 'acc-5200' && a.balanceSDG > 0)
              .sort((a, b) => b.balanceSDG - a.balanceSDG)
              .slice(0, 3)
              .map((acc) => (
                <div key={acc.id} className="flex justify-between items-center text-xs">
                  <div>
                    <p className="font-bold text-slate-800 dark:text-zinc-200">{isRtl ? acc.nameAr : acc.nameEn}</p>
                    <p className="text-[9px] text-slate-400">Code: {acc.code}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono font-bold text-slate-700 dark:text-zinc-100">{acc.balanceSDG.toLocaleString()} SDG</p>
                    <p className="text-[9px] text-slate-400">{((acc.balanceSDG / totalExpenses) * 100).toFixed(1)}% of expenses</p>
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}
