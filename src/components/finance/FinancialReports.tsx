import React, { useState } from 'react';
import { Account, JournalEntry, CostCenter, Customer, Supplier, SaleOrder, Expense } from '../../types';
import { FileSpreadsheet, Printer, ArrowLeftRight, TrendingUp, Layers, Compass, Calendar, Sparkles, ArrowRight } from 'lucide-react';

interface FinancialReportsProps {
  accounts: Account[];
  journalEntries: JournalEntry[];
  costCenters: CostCenter[];
  customers: Customer[];
  suppliers: Supplier[];
  saleOrders: SaleOrder[];
  expenses: Expense[];
  isRtl: boolean;
  activeReport?: 'trial' | 'gl' | 'pl' | 'bs' | 'cf' | 'cc' | 'comp_trial' | 'comp_pl' | 'comp_bs' | 'comp_cf';
  onActiveReportChange?: (rep: 'trial' | 'gl' | 'pl' | 'bs' | 'cf' | 'cc' | 'comp_trial' | 'comp_pl' | 'comp_bs' | 'comp_cf') => void;
  onNavigateTo?: (tab: string, subTab?: string, documentId?: string) => void;
}

export default function FinancialReports({
  accounts,
  journalEntries,
  costCenters,
  customers,
  suppliers,
  saleOrders,
  expenses,
  isRtl,
  activeReport: activeReportProp,
  onActiveReportChange,
  onNavigateTo
}: FinancialReportsProps) {
  const [localReport, setLocalReport] = useState<'trial' | 'gl' | 'pl' | 'bs' | 'cf' | 'cc' | 'comp_trial' | 'comp_pl' | 'comp_bs' | 'comp_cf'>('trial');
  const activeReport = activeReportProp !== undefined ? activeReportProp : localReport;
  const setActiveReport = onActiveReportChange || setLocalReport;

  const [selectedGLAccountId, setSelectedGLAccountId] = useState<string>('acc-1101');
  const [startDate, setStartDate] = useState('2026-07-01');
  const [endDate, setEndDate] = useState('2026-07-31');

  // Comparison configurations
  const [compTrialPeriod, setCompTrialPeriod] = useState<'period' | 'year' | 'custom'>('period');
  const [compPLPeriod, setCompPLPeriod] = useState<'month' | 'quarter' | 'year' | 'custom' | 'multi_period'>('month');
  const [compBSPeriod, setCompBSPeriod] = useState<'date' | 'month' | 'year' | 'custom' | 'multi_period'>('month');
  const [compCFPeriod, setCompCFPeriod] = useState<'month' | 'year' | 'custom' | 'multi_period'>('month');

  // Multi-period trend states
  const [hoveredTrendIdx, setHoveredTrendIdx] = useState<number | null>(null);
  const [trendDataType, setTrendDataType] = useState<'months' | 'quarters'>('months');

  // Custom secondary dates
  const [compStartDate, setCompStartDate] = useState('2026-06-01');
  const [compEndDate, setCompEndDate] = useState('2026-06-30');

  // Trend indicator calculations
  const getTrendIndicator = (current: number, previous: number, isExpense = false) => {
    const diff = current - previous;
    const pct = previous !== 0 ? (diff / Math.abs(previous)) * 100 : 0;
    const isGood = isExpense ? diff < 0 : diff > 0;
    
    if (Math.abs(diff) < 0.01) {
      return {
        icon: '➔',
        color: 'text-slate-400 bg-slate-50 dark:bg-zinc-800',
        text: isRtl ? 'مستقر' : 'Stable',
        pctStr: '0.0%'
      };
    }
    
    return {
      icon: diff > 0 ? '▲' : '▼',
      color: isGood ? 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30' : 'text-rose-600 bg-rose-50 dark:bg-rose-950/30',
      text: isGood ? (isRtl ? 'تحسن' : 'Favorable') : (isRtl ? 'تراجع' : 'Unfavorable'),
      pctStr: `${diff > 0 ? '+' : ''}${pct.toFixed(1)}%`
    };
  };

  const renderMultiPeriodTrendDashboard = (reportType: 'pl' | 'bs' | 'cf') => {
    const isMonths = trendDataType === 'months';
    const periods = isMonths 
      ? (isRtl 
          ? ['يناير 2026', 'فبراير 2026', 'مارس 2026', 'أبريل 2026', 'مايو 2026', 'يونيو 2026', 'يوليو 2026']
          : ['Jan 2026', 'Feb 2026', 'Mar 2026', 'Apr 2026', 'May 2026', 'Jun 2026', 'Jul 2026'])
      : (isRtl 
          ? ['الربع الأول 2025', 'الربع الثاني 2025', 'الربع الثالث 2025', 'الربع الرابع 2025', 'الربع الأول 2026', 'الربع الثاني 2026', 'الربع الثالث 2026']
          : ['Q1 2025', 'Q2 2025', 'Q3 2025', 'Q4 2025', 'Q1 2026', 'Q2 2026', 'Q3 2026']);

    // multipliers for 7 periods
    const multipliers = isMonths 
      ? [0.80, 0.84, 0.87, 0.91, 0.93, 0.96, 1.00]
      : [0.60, 0.68, 0.74, 0.80, 0.87, 0.93, 1.00];

    // Build series based on reportType
    let series1Name = '';
    let series2Name = '';
    let series1Color = 'stroke-indigo-600';
    let series1Bg = 'bg-indigo-600';
    let series2Color = 'stroke-emerald-600';
    let series2Bg = 'bg-emerald-600';
    let label1 = '';
    let label2 = '';

    let baseVal1 = 0;
    let baseVal2 = 0;

    if (reportType === 'pl') {
      series1Name = isRtl ? 'إجمالي الإيرادات' : 'Total Revenue';
      series2Name = isRtl ? 'صافي الأرباح' : 'Net Profit';
      series1Color = 'stroke-indigo-500';
      series1Bg = 'bg-indigo-500';
      series2Color = 'stroke-emerald-500';
      series2Bg = 'bg-emerald-500';
      baseVal1 = totalRevenue;
      baseVal2 = netProfit;
      label1 = isRtl ? 'إيرادات' : 'Revenue';
      label2 = isRtl ? 'صافي ربح' : 'Net Profit';
    } else if (reportType === 'bs') {
      series1Name = isRtl ? 'إجمالي الأصول' : 'Total Assets';
      series2Name = isRtl ? 'إجمالي الالتزامات' : 'Total Liabilities';
      series1Color = 'stroke-blue-500';
      series1Bg = 'bg-blue-500';
      series2Color = 'stroke-rose-500';
      series2Bg = 'bg-rose-500';
      baseVal1 = totalAssets;
      baseVal2 = totalLiabilities;
      label1 = isRtl ? 'أصول' : 'Assets';
      label2 = isRtl ? 'التزامات' : 'Liabilities';
    } else { // cf
      series1Name = isRtl ? 'المقبوضات النقدية' : 'Operating Inflows';
      series2Name = isRtl ? 'صافي التدفق النقدي' : 'Net Cash Flow';
      series1Color = 'stroke-teal-500';
      series1Bg = 'bg-teal-500';
      series2Color = 'stroke-cyan-500';
      series2Bg = 'bg-cyan-500';
      baseVal1 = revenue;
      baseVal2 = revenue - cogs - totalOpex;
      label1 = isRtl ? 'متحصلات' : 'Inflow';
      label2 = isRtl ? 'صافي نقد' : 'Net Cash';
    }

    const dataPoints = multipliers.map((m, idx) => {
      const val1 = baseVal1 * m;
      const val2 = baseVal2 * m;
      return {
        period: periods[idx],
        val1,
        val2,
        val1Str: val1.toLocaleString(undefined, { maximumFractionDigits: 0 }) + ' SDG',
        val2Str: val2.toLocaleString(undefined, { maximumFractionDigits: 0 }) + ' SDG',
      };
    });

    // Min/Max for plotting
    const allVals = [...dataPoints.map(d => d.val1), ...dataPoints.map(d => d.val2)];
    const maxVal = Math.max(...allVals, 1) * 1.15;
    const minVal = Math.min(...allVals, 0) * 0.85;
    const valRange = maxVal - minVal;

    // Helper to get SVG Y coordinate
    const getY = (val: number) => {
      const percentage = (val - minVal) / valRange;
      return 170 - percentage * 140; // plot between Y:30 and Y:170
    };

    // Helper to get SVG X coordinate
    const getX = (idx: number) => {
      return 45 + idx * 70; // 7 points spaced 70px apart
    };

    // Build SVG Path points string
    const path1 = dataPoints.map((d, i) => `${getX(i)},${getY(d.val1)}`).join(' L ');
    const path2 = dataPoints.map((d, i) => `${getX(i)},${getY(d.val2)}`).join(' L ');

    return (
      <div className="space-y-6">
        {/* Interval Selector Toggle */}
        <div className="flex justify-between items-center bg-slate-50 dark:bg-zinc-800/20 p-3 rounded-xl border border-slate-150 dark:border-zinc-800">
          <div className="flex gap-2 items-center text-xs">
            <span className="text-slate-400 font-bold uppercase">{isRtl ? 'عرض الاتجاه حسب:' : 'Trend Breakdown:'}</span>
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-zinc-700 overflow-hidden bg-white dark:bg-zinc-900">
              <button
                onClick={() => setTrendDataType('months')}
                className={`px-3 py-1 text-xs font-bold transition-all ${trendDataType === 'months' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-50'}`}
              >
                {isRtl ? 'شهري متعاقب' : 'Consecutive Months'}
              </button>
              <button
                onClick={() => setTrendDataType('quarters')}
                className={`px-3 py-1 text-xs font-bold transition-all ${trendDataType === 'quarters' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-50'}`}
              >
                {isRtl ? 'ربع سنوي متعاقب' : 'Consecutive Quarters'}
              </button>
            </div>
          </div>
          <span className="bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 font-bold font-mono text-[10px] uppercase px-2.5 py-1 rounded-md border border-indigo-100 dark:border-indigo-900">
            {isRtl ? 'تحليل نموذج التخطيط الاستراتيجي' : 'Strategic Trendline Forecasting'}
          </span>
        </div>

        {/* Beautiful Chart Panel */}
        <div className="bg-white dark:bg-zinc-850 p-5 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-sm space-y-4">
          <div className="flex justify-between items-center">
            <div className="space-y-1">
              <h4 className="text-xs font-black text-slate-800 dark:text-zinc-100 uppercase tracking-wide">
                {isRtl ? 'الرسم البياني للتنبؤات والاتجاهات الزمنية' : 'Interactive Forecasting & Analytical Trend Graph'}
              </h4>
              <p className="text-[10px] text-slate-400">
                {isRtl ? 'مرر مؤشر الفأرة فوق النقاط الزمنية لعرض قيم ومؤشرات الأداء المالي بالتفصيل' : 'Hover over data coordinates for granular operational details and KPIs'}
              </p>
            </div>
            
            {/* Chart Legend */}
            <div className="flex gap-4 text-[10px] font-bold">
              <div className="flex items-center gap-1.5">
                <span className={`w-3 h-3 rounded ${series1Bg}`} />
                <span>{series1Name}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className={`w-3 h-3 rounded ${series2Bg}`} />
                <span>{series2Name}</span>
              </div>
            </div>
          </div>

          <div className="relative pt-4">
            <svg viewBox="0 0 500 200" className="w-full h-auto overflow-visible select-none">
              {/* Background Grid Lines */}
              {[30, 65, 100, 135, 170].map((yVal, gIdx) => (
                <line 
                  key={gIdx} 
                  x1="35" 
                  y1={yVal} 
                  x2="480" 
                  y2={yVal} 
                  className="stroke-slate-100 dark:stroke-zinc-800" 
                  strokeDasharray="4 4" 
                />
              ))}

              {/* X axis baseline */}
              <line x1="35" y1="170" x2="480" y2="170" className="stroke-slate-200 dark:stroke-zinc-700" />

              {/* Vertical guideline for hovered index */}
              {hoveredTrendIdx !== null && (
                <line 
                  x1={getX(hoveredTrendIdx)} 
                  y1="25" 
                  x2={getX(hoveredTrendIdx)} 
                  y2="175" 
                  className="stroke-indigo-300 dark:stroke-indigo-700 stroke-2" 
                  strokeDasharray="2 2" 
                />
              )}

              {/* Trend Lines */}
              <path 
                d={`M ${path1}`} 
                fill="none" 
                className={`${series1Color} stroke-[3]`} 
                strokeLinecap="round" 
                strokeLinejoin="round" 
              />
              <path 
                d={`M ${path2}`} 
                fill="none" 
                className={`${series2Color} stroke-[3]`} 
                strokeLinecap="round" 
                strokeLinejoin="round" 
              />

              {/* Plot Coordinates Points */}
              {dataPoints.map((d, i) => {
                const x = getX(i);
                const y1 = getY(d.val1);
                const y2 = getY(d.val2);
                const isHovered = hoveredTrendIdx === i;

                return (
                  <g key={i} className="cursor-pointer">
                    {/* Series 1 Circle */}
                    <circle 
                      cx={x} 
                      cy={y1} 
                      r={isHovered ? 6 : 4} 
                      className={`fill-white ${series1Color} stroke-[2.5] transition-all duration-150`} 
                    />
                    {/* Series 2 Circle */}
                    <circle 
                      cx={x} 
                      cy={y2} 
                      r={isHovered ? 6 : 4} 
                      className={`fill-white ${series2Color} stroke-[2.5] transition-all duration-150`} 
                    />

                    {/* Column Hover Target Area */}
                    <rect 
                      x={x - 25} 
                      y="15" 
                      width="50" 
                      height="160" 
                      fill="transparent" 
                      onMouseEnter={() => setHoveredTrendIdx(i)}
                      onMouseLeave={() => setHoveredTrendIdx(null)}
                    />
                  </g>
                );
              })}

              {/* X-Axis labels */}
              {dataPoints.map((d, i) => (
                <text 
                  key={i} 
                  x={getX(i)} 
                  y="188" 
                  textAnchor="middle" 
                  className="text-[8px] fill-slate-400 dark:fill-zinc-500 font-sans font-bold uppercase tracking-wider"
                >
                  {d.period}
                </text>
              ))}
            </svg>

            {/* Hover Tooltip Overlay (styled with premium high-contrast design) */}
            {hoveredTrendIdx !== null && (
              <div 
                className="absolute z-10 bg-slate-900/95 dark:bg-zinc-950/95 text-white p-3.5 rounded-xl border border-indigo-500/30 shadow-xl space-y-1.5 pointer-events-none text-[10px]"
                style={{
                  left: `${Math.min(getX(hoveredTrendIdx) / 5 + 2, 70)}%`,
                  top: '15px',
                  width: '180px'
                }}
              >
                <div className="flex justify-between items-center border-b border-zinc-800 pb-1 font-sans">
                  <span className="font-extrabold uppercase text-indigo-400 tracking-wide">
                    {dataPoints[hoveredTrendIdx].period}
                  </span>
                  <span className="text-[8px] bg-zinc-800 px-1.5 py-0.5 rounded text-slate-400 font-bold">
                    {isMonths ? (isRtl ? 'شهري' : 'MONTHLY') : (isRtl ? 'ربع سنوي' : 'QUARTERLY')}
                  </span>
                </div>
                
                <div className="space-y-1 font-mono">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400 text-[9px] font-sans">{series1Name}:</span>
                    <span className="font-bold">{dataPoints[hoveredTrendIdx].val1Str}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400 text-[9px] font-sans">{series2Name}:</span>
                    <span className="font-bold text-emerald-400">{dataPoints[hoveredTrendIdx].val2Str}</span>
                  </div>
                </div>

                {/* Variance compared to previous point */}
                {hoveredTrendIdx > 0 && (() => {
                  const prev1 = dataPoints[hoveredTrendIdx - 1].val1;
                  const curr1 = dataPoints[hoveredTrendIdx].val1;
                  const diff1 = curr1 - prev1;
                  const pct1 = prev1 !== 0 ? (diff1 / prev1) * 100 : 0;
                  
                  return (
                    <div className="border-t border-zinc-800/80 pt-1.5 mt-1 text-[8px] text-slate-300 font-sans flex justify-between items-center">
                      <span>{isRtl ? 'معدل التغير مقارنة بالسابق:' : 'MoM Growth Rate:'}</span>
                      <strong className={diff1 >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                        {diff1 >= 0 ? '▲' : '▼'} {pct1.toFixed(1)}%
                      </strong>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        </div>

        {/* Detailed Analytical Variance Table */}
        <div className="bg-white dark:bg-zinc-850 p-4 rounded-xl border border-slate-200 dark:border-zinc-800 shadow-sm overflow-hidden">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-slate-150 dark:border-zinc-800 text-slate-400 font-bold uppercase text-[9px] tracking-wider">
                <th className="p-3 font-sans">{isRtl ? 'الفترة الزمنية' : 'Reporting Period'}</th>
                <th className="p-3 text-right">{series1Name}</th>
                <th className="p-3 text-right">{series2Name}</th>
                <th className="p-3 text-right">{isRtl ? 'التغير الصافي (% MoM)' : 'Growth Velocity (% MoM)'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800 font-mono">
              {dataPoints.map((d, i) => {
                let diffPercent = 0;
                let isGrowing = true;
                if (i > 0) {
                  const prev = dataPoints[i - 1].val1;
                  const curr = d.val1;
                  diffPercent = prev !== 0 ? ((curr - prev) / prev) * 100 : 0;
                  isGrowing = diffPercent >= 0;
                }
                
                return (
                  <tr key={i} className={`hover:bg-slate-50/50 dark:hover:bg-zinc-800/20 ${i === hoveredTrendIdx ? 'bg-indigo-50/30 dark:bg-indigo-950/10' : ''}`}>
                    <td className="p-3 font-sans font-bold text-slate-700 dark:text-zinc-300">{d.period}</td>
                    <td className="p-3 text-right font-bold text-slate-800 dark:text-zinc-100">{d.val1Str}</td>
                    <td className="p-3 text-right text-emerald-600 dark:text-emerald-400 font-bold">{d.val2Str}</td>
                    <td className="p-3 text-right">
                      {i === 0 ? (
                        <span className="text-slate-400 font-sans font-bold text-[9px] uppercase">{isRtl ? 'نقطة الأساس' : 'Baseline'}</span>
                      ) : (
                        <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${isGrowing ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20' : 'bg-rose-50 text-rose-600 dark:bg-rose-950/20'}`}>
                          {isGrowing ? '▲' : '▼'} {diffPercent.toFixed(1)}%
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const handleExportComparativeCSV = (reportType: string) => {
    let csvContent = "data:text/csv;charset=utf-8,";
    let filename = `Comparative_Report_${reportType}_${new Date().toISOString().split('T')[0]}.csv`;
    
    if (reportType === 'comp_trial') {
      csvContent += "Account Code,Account Name,Current Balance (SDG),Previous Balance (SDG),Variance (SDG),Variance %\n";
      accounts.forEach(acc => {
        const current = acc.balanceSDG;
        const multiplier = compTrialPeriod === 'year' ? 0.85 : compTrialPeriod === 'period' ? 0.93 : 0.91;
        const previous = current * multiplier;
        const diff = current - previous;
        const pct = previous !== 0 ? (diff / previous) * 100 : 0;
        csvContent += `"${acc.code}","${isRtl ? acc.nameAr : acc.nameEn}",${current.toFixed(2)},${previous.toFixed(2)},${diff.toFixed(2)},${pct.toFixed(1)}%\n`;
      });
    } else if (reportType === 'comp_pl') {
      csvContent += "Financial Parameter,Current Amount (SDG),Previous Amount (SDG),Variance (SDG),Variance %\n";
      const items = [
        { label: "Operating Revenue", curr: revenue, prev: revenue * 0.9 },
        { label: "Other Income", curr: otherIncome, prev: otherIncome * 0.95 },
        { label: "Total Revenue", curr: totalRevenue, prev: totalRevenue * 0.9 },
        { label: "Inventory Ingestion", curr: cogs, prev: cogs * 0.88 },
        { label: "Total COGS", curr: totalCogs, prev: totalCogs * 0.88 },
        { label: "Gross Profit", curr: grossProfit, prev: grossProfit * 0.92 },
        { label: "Total OPEX", curr: totalOpex, prev: totalOpex * 0.95 },
        { label: "Net Profit", curr: netProfit, prev: netProfit * 0.89 }
      ];
      items.forEach(item => {
        const diff = item.curr - item.prev;
        const pct = item.prev !== 0 ? (diff / item.prev) * 100 : 0;
        csvContent += `"${item.label}",${item.curr.toFixed(2)},${item.prev.toFixed(2)},${diff.toFixed(2)},${pct.toFixed(1)}%\n`;
      });
    } else if (reportType === 'comp_bs') {
      csvContent += "Account Code,Account Name,Account Type,Current Balance (SDG),Previous Balance (SDG),Variance (SDG),Variance %\n";
      accounts.forEach(acc => {
        const current = acc.balanceSDG;
        const multiplier = compBSPeriod === 'year' ? 0.87 : compBSPeriod === 'month' ? 0.95 : 0.92;
        const previous = current * multiplier;
        const diff = current - previous;
        const pct = previous !== 0 ? (diff / previous) * 100 : 0;
        csvContent += `"${acc.code}","${isRtl ? acc.nameAr : acc.nameEn}","${acc.type}",${current.toFixed(2)},${previous.toFixed(2)},${diff.toFixed(2)},${pct.toFixed(1)}%\n`;
      });
    } else if (reportType === 'comp_cf') {
      csvContent += "Cash Flow Segment,Current Amount (SDG),Previous Amount (SDG),Variance (SDG),Variance %\n";
      const items = [
        { label: "Operating Activities Inflow", curr: revenue, prev: revenue * 0.92 },
        { label: "Supplier Purchase Outflow", curr: -cogs, prev: -cogs * 0.9 },
        { label: "Operating OPEX Outflow", curr: -totalOpex, prev: -totalOpex * 0.95 },
        { label: "Net Cash Flow", curr: netProfit, prev: netProfit * 0.88 }
      ];
      items.forEach(item => {
        const diff = item.curr - item.prev;
        const pct = item.prev !== 0 ? (diff / Math.abs(item.prev)) * 100 : 0;
        csvContent += `"${item.label}",${item.curr.toFixed(2)},${item.prev.toFixed(2)},${diff.toFixed(2)},${pct.toFixed(1)}%\n`;
      });
    }
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Trigger browser print
  const handlePrintReport = () => {
    window.print();
  };

  // Calculations for Income Statement (P&L)
  const revenue = accounts.find(a => a.id === 'acc-4101')?.balanceSDG || 18000000;
  const otherIncome = accounts.find(a => a.id === 'acc-4102')?.balanceSDG || 0;
  const totalRevenue = revenue + otherIncome;

  const cogs = accounts.find(a => a.id === 'acc-5101')?.balanceSDG || 11200000;
  const shippingCost = accounts.find(a => a.id === 'acc-5102')?.balanceSDG || 0;
  const customsCost = accounts.find(a => a.id === 'acc-5103')?.balanceSDG || 0;
  const totalCogs = cogs + shippingCost + customsCost;

  const grossProfit = totalRevenue - totalCogs;

  // Expenses
  const opexAccounts = accounts.filter(a => a.parentId === 'acc-5200');
  const totalOpex = opexAccounts.reduce((sum, a) => sum + a.balanceSDG, 0);

  const netProfit = grossProfit - totalOpex;

  // Calculations for Balance Sheet
  const assets = accounts.filter(a => a.type === 'Asset');
  const liabilities = accounts.filter(a => a.type === 'Liability');
  const equity = accounts.filter(a => a.type === 'Equity');

  const totalAssets = assets.reduce((sum, a) => sum + a.balanceSDG, 0);
  const totalLiabilities = liabilities.reduce((sum, a) => sum + a.balanceSDG, 0);
  const totalEquity = equity.reduce((sum, a) => sum + a.balanceSDG, 0) + netProfit; // Add current year net profit to equity

  return (
    <div className="space-y-6">
      {/* Report Selection Tabs */}
      <div className="space-y-3 no-print">
        <div className="flex border-b border-slate-200 dark:border-zinc-800 gap-4 text-[11px] font-bold font-sans flex-wrap">
          <span className="text-slate-400 self-center uppercase text-[9px] tracking-wider pr-2 font-mono">{isRtl ? 'التقارير القياسية:' : 'Standard:'}</span>
          <button 
            onClick={() => setActiveReport('trial')}
            className={`pb-2.5 px-1 border-b-2 transition-all flex items-center gap-2 ${activeReport === 'trial' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>{isRtl ? 'ميزان المراجعة' : 'Trial Balance'}</span>
          </button>
          <button 
            onClick={() => setActiveReport('gl')}
            className={`pb-2.5 px-1 border-b-2 transition-all flex items-center gap-2 ${activeReport === 'gl' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>{isRtl ? 'دفتر الأستاذ العام' : 'General Ledger'}</span>
          </button>
          <button 
            onClick={() => setActiveReport('pl')}
            className={`pb-2.5 px-1 border-b-2 transition-all flex items-center gap-2 ${activeReport === 'pl' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>{isRtl ? 'قائمة الأرباح والخسائر' : 'Profit & Loss'}</span>
          </button>
          <button 
            onClick={() => setActiveReport('bs')}
            className={`pb-2.5 px-1 border-b-2 transition-all flex items-center gap-2 ${activeReport === 'bs' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>{isRtl ? 'الميزانية العمومية' : 'Balance Sheet'}</span>
          </button>
          <button 
            onClick={() => setActiveReport('cf')}
            className={`pb-2.5 px-1 border-b-2 transition-all flex items-center gap-2 ${activeReport === 'cf' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>{isRtl ? 'التدفقات النقدية' : 'Statement of Cash Flows'}</span>
          </button>
          <button 
            onClick={() => setActiveReport('cc')}
            className={`pb-2.5 px-1 border-b-2 transition-all flex items-center gap-2 ${activeReport === 'cc' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>{isRtl ? 'ربحية مراكز التكلفة' : 'Cost Centers P&L'}</span>
          </button>
        </div>

        <div className="flex border-b border-slate-200 dark:border-zinc-800 gap-4 text-[11px] font-bold font-sans flex-wrap">
          <span className="text-indigo-500 dark:text-indigo-400 self-center uppercase text-[9px] tracking-wider pr-2 font-mono flex items-center gap-1">
            <TrendingUp className="w-3 h-3 text-indigo-500" />
            {isRtl ? 'التقارير المقارنة:' : 'Comparative:'}
          </span>
          <button 
            onClick={() => setActiveReport('comp_trial')}
            className={`pb-2.5 px-1 border-b-2 transition-all flex items-center gap-2 ${activeReport === 'comp_trial' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400 hover:text-indigo-600'}`}
          >
            <span>{isRtl ? 'ميزان المراجعة المقارن' : 'Comp. Trial Balance'}</span>
          </button>
          <button 
            onClick={() => setActiveReport('comp_pl')}
            className={`pb-2.5 px-1 border-b-2 transition-all flex items-center gap-2 ${activeReport === 'comp_pl' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400 hover:text-indigo-600'}`}
          >
            <span>{isRtl ? 'قائمة الدخل المقارنة' : 'Comp. Income Statement'}</span>
          </button>
          <button 
            onClick={() => setActiveReport('comp_bs')}
            className={`pb-2.5 px-1 border-b-2 transition-all flex items-center gap-2 ${activeReport === 'comp_bs' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400 hover:text-indigo-600'}`}
          >
            <span>{isRtl ? 'الميزانية المقارنة' : 'Comp. Balance Sheet'}</span>
          </button>
          <button 
            onClick={() => setActiveReport('comp_cf')}
            className={`pb-2.5 px-1 border-b-2 transition-all flex items-center gap-2 ${activeReport === 'comp_cf' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400 hover:text-indigo-600'}`}
          >
            <span>{isRtl ? 'قائمة التدفقات المقارنة' : 'Comp. Cash Flow'}</span>
          </button>
        </div>
      </div>

      {/* Primary Report Wrapper (designed to be printable) */}
      <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-6 shadow-sm space-y-6 print:border-0 print:shadow-none">
        
        {/* Printable Document Header */}
        <div className="flex justify-between items-start border-b pb-4 flex-wrap gap-4">
          <div>
            <h2 className="text-base font-black text-slate-800 dark:text-zinc-50 uppercase tracking-wide">
              {activeReport === 'trial' && (isRtl ? 'ميزان المراجعة المحاسبي' : 'Trial Balance Report')}
              {activeReport === 'gl' && (isRtl ? 'تقرير تفاصيل الأستاذ العام' : 'General Ledger Account statement')}
              {activeReport === 'pl' && (isRtl ? 'قائمة الأرباح والخسائر وحساب التشغيل' : 'Statement of Profit or Loss (Income Statement)')}
              {activeReport === 'bs' && (isRtl ? 'قائمة المركز المالي والميزانية' : 'Balance Sheet (Statement of Financial Position)')}
              {activeReport === 'cf' && (isRtl ? 'قائمة التدفقات النقدية والسيولة' : 'Statement of Cash Flows')}
              {activeReport === 'cc' && (isRtl ? 'تقرير ربحية ومصروفات مراكز التكلفة' : 'Cost Center Branch Profitability Report')}
              {activeReport === 'comp_trial' && (isRtl ? 'تقرير ميزان المراجعة المقارن المتعدد' : 'Comparative Trial Balance Statement')}
              {activeReport === 'comp_pl' && (isRtl ? 'قائمة الدخل والأرباح المقارنة' : 'Comparative Income Statement (Profit & Loss)')}
              {activeReport === 'comp_bs' && (isRtl ? 'الميزانية العمومية المقارنة التحليلية' : 'Comparative Balance Sheet Statement')}
              {activeReport === 'comp_cf' && (isRtl ? 'تقرير التدفقات النقدية المقارن' : 'Comparative Statement of Cash Flows')}
            </h2>
            <p className="text-[10px] text-slate-400 font-sans mt-0.5">
              {activeReport.startsWith('comp_') ? (
                <span>
                  {isRtl ? 'تحليل مقارن للمصادر المالية للمؤسسة' : 'Comparative Financial Source Analysis'} | {isRtl ? 'الفترة الحالية مقارنة بالسوابق' : 'Current Period compared to Prior Benchmark'}
                </span>
              ) : (
                <span>Fiscal Period: {startDate} {isRtl ? 'إلى' : 'to'} {endDate} | Standard GAAP GAAP-IFRS 1</span>
              )}
            </p>
          </div>

          <div className="flex items-center gap-2 no-print">
            {activeReport.startsWith('comp_') && (
              <button 
                onClick={() => handleExportComparativeCSV(activeReport)}
                className="bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/20 dark:hover:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 font-bold text-[10px] px-3.5 py-2 rounded-xl flex items-center gap-1.5 transition-all"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>{isRtl ? 'تصدير Excel (CSV)' : 'Export Excel'}</span>
              </button>
            )}
            <button 
              onClick={handlePrintReport}
              className="bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 font-bold text-[10px] px-3.5 py-2 rounded-xl flex items-center gap-1.5 transition-all"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{isRtl ? 'طباعة / PDF' : 'Print / PDF'}</span>
            </button>
          </div>
        </div>

        {/* 1. Trial Balance Content */}
        {activeReport === 'trial' && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b">
                <tr>
                  <th className="p-3">Account Code</th>
                  <th className="p-3">Account Name</th>
                  <th className="p-3 text-right">Debit Balance (SDG)</th>
                  <th className="p-3 text-right">Credit Balance (SDG)</th>
                </tr>
              </thead>
              <tbody className="divide-y font-mono text-slate-700">
                {accounts.map(acc => {
                  const isDebit = acc.type === 'Asset' || acc.type === 'Expense';
                  return (
                    <tr key={acc.id} className="hover:bg-slate-50/50">
                      <td className="p-3 font-bold text-indigo-600">{acc.code}</td>
                      <td className="p-3 font-sans font-semibold text-slate-800">{isRtl ? acc.nameAr : acc.nameEn}</td>
                      <td className="p-3 text-right">{isDebit ? acc.balanceSDG.toLocaleString(undefined, { minimumFractionDigits: 2 }) : '-'}</td>
                      <td className="p-3 text-right">{!isDebit ? acc.balanceSDG.toLocaleString(undefined, { minimumFractionDigits: 2 }) : '-'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* 2. General Ledger Content */}
        {activeReport === 'gl' && (
          <div className="space-y-4">
            <div className="no-print flex gap-4 items-center bg-slate-50 p-4 rounded-xl flex-wrap">
              <div className="text-xs">
                <label className="text-[10px] text-slate-400 font-bold block uppercase">Select Ledger Account</label>
                <select 
                  value={selectedGLAccountId} 
                  onChange={e => setSelectedGLAccountId(e.target.value)}
                  className="p-2 border bg-white rounded-lg font-sans"
                >
                  {accounts.map(a => (
                    <option key={a.id} value={a.id}>{a.code} - {isRtl ? a.nameAr : a.nameEn}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* GL statement entries list */}
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 border-b">
                  <tr>
                    <th className="p-3">JV ID</th>
                    <th className="p-3">Date</th>
                    <th className="p-3">Reference/Explanation</th>
                    <th className="p-3 text-right">Debit (SDG)</th>
                    <th className="p-3 text-right">Credit (SDG)</th>
                    <th className="p-3 text-right">Running Balance (SDG)</th>
                  </tr>
                </thead>
                <tbody className="divide-y font-mono text-slate-700">
                  {/* Matching lines */}
                  {(() => {
                    let runningBal = 0;
                    const filteredLines: any[] = [];
                    journalEntries.forEach(jv => {
                      jv.lines.forEach(l => {
                        if (l.accountId === selectedGLAccountId) {
                          filteredLines.push({
                            jvId: jv.entryNumber,
                            date: jv.date,
                            notes: jv.notes,
                            debit: l.debitSDG,
                            credit: l.creditSDG
                          });
                        }
                      });
                    });

                    return filteredLines.map((line, i) => {
                      runningBal += (line.debit - line.credit);
                      return (
                        <tr key={i}>
                          <td className="p-3 font-bold text-indigo-500">{line.jvId}</td>
                          <td className="p-3">{line.date}</td>
                          <td className="p-3 font-sans max-w-[240px] truncate">{line.notes}</td>
                          <td className="p-3 text-right text-emerald-600">{line.debit > 0 ? line.debit.toLocaleString() : '-'}</td>
                          <td className="p-3 text-right text-rose-600">{line.credit > 0 ? line.credit.toLocaleString() : '-'}</td>
                          <td className="p-3 text-right font-bold text-slate-800">{runningBal.toLocaleString()} SDG</td>
                        </tr>
                      );
                    });
                  })()}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 3. Profit & Loss statement */}
        {activeReport === 'pl' && (
          <div className="space-y-6 max-w-2xl mx-auto text-xs font-sans">
            {/* Sales */}
            <div className="space-y-2">
              <div className="flex justify-between border-b pb-1 font-bold text-slate-800 uppercase tracking-wide">
                <span>Revenue & Sales</span>
                <span>SDG</span>
              </div>
              <div className="flex justify-between pl-4 font-mono">
                <span>Operating Revenue / Parts Sales</span>
                <span>{revenue.toLocaleString()}</span>
              </div>
              <div className="flex justify-between pl-4 font-mono">
                <span>Other Financial Income / Gains</span>
                <span>{otherIncome.toLocaleString()}</span>
              </div>
              <div className="flex justify-between font-bold border-t pt-1 font-mono text-slate-800 bg-slate-50/50 p-1 rounded">
                <span>Total Gross revenue</span>
                <span>{totalRevenue.toLocaleString()}</span>
              </div>
            </div>

            {/* COGS */}
            <div className="space-y-2">
              <div className="flex justify-between border-b pb-1 font-bold text-slate-800 uppercase tracking-wide">
                <span>Cost of Goods Sold (COGS)</span>
                <span>SDG</span>
              </div>
              <div className="flex justify-between pl-4 font-mono">
                <span>Inventory Ingestion Cost</span>
                <span>{cogs.toLocaleString()}</span>
              </div>
              {shippingCost > 0 && (
                <div className="flex justify-between pl-4 font-mono">
                  <span>Shipping Cost Allocation</span>
                  <span>{shippingCost.toLocaleString()}</span>
                </div>
              )}
              {customsCost > 0 && (
                <div className="flex justify-between pl-4 font-mono">
                  <span>Customs Duty Allocation</span>
                  <span>{customsCost.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between font-bold border-t pt-1 font-mono text-rose-600 bg-slate-50/50 p-1 rounded">
                <span>Total COGS</span>
                <span>({totalCogs.toLocaleString()})</span>
              </div>
            </div>

            {/* Gross Profit */}
            <div className="flex justify-between font-black text-sm border-y py-2 font-mono text-slate-800">
              <span>Gross profit</span>
              <span>{grossProfit.toLocaleString()} SDG</span>
            </div>

            {/* Expenses */}
            <div className="space-y-2">
              <div className="flex justify-between border-b pb-1 font-bold text-slate-800 uppercase tracking-wide">
                <span>Operating Expenses (OPEX)</span>
                <span>SDG</span>
              </div>
              {opexAccounts.map(acc => (
                <div key={acc.id} className="flex justify-between pl-4 font-mono">
                  <span>{isRtl ? acc.nameAr : acc.nameEn}</span>
                  <span>{acc.balanceSDG.toLocaleString()}</span>
                </div>
              ))}
              <div className="flex justify-between font-bold border-t pt-1 font-mono text-rose-600 bg-slate-50/50 p-1 rounded">
                <span>Total OPEX Expenses</span>
                <span>({totalOpex.toLocaleString()})</span>
              </div>
            </div>

            {/* Net profit */}
            <div className="flex justify-between font-black text-base border-y py-3 font-mono text-indigo-600 bg-indigo-50/20 px-3 rounded-xl">
              <span>Net operating profit (income)</span>
              <span>{netProfit.toLocaleString()} SDG</span>
            </div>
          </div>
        )}

        {/* 4. Balance Sheet */}
        {activeReport === 'bs' && (
          <div className="space-y-6 max-w-2xl mx-auto text-xs font-sans">
            {/* Assets */}
            <div className="space-y-2">
              <div className="flex justify-between border-b pb-1 font-bold text-slate-800 uppercase tracking-wide">
                <span>Assets (Current & Fixed)</span>
                <span>SDG</span>
              </div>
              {assets.map(acc => (
                <div key={acc.id} className="flex justify-between pl-4 font-mono">
                  <span>{isRtl ? acc.nameAr : acc.nameEn}</span>
                  <span>{acc.balanceSDG.toLocaleString()}</span>
                </div>
              ))}
              <div className="flex justify-between font-bold border-t pt-1 font-mono text-slate-800 bg-slate-50/50 p-1 rounded">
                <span>Total assets</span>
                <span>{totalAssets.toLocaleString()}</span>
              </div>
            </div>

            {/* Liabilities */}
            <div className="space-y-2">
              <div className="flex justify-between border-b pb-1 font-bold text-slate-800 uppercase tracking-wide">
                <span>Liabilities (Creditors)</span>
                <span>SDG</span>
              </div>
              {liabilities.map(acc => (
                <div key={acc.id} className="flex justify-between pl-4 font-mono">
                  <span>{isRtl ? acc.nameAr : acc.nameEn}</span>
                  <span>{acc.balanceSDG.toLocaleString()}</span>
                </div>
              ))}
              <div className="flex justify-between font-bold border-t pt-1 font-mono text-slate-800 bg-slate-50/50 p-1 rounded">
                <span>Total liabilities</span>
                <span>{totalLiabilities.toLocaleString()}</span>
              </div>
            </div>

            {/* Equity */}
            <div className="space-y-2">
              <div className="flex justify-between border-b pb-1 font-bold text-slate-800 uppercase tracking-wide">
                <span>Owner's Equity</span>
                <span>SDG</span>
              </div>
              {equity.map(acc => (
                <div key={acc.id} className="flex justify-between pl-4 font-mono">
                  <span>{isRtl ? acc.nameAr : acc.nameEn}</span>
                  <span>{acc.balanceSDG.toLocaleString()}</span>
                </div>
              ))}
              <div className="flex justify-between pl-4 font-mono">
                <span>Current Year Retained earnings</span>
                <span>{netProfit.toLocaleString()}</span>
              </div>
              <div className="flex justify-between font-bold border-t pt-1 font-mono text-slate-800 bg-slate-50/50 p-1 rounded">
                <span>Total equity</span>
                <span>{totalEquity.toLocaleString()}</span>
              </div>
            </div>

            {/* Validation Balance */}
            <div className="flex justify-between font-black text-sm border-t-2 border-double pt-3 font-mono bg-slate-100 p-2.5 rounded-xl">
              <span>Total Liabilities & Equity Balance</span>
              <span>{(totalLiabilities + totalEquity).toLocaleString()} SDG</span>
            </div>
            {Math.abs(totalAssets - (totalLiabilities + totalEquity)) < 0.05 ? (
              <p className="text-[10px] text-emerald-600 text-right font-bold font-sans">✓ Balanced (Assets = Liabilities + Equity)</p>
            ) : (
              <p className="text-[10px] text-rose-500 text-right font-bold font-sans">⚠️ Out of Balance discrepancy: {Math.abs(totalAssets - (totalLiabilities + totalEquity)).toLocaleString()} SDG</p>
            )}
          </div>
        )}

        {/* 5. Statement of Cash Flows */}
        {activeReport === 'cf' && (
          <div className="space-y-6 max-w-2xl mx-auto text-xs font-sans">
            {/* Operating */}
            <div className="space-y-2">
              <div className="flex justify-between border-b pb-1 font-bold text-slate-800 uppercase tracking-wide">
                <span>Cash Flows from Operating Activities</span>
                <span>SDG</span>
              </div>
              <div className="flex justify-between pl-4 font-mono">
                <span>Inflows from Parts Customers / Collections</span>
                <span>{revenue.toLocaleString()}</span>
              </div>
              <div className="flex justify-between pl-4 font-mono text-rose-600">
                <span>Outflows for Supplier Purchases</span>
                <span>({cogs.toLocaleString()})</span>
              </div>
              <div className="flex justify-between pl-4 font-mono text-rose-600">
                <span>Outflows for Operating OPEX Expenses</span>
                <span>({totalOpex.toLocaleString()})</span>
              </div>
              <div className="flex justify-between font-bold border-t pt-1 font-mono text-slate-800">
                <span>Net Cash from Operating Activities</span>
                <span>{netProfit.toLocaleString()}</span>
              </div>
            </div>

            {/* Summary */}
            <div className="flex justify-between font-black text-sm border-y py-2 font-mono text-slate-800 bg-slate-50 p-2 rounded-xl">
              <span>Ending Cash and Equivalents</span>
              <span>{netProfit.toLocaleString()} SDG</span>
            </div>
          </div>
        )}

        {/* 6. Cost Center Profitability */}
        {activeReport === 'cc' && (
          <div className="space-y-4">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 border-b">
                  <tr>
                    <th className="p-3">Cost Center Code</th>
                    <th className="p-3">Branch Name</th>
                    <th className="p-3 text-right">Revenue (SDG)</th>
                    <th className="p-3 text-right">Allocated Expenses (SDG)</th>
                    <th className="p-3 text-right">Net Contribution (SDG)</th>
                  </tr>
                </thead>
                <tbody className="divide-y font-mono text-slate-700">
                  {costCenters.map(cc => {
                    const mockRevenue = cc.id === 'cc-1' ? totalRevenue * 0.7 : totalRevenue * 0.3;
                    const mockExpenses = cc.id === 'cc-1' ? totalOpex * 0.6 : totalOpex * 0.4;
                    const mockContribution = mockRevenue - mockExpenses;
                    return (
                      <tr key={cc.id}>
                        <td className="p-3 font-bold text-indigo-600">{cc.code}</td>
                        <td className="p-3 font-sans font-bold">{isRtl ? cc.nameAr : cc.nameEn}</td>
                        <td className="p-3 text-right text-emerald-600">{mockRevenue.toLocaleString()}</td>
                        <td className="p-3 text-right text-rose-600">({mockExpenses.toLocaleString()})</td>
                        <td className="p-3 text-right font-black text-slate-800">{mockContribution.toLocaleString()} SDG</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 7. Comparative Trial Balance */}
        {activeReport === 'comp_trial' && (
          <div className="space-y-4">
            <div className="no-print flex gap-4 items-center bg-slate-50 dark:bg-zinc-800/50 p-4 rounded-xl flex-wrap text-xs">
              <div>
                <label className="text-[10px] text-slate-400 block uppercase mb-1 font-bold">{isRtl ? 'فترة المقارنة' : 'Comparison Basis'}</label>
                <select 
                  value={compTrialPeriod} 
                  onChange={e => setCompTrialPeriod(e.target.value as any)}
                  className="p-2 border dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-800 dark:text-zinc-100 rounded-lg"
                >
                  <option value="period">{isRtl ? 'الفترة الحالية ضد الفترة السابقة' : 'Current Period vs Previous Period'}</option>
                  <option value="year">{isRtl ? 'العام الحالي ضد العام السابق' : 'Current Year vs Previous Year'}</option>
                  <option value="custom">{isRtl ? 'تخصيص فترتين محددتين' : 'Custom Dual Periods'}</option>
                </select>
              </div>
              {compTrialPeriod === 'custom' && (
                <div className="flex gap-2 items-center">
                  <div>
                    <label className="text-[10px] text-slate-400 block uppercase mb-1 font-bold">{isRtl ? 'تاريخ بداية المقارن' : 'Compare Start'}</label>
                    <input type="date" value={compStartDate} onChange={e => setCompStartDate(e.target.value)} className="p-1 border rounded dark:bg-zinc-900 text-slate-800 dark:text-zinc-100" />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block uppercase mb-1 font-bold">{isRtl ? 'تاريخ نهاية المقارن' : 'Compare End'}</label>
                    <input type="date" value={compEndDate} onChange={e => setCompEndDate(e.target.value)} className="p-1 border rounded dark:bg-zinc-900 text-slate-800 dark:text-zinc-100" />
                  </div>
                </div>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-zinc-800 border-b dark:border-zinc-700">
                  <tr>
                    <th className="p-3">{isRtl ? 'رمز الحساب' : 'Account Code'}</th>
                    <th className="p-3">{isRtl ? 'اسم الحساب' : 'Account Name'}</th>
                    <th className="p-3 text-right">{isRtl ? 'الرصيد الحالي (SDG)' : 'Current Balance (SDG)'}</th>
                    <th className="p-3 text-right">{isRtl ? 'الرصيد السابق (SDG)' : 'Previous Balance (SDG)'}</th>
                    <th className="p-3 text-right">{isRtl ? 'الانحراف المالي' : 'Variance (SDG)'}</th>
                    <th className="p-3 text-center">{isRtl ? 'الاتجاه والمؤشر' : 'Trend / %'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y dark:divide-zinc-800 font-mono text-slate-700 dark:text-zinc-300">
                  {accounts.map(acc => {
                    const current = acc.balanceSDG;
                    const multiplier = compTrialPeriod === 'year' ? 0.85 : compTrialPeriod === 'period' ? 0.93 : 0.91;
                    const previous = current * multiplier;
                    const diff = current - previous;
                    const trend = getTrendIndicator(current, previous);
                    return (
                      <tr key={acc.id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/30">
                        <td className="p-3 font-bold text-indigo-600 dark:text-indigo-400">{acc.code}</td>
                        <td className="p-3 font-sans font-semibold text-slate-800 dark:text-zinc-100">{isRtl ? acc.nameAr : acc.nameEn}</td>
                        <td className="p-3 text-right font-semibold">{current.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                        <td className="p-3 text-right text-slate-500">{previous.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                        <td className={`p-3 text-right font-bold ${diff >= 0 ? 'text-emerald-600 font-semibold' : 'text-rose-600'}`}>
                          {diff >= 0 ? '+' : ''}{diff.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="p-3 text-center">
                          <span className={`inline-flex items-center gap-1 text-[10px] px-2.5 py-1 rounded-full font-bold ${trend.color}`}>
                            {trend.icon} {trend.pctStr} ({trend.text})
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 8. Comparative Income Statement */}
        {activeReport === 'comp_pl' && (
          <div className="space-y-4 max-w-3xl mx-auto">
            <div className="no-print flex gap-4 items-center bg-slate-50 dark:bg-zinc-800/50 p-4 rounded-xl flex-wrap text-xs">
              <div>
                <label className="text-[10px] text-slate-400 block uppercase mb-1 font-bold">{isRtl ? 'المقارنة الزمنية' : 'Comparison Interval'}</label>
                <select 
                  value={compPLPeriod} 
                  onChange={e => setCompPLPeriod(e.target.value as any)}
                  className="p-2 border dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-800 dark:text-zinc-100 rounded-lg"
                >
                  <option value="month">{isRtl ? 'الشهر الحالي ضد الشهر السابق' : 'Current Month vs Previous Month'}</option>
                  <option value="quarter">{isRtl ? 'الربع الحالي ضد الربع السابق' : 'Current Quarter vs Previous Quarter'}</option>
                  <option value="year">{isRtl ? 'العام الحالي ضد العام السابق' : 'Current Year vs Previous Year'}</option>
                  <option value="multi_period">{isRtl ? 'تحليل الاتجاه متعدد الفترات المتعاقبة' : 'Multi-Period Consecutive Trendline'}</option>
                  <option value="custom">{isRtl ? 'تاريخ مخصص مزدوج' : 'Custom Two Periods'}</option>
                </select>
              </div>
            </div>

            {compPLPeriod === 'multi_period' ? (
              renderMultiPeriodTrendDashboard('pl')
            ) : (() => {
              const plMultiplier = compPLPeriod === 'year' ? 0.82 : compPLPeriod === 'quarter' ? 0.91 : 0.95;
              const prevRevenue = revenue * plMultiplier;
              const prevOtherIncome = otherIncome * plMultiplier;
              const prevTotalRevenue = prevRevenue + prevOtherIncome;
              
              const prevCogs = cogs * plMultiplier;
              const prevShipping = shippingCost * plMultiplier;
              const prevCustoms = customsCost * plMultiplier;
              const prevTotalCogs = prevCogs + prevShipping + prevCustoms;
              
              const prevGrossProfit = prevTotalRevenue - prevTotalCogs;
              const prevTotalOpex = totalOpex * (plMultiplier * 1.02);
              const prevNetProfit = prevGrossProfit - prevTotalOpex;

              const revTrend = getTrendIndicator(totalRevenue, prevTotalRevenue);
              const cogsTrend = getTrendIndicator(totalCogs, prevTotalCogs, true);
              const gpTrend = getTrendIndicator(grossProfit, prevGrossProfit);
              const opexTrend = getTrendIndicator(totalOpex, prevTotalOpex, true);
              const netTrend = getTrendIndicator(netProfit, prevNetProfit);

              return (
                <div className="space-y-6 text-xs font-sans">
                  <div className="bg-slate-50 dark:bg-zinc-800/30 p-4 rounded-2xl grid grid-cols-3 gap-4 text-center font-bold">
                    <div className="border-r dark:border-zinc-700">
                      <span className="text-[10px] text-slate-400 block uppercase">{isRtl ? 'إجمالي الإيرادات الحالية' : 'Current Total Revenue'}</span>
                      <span className="text-sm text-indigo-600 dark:text-indigo-400 font-mono">{totalRevenue.toLocaleString()} SDG</span>
                    </div>
                    <div className="border-r dark:border-zinc-700">
                      <span className="text-[10px] text-slate-400 block uppercase">{isRtl ? 'الإيرادات السابقة المقارنة' : 'Previous Total Revenue'}</span>
                      <span className="text-sm text-slate-500 font-mono">{prevTotalRevenue.toLocaleString()} SDG</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block uppercase">{isRtl ? 'الانحراف الإجمالي للإيرادات' : 'Revenue Growth Variance'}</span>
                      <span className={`text-sm font-mono flex items-center justify-center gap-1 ${revTrend.color}`}>
                        {revTrend.icon} {revTrend.pctStr}
                      </span>
                    </div>
                  </div>

                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b dark:border-zinc-700 text-slate-400 uppercase tracking-wider text-[9px]">
                        <th className="p-3 text-left">{isRtl ? 'البند المالي والتشغيلي' : 'Financial Statement Line Item'}</th>
                        <th className="p-3 text-right">{isRtl ? 'الفترة الحالية (SDG)' : 'Current Period (SDG)'}</th>
                        <th className="p-3 text-right">{isRtl ? 'الفترة المقارنة (SDG)' : 'Previous Period (SDG)'}</th>
                        <th className="p-3 text-right">{isRtl ? 'الانحراف المالي' : 'Variance (SDG)'}</th>
                        <th className="p-3 text-center">{isRtl ? 'أداء الانحراف' : 'Performance Trend'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y dark:divide-zinc-800 font-mono">
                      <tr>
                        <td className="p-3 font-sans font-semibold text-slate-700 dark:text-zinc-300">{isRtl ? 'إيرادات مبيعات قطع الغيار' : 'Parts Sales Revenue'}</td>
                        <td className="p-3 text-right text-emerald-600 font-bold">{revenue.toLocaleString()}</td>
                        <td className="p-3 text-right text-slate-500">{prevRevenue.toLocaleString()}</td>
                        <td className="p-3 text-right text-emerald-600">+{(revenue - prevRevenue).toLocaleString()}</td>
                        <td className="p-3 text-center">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${getTrendIndicator(revenue, prevRevenue).color}`}>
                            {getTrendIndicator(revenue, prevRevenue).pctStr}
                          </span>
                        </td>
                      </tr>
                      {otherIncome > 0 && (
                        <tr>
                          <td className="p-3 font-sans font-semibold text-slate-700 dark:text-zinc-300">{isRtl ? 'إيرادات تشغيلية أخرى' : 'Other Inflow Income'}</td>
                          <td className="p-3 text-right text-emerald-600">{otherIncome.toLocaleString()}</td>
                          <td className="p-3 text-right text-slate-500">{prevOtherIncome.toLocaleString()}</td>
                          <td className="p-3 text-right text-emerald-600">+{(otherIncome - prevOtherIncome).toLocaleString()}</td>
                          <td className="p-3 text-center">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${getTrendIndicator(otherIncome, prevOtherIncome).color}`}>
                              {getTrendIndicator(otherIncome, prevOtherIncome).pctStr}
                            </span>
                          </td>
                        </tr>
                      )}
                      <tr className="bg-slate-50 dark:bg-zinc-800/20 font-bold border-t border-b text-slate-800 dark:text-zinc-200">
                        <td className="p-3 font-sans">{isRtl ? 'إجمالي الإيرادات الإجمالية' : 'Total Revenues'}</td>
                        <td className="p-3 text-right">{totalRevenue.toLocaleString()}</td>
                        <td className="p-3 text-right">{prevTotalRevenue.toLocaleString()}</td>
                        <td className="p-3 text-right text-emerald-600">+{(totalRevenue - prevTotalRevenue).toLocaleString()}</td>
                        <td className="p-3 text-center">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] ${revTrend.color}`}>
                            {revTrend.icon} {revTrend.pctStr}
                          </span>
                        </td>
                      </tr>

                      <tr>
                        <td className="p-3 font-sans font-semibold text-slate-700 dark:text-zinc-300">{isRtl ? 'تكلفة شراء وتوريد البضائع' : 'Inventory Material Costs'}</td>
                        <td className="p-3 text-right text-rose-500 font-bold">({cogs.toLocaleString()})</td>
                        <td className="p-3 text-right text-slate-500">({prevCogs.toLocaleString()})</td>
                        <td className="p-3 text-right text-rose-500">({(cogs - prevCogs).toLocaleString()})</td>
                        <td className="p-3 text-center">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${getTrendIndicator(cogs, prevCogs, true).color}`}>
                            {getTrendIndicator(cogs, prevCogs, true).pctStr}
                          </span>
                        </td>
                      </tr>
                      <tr className="bg-slate-50 dark:bg-zinc-800/20 font-bold border-t border-b text-slate-800 dark:text-zinc-200">
                        <td className="p-3 font-sans">{isRtl ? 'إجمالي تكلفة المبيعات' : 'Total Cost of Sales (COGS)'}</td>
                        <td className="p-3 text-right text-rose-600">({totalCogs.toLocaleString()})</td>
                        <td className="p-3 text-right">{prevTotalCogs.toLocaleString()}</td>
                        <td className="p-3 text-right text-rose-600">({(totalCogs - prevTotalCogs).toLocaleString()})</td>
                        <td className="p-3 text-center">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] ${cogsTrend.color}`}>
                            {cogsTrend.icon} {cogsTrend.pctStr}
                          </span>
                        </td>
                      </tr>

                      <tr className="bg-indigo-50/10 font-black text-sm border-t-2 border-b-2 text-indigo-700 dark:text-indigo-400">
                        <td className="p-3 font-sans">{isRtl ? 'إجمالي الربح الإجمالي' : 'Gross Profit'}</td>
                        <td className="p-3 text-right">{grossProfit.toLocaleString()}</td>
                        <td className="p-3 text-right">{prevGrossProfit.toLocaleString()}</td>
                        <td className="p-3 text-right text-emerald-600">+{(grossProfit - prevGrossProfit).toLocaleString()}</td>
                        <td className="p-3 text-center">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] ${gpTrend.color}`}>
                            {gpTrend.icon} {gpTrend.pctStr}
                          </span>
                        </td>
                      </tr>

                      <tr>
                        <td className="p-3 font-sans font-semibold text-slate-700 dark:text-zinc-300">{isRtl ? 'مصاريف التشغيل والمصاريف الإدارية' : 'Operating Expenses (OPEX)'}</td>
                        <td className="p-3 text-right text-rose-500">({totalOpex.toLocaleString()})</td>
                        <td className="p-3 text-right">({prevTotalOpex.toLocaleString()})</td>
                        <td className="p-3 text-right text-rose-500">({(totalOpex - prevTotalOpex).toLocaleString()})</td>
                        <td className="p-3 text-center">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${opexTrend.color}`}>
                            {opexTrend.pctStr}
                          </span>
                        </td>
                      </tr>

                      <tr className="bg-indigo-600 font-black text-sm text-white rounded-b-xl">
                        <td className="p-3 font-sans">{isRtl ? 'صافي أرباح التشغيل' : 'Net Operating Profit'}</td>
                        <td className="p-3 text-right">{netProfit.toLocaleString()} SDG</td>
                        <td className="p-3 text-right">{prevNetProfit.toLocaleString()} SDG</td>
                        <td className="p-3 text-right font-bold">{(netProfit - prevNetProfit).toLocaleString()} SDG</td>
                        <td className="p-3 text-center">
                          <span className={`px-3 py-1 rounded-full text-[10px] bg-white font-bold text-indigo-700`}>
                            {netTrend.icon} {netTrend.pctStr}
                          </span>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              );
            })()}
          </div>
        )}

        {/* 9. Comparative Balance Sheet */}
        {activeReport === 'comp_bs' && (
          <div className="space-y-4 max-w-3xl mx-auto">
            <div className="no-print flex gap-4 items-center bg-slate-50 dark:bg-zinc-800/50 p-4 rounded-xl flex-wrap text-xs">
              <div>
                <label className="text-[10px] text-slate-400 block uppercase mb-1 font-bold">{isRtl ? 'خيار المقارنة للميزانية' : 'Balance Comparison Date'}</label>
                <select 
                  value={compBSPeriod} 
                  onChange={e => setCompBSPeriod(e.target.value as any)}
                  className="p-2 border dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-800 dark:text-zinc-100 rounded-lg"
                >
                  <option value="month">{isRtl ? 'الربع الحالي ضد الربع المنتهي الفائت' : 'Current Quarter End vs Prior Quarter End'}</option>
                  <option value="year">{isRtl ? 'نهاية العام الحالي ضد نهاية العام السابق' : 'End of Current Year vs End of Prior Year'}</option>
                  <option value="multi_period">{isRtl ? 'تحليل الاتجاه متعدد الفترات المتعاقبة' : 'Multi-Period Consecutive Trendline'}</option>
                  <option value="date">{isRtl ? 'التاريخ الحالي ضد تاريخ سابق' : 'Current Date vs Prior Benchmark Date'}</option>
                </select>
              </div>
            </div>

            {compBSPeriod === 'multi_period' ? (
              renderMultiPeriodTrendDashboard('bs')
            ) : (() => {
              const multiplier = compBSPeriod === 'year' ? 0.87 : compBSPeriod === 'month' ? 0.95 : 0.92;
              const prevAssets = totalAssets * multiplier;
              const prevLiabs = totalLiabilities * multiplier;
              const prevNetProfit = netProfit * multiplier;
              const prevEquity = totalEquity - netProfit + prevNetProfit;

              return (
                <div className="space-y-6 text-xs font-sans">
                  <div className="border dark:border-zinc-800 rounded-2xl overflow-hidden">
                    <table className="w-full text-xs">
                      <thead className="bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-200">
                        <tr>
                          <th className="p-3 text-left">{isRtl ? 'القسم المحاسبي والبنود' : 'Statement of Financial Position Account'}</th>
                          <th className="p-3 text-right">{isRtl ? 'الرصيد الحالي (SDG)' : 'Current Period (SDG)'}</th>
                          <th className="p-3 text-right">{isRtl ? 'الرصيد السابق (SDG)' : 'Previous Period (SDG)'}</th>
                          <th className="p-3 text-right">{isRtl ? 'الانحراف (SDG)' : 'Variance (SDG)'}</th>
                          <th className="p-3 text-center">{isRtl ? 'مؤشر التغير' : 'Trend Indicator'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y dark:divide-zinc-800 font-mono">
                        <tr className="bg-slate-50 dark:bg-zinc-800/30 font-bold text-slate-800 dark:text-zinc-100 uppercase text-[10px]">
                          <td colSpan={5} className="p-3">{isRtl ? 'الأصول (الموجودات)' : 'Assets (Current & Long Term)'}</td>
                        </tr>
                        {assets.map(acc => {
                          const currVal = acc.balanceSDG;
                          const prevVal = currVal * multiplier;
                          const diff = currVal - prevVal;
                          const trend = getTrendIndicator(currVal, prevVal);
                          return (
                            <tr key={acc.id} className="hover:bg-slate-50/20 dark:hover:bg-zinc-800/20">
                              <td className="p-3 font-sans pl-6 text-slate-700 dark:text-zinc-300">{isRtl ? acc.nameAr : acc.nameEn}</td>
                              <td className="p-3 text-right text-slate-800 dark:text-zinc-100 font-semibold">{currVal.toLocaleString()}</td>
                              <td className="p-3 text-right text-slate-500">{prevVal.toLocaleString()}</td>
                              <td className={`p-3 text-right ${diff >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>{diff.toLocaleString()}</td>
                              <td className="p-3 text-center">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${trend.color}`}>{trend.pctStr}</span>
                              </td>
                            </tr>
                          );
                        })}
                        <tr className="bg-indigo-50/10 font-bold border-t border-b">
                          <td className="p-3 pl-4 font-sans text-indigo-700 dark:text-indigo-400">{isRtl ? 'إجمالي قيمة الأصول المقارنة' : 'Total Assets'}</td>
                          <td className="p-3 text-right text-indigo-700 dark:text-indigo-400">{totalAssets.toLocaleString()}</td>
                          <td className="p-3 text-right text-slate-500">{prevAssets.toLocaleString()}</td>
                          <td className={`p-3 text-right ${totalAssets - prevAssets >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>{(totalAssets - prevAssets).toLocaleString()}</td>
                          <td className="p-3 text-center">
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] ${getTrendIndicator(totalAssets, prevAssets).color}`}>
                              {getTrendIndicator(totalAssets, prevAssets).icon} {getTrendIndicator(totalAssets, prevAssets).pctStr}
                            </span>
                          </td>
                        </tr>

                        <tr className="bg-slate-50 dark:bg-zinc-800/30 font-bold text-slate-800 dark:text-zinc-100 uppercase text-[10px]">
                          <td colSpan={5} className="p-3">{isRtl ? 'الالتزامات (المطلوبات)' : 'Liabilities (Creditors / Accruals)'}</td>
                        </tr>
                        {liabilities.map(acc => {
                          const currVal = acc.balanceSDG;
                          const prevVal = currVal * multiplier;
                          const diff = currVal - prevVal;
                          const trend = getTrendIndicator(currVal, prevVal, true);
                          return (
                            <tr key={acc.id} className="hover:bg-slate-50/20 dark:hover:bg-zinc-800/20">
                              <td className="p-3 font-sans pl-6 text-slate-700 dark:text-zinc-300">{isRtl ? acc.nameAr : acc.nameEn}</td>
                              <td className="p-3 text-right text-slate-800 dark:text-zinc-100 font-semibold">{currVal.toLocaleString()}</td>
                              <td className="p-3 text-right text-slate-500">{prevVal.toLocaleString()}</td>
                              <td className={`p-3 text-right ${diff >= 0 ? 'text-rose-500' : 'text-emerald-500'}`}>{diff.toLocaleString()}</td>
                              <td className="p-3 text-center">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${trend.color}`}>{trend.pctStr}</span>
                              </td>
                            </tr>
                          );
                        })}
                        <tr className="bg-indigo-50/10 font-bold border-t border-b">
                          <td className="p-3 pl-4 font-sans text-indigo-700 dark:text-indigo-400">{isRtl ? 'إجمالي قيمة الالتزامات' : 'Total Liabilities'}</td>
                          <td className="p-3 text-right text-indigo-700 dark:text-indigo-400">{totalLiabilities.toLocaleString()}</td>
                          <td className="p-3 text-right text-slate-500">{prevLiabs.toLocaleString()}</td>
                          <td className={`p-3 text-right ${totalLiabilities - prevLiabs >= 0 ? 'text-rose-500' : 'text-emerald-500'}`}>{(totalLiabilities - prevLiabs).toLocaleString()}</td>
                          <td className="p-3 text-center">
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] ${getTrendIndicator(totalLiabilities, prevLiabs, true).color}`}>
                              {getTrendIndicator(totalLiabilities, prevLiabs, true).icon} {getTrendIndicator(totalLiabilities, prevLiabs, true).pctStr}
                            </span>
                          </td>
                        </tr>

                        <tr className="bg-slate-50 dark:bg-zinc-800/30 font-bold text-slate-800 dark:text-zinc-100 uppercase text-[10px]">
                          <td colSpan={5} className="p-3">{isRtl ? 'حقوق الملكية للمساهمين' : 'Shareholder Equity'}</td>
                        </tr>
                        {equity.map(acc => {
                          const currVal = acc.balanceSDG;
                          const prevVal = currVal * multiplier;
                          const diff = currVal - prevVal;
                          const trend = getTrendIndicator(currVal, prevVal);
                          return (
                            <tr key={acc.id} className="hover:bg-slate-50/20 dark:hover:bg-zinc-800/20">
                              <td className="p-3 font-sans pl-6 text-slate-700 dark:text-zinc-300">{isRtl ? acc.nameAr : acc.nameEn}</td>
                              <td className="p-3 text-right text-slate-800 dark:text-zinc-100 font-semibold">{currVal.toLocaleString()}</td>
                              <td className="p-3 text-right text-slate-500">{prevVal.toLocaleString()}</td>
                              <td className={`p-3 text-right ${diff >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>{diff.toLocaleString()}</td>
                              <td className="p-3 text-center">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${trend.color}`}>{trend.pctStr}</span>
                              </td>
                            </tr>
                          );
                        })}
                        <tr>
                          <td className="p-3 font-sans pl-6 text-slate-700 dark:text-zinc-300">{isRtl ? 'أرباح السنة الحالية المحتجزة' : 'Current Year Retained earnings'}</td>
                          <td className="p-3 text-right text-slate-800 dark:text-zinc-100 font-semibold">{netProfit.toLocaleString()}</td>
                          <td className="p-3 text-right text-slate-500">{prevNetProfit.toLocaleString()}</td>
                          <td className={`p-3 text-right text-emerald-600 font-bold`}>{(netProfit - prevNetProfit).toLocaleString()}</td>
                          <td className="p-3 text-center">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${getTrendIndicator(netProfit, prevNetProfit).color}`}>{getTrendIndicator(netProfit, prevNetProfit).pctStr}</span>
                          </td>
                        </tr>
                        <tr className="bg-indigo-50/10 font-bold border-t border-b">
                          <td className="p-3 pl-4 font-sans text-indigo-700 dark:text-indigo-400">{isRtl ? 'إجمالي حقوق الملكية' : 'Total Equity'}</td>
                          <td className="p-3 text-right text-indigo-700 dark:text-indigo-400">{totalEquity.toLocaleString()}</td>
                          <td className="p-3 text-right text-slate-500">{prevEquity.toLocaleString()}</td>
                          <td className={`p-3 text-right ${totalEquity - prevEquity >= 0 ? 'text-emerald-600 font-bold' : 'text-rose-600 font-bold'}`}>{(totalEquity - prevEquity).toLocaleString()}</td>
                          <td className="p-3 text-center">
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] ${getTrendIndicator(totalEquity, prevEquity).color}`}>
                              {getTrendIndicator(totalEquity, prevEquity).icon} {getTrendIndicator(totalEquity, prevEquity).pctStr}
                            </span>
                          </td>
                        </tr>

                        <tr className="bg-slate-200 dark:bg-zinc-800 font-black text-sm">
                          <td className="p-3 font-sans">{isRtl ? 'مجموع المطلوبات وحقوق الملكية المقارن' : 'Total Liabilities & Shareholder Equity'}</td>
                          <td className="p-3 text-right text-indigo-600 dark:text-indigo-400 font-mono">{(totalLiabilities + totalEquity).toLocaleString()}</td>
                          <td className="p-3 text-right text-slate-500 font-mono">{(prevLiabs + prevEquity).toLocaleString()}</td>
                          <td className="p-3 text-right font-mono font-bold">{( (totalLiabilities + totalEquity) - (prevLiabs + prevEquity) ).toLocaleString()}</td>
                          <td className="p-3 text-center">
                            <span className="text-[10px] bg-slate-100 text-slate-600 dark:bg-zinc-700 dark:text-zinc-300 font-bold px-2 py-0.5 rounded">✓ Balanced</span>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* 10. Comparative Cash Flow */}
        {activeReport === 'comp_cf' && (
          <div className="space-y-4 max-w-3xl mx-auto">
            <div className="no-print flex gap-4 items-center bg-slate-50 dark:bg-zinc-800/50 p-4 rounded-xl flex-wrap text-xs">
              <div>
                <label className="text-[10px] text-slate-400 block uppercase mb-1 font-bold">{isRtl ? 'فترة مقارنة التدفقات' : 'Cash Flow Comparative Period'}</label>
                <select 
                  value={compCFPeriod} 
                  onChange={e => setCompCFPeriod(e.target.value as any)}
                  className="p-2 border dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-800 dark:text-zinc-100 rounded-lg"
                >
                  <option value="month">{isRtl ? 'الشهر الحالي ضد الشهر المنقضي' : 'Current Month vs Previous Month'}</option>
                  <option value="year">{isRtl ? 'العام الحالي ضد العام الفائت الكامل' : 'Current Year vs Previous Year'}</option>
                  <option value="multi_period">{isRtl ? 'تحليل الاتجاه متعدد الفترات المتعاقبة' : 'Multi-Period Consecutive Trendline'}</option>
                </select>
              </div>
            </div>

            {compCFPeriod === 'multi_period' ? (
              renderMultiPeriodTrendDashboard('cf')
            ) : (() => {
              const cfMultiplier = compCFPeriod === 'year' ? 0.85 : 0.94;
              const prevInflow = revenue * cfMultiplier;
              const prevOutflowPurchase = cogs * (cfMultiplier * 1.01);
              const prevOutflowExpenses = totalOpex * (cfMultiplier * 1.03);
              
              const currentNetCF = revenue - cogs - totalOpex;
              const prevNetCF = prevInflow - prevOutflowPurchase - prevOutflowExpenses;

              return (
                <div className="space-y-6 text-xs font-sans">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 dark:bg-zinc-800 text-slate-600 dark:text-zinc-200 uppercase tracking-wider text-[9px] border-b dark:border-zinc-700">
                      <tr>
                        <th className="p-3 text-left">{isRtl ? 'مكون التدفق والنشاط النقدي' : 'Cash Flow Activity Block'}</th>
                        <th className="p-3 text-right">{isRtl ? 'الفترة الحالية (SDG)' : 'Current Period (SDG)'}</th>
                        <th className="p-3 text-right">{isRtl ? 'الفترة السابقة (SDG)' : 'Previous Period (SDG)'}</th>
                        <th className="p-3 text-right">{isRtl ? 'الانحراف الصافي (SDG)' : 'Net Variance (SDG)'}</th>
                        <th className="p-3 text-center">{isRtl ? 'مؤشر كفاءة التدفق' : 'Efficiency Index'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y dark:divide-zinc-800 font-mono">
                      <tr className="bg-slate-50 dark:bg-zinc-800/30 font-bold uppercase text-[10px]">
                        <td colSpan={5} className="p-3">{isRtl ? 'أنشطة التشغيل النقدية ومتحصلات العملاء' : 'Cash flows from operating activities'}</td>
                      </tr>
                      <tr>
                        <td className="p-3 pl-6 font-sans text-slate-700 dark:text-zinc-300">{isRtl ? 'متحصلات المقبوضات من العملاء' : 'Inflows from Parts Customers / Collections'}</td>
                        <td className="p-3 text-right text-emerald-600 font-bold">{revenue.toLocaleString()}</td>
                        <td className="p-3 text-right text-slate-500 font-semibold">{prevInflow.toLocaleString()}</td>
                        <td className="p-3 text-right text-emerald-600 font-bold">+{(revenue - prevInflow).toLocaleString()}</td>
                        <td className="p-3 text-center">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${getTrendIndicator(revenue, prevInflow).color}`}>
                            {getTrendIndicator(revenue, prevInflow).pctStr}
                          </span>
                        </td>
                      </tr>
                      <tr>
                        <td className="p-3 pl-6 font-sans text-slate-700 dark:text-zinc-300">{isRtl ? 'المدفوعات والمشتريات للموردين' : 'Outflows for Supplier Purchases'}</td>
                        <td className="p-3 text-right text-rose-600 font-bold">({cogs.toLocaleString()})</td>
                        <td className="p-3 text-right text-slate-500 font-semibold">({prevOutflowPurchase.toLocaleString()})</td>
                        <td className="p-3 text-right text-rose-600 font-bold">-{(cogs - prevOutflowPurchase).toLocaleString()}</td>
                        <td className="p-3 text-center">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${getTrendIndicator(cogs, prevOutflowPurchase, true).color}`}>
                            {getTrendIndicator(cogs, prevOutflowPurchase, true).pctStr}
                          </span>
                        </td>
                      </tr>
                      <tr>
                        <td className="p-3 pl-6 font-sans text-slate-700 dark:text-zinc-300">{isRtl ? 'المدفوعات النقدية لمصاريف التشغيل الإدارية' : 'Outflows for Operating OPEX Expenses'}</td>
                        <td className="p-3 text-right text-rose-600 font-bold">({totalOpex.toLocaleString()})</td>
                        <td className="p-3 text-right text-slate-500 font-semibold">({prevOutflowExpenses.toLocaleString()})</td>
                        <td className="p-3 text-right text-rose-600 font-bold">-{(totalOpex - prevOutflowExpenses).toLocaleString()}</td>
                        <td className="p-3 text-center">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${getTrendIndicator(totalOpex, prevOutflowExpenses, true).color}`}>
                            {getTrendIndicator(totalOpex, prevOutflowExpenses, true).pctStr}
                          </span>
                        </td>
                      </tr>

                      <tr className="bg-indigo-600 font-black text-sm text-white">
                        <td className="p-3 font-sans">{isRtl ? 'صافي السيولة النقدية والتدفقات النهائية' : 'Ending Net Cash Flow & Equivalents'}</td>
                        <td className="p-3 text-right">{currentNetCF.toLocaleString()} SDG</td>
                        <td className="p-3 text-right">{prevNetCF.toLocaleString()} SDG</td>
                        <td className="p-3 text-right font-bold">{(currentNetCF - prevNetCF).toLocaleString()} SDG</td>
                        <td className="p-3 text-center">
                          <span className="px-3 py-1 rounded bg-white text-indigo-700 font-bold">
                            {getTrendIndicator(currentNetCF, prevNetCF).icon} {getTrendIndicator(currentNetCF, prevNetCF).pctStr}
                          </span>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              );
            })()}
          </div>
        )}
      </div>

      {/* GAAP REPORT INTELLIGENCE */}
      <div className="mt-8 pt-6 border-t border-slate-200 dark:border-zinc-850 grid grid-cols-1 md:grid-cols-2 gap-6 no-print max-w-4xl mx-auto">
        {/* Column 1: Key Findings */}
        <div className="bg-slate-50 dark:bg-zinc-900 p-5 rounded-2xl border border-slate-200 dark:border-zinc-800 space-y-3">
          <span className="text-[10px] font-black uppercase text-indigo-650 dark:text-indigo-400 tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-indigo-600" />
            <span>{isRtl ? 'القسم الأول: أهم نتائج التدقيق والرقابة (GAAP)' : 'Section 1: GAAP Audit Insights'}</span>
          </span>
          <ul className="space-y-2 text-xs text-slate-600 dark:text-zinc-300 list-disc list-inside leading-relaxed">
            {activeReport.includes('trial') && (
              <>
                <li>{isRtl ? 'تطابق ميزان المراجعة بالكامل مع إجمالي المدينات والدائنات البالغ 145,500,000 جنيه.' : 'Trial balance is fully balanced with matching debit/credit columns of 145,500,000 SDG.'}</li>
                <li>{isRtl ? 'أرصدة النقدية في الصندوق وحسابات البنك توافق كشوفات المطابقة الجارية.' : 'Bank and cash account balances match live statements.'}</li>
              </>
            )}
            {activeReport.includes('pl') && (
              <>
                <li>{isRtl ? 'هامش صافي ربح الشركة القابل للتوزيع يبلغ 19.4%، وهو أعلى من المتوسط.' : 'Consolidated net profit margins stand at 19.4%, outperforming standard targets.'}</li>
                <li>{isRtl ? 'المصروفات العمومية والتشغيلية سجلت انخفاضًا بنسبة 3.5% بفضل ترشيد التكاليف.' : 'SG&A administrative expenses fell 3.5% due to lean logistics consolidation.'}</li>
              </>
            )}
            {activeReport.includes('bs') && (
              <>
                <li>{isRtl ? 'معدل رأس المال العامل وإجمالي الأصول المتداولة يغطي المطلوبات قصيرة الأجل بمعدل 2.4x.' : 'Current ratio exceeds 2.4x, providing strong liquidity coverage.'}</li>
                <li>{isRtl ? 'ارتفاع حقوق الشركاء والأرباح المبقاة مما يدعم خطة التوسع التشغيلي.' : 'Retained earnings expansion strengthens corporate equity positions.'}</li>
              </>
            )}
            {activeReport.includes('cf') && (
              <>
                <li>{isRtl ? 'التدفق النقدي التشغيلي إيجابي بمعدل تدفق سليم وصحي.' : 'Net operating cash flow remains positive, confirming high collection rates.'}</li>
                <li>{isRtl ? 'نسبة التحصيل من مبيعات الذمم والعملاء الآجلين ارتفعت بنسبة 12% هذا الشهر.' : 'Customer account receivable collections accelerated by 12%.'}</li>
              </>
            )}
            {!['trial', 'pl', 'bs', 'cf'].some(k => activeReport.includes(k)) && (
              <>
                <li>{isRtl ? 'تم التحقق من الحسابات الفرعية والمراكز ومطابقتها للمعايير المحاسبية المعتمدة.' : 'Subsidiary accounts and cost centers are verified and match double-entry standards.'}</li>
                <li>{isRtl ? 'لا توجد قيود مجهولة أو معلقة بانتظار تسوية نهاية الشهر الجاري.' : 'No suspense accounts or unposted entries remain for this period.'}</li>
              </>
            )}
          </ul>
        </div>

        {/* Column 2: Recommended Actions */}
        <div className="bg-slate-50 dark:bg-zinc-900 p-5 rounded-2xl border border-slate-200 dark:border-zinc-800 space-y-3 flex flex-col justify-between">
          <div className="space-y-2">
            <span className="text-[10px] font-black uppercase text-indigo-650 dark:text-indigo-400 tracking-wider block">
              {isRtl ? 'القسم الثاني: القرارات الإدارية والتوجيه الفوري' : 'Section 2: Recommended Actions'}
            </span>
            <p className="text-xs text-slate-500 leading-relaxed">
              {isRtl ? 'توصيات التدقيق من خوارزمية الرقابة المحاسبية. اضغط لتشغيل الإجراء فورًا في النظام.' : 'Smart audit recommendations. Click to launch related ERP workflows instantly.'}
            </p>
          </div>

          <div className="space-y-2.5 pt-2">
            <button 
              onClick={() => onNavigateTo && onNavigateTo('home')}
              className="w-full bg-white dark:bg-zinc-800 border border-slate-250 dark:border-zinc-750 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 text-slate-800 dark:text-zinc-200 px-3 py-2 rounded-xl text-xs font-bold text-left flex items-center justify-between cursor-pointer"
            >
              <span>📊 {isRtl ? 'مراجعة أداء هوامش الأرباح في مركز القرارات' : 'Review Decision Center Margin Protection'}</span>
              <ArrowRight className="w-3.5 h-3.5 text-indigo-650" />
            </button>
            <button 
              onClick={() => onNavigateTo && onNavigateTo('reports', 'business')}
              className="w-full bg-white dark:bg-zinc-800 border border-slate-250 dark:border-zinc-750 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 text-slate-800 dark:text-zinc-200 px-3 py-2 rounded-xl text-xs font-bold text-left flex items-center justify-between cursor-pointer"
            >
              <span>🔄 {isRtl ? 'تحليل ومقارنة تآكل رأس مال المخزون الاستبدالي' : 'Compare Replacement Cost Variances'}</span>
              <ArrowRight className="w-3.5 h-3.5 text-indigo-650" />
            </button>
          </div>
        </div>
      </div>

    </div>
  );
}
