/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Product, 
  Supplier, 
  Customer, 
  SaleOrder, 
  ExchangeRates, 
  BackupEntry 
} from '../types';
import { 
  Brain, 
  Sparkles, 
  AlertTriangle, 
  TrendingUp, 
  UserCheck, 
  Archive, 
  Download, 
  Upload, 
  Database, 
  History, 
  Trash2, 
  Check, 
  FileSpreadsheet,
  Workflow,
  AlertCircle
} from 'lucide-react';

interface IntelligenceHubProps {
  products: Product[];
  suppliers: Supplier[];
  customers: Customer[];
  saleOrders: SaleOrder[];
  exchangeRates: ExchangeRates;
  backups: BackupEntry[];
  isRtl: boolean;
  onAddBackup: (b: BackupEntry) => void;
  onRestoreBackup: (backupString: string) => void;
  onDeleteBackup: (id: string) => void;
  onImportProducts: (prods: Product[]) => void;
  onImportSuppliers: (sups: Supplier[]) => void;
  onImportCustomers: (custs: Customer[]) => void;
}

export default function IntelligenceHub({
  products,
  suppliers,
  customers,
  saleOrders,
  exchangeRates,
  backups,
  isRtl,
  onAddBackup,
  onRestoreBackup,
  onDeleteBackup,
  onImportProducts,
  onImportSuppliers,
  onImportCustomers,
}: IntelligenceHubProps) {
  const [activeTab, setActiveTab] = useState<'recommendations' | 'duplicates' | 'import_export' | 'backup'>('recommendations');

  // Excel mapping state
  const [importEntity, setImportEntity] = useState<'products' | 'suppliers' | 'customers'>('products');
  const [mockFileContent, setMockFileContent] = useState('');
  const [mappedFields, setMappedFields] = useState<Record<string, string>>({
    'partNumber': 'Part No',
    'nameEn': 'Item Title English',
    'purchasePrice': 'Original Foreign Cost',
    'currentStock': 'Current Warehouse Balance'
  });

  // 1. SMART RECOMMENDATIONS GENERATOR (Pure analytical algorithmic heuristics)
  const getSmartRecommendations = () => {
    const list: { type: string; title: string; desc: string; severity: 'high' | 'medium' | 'low'; actionLabel: string }[] = [];

    // A. Reorder Check
    products.forEach(p => {
      if (p.currentStock <= p.minStockLevel) {
        list.push({
          type: 'reorder',
          title: isRtl ? `إعادة طلب شراء الصنف ${p.partNumber}` : `Low Stock Reorder Alert: ${p.partNumber}`,
          desc: isRtl 
            ? `الرصيد المتبقي بالمخازن (${p.currentStock}) يقل عن حد الأمان المطلوب (${p.minStockLevel} قطع). يرجى تعميد طلب شراء عاجل من المورد.` 
            : `Current inventory level (${p.currentStock}) has dropped below minimum threshold (${p.minStockLevel} pcs). Generate a PO soon.`,
          severity: p.currentStock === 0 ? 'high' : 'medium',
          actionLabel: isRtl ? 'طلب توفير نواقص' : 'Create Purchase Request'
        });
      }
    });

    // B. Adverse Exchange Rate Price Adjustment Check
    const usdRate = exchangeRates.USD_to_SDG;
    products.forEach(p => {
      if (p.purchaseCurrency === 'USD' && p.exchangeRateAtPurchase < usdRate * 0.9) {
        const marginSqueeze = Math.ceil((usdRate - p.exchangeRateAtPurchase) * p.purchasePriceOriginal);
        list.push({
          type: 'pricing_increase',
          title: isRtl ? `زيادة سعر بيع الصنف ${p.partNumber} لتفادي خسارة العملة` : `FX Rate Squeeze Warning: Increase Price for ${p.partNumber}`,
          desc: isRtl 
            ? `تم شراء هذا الصنف بسعر صرف الدولار = ${p.exchangeRateAtPurchase} ج.س، بينما سعر السوق المالي الحالي هو ${usdRate} ج.س. يرجى تعديل أسعار البيع لتفادي خسارة تعادل ${marginSqueeze} ج.س بالقطعة.` 
            : `Purchased at USD/SDG ${p.exchangeRateAtPurchase}, current spot is ${usdRate}. Profit margins are squeezed by approx ${marginSqueeze} SDG per unit. Raise selling prices immediately.`,
          severity: 'high',
          actionLabel: isRtl ? 'تعديل هوامش البيع' : 'Adjust Profit Margins'
        });
      }
    });

    // C. Dead Stock candidates
    products.forEach(p => {
      if (p.currentStock > p.minStockLevel * 2 && p.velocity === 'Dead') {
        list.push({
          type: 'liquidate',
          title: isRtl ? `تصفية مخزون راكد للصنف ${p.partNumber}` : `Liquidate Dead Stock Candidate: ${p.partNumber}`,
          desc: isRtl 
            ? `الصنف لم تسجل عليه أي حركة مبيعات منذ أكثر من 90 يوماً. نوصي بتقديم خصم 10% لتصفية البضائع وتحرير رأس المال المستثمر.` 
            : `Zero customer orders in the last 90 days. We suggest decreasing retail selling price by 10% to speed up capital recovery.`,
          severity: 'medium',
          actionLabel: isRtl ? 'تخفيض السعر للتصفية' : 'Offer Discount'
        });
      }
    });

    // D. Best Customer highlight
    const sortedCusts = [...customers].sort((a, b) => b.totalPurchasesSDG - a.totalPurchasesSDG);
    if (sortedCusts[0]) {
      list.push({
        type: 'best_customer',
        title: isRtl ? `عميل كبار الشخصيات VIP الممتاز: ${sortedCusts[0].nameAr}` : `Top Performing Account: ${sortedCusts[0].nameEn}`,
        desc: isRtl 
          ? `العميل حقق أعلى حجم مبيعات تراكمي بقيمة ${sortedCusts[0].totalPurchasesSDG.toLocaleString()} ج.س. نوصي بتخصيص خصومات VIP حصرية لتعزيز الولاء.` 
          : `Generated high lifetime sales revenue of ${sortedCusts[0].totalPurchasesSDG.toLocaleString()} SDG. Offer dedicated loyalty terms.`,
          severity: 'low',
          actionLabel: isRtl ? 'عرض سجل العميل' : 'View CRM Profile'
      });
    }

    // E. High Risk Accounts
    customers.forEach(c => {
      if (c.currentBalanceSDG > c.creditLimitSDG * 0.9) {
        list.push({
          type: 'high_risk_customer',
          title: isRtl ? `مخاطر ائتمانية للعميل: ${c.nameAr}` : `Credit Exposure Warning: ${c.nameEn}`,
          desc: isRtl 
            ? `الرصيد القائم للعميل (${c.currentBalanceSDG.toLocaleString()} ج.س) تجاوز 90% من الحد الائتماني المعتمد (${c.creditLimitSDG.toLocaleString()} ج.س). يرجى تجميد المبيعات الآجلة فوراً.` 
            : `Account balance of ${c.currentBalanceSDG.toLocaleString()} SDG has breached 90% of credit limit (${c.creditLimitSDG.toLocaleString()} SDG). Block further credit sales.`,
          severity: 'high',
          actionLabel: isRtl ? 'تجميد الائتمان مؤقتاً' : 'Freeze Credit Terms'
        });
      }
    });

    // F. High Margin Opportunity
    products.forEach(p => {
      if (p.suggestedMarketPriceSDG > p.landedCostSDG * 1.5) {
        list.push({
          type: 'high_margin',
          title: isRtl ? `فرصة ربح عالية للصنف ${p.partNumber}` : `High Margin Opportunity: ${p.partNumber}`,
          desc: isRtl 
            ? `سعر السوق السائد أعلى بـ 50% من تكلفة هبوط الصنف الموزعة (${p.landedCostSDG.toLocaleString()} ج.س). تتوفر فرصة لزيادة هامش الأرباح بدون التأثير على المبيعات.` 
            : `Landed cost is ${p.landedCostSDG.toLocaleString()} SDG while market price is highly premium. Squeeze extra profit here.`,
          severity: 'low',
          actionLabel: isRtl ? 'تعديل السعر المقترح' : 'Increase Retail Price'
        });
      }
    });

    return list;
  };

  const recommendations = getSmartRecommendations();

  // 2. DUPLICATE DETECTION CHECKER
  const scanDuplicates = () => {
    const partNumbers: Record<string, string[]> = {};
    const barcodes: Record<string, string[]> = {};

    products.forEach(p => {
      if (p.partNumber) {
        partNumbers[p.partNumber] = [...(partNumbers[p.partNumber] || []), p.id];
      }
      if (p.barcode) {
        barcodes[p.barcode] = [...(barcodes[p.barcode] || []), p.id];
      }
    });

    const dupParts = Object.entries(partNumbers).filter(([_, ids]) => ids.length > 1);
    const dupBarcodes = Object.entries(barcodes).filter(([_, ids]) => ids.length > 1);

    return { dupParts, dupBarcodes };
  };

  const { dupParts, dupBarcodes } = scanDuplicates();

  // 3. EXCEL SIMULATOR IMPORT / EXPORT
  const handleExportData = () => {
    let headers: string[] = [];
    let rows: string[][] = [];
    let filename = '';

    if (importEntity === 'products') {
      headers = ['Part Number', 'Bar Code', 'Item Name English', 'Item Name Arabic', 'Landed Cost SDG', 'Retail Price SDG', 'Stock Level'];
      rows = products.map(p => [p.partNumber, p.barcode, p.nameEn, p.nameAr, p.landedCostSDG.toString(), p.sellingPriceRetailSDG.toString(), p.currentStock.toString()]);
      filename = 'ERP_Products_Mapping_Template.csv';
    } else if (importEntity === 'suppliers') {
      headers = ['Supplier Name Arabic', 'Supplier Name English', 'Origin Country', 'Rating Stars', 'Avg Lead Time Days', 'Total Orders Placed'];
      rows = suppliers.map(s => [s.nameAr, s.nameEn, s.address, s.rating.toString(), s.deliverySpeedDays.toString(), s.totalOrders.toString()]);
      filename = 'ERP_Suppliers_Mapping_Template.csv';
    } else {
      headers = ['Customer Name Arabic', 'Customer Name English', 'Account Type', 'Credit Limit SDG', 'Current Balance SDG'];
      rows = customers.map(c => [c.nameAr, c.nameEn, c.type, c.creditLimitSDG.toString(), c.currentBalanceSDG.toString()]);
      filename = 'ERP_Customers_Mapping_Template.csv';
    }

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    alert(isRtl ? 'تم تصدير ملف إكسل متوافق بنجاح!' : 'Compatible Excel mapping CSV exported successfully!');
  };

  const handleSimulateImport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mockFileContent.trim()) {
      alert(isRtl ? 'الرجاء إدخال بيانات الملف في مربع المحاكاة أولاً!' : 'Please enter mock CSV lines to simulate import mapping!');
      return;
    }

    try {
      // Very simple custom CSV parser
      const lines = mockFileContent.split('\n');
      if (lines.length <= 1) throw new Error("File empty or headers missing");

      if (importEntity === 'products') {
        const importedProds: Product[] = [];
        for (let i = 1; i < lines.length; i++) {
          const cols = lines[i].split(',');
          if (cols.length < 3) continue;

          importedProds.push({
            id: `imported-prod-${Date.now()}-${i}`,
            partNumber: cols[0]?.trim() || `PART-${Math.floor(1000 + Math.random()*9000)}`,
            barcode: cols[1]?.trim() || `BC-${Math.floor(100000 + Math.random()*900000)}`,
            nameEn: cols[2]?.trim() || 'Toyota Imported Replacement Part',
            nameAr: cols[3]?.trim() || 'جزء بديل تويوتا مستورد',
            categoryId: 'cat-brakes', // default brake parts
            manufacturerAr: 'مستورد ياباني',
            manufacturerEn: 'Japanese Genuine',
            supplierId: 'sup-1',
            vehicleId: 'veh-hilux',
            purchaseCurrency: 'AED',
            purchasePriceOriginal: 120,
            exchangeRateAtPurchase: 250,
            shippingCostSDG: 0,
            customsSDG: 0,
            bankChargesSDG: 0,
            transportSDG: 0,
            miscExpenseSDG: 0,
            landedCostSDG: parseFloat(cols[4]) || 35000,
            actualCostSDG: parseFloat(cols[4]) || 35000,
            profitMarginWholesale: 15,
            profitMarginRetail: 25,
            profitMarginVIP: 10,
            sellingPriceWholesaleSDG: parseFloat(cols[5]) || 40250,
            sellingPriceRetailSDG: parseFloat(cols[5]) || 43750,
            sellingPriceVIPSDG: parseFloat(cols[5]) || 38500,
            suggestedMarketPriceSDG: parseFloat(cols[5]) || 45000,
            currentStock: parseInt(cols[6]) || 50,
            availableStock: parseInt(cols[6]) || 50,
            reservedStock: 0,
            minStockLevel: 10,
            maxStockLevel: 200,
            velocity: 'Fast'
          });
        }
        onImportProducts(importedProds);
      } else if (importEntity === 'suppliers') {
        const importedSups: Supplier[] = [];
        for (let i = 1; i < lines.length; i++) {
          const cols = lines[i].split(',');
          if (cols.length < 2) continue;

          importedSups.push({
            id: `imported-sup-${Date.now()}-${i}`,
            nameAr: cols[0]?.trim() || 'مورد مستورد جديد',
            nameEn: cols[1]?.trim() || 'New Imported Supplier Ltd',
            phone: '+249 912 300 400',
            email: 'import@supplier.com',
            address: cols[2]?.trim() || 'Dubai Freezone',
            rating: parseInt(cols[3]) || 5,
            deliverySpeedDays: parseInt(cols[4]) || 12,
            totalOrders: parseInt(cols[5]) || 1,
            totalSpentSDG: 0
          });
        }
        onImportSuppliers(importedSups);
      } else {
        const importedCusts: Customer[] = [];
        for (let i = 1; i < lines.length; i++) {
          const cols = lines[i].split(',');
          if (cols.length < 2) continue;

          importedCusts.push({
            id: `imported-cust-${Date.now()}-${i}`,
            nameAr: cols[0]?.trim() || 'عميل تجزئة مستورد',
            nameEn: cols[1]?.trim() || 'Retail Import Customer',
            phone: '+249 123 456789',
            email: 'customer@erp.com',
            type: (cols[2]?.trim() as any) || 'Retail',
            creditLimitSDG: parseFloat(cols[3]) || 100000,
            currentBalanceSDG: parseFloat(cols[4]) || 0,
            totalPurchasesSDG: 0,
            orderCount: 0
          });
        }
        onImportCustomers(importedCusts);
      }

      setMockFileContent('');
      alert(isRtl ? 'تم قراءة خلايا إكسل وتحديث قواعد البيانات للشركة بنجاح!' : 'Excel mapping simulated successfully! Database updated.');
    } catch (err) {
      alert(isRtl ? 'فشل التحليل: يرجى التحقق من التنسيق والفواصل!' : 'Format parsing error. Check headers and comma separations.');
    }
  };

  // 4. AUTO-BACKUP STATE GENERATOR & CHECKPOINTS
  const handleTriggerManualBackup = () => {
    // Generate snap
    const stateSnapshot = {
      timestamp: new Date().toISOString(),
      products,
      suppliers,
      customers,
      saleOrders
    };

    const newBackup: BackupEntry = {
      id: `bk-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString() + ' ' + new Date().toLocaleDateString(),
      fileName: `ERP_DB_SNAPSHOT_${Date.now()}.json`,
      recordCount: products.length + suppliers.length + customers.length,
      type: 'Manual',
      dataString: JSON.stringify(stateSnapshot)
    };

    onAddBackup(newBackup);
    alert(isRtl ? 'تم التقاط لقطة شاشة وحفظ نسخة احتياطية من كافة الحسابات والمخازن!' : 'Database snapshot saved to backup history!');
  };

  return (
    <div className="space-y-6">
      
      {/* Tab Navigation */}
      <div className="flex border-b border-slate-200 dark:border-zinc-800 no-print">
        <button
          onClick={() => setActiveTab('recommendations')}
          className={`px-4 py-3 text-xs font-bold transition-all flex items-center gap-1.5 border-b-2
            ${activeTab === 'recommendations' 
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400' 
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200'}`}
        >
          <Brain className="w-4 h-4 text-indigo-600" />
          <span>{isRtl ? 'الذكاء المخزني والتوصيات المالي' : 'Smart Recommendations'}</span>
        </button>

        <button
          onClick={() => setActiveTab('duplicates')}
          className={`px-4 py-3 text-xs font-bold transition-all flex items-center gap-1.5 border-b-2
            ${activeTab === 'duplicates' 
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400' 
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200'}`}
        >
          <AlertCircle className="w-4 h-4 text-rose-650" />
          {((dupParts.length + dupBarcodes.length) > 0) && (
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping mr-1"></span>
          )}
          <span>{isRtl ? 'كاشف تطابق الأرقام المتكررة' : 'Duplicate Scanner'}</span>
        </button>

        <button
          onClick={() => setActiveTab('import_export')}
          className={`px-4 py-3 text-xs font-bold transition-all flex items-center gap-1.5 border-b-2
            ${activeTab === 'import_export' 
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400' 
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200'}`}
        >
          <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
          <span>{isRtl ? 'محاكاة استيراد وتصدير إكسل' : 'Excel Import & Export'}</span>
        </button>

        <button
          onClick={() => setActiveTab('backup')}
          className={`px-4 py-3 text-xs font-bold transition-all flex items-center gap-1.5 border-b-2
            ${activeTab === 'backup' 
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400' 
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200'}`}
        >
          <Database className="w-4 h-4 text-blue-600" />
          <span>{isRtl ? 'سجل النسخ الاحتياطي وحماية النظام' : 'Restore & Checkpoints'}</span>
        </button>
      </div>

      {/* 1. RECOMMENDATIONS */}
      {activeTab === 'recommendations' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <span>{isRtl ? 'التوصيات المالية والذكية المقترحة فورا' : 'Enterprise Smart Insights & Recommendations'}</span>
            </h4>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recommendations.map((rec, idx) => (
              <div 
                key={idx} 
                className={`p-4 rounded-2xl border flex items-start gap-3.5 shadow-sm transition-all hover:translate-y-[-2px]
                  ${rec.severity === 'high' ? 'bg-rose-50/40 border-rose-100 dark:bg-rose-950/10 dark:border-rose-900/30' : ''}
                  ${rec.severity === 'medium' ? 'bg-amber-50/40 border-amber-100 dark:bg-amber-950/10 dark:border-amber-900/30' : ''}
                  ${rec.severity === 'low' ? 'bg-indigo-50/30 border-indigo-100/50 dark:bg-indigo-950/5 dark:border-indigo-900/10' : ''}
                `}
              >
                <div className={`p-2.5 rounded-xl mt-1
                  ${rec.severity === 'high' ? 'bg-rose-500 text-white' : ''}
                  ${rec.severity === 'medium' ? 'bg-amber-500 text-white' : ''}
                  ${rec.severity === 'low' ? 'bg-indigo-500 text-white' : ''}
                `}>
                  <Brain className="w-4 h-4" />
                </div>
                
                <div className="space-y-1.5 flex-1">
                  <div className="flex justify-between items-center">
                    <h5 className="font-bold text-xs text-slate-800 dark:text-zinc-100">{rec.title}</h5>
                    <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded-full font-mono
                      ${rec.severity === 'high' ? 'bg-rose-100 text-rose-800' : ''}
                      ${rec.severity === 'medium' ? 'bg-amber-100 text-amber-800' : ''}
                      ${rec.severity === 'low' ? 'bg-indigo-100 text-indigo-800' : ''}
                    `}>
                      {rec.severity}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-550 dark:text-zinc-400 leading-normal">{rec.desc}</p>
                  
                  <button className="text-[10px] font-black text-indigo-650 hover:text-indigo-800 flex items-center gap-1 pt-1 underline">
                    <span>{rec.actionLabel}</span>
                    <span>&rarr;</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. DUPLICATE DETECTOR */}
      {activeTab === 'duplicates' && (
        <div className="space-y-4">
          <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'التحقق التلقائي المانع لتكرار أكواد الباركود والأصناف' : 'Real-time Spare Parts Duplicate Integrity Scanner'}</h4>
          
          <div className="bg-white dark:bg-zinc-900 p-5 border rounded-2xl space-y-4">
            
            {dupParts.length === 0 && dupBarcodes.length === 0 ? (
              <div className="p-6 text-center space-y-2 bg-emerald-50/55 border border-emerald-100 rounded-xl">
                <Check className="w-8 h-8 text-emerald-600 mx-auto" />
                <h5 className="text-xs font-bold text-emerald-800">{isRtl ? 'قاعدة بيانات متكاملة وسليمة!' : 'Database Integrity Perfect!'}</h5>
                <p className="text-[10px] text-slate-400">{isRtl ? 'لا توجد أي أرقام قطع أو أكواد باركود متكررة حالياً.' : 'No duplicate part numbers or barcodes found.'}</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-rose-600 bg-rose-50 dark:bg-rose-950/20 p-3 rounded-lg border border-rose-100">
                  <AlertTriangle className="w-5 h-5 animate-bounce" />
                  <span className="text-xs font-bold">{isRtl ? 'تم رصد مدخلات مكررة! يرجى تصحيح الفهرسة لتفادي خلط البضاعة.' : 'Duplicate codes detected! Please audit matching part numbers/barcodes.'}</span>
                </div>

                {dupParts.map(([partNum, ids], idx) => (
                  <div key={idx} className="p-3 bg-slate-50 dark:bg-zinc-800/40 border border-slate-200/50 rounded-xl text-xs flex justify-between items-center">
                    <div>
                      <p className="font-bold text-slate-800 dark:text-zinc-200">{isRtl ? 'رقم قطعة متكرر:' : 'Duplicate Part Number:'} <strong className="font-mono text-indigo-650">{partNum}</strong></p>
                      <p className="text-[10px] text-slate-400 mt-0.5">{isRtl ? `مربوط بـ ${ids.length} أصناف فريدة.` : `Shared across ${ids.length} unique parts in inventory.`}</p>
                    </div>
                    <span className="bg-rose-100 text-rose-800 text-[10px] font-bold px-2 py-0.5 rounded font-mono">Warning</span>
                  </div>
                ))}

                {dupBarcodes.map(([bc, ids], idx) => (
                  <div key={idx} className="p-3 bg-slate-50 dark:bg-zinc-800/40 border border-slate-200/50 rounded-xl text-xs flex justify-between items-center">
                    <div>
                      <p className="font-bold text-slate-800 dark:text-zinc-200">{isRtl ? 'كود باركود متكرر:' : 'Duplicate Barcode Label:'} <strong className="font-mono text-indigo-650">{bc}</strong></p>
                      <p className="text-[10px] text-slate-400 mt-0.5">{isRtl ? `مربوط بـ ${ids.length} أصناف فريدة.` : `Shared across ${ids.length} unique parts in inventory.`}</p>
                    </div>
                    <span className="bg-rose-100 text-rose-800 text-[10px] font-bold px-2 py-0.5 rounded font-mono">Warning</span>
                  </div>
                ))}
              </div>
            )}

          </div>
        </div>
      )}

      {/* 3. IMPORT / EXPORT */}
      {activeTab === 'import_export' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Mapping & Export guidance */}
          <div className="bg-white dark:bg-zinc-900 border rounded-2xl p-5 space-y-4 shadow-sm">
            <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <FileSpreadsheet className="w-4 h-4 text-emerald-650" />
              <span>{isRtl ? 'خطوة 1: تصدير وتحديد حقول التوافق' : 'Step 1: Export Compatible Mapping Template'}</span>
            </h4>
            <p className="text-[11px] text-slate-550 leading-relaxed">
              {isRtl 
                ? 'حدد الجدول المطلوب استيراده، وقم بتحميل مستند التوافق. ثم أعد تعبئته مع مطابقة الحقول لربط الملف التلقائي.' 
                : 'Choose the database entity you want to import, download the CSV template, map the column headers, and simulate the upload.'}
            </p>

            <div className="pt-3 space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">{isRtl ? 'الجدول المستهدف:' : 'Select Target Database Table:'}</label>
                <select
                  value={importEntity}
                  onChange={(e) => setImportEntity(e.target.value as any)}
                  className="w-full text-xs p-2.5 bg-slate-50 border rounded-lg"
                >
                  <option value="products">{isRtl ? 'جدول الأصناف وقطع الغيار (Products)' : 'Spare Parts (Products)'}</option>
                  <option value="suppliers">{isRtl ? 'قاعدة الموردين الخارجيين (Suppliers)' : 'External Suppliers'}</option>
                  <option value="customers">{isRtl ? 'قاعدة بيانات حسابات العملاء (Customers)' : 'Customers List'}</option>
                </select>
              </div>

              <button
                onClick={handleExportData}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-3 px-4 rounded-xl flex items-center justify-center gap-1.5 shadow"
              >
                <Download className="w-4 h-4" />
                <span>{isRtl ? 'تنزيل قالب إكسل المتوافق (CSV)' : 'Download Excel CSV Template'}</span>
              </button>
            </div>

            {/* Mapped fields overview */}
            <div className="pt-4 border-t space-y-2">
              <h5 className="text-[10px] font-black text-slate-400 uppercase">{isRtl ? 'خريطة الربط التلقائي للحقول المعتمدة:' : 'Active Schema Mapping definitions:'}</h5>
              <div className="grid grid-cols-2 gap-2 text-[10px] font-mono text-slate-500 p-3 bg-slate-50 rounded-lg">
                <div>PartNumber &larr; Col A</div>
                <div>LandedCostSDG &larr; Col E</div>
                <div>Barcode &larr; Col B</div>
                <div>RetailPriceSDG &larr; Col F</div>
                <div>NameEn &larr; Col C</div>
                <div>CurrentStock &larr; Col G</div>
              </div>
            </div>

          </div>

          {/* Simulated File Import */}
          <div className="bg-white dark:bg-zinc-900 border rounded-2xl p-5 space-y-4 shadow-sm">
            <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <Upload className="w-4 h-4 text-indigo-600" />
              <span>{isRtl ? 'خطوة 2: رفع ومحاكاة دمج البيانات' : 'Step 2: Paste CSV Lines & Simulate Import'}</span>
            </h4>

            <form onSubmit={handleSimulateImport} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  {isRtl ? `الصق خطوط الملف المتوافق مع جدول ${importEntity}:` : `Paste Comma-Separated lines for ${importEntity}:`}
                </label>
                <textarea
                  value={mockFileContent}
                  onChange={(e) => setMockFileContent(e.target.value)}
                  rows={6}
                  className="w-full text-xs p-3 bg-slate-50 font-mono border rounded-xl"
                  placeholder={
                    importEntity === 'products'
                      ? 'PartNo,Barcode,NameEn,NameAr,LandedCost,RetailPrice,Stock\nTOY-9001,8802901,Brake Pads Rear,قماش فرامل خلفي,14000,18500,60\nTOY-9002,8802902,Oil Filter Hilux,فلتر زيت هايلوكس,2800,3900,120'
                      : importEntity === 'suppliers'
                      ? 'NameAr,NameEn,Country,Rating,LeadTime,TotalOrders\nمورد الأقصى دبي,Al Aqsa Dubai,Dubai UAE,5,10,3'
                      : 'NameAr,NameEn,Type,CreditLimit,Balance\nالوكالة الهندسية,Engineering Agency,VIP,500000,0'
                  }
                />
              </div>

              <button
                type="submit"
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-3 rounded-xl flex items-center justify-center gap-1.5 shadow"
              >
                <Check className="w-4 h-4" />
                <span>{isRtl ? 'تنفيذ الدمج والتحديث التلقائي' : 'Execute Import & Merge'}</span>
              </button>
            </form>
          </div>

        </div>
      )}

      {/* 4. BACKUP & CHECKPOINTS */}
      {activeTab === 'backup' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">
              {isRtl ? 'إعداد نقاط استعادة النظام وقاعدة البيانات' : 'Durable Database State Restore Points'}
            </h4>
            
            <button
              onClick={handleTriggerManualBackup}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl flex items-center gap-1.5 shadow"
            >
              <Database className="w-4 h-4" />
              <span>{isRtl ? 'إنشاء نقطة استعادة فورية' : 'Capture Snapshot'}</span>
            </button>
          </div>

          <div className="bg-white dark:bg-zinc-900 border rounded-2xl overflow-hidden shadow-sm">
            <table className="w-full text-left font-sans text-xs">
              <thead className="bg-slate-50 dark:bg-zinc-800 text-slate-600 dark:text-zinc-350 font-bold border-b">
                <tr>
                  <th className="p-3">{isRtl ? 'توقيت النسخة الاحتياطية' : 'Timestamp'}</th>
                  <th className="p-3">{isRtl ? 'اسم المستند' : 'Backup File Name'}</th>
                  <th className="p-3 text-center">{isRtl ? 'إجمالي السجلات' : 'Records Count'}</th>
                  <th className="p-3 text-center">{isRtl ? 'النوع' : 'Trigger'}</th>
                  <th className="p-3 text-center">{isRtl ? 'الاستعادة العكسية' : 'System Action'}</th>
                </tr>
              </thead>
              <tbody>
                {backups.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-slate-400">
                      {isRtl ? 'لا توجد لقطات تاريخية مخزنة للرجوع لها.' : 'No backup snapshots found.'}
                    </td>
                  </tr>
                ) : (
                  backups.map(bk => (
                    <tr key={bk.id} className="border-b hover:bg-slate-50/50">
                      <td className="p-3 font-mono text-slate-500">{bk.timestamp}</td>
                      <td className="p-3 font-mono text-slate-650 text-[11px] truncate max-w-[200px]">{bk.fileName}</td>
                      <td className="p-3 text-center font-bold font-mono">{bk.recordCount} records</td>
                      <td className="p-3 text-center">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-black
                          ${bk.type === 'Auto' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'}
                        `}>
                          {bk.type}
                        </span>
                      </td>
                      <td className="p-3 text-center">
                        <button
                          onClick={() => {
                            if (confirm(isRtl 
                              ? 'تحذير: هل تود استعادة قاعدة البيانات بالكامل لهذه النقطة؟ سيتم استبدال الحالة الحالية فورا!' 
                              : 'Warning: Restoring will overwrite the current database state completely! Proceed?')) {
                              onRestoreBackup(bk.dataString);
                              alert(isRtl ? 'تم استعادة النظام لآخر نقطة بنجاح!' : 'Database state successfully restored!');
                            }
                          }}
                          className="bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-bold px-3 py-1 rounded text-[10px]"
                        >
                          {isRtl ? 'استعادة هذه الحالة' : 'Rollback to here'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
}
