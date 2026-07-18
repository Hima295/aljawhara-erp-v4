/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Product, 
  ExchangeRates, 
  ExchangeRateHistoryEntry, 
  Supplier, 
  Customer 
} from '../types';
import ProductMasterCard from './ProductMasterCard';
import { 
  Table, 
  Eye, 
  FileSpreadsheet, 
  Plus, 
  Trash2, 
  ArrowDownToLine, 
  Check, 
  Search, 
  AlertCircle, 
  RefreshCw,
  Home,
  Printer,
  FileText,
  Save,
  TrendingUp,
  DollarSign,
  Award,
  Clock,
  ArrowRightLeft,
  Layers,
  Sparkles,
  FilterX
} from 'lucide-react';

interface ExcelSimulatorProps {
  products: Product[];
  exchangeRates: ExchangeRates;
  exchangeRateHistory: ExchangeRateHistoryEntry[];
  onUpdateExchangeRates: (currency: 'USD' | 'SAR' | 'AED', newValue: number, notes?: string, user?: string) => void;
  onUpdateProduct: (product: Product) => void;
  onAddProduct: (product: Product) => void;
  onDeleteProduct: (id: string) => void;
  categories: { id: string; nameAr: string; nameEn: string }[];
  isRtl: boolean;
  activeSheet: string;
  onActiveSheetChange: (sheet: string) => void;
  suppliers: Supplier[];
  customers: Customer[];
  onGoHome: () => void;
}

interface CellCoords {
  row: number;
  col: number;
}

export default function ExcelSimulator({
  products,
  exchangeRates,
  exchangeRateHistory,
  onUpdateExchangeRates,
  onUpdateProduct,
  onAddProduct,
  onDeleteProduct,
  categories,
  isRtl,
  activeSheet,
  onActiveSheetChange,
  suppliers,
  customers,
  onGoHome,
}: ExcelSimulatorProps) {
  
  // Sheet state syncing
  const [currentSheet, setCurrentSheet] = useState<string>('products');
  const [selectedMasterProduct, setSelectedMasterProduct] = useState<Product | null>(null);
  useEffect(() => {
    if (activeSheet) {
      setCurrentSheet(activeSheet);
    }
  }, [activeSheet]);

  const handleSheetChange = (sheetId: string) => {
    setCurrentSheet(sheetId);
    onActiveSheetChange(sheetId);
  };

  // Main inventory sheet states
  const [activeCell, setActiveCell] = useState<CellCoords | null>({ row: 0, col: 0 });
  const [editing, setEditing] = useState<boolean>(false);
  const [editValue, setEditValue] = useState<string>('');
  const [formulaBarValue, setFormulaBarValue] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [customFormulas, setCustomFormulas] = useState<Record<string, string>>({});

  // 1. Column letters and mapping for Products Spreadsheet
  const columns = [
    { key: 'partNumber', labelEn: 'Part Number', labelAr: 'رقم القطعة', type: 'text', colLetter: 'A' },
    { key: 'barcode', labelEn: 'Barcode', labelAr: 'الباركود', type: 'text', colLetter: 'B' },
    { key: 'nameAr', labelEn: 'Name (Arabic)', labelAr: 'الاسم بالعربي', type: 'text', colLetter: 'C' },
    { key: 'nameEn', labelEn: 'Name (English)', labelAr: 'الاسم بالانجليزي', type: 'text', colLetter: 'D' },
    { key: 'manufacturerEn', labelEn: 'Manufacturer', labelAr: 'الشركة المصنعة', type: 'text', colLetter: 'E' },
    { key: 'purchasePriceOriginal', labelEn: 'Purchase Cost', labelAr: 'سعر الشراء الأصلي', type: 'number', colLetter: 'F' },
    { key: 'purchaseCurrency', labelEn: 'Currency', labelAr: 'العملة', type: 'select', options: ['SDG', 'SAR', 'AED', 'USD'], colLetter: 'G' },
    { key: 'exchangeRateAtPurchase', labelEn: 'Exchange Rate', labelAr: 'سعر الصرف', type: 'number', colLetter: 'H' },
    { key: 'shippingCostSDG', labelEn: 'Shipping (SDG)', labelAr: 'الشحن (ج.س)', type: 'number', colLetter: 'I' },
    { key: 'customsSDG', labelEn: 'Customs (SDG)', labelAr: 'الجمارك (ج.س)', type: 'number', colLetter: 'J' },
    { key: 'landedCostSDG', labelEn: 'Landed Cost (SDG)', labelAr: 'التكلفة الكلية (ج.س)', type: 'formula', colLetter: 'K' },
    { key: 'sellingPriceWholesaleSDG', labelEn: 'Wholesale (SDG)', labelAr: 'سعر الجملة (ج.س)', type: 'formula', colLetter: 'L' },
    { key: 'sellingPriceRetailSDG', labelEn: 'Retail (SDG)', labelAr: 'سعر القطاعي (ج.س)', type: 'formula', colLetter: 'M' },
    { key: 'currentStock', labelEn: 'Current Stock', labelAr: 'المخزون الحالي', type: 'number', colLetter: 'N' },
  ];

  // Synchronize formula bar with active cell value
  useEffect(() => {
    if (currentSheet !== 'products' || !activeCell) return;
    const p = products[activeCell.row];
    if (!p) {
      setFormulaBarValue('');
      return;
    }
    const col = columns[activeCell.col];
    const cellKey = `${col.colLetter}${activeCell.row + 2}`;
    
    if (customFormulas[cellKey]) {
      setFormulaBarValue(customFormulas[cellKey]);
    } else if (col.type === 'formula') {
      if (col.key === 'landedCostSDG') {
        setFormulaBarValue(`=(F${activeCell.row + 2}*H${activeCell.row + 2})+I${activeCell.row + 2}+J${activeCell.row + 2}`);
      } else if (col.key === 'sellingPriceWholesaleSDG') {
        setFormulaBarValue(`=K${activeCell.row + 2}*(1+${p.profitMarginWholesale}/100)`);
      } else if (col.key === 'sellingPriceRetailSDG') {
        setFormulaBarValue(`=K${activeCell.row + 2}*(1+${p.profitMarginRetail}/100)`);
      }
    } else {
      const val = (p as any)[col.key];
      setFormulaBarValue(val !== undefined ? String(val) : '');
    }
  }, [activeCell, products, customFormulas, currentSheet]);

  const handleCellClick = (rowIdx: number, colIdx: number) => {
    setActiveCell({ row: rowIdx, col: colIdx });
    setEditing(false);
  };

  const handleCellDoubleClick = (rowIdx: number, colIdx: number) => {
    const col = columns[colIdx];
    const cellKey = `${col.colLetter}${rowIdx + 2}`;
    const isFormula = col.type === 'formula' || !!customFormulas[cellKey];
    if (isFormula) {
      alert(isRtl 
        ? 'تنبيه: هذه الخلية تحتوي على معادلة حسابية وهي محمية ضد التعديل المباشر! يرجى تعديل خلايا المدخلات الصفراء المرتبطة بها.' 
        : 'Locked Cell: This cell contains an Excel formula and is locked. Please modify the yellow-highlighted manual input cells instead.'
      );
      return;
    }
    setActiveCell({ row: rowIdx, col: colIdx });
    const p = products[rowIdx];
    const val = (p as any)[col.key];
    setEditValue(val !== undefined ? String(val) : '');
    setEditing(true);
  };

  const handleSaveEdit = (rowIdx: number, colIdx: number, value: string) => {
    setEditing(false);
    const p = products[rowIdx];
    if (!p) return;
    const col = columns[colIdx];
    
    // Selling price protection warning block
    if (col.key === 'purchasePriceOriginal' || col.key === 'exchangeRateAtPurchase' || col.key === 'shippingCostSDG' || col.key === 'customsSDG') {
      // Calculate projected landed cost
      const parsedVal = parseFloat(value) || 0;
      const fCost = col.key === 'purchasePriceOriginal' ? parsedVal : p.purchasePriceOriginal;
      const fRate = col.key === 'exchangeRateAtPurchase' ? parsedVal : p.exchangeRateAtPurchase;
      const fShip = col.key === 'shippingCostSDG' ? parsedVal : p.shippingCostSDG;
      const fCust = col.key === 'customsSDG' ? parsedVal : p.customsSDG;

      const baseSDG = fCost * fRate;
      const projectedLanded = baseSDG + fShip + fCust + p.bankChargesSDG + p.transportSDG + p.miscExpenseSDG;
      
      const wholesalePrice = projectedLanded * (1 + p.profitMarginWholesale / 100);
      const retailPrice = projectedLanded * (1 + p.profitMarginRetail / 100);

      if (wholesalePrice < projectedLanded || retailPrice < projectedLanded) {
        alert(isRtl 
          ? 'تنبيه حماية الخسائر: تكلفة الوصول المقترحة أعلى من أسعار البيع! تم حظر التعديل التلقائي لضمان الحفاظ على هوامش الأرباح.'
          : 'Loss Protection Error: Saving this change leads to a negative margin below cost. Action blocked.'
        );
        return;
      }
    }

    const updatedProduct = { ...p };
    if (col.type === 'number') {
      (updatedProduct as any)[col.key] = parseFloat(value) || 0;
    } else {
      (updatedProduct as any)[col.key] = value;
    }

    // Recalculate landed cost and pricing SDG
    const baseCostSDG = updatedProduct.purchasePriceOriginal * updatedProduct.exchangeRateAtPurchase;
    updatedProduct.landedCostSDG = baseCostSDG + updatedProduct.shippingCostSDG + updatedProduct.customsSDG + updatedProduct.bankChargesSDG + updatedProduct.transportSDG + updatedProduct.miscExpenseSDG;
    updatedProduct.actualCostSDG = updatedProduct.landedCostSDG;
    updatedProduct.sellingPriceWholesaleSDG = updatedProduct.landedCostSDG * (1 + updatedProduct.profitMarginWholesale / 100);
    updatedProduct.sellingPriceRetailSDG = updatedProduct.landedCostSDG * (1 + updatedProduct.profitMarginRetail / 100);
    updatedProduct.suggestedMarketPriceSDG = Math.ceil(updatedProduct.sellingPriceRetailSDG * 1.05);

    onUpdateProduct(updatedProduct);
  };

  const evaluateCellFormula = (colLetter: string, rowIdx: number, p: Product): string => {
    // Default calculations for formula columns
    if (colLetter === 'K') {
      const baseCost = p.purchasePriceOriginal * p.exchangeRateAtPurchase;
      const total = baseCost + p.shippingCostSDG + p.customsSDG + p.bankChargesSDG + p.transportSDG + p.miscExpenseSDG;
      return total.toFixed(2);
    }
    if (colLetter === 'L') {
      const landed = p.landedCostSDG;
      const price = landed * (1 + p.profitMarginWholesale / 100);
      return price.toFixed(2);
    }
    if (colLetter === 'M') {
      const landed = p.landedCostSDG;
      const price = landed * (1 + p.profitMarginRetail / 100);
      return price.toFixed(2);
    }
    return '';
  };

  const handleFormulaBarSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCell) return;
    const col = columns[activeCell.col];
    const cellKey = `${col.colLetter}${activeCell.row + 2}`;
    
    if (formulaBarValue.startsWith('=')) {
      setCustomFormulas(prev => ({ ...prev, [cellKey]: formulaBarValue }));
      alert(isRtl 
        ? `تم إدراج المعادلة الحسابية ${formulaBarValue} في الخلية ${cellKey} بنجاح!` 
        : `Excel formula ${formulaBarValue} successfully bound to cell ${cellKey}!`
      );
    } else {
      handleSaveEdit(activeCell.row, activeCell.col, formulaBarValue);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!activeCell || editing) return;
    let { row, col } = activeCell;
    if (e.key === 'ArrowUp') row = Math.max(0, row - 1);
    else if (e.key === 'ArrowDown') row = Math.min(products.length - 1, row + 1);
    else if (e.key === 'ArrowLeft') col = Math.max(0, col - 1);
    else if (e.key === 'ArrowRight') col = Math.min(columns.length - 1, col + 1);
    else if (e.key === 'Enter') {
      handleCellDoubleClick(row, col);
      e.preventDefault();
      return;
    } else return;
    
    setActiveCell({ row, col });
    e.preventDefault();
  };

  // Export spreadsheet as CSV
  const exportToCSV = () => {
    let csvContent = "data:text/csv;charset=utf-8,";
    // Header
    const headers = columns.map(c => isRtl ? c.labelAr : c.labelEn).join(",");
    csvContent += headers + "\r\n";
    
    // Rows
    products.forEach(p => {
      const row = columns.map(c => {
        if (c.type === 'formula') {
          if (c.key === 'landedCostSDG') return p.landedCostSDG;
          if (c.key === 'sellingPriceWholesaleSDG') return p.sellingPriceWholesaleSDG;
          if (c.key === 'sellingPriceRetailSDG') return p.sellingPriceRetailSDG;
        }
        return (p as any)[c.key];
      }).join(",");
      csvContent += row + "\r\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Automotive_ERP_Spreadsheet_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleAddNewRow = () => {
    const newProduct: Product = {
      id: `prod-xls-${Date.now()}`,
      partNumber: `PART-${Math.floor(1000 + Math.random() * 9000)}`,
      barcode: `622${Math.floor(1000000000 + Math.random() * 9000000000)}`,
      nameAr: 'قطعة غيار جديدة مستوردة',
      nameEn: 'Imported Spare Part New',
      categoryId: categories[0]?.id || 'cat-1',
      manufacturerAr: 'مكافئ تجاري ممتاز',
      manufacturerEn: 'Genuine Equivalent',
      supplierId: suppliers[0]?.id || 'sup-1',
      vehicleId: 'veh-1',
      purchaseCurrency: 'AED',
      purchasePriceOriginal: 100,
      exchangeRateAtPurchase: exchangeRates.AED_to_SDG,
      shippingCostSDG: 2500,
      customsSDG: 4000,
      bankChargesSDG: 1200,
      transportSDG: 1500,
      miscExpenseSDG: 1000,
      landedCostSDG: (100 * exchangeRates.AED_to_SDG) + 2500 + 4000 + 1200 + 1500 + 1000,
      actualCostSDG: (100 * exchangeRates.AED_to_SDG) + 2500 + 4000 + 1200 + 1500 + 1000,
      profitMarginWholesale: 15,
      profitMarginRetail: 25,
      profitMarginVIP: 10,
      sellingPriceWholesaleSDG: 0,
      sellingPriceRetailSDG: 0,
      sellingPriceVIPSDG: 0,
      suggestedMarketPriceSDG: 0,
      currentStock: 15,
      availableStock: 15,
      reservedStock: 0,
      minStockLevel: 2,
      maxStockLevel: 100,
      velocity: 'Fast',
      alternativePartNumbers: ['ALT-904', 'ALT-882'],
      oemNumbers: ['OEM-Toyota-38291'],
      compatibleVehiclesList: ['Toyota Hilux 2020', 'Toyota Fortuner 2019'],
      compatibleManufacturersList: ['Toyota'],
      crossReferences: 'AC-Delco AC-9948, Bosch B-442',
      purchaseHistory: [],
      sellingHistory: [],
      priceHistory: [],
      incomingStock: 10,
      stockAgeDays: 12
    };

    // Calculate initial formulas
    const baseCostSDG = newProduct.purchasePriceOriginal * newProduct.exchangeRateAtPurchase;
    newProduct.landedCostSDG = baseCostSDG + newProduct.shippingCostSDG + newProduct.customsSDG + newProduct.bankChargesSDG + newProduct.transportSDG + newProduct.miscExpenseSDG;
    newProduct.sellingPriceWholesaleSDG = newProduct.landedCostSDG * (1 + newProduct.profitMarginWholesale / 100);
    newProduct.sellingPriceRetailSDG = newProduct.landedCostSDG * (1 + newProduct.profitMarginRetail / 100);
    newProduct.suggestedMarketPriceSDG = Math.ceil(newProduct.sellingPriceRetailSDG * 1.05);

    onAddProduct(newProduct);
    alert(isRtl ? 'تم إدراج صف قطعة غيار جديد في ورقة العمل!' : 'Successfully inserted a new row into the active spreadsheet!');
  };

  const handleDeleteRow = (id: string) => {
    if (confirm(isRtl ? 'هل أنت متأكد من حذف هذا الصنف بالكامل من قاعدة البيانات؟' : 'Are you sure you want to delete this product?')) {
      onDeleteProduct(id);
      setActiveCell({ row: 0, col: 0 });
    }
  };

  // 2. Sheet: Import Cost Calculator state
  const [calcInvoiceVal, setCalcInvoiceVal] = useState<number>(10000);
  const [calcCurrency, setCalcCurrency] = useState<'USD' | 'SAR' | 'AED' | 'SDG'>('AED');
  const [calcShipping, setCalcShipping] = useState<number>(350000);
  const [calcCustoms, setCalcCustoms] = useState<number>(450000);
  const [calcTransport, setCalcTransport] = useState<number>(150000);
  const [calcBankCharges, setCalcBankCharges] = useState<number>(80000);
  const [calcInsurance, setCalcInsurance] = useState<number>(120000);
  const [calcStorage, setCalcStorage] = useState<number>(60000);
  const [calcOther, setCalcOther] = useState<number>(50000);
  const [calcPartsCount, setCalcPartsCount] = useState<number>(500);

  // Computations for calculator
  const calcRate = calcCurrency === 'USD' 
    ? exchangeRates.USD_to_SDG 
    : calcCurrency === 'SAR' 
      ? exchangeRates.SAR_to_SDG 
      : calcCurrency === 'AED' 
        ? exchangeRates.AED_to_SDG 
        : 1;

  const invoiceCostSDG = calcInvoiceVal * calcRate;
  const totalExpensesSDG = calcShipping + calcCustoms + calcTransport + calcBankCharges + calcInsurance + calcStorage + calcOther;
  const totalShipmentCostSDG = invoiceCostSDG + totalExpensesSDG;
  
  const costPerPartSDG = calcPartsCount > 0 ? (totalShipmentCostSDG / calcPartsCount) : 0;
  const suggestedSellingPriceSDG = Math.ceil(costPerPartSDG * 1.25); // 25% margin
  const expectedProfitSDG = (suggestedSellingPriceSDG - costPerPartSDG) * calcPartsCount;

  // 3. Sheet: Supplier Comparison State
  const [selectedPartNum, setSelectedPartNum] = useState<string>(products[0]?.partNumber || '');
  const activeCompProduct = products.find(p => p.partNumber === selectedPartNum) || products[0];

  // 4. Sheet: Price Simulator State
  const [simPartNum, setSimPartNum] = useState<string>(products[0]?.partNumber || '');
  const simProduct = products.find(p => p.partNumber === simPartNum) || products[0];
  const [simFutureRate1, setSimFutureRate1] = useState<number>(6000);
  const [simFutureRate2, setSimFutureRate2] = useState<number>(6500);

  // 5. Sheet: Product History State
  const [histPartNum, setHistPartNum] = useState<string>(products[0]?.partNumber || '');
  const histProduct = products.find(p => p.partNumber === histPartNum) || products[0];

  const handleResetFilters = () => {
    setSearchQuery('');
    alert(isRtl ? 'تم تصفير الفلاتر ومسح الكلمات الدلالية للبحث!' : 'Spreadsheet filters successfully cleared!');
  };

  const handlePrint = () => {
    window.print();
  };

  const filteredProductsData = products.filter(p => {
    const q = searchQuery.toLowerCase();
    return (
      p.partNumber.toLowerCase().includes(q) ||
      p.barcode.toLowerCase().includes(q) ||
      p.nameAr.toLowerCase().includes(q) ||
      p.nameEn.toLowerCase().includes(q) ||
      p.manufacturerEn.toLowerCase().includes(q)
    );
  });

  return (
    <div className="bg-white dark:bg-zinc-950 rounded-2xl p-5 shadow-lg border border-slate-200 dark:border-zinc-800 space-y-5 print:p-0 print:border-none print:shadow-none">
      
      {/* 🚀 FIXED ENTERPRISE TOP NAV BAR ON SHEETS */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-zinc-800 print:hidden">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="w-5 h-5 text-indigo-600" />
          <h3 className="text-md font-black text-slate-800 dark:text-zinc-150">
            {isRtl ? 'دفتر العمل والمحاكاة الذكي' : 'Automotive Enterprise Workbook'}
          </h3>
          <span className="bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300 text-[10px] font-bold px-2 py-0.5 rounded-full font-mono">
            v2.4 Sudan
          </span>
        </div>

        {/* Navigation Buttons on Every Sheet */}
        <div className="flex items-center gap-2">
          <button 
            onClick={onGoHome}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 text-xs font-bold rounded-lg transition-all"
            title={isRtl ? 'الرئيسية' : 'Home'}
          >
            <Home className="w-3.5 h-3.5" />
            <span>{isRtl ? 'الرئيسية' : 'Home'}</span>
          </button>

          <button 
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 text-xs font-bold rounded-lg transition-all"
            title={isRtl ? 'طباعة الورقة' : 'Print'}
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{isRtl ? 'طباعة' : 'Print'}</span>
          </button>

          <button 
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 text-xs font-bold rounded-lg transition-all"
            title={isRtl ? 'تصدير PDF' : 'Export PDF'}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{isRtl ? 'تصدير PDF' : 'PDF'}</span>
          </button>

          {currentSheet === 'products' && (
            <button 
              onClick={handleResetFilters}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/30 dark:hover:bg-rose-900/40 text-rose-600 dark:text-rose-400 text-xs font-bold rounded-lg transition-all"
              title={isRtl ? 'تصفير البحث' : 'Reset Filters'}
            >
              <FilterX className="w-3.5 h-3.5" />
              <span>{isRtl ? 'تصفير البحث' : 'Reset'}</span>
            </button>
          )}
        </div>
      </div>

      {/* 📑 EXCEL STYLE BOTTOM/TOP WORKBOOK SHEET SELECTOR TABS */}
      <div className="flex border-b border-slate-200 dark:border-zinc-800 overflow-x-auto whitespace-nowrap bg-slate-50 dark:bg-zinc-900/40 p-1 rounded-xl print:hidden">
        <button
          onClick={() => handleSheetChange('products')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-all
            ${currentSheet === 'products' 
              ? 'bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 shadow-sm border border-slate-200 dark:border-zinc-700' 
              : 'text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200'}`}
        >
          <Layers className="w-3.5 h-3.5 text-indigo-600" />
          <span>{isRtl ? '📊 قطع الغيار والمخزون' : '1. Spare Parts Sheets'}</span>
        </button>

        <button
          onClick={() => handleSheetChange('exchange_rate_history')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-all
            ${currentSheet === 'exchange_rate_history' 
              ? 'bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 shadow-sm border border-slate-200 dark:border-zinc-700' 
              : 'text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200'}`}
        >
          <Clock className="w-3.5 h-3.5 text-emerald-600" />
          <span>{isRtl ? '📅 تاريخ أسعار الصرف' : '2. Exchange History'}</span>
        </button>

        <button
          onClick={() => handleSheetChange('import_calculator')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-all
            ${currentSheet === 'import_calculator' 
              ? 'bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 shadow-sm border border-slate-200 dark:border-zinc-700' 
              : 'text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200'}`}
        >
          <DollarSign className="w-3.5 h-3.5 text-blue-600" />
          <span>{isRtl ? '🚢 حاسبة تكاليف الاستيراد' : '3. Import Cost Calculator'}</span>
        </button>

        <button
          onClick={() => handleSheetChange('supplier_comparison')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-all
            ${currentSheet === 'supplier_comparison' 
              ? 'bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 shadow-sm border border-slate-200 dark:border-zinc-700' 
              : 'text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200'}`}
        >
          <Award className="w-3.5 h-3.5 text-amber-500" />
          <span>{isRtl ? '🤝 مقارنة أسعار الموردين' : '4. Supplier Comparison'}</span>
        </button>

        <button
          onClick={() => handleSheetChange('price_simulator')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-all
            ${currentSheet === 'price_simulator' 
              ? 'bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 shadow-sm border border-slate-200 dark:border-zinc-700' 
              : 'text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200'}`}
        >
          <ArrowRightLeft className="w-3.5 h-3.5 text-purple-600" />
          <span>{isRtl ? '📈 محاكي الأسعار والعملات' : '5. Price Simulator'}</span>
        </button>

        <button
          onClick={() => handleSheetChange('product_history')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-all
            ${currentSheet === 'product_history' 
              ? 'bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 shadow-sm border border-slate-200 dark:border-zinc-700' 
              : 'text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200'}`}
        >
          <Search className="w-3.5 h-3.5 text-pink-600" />
          <span>{isRtl ? '🔍 سجل حركة المنتج المالي' : '6. Product History Log'}</span>
        </button>

        <button
          onClick={() => handleSheetChange('smart_inventory')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-all
            ${currentSheet === 'smart_inventory' 
              ? 'bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 shadow-sm border border-slate-200 dark:border-zinc-700' 
              : 'text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200'}`}
        >
          <TrendingUp className="w-3.5 h-3.5 text-sky-500" />
          <span>{isRtl ? '📉 تحليلات المخزون الذكي' : '7. Smart Inventory Analysis'}</span>
        </button>
      </div>

      {/* ==================== SHEET 1: PRODUCTS INVENTORY ==================== */}
      {currentSheet === 'products' && (
        <div className="space-y-4" onKeyDown={handleKeyDown}>
          
          <div className="flex flex-wrap items-center justify-between gap-4 p-3 bg-indigo-50/50 dark:bg-indigo-950/20 rounded-xl border border-indigo-100/50 dark:border-indigo-900/40 print:hidden">
            <p className="text-[11px] text-indigo-950 dark:text-indigo-300">
              {isRtl 
                ? '💡 الخلايا ذات الخلفية الصفراء قابلة للتعديل مباشرة (رقم القطعة، سعر الشراء، الخ). الخلايا الرمادية تحتوي على معادلات محمية ومغلقة ضد التعديل.'
                : '💡 Yellow cells indicate direct inputs (Part No, Cost, Customs). White/Gray cells indicate locked computed Excel formulas.'}
            </p>
            <div className="flex items-center gap-2 ml-auto">
              <button
                onClick={handleAddNewRow}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 text-xs font-bold rounded-lg flex items-center gap-1 transition-all shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isRtl ? 'إدراج صنف جديد' : 'Insert Row'}</span>
              </button>
              <button
                onClick={exportToCSV}
                className="border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-slate-50 text-slate-700 dark:text-zinc-200 px-3 py-1.5 text-xs font-bold rounded-lg flex items-center gap-1 transition-all"
              >
                <ArrowDownToLine className="w-3.5 h-3.5" />
                <span>{isRtl ? 'تصدير CSV' : 'Export Excel'}</span>
              </button>
            </div>
          </div>

          {/* Formula Bar Section */}
          <div className="flex items-center bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-1.5 gap-2 shadow-sm print:hidden">
            <div className="bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 font-mono text-xs font-black px-3 py-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 min-w-[50px] text-center">
              {activeCell ? `${columns[activeCell.col]?.colLetter || 'A'}${activeCell.row + 2}` : 'A1'}
            </div>
            <div className="text-slate-400 italic font-serif font-bold text-sm px-1 select-none">fx</div>
            <form onSubmit={handleFormulaBarSubmit} className="flex-1 flex gap-2">
              <input
                type="text"
                value={formulaBarValue}
                onChange={(e) => setFormulaBarValue(e.target.value)}
                disabled={!activeCell}
                className="flex-1 px-3 py-1.5 text-xs bg-slate-50 dark:bg-zinc-950 border-none rounded-lg text-slate-800 dark:text-zinc-100 font-mono focus:outline-none focus:ring-1 focus:ring-indigo-500"
                placeholder={isRtl ? 'تعديل قيمة الخلية أو كتابة معادلة تبدأ بـ =...' : 'Enter cell value or spreadsheet formula...'}
              />
              <button type="submit" disabled={!activeCell} className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1 text-xs rounded-lg font-bold transition-all">
                <Check className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>

          {/* Interactive Spreadsheet Table Grid */}
          <div className="overflow-x-auto border border-slate-200 dark:border-zinc-800 rounded-xl bg-white dark:bg-zinc-950 shadow-sm max-h-[550px] print:max-h-full">
            <table className="w-full border-collapse font-mono text-[11px] text-slate-700 dark:text-zinc-300 select-none">
              <thead>
                <tr className="bg-slate-50 dark:bg-zinc-900 text-slate-500 dark:text-zinc-400 border-b border-slate-250">
                  <th className="w-8 border border-slate-200 dark:border-zinc-700 py-2 text-center bg-slate-100 dark:bg-zinc-850 font-sans font-bold sticky top-0 left-0 z-10">#</th>
                  {columns.map((col) => (
                    <th key={col.key} className="min-w-[120px] px-2.5 py-2 border border-slate-200 dark:border-zinc-700 text-center font-bold sticky top-0 bg-slate-100 dark:bg-zinc-850 z-5">
                      <div className="text-[9px] opacity-60">{col.colLetter}</div>
                      <div className="font-sans font-medium text-xs truncate max-w-[150px]">{isRtl ? col.labelAr : col.labelEn}</div>
                    </th>
                  ))}
                  <th className="w-10 border border-slate-200 dark:border-zinc-700 bg-slate-100 dark:bg-zinc-850 text-center sticky top-0 font-sans font-medium text-xs print:hidden">{isRtl ? 'إجراء' : 'Act'}</th>
                </tr>
              </thead>
              <tbody>
                {filteredProductsData.map((p, rowIdx) => {
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-900/40 border-b border-slate-200 dark:border-zinc-850">
                      <td className="font-sans font-bold text-center bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 sticky left-0 z-10 text-slate-400 py-2">{rowIdx + 2}</td>
                      {columns.map((col, colIdx) => {
                        const cellKey = `${col.colLetter}${rowIdx + 2}`;
                        const isCellActive = activeCell && activeCell.row === rowIdx && activeCell.col === colIdx;
                        const isFormulaCol = col.type === 'formula' || !!customFormulas[cellKey];
                        
                        // Inputs are yellow, formulas are standard
                        const cellBackground = isCellActive 
                          ? 'ring-2 ring-indigo-500 ring-inset bg-indigo-50/30' 
                          : isFormulaCol 
                            ? 'bg-slate-50/80 dark:bg-zinc-900/60 font-bold text-slate-900 dark:text-zinc-100' 
                            : 'bg-yellow-50/60 dark:bg-yellow-950/10'; // Professional Yellow Input Cells!

                        const displayValue = isFormulaCol 
                          ? evaluateCellFormula(col.colLetter, rowIdx, p) 
                          : String((p as any)[col.key] !== undefined ? (p as any)[col.key] : '');

                        return (
                          <td
                            key={col.key}
                            onClick={() => handleCellClick(rowIdx, colIdx)}
                            onDoubleClick={() => handleCellDoubleClick(rowIdx, colIdx)}
                            className={`border border-slate-200 dark:border-zinc-800 px-2 py-1.5 truncate max-w-[160px] relative cursor-cell transition-all text-center ${cellBackground}`}
                          >
                            {isCellActive && editing ? (
                              col.type === 'select' ? (
                                <select
                                  value={editValue}
                                  onChange={(e) => handleSaveEdit(rowIdx, colIdx, e.target.value)}
                                  onBlur={() => setEditing(false)}
                                  autoFocus
                                  className="absolute inset-0 w-full h-full bg-white dark:bg-zinc-800 text-slate-800 dark:text-zinc-150 border-none text-center text-xs"
                                >
                                  {col.options?.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                                </select>
                              ) : (
                                <input
                                  type="text"
                                  value={editValue}
                                  onChange={(e) => setEditValue(e.target.value)}
                                  onBlur={() => handleSaveEdit(rowIdx, colIdx, editValue)}
                                  autoFocus
                                  className="absolute inset-0 w-full h-full bg-white dark:bg-zinc-800 text-slate-800 dark:text-zinc-150 border-none text-center text-xs font-mono"
                                />
                              )
                            ) : (
                              <span className={isFormulaCol ? 'text-indigo-650 dark:text-indigo-450 font-black' : ''}>
                                {col.type === 'number' && !isNaN(parseFloat(displayValue))
                                  ? parseFloat(displayValue).toLocaleString('en-US', { maximumFractionDigits: 2 })
                                  : displayValue}
                              </span>
                            )}
                            {isCellActive && <div className="absolute bottom-[-2px] right-[-2px] w-2 h-2 bg-indigo-600 border border-white dark:border-zinc-950 z-20"></div>}
                          </td>
                        );
                      })}
                      <td className="border border-slate-200 dark:border-zinc-800 text-center py-1.5 print:hidden">
                        <div className="flex items-center justify-center gap-1">
                          <button 
                            onClick={() => setSelectedMasterProduct(p)} 
                            className="text-indigo-600 hover:text-indigo-850 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/20 p-1 rounded-md transition-all cursor-pointer"
                            title={isRtl ? 'عرض بطاقة تعريف الصنف' : 'View Product Master Card'}
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => handleDeleteRow(p.id)} className="text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/20 p-1 rounded-md transition-all cursor-pointer">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="bg-slate-200 dark:bg-zinc-900 border border-slate-300 dark:border-zinc-800 p-2 mt-2 flex justify-between items-center text-[10px] text-slate-600 dark:text-zinc-400 select-none font-sans rounded-xl">
            <div className="flex gap-4 items-center">
              <span className="text-emerald-700 dark:text-emerald-500 font-black">READY</span>
              <span>|</span>
              <span>{isRtl ? `صفوف قطع الغيار: ${products.length}` : `Spare Parts: ${products.length}`}</span>
            </div>
            <div>
              <span>{isRtl ? 'مجموع المخزون بالمستودع: ' : 'Warehouse Stock Asset Sum: '}</span>
              <strong className="text-slate-800 dark:text-zinc-200 font-mono text-xs">{products.reduce((acc, c) => acc + c.currentStock, 0).toLocaleString()}</strong>
            </div>
          </div>
        </div>
      )}

      {/* ==================== SHEET 2: EXCHANGE RATE HISTORY ==================== */}
      {currentSheet === 'exchange_rate_history' && (
        <div className="space-y-4">
          <div className="p-4 bg-amber-50/50 dark:bg-yellow-950/10 rounded-2xl border border-amber-200/50 dark:border-yellow-900/30 space-y-3 print:hidden">
            <h4 className="text-xs font-bold text-amber-800 dark:text-amber-400 flex items-center gap-1">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>{isRtl ? 'تعديل أسعار صرف الجنيه السوداني وتغذية السجل' : 'Adjust Today Parallel Rates & Feed Ledger'}</span>
            </h4>
            <p className="text-[11px] text-amber-700 dark:text-amber-400/80 leading-relaxed">
              {isRtl 
                ? 'في السودان تتغير أسعار الصرف باستمرار. أدخل السعر اليومي الفعلي لتحديث فوري لمقترحات بيع قطع الغيار المستوردة لمنع الخسائر مع حفظ السجل.'
                : 'Sudan market rates are highly volatile. Modify the parallel cash board rate directly below to adjust suggested price layers.'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-zinc-400 mb-1">USD to SDG</label>
                <input 
                  type="number" 
                  defaultValue={exchangeRates.USD_to_SDG} 
                  onBlur={(e) => onUpdateExchangeRates('USD', parseFloat(e.target.value) || 5500, 'تعديل سعر الصرف لليوم من لوحة ورقة العمل')}
                  className="w-full text-xs font-mono font-bold p-2.5 bg-yellow-50 dark:bg-yellow-950/20 border border-amber-300 dark:border-yellow-750/50 rounded-lg text-slate-800 dark:text-zinc-200"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-zinc-400 mb-1">AED to SDG</label>
                <input 
                  type="number" 
                  defaultValue={exchangeRates.AED_to_SDG} 
                  onBlur={(e) => onUpdateExchangeRates('AED', parseFloat(e.target.value) || 1500, 'تعديل سعر الصرف لليوم من لوحة ورقة العمل')}
                  className="w-full text-xs font-mono font-bold p-2.5 bg-yellow-50 dark:bg-yellow-950/20 border border-amber-300 dark:border-yellow-750/50 rounded-lg text-slate-800 dark:text-zinc-200"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-zinc-400 mb-1">SAR to SDG</label>
                <input 
                  type="number" 
                  defaultValue={exchangeRates.SAR_to_SDG} 
                  onBlur={(e) => onUpdateExchangeRates('SAR', parseFloat(e.target.value) || 1470, 'تعديل سعر الصرف لليوم من لوحة ورقة العمل')}
                  className="w-full text-xs font-mono font-bold p-2.5 bg-yellow-50 dark:bg-yellow-950/20 border border-amber-300 dark:border-yellow-750/50 rounded-lg text-slate-800 dark:text-zinc-200"
                />
              </div>
            </div>
          </div>

          <div className="border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm">
            <div className="bg-indigo-650 text-white px-4 py-3 font-sans font-bold text-xs">
              {isRtl ? 'Exchange Rate History Sheet - سجل أسعار الصرف التاريخي الفعلي' : 'Exchange Rate History Log'}
            </div>
            <table className="w-full text-left font-mono text-[11px] border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-zinc-900 border-b border-slate-250 text-slate-500 dark:text-zinc-400">
                  <th className="px-4 py-2">{isRtl ? 'التاريخ' : 'Date'}</th>
                  <th className="px-4 py-2">{isRtl ? 'الوقت' : 'Time'}</th>
                  <th className="px-4 py-2">USD (SDG)</th>
                  <th className="px-4 py-2">AED (SDG)</th>
                  <th className="px-4 py-2">SAR (SDG)</th>
                  <th className="px-4 py-2">{isRtl ? 'البيان والملاحظات' : 'Notes'}</th>
                  <th className="px-4 py-2">{isRtl ? 'المستخدم المسؤول' : 'Authorized User'}</th>
                </tr>
              </thead>
              <tbody>
                {exchangeRateHistory.map((hist) => (
                  <tr key={hist.id} className="border-b border-slate-100 dark:border-zinc-850 hover:bg-slate-50/50 dark:hover:bg-zinc-900/20 text-slate-700 dark:text-zinc-300">
                    <td className="px-4 py-2 font-sans">{hist.date}</td>
                    <td className="px-4 py-2 font-sans">{hist.time}</td>
                    <td className="px-4 py-2 font-bold text-emerald-650">{hist.usd.toLocaleString()}</td>
                    <td className="px-4 py-2 font-bold text-emerald-650">{hist.aed.toLocaleString()}</td>
                    <td className="px-4 py-2 font-bold text-emerald-650">{hist.sar.toLocaleString()}</td>
                    <td className="px-4 py-2 font-sans text-xs">{hist.notes}</td>
                    <td className="px-4 py-2 font-sans text-slate-500">{hist.user}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== SHEET 3: IMPORT COST CALCULATOR ==================== */}
      {currentSheet === 'import_calculator' && (
        <div className="space-y-4">
          <div className="bg-indigo-50/40 dark:bg-indigo-950/10 p-3 rounded-xl border border-indigo-100/50 dark:border-indigo-900/30 text-xs text-indigo-900 dark:text-indigo-300 print:hidden">
            {isRtl 
              ? '💡 نموذج حاسبة تكاليف شحن الواردات يحاكي بدقة ورقة عمل Excel. الخلايا الصفراء هي مدخلات يدوية قابلة للتعديل والبيضاء هي مخرجات حاسبة تلقائية مشتقة.'
              : '💡 This module simulates an Excel ledger model. Yellow fields are editable manual inputs, and white fields are locked calculations.'}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* INPUT LEDGER PANEL (Yellow spreadsheet look) */}
            <div className="border border-slate-250 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm font-mono text-xs">
              <div className="bg-amber-600 text-white px-4 py-2.5 font-sans font-bold flex justify-between items-center">
                <span>{isRtl ? 'خلايا المدخلات اليدوية (صفراء)' : 'Manual Inputs Sheet (Yellow Cells)'}</span>
                <span className="text-[10px] bg-amber-500 text-white px-1.5 py-0.5 rounded">FORMULA INPUTS</span>
              </div>
              <div className="p-4 space-y-3 bg-yellow-50/20 dark:bg-yellow-950/5">
                
                <div className="flex justify-between items-center border-b border-slate-100 dark:border-zinc-850 pb-2">
                  <span className="text-slate-600 dark:text-zinc-400">{isRtl ? 'قيمة الفاتورة الأجنبية (Invoice Value):' : 'Foreign Invoice Value:'}</span>
                  <input 
                    type="number" 
                    value={calcInvoiceVal} 
                    onChange={(e) => setCalcInvoiceVal(parseFloat(e.target.value) || 0)}
                    className="w-40 text-center font-bold p-1 bg-yellow-100 dark:bg-yellow-950/45 border border-amber-300 dark:border-yellow-700/50 rounded font-mono"
                  />
                </div>

                <div className="flex justify-between items-center border-b border-slate-100 dark:border-zinc-850 pb-2">
                  <span className="text-slate-600 dark:text-zinc-400">{isRtl ? 'عملة الشراء الاستيرادية:' : 'Invoice Currency:'}</span>
                  <select 
                    value={calcCurrency} 
                    onChange={(e) => setCalcCurrency(e.target.value as any)}
                    className="w-40 text-center font-bold p-1 bg-yellow-100 dark:bg-yellow-950/45 border border-amber-300 dark:border-yellow-700/50 rounded"
                  >
                    <option value="AED">AED - درهم دبي</option>
                    <option value="USD">USD - دولار أمريكي</option>
                    <option value="SAR">SAR - ريال سعودي</option>
                    <option value="SDG">SDG - جنيه سوداني</option>
                  </select>
                </div>

                <div className="flex justify-between items-center border-b border-slate-100 dark:border-zinc-850 pb-2">
                  <span className="text-slate-600 dark:text-zinc-400">{isRtl ? 'رسوم الشحن البحري والجوي (ج.س):' : 'Shipping Cost (SDG):'}</span>
                  <input 
                    type="number" 
                    value={calcShipping} 
                    onChange={(e) => setCalcShipping(parseFloat(e.target.value) || 0)}
                    className="w-40 text-center font-bold p-1 bg-yellow-100 dark:bg-yellow-950/45 border border-amber-300 dark:border-yellow-700/50 rounded font-mono"
                  />
                </div>

                <div className="flex justify-between items-center border-b border-slate-100 dark:border-zinc-850 pb-2">
                  <span className="text-slate-600 dark:text-zinc-400">{isRtl ? 'الجمارك والضرائب السودانية (ج.س):' : 'Customs & Tax (SDG):'}</span>
                  <input 
                    type="number" 
                    value={calcCustoms} 
                    onChange={(e) => setCalcCustoms(parseFloat(e.target.value) || 0)}
                    className="w-40 text-center font-bold p-1 bg-yellow-100 dark:bg-yellow-950/45 border border-amber-300 dark:border-yellow-700/50 rounded font-mono"
                  />
                </div>

                <div className="flex justify-between items-center border-b border-slate-100 dark:border-zinc-850 pb-2">
                  <span className="text-slate-600 dark:text-zinc-400">{isRtl ? 'النقل البري والترحيل المحلي (ج.س):' : 'Local Transport (SDG):'}</span>
                  <input 
                    type="number" 
                    value={calcTransport} 
                    onChange={(e) => setCalcTransport(parseFloat(e.target.value) || 0)}
                    className="w-40 text-center font-bold p-1 bg-yellow-100 dark:bg-yellow-950/45 border border-amber-300 dark:border-yellow-700/50 rounded font-mono"
                  />
                </div>

                <div className="flex justify-between items-center border-b border-slate-100 dark:border-zinc-850 pb-2">
                  <span className="text-slate-600 dark:text-zinc-400">{isRtl ? 'عمولات بنكية ومصرفية (ج.س):' : 'Bank Charges (SDG):'}</span>
                  <input 
                    type="number" 
                    value={calcBankCharges} 
                    onChange={(e) => setCalcBankCharges(parseFloat(e.target.value) || 0)}
                    className="w-40 text-center font-bold p-1 bg-yellow-100 dark:bg-yellow-950/45 border border-amber-300 dark:border-yellow-700/50 rounded font-mono"
                  />
                </div>

                <div className="flex justify-between items-center border-b border-slate-100 dark:border-zinc-850 pb-2">
                  <span className="text-slate-600 dark:text-zinc-400">{isRtl ? 'مستحقات التأمين الشامل (ج.س):' : 'Insurance (SDG):'}</span>
                  <input 
                    type="number" 
                    value={calcInsurance} 
                    onChange={(e) => setCalcInsurance(parseFloat(e.target.value) || 0)}
                    className="w-40 text-center font-bold p-1 bg-yellow-100 dark:bg-yellow-950/45 border border-amber-300 dark:border-yellow-700/50 rounded font-mono"
                  />
                </div>

                <div className="flex justify-between items-center border-b border-slate-100 dark:border-zinc-850 pb-2">
                  <span className="text-slate-600 dark:text-zinc-400">{isRtl ? 'تخزين وغرامات الأرضية بالميناء:' : 'Storage & Demurrage (SDG):'}</span>
                  <input 
                    type="number" 
                    value={calcStorage} 
                    onChange={(e) => setCalcStorage(parseFloat(e.target.value) || 0)}
                    className="w-40 text-center font-bold p-1 bg-yellow-100 dark:bg-yellow-950/45 border border-amber-300 dark:border-yellow-700/50 rounded font-mono"
                  />
                </div>

                <div className="flex justify-between items-center border-b border-slate-100 dark:border-zinc-850 pb-2">
                  <span className="text-slate-600 dark:text-zinc-400">{isRtl ? 'مصاريف تفتيش ونثريات أخرى (ج.س):' : 'Other Expenses (SDG):'}</span>
                  <input 
                    type="number" 
                    value={calcOther} 
                    onChange={(e) => setCalcOther(parseFloat(e.target.value) || 0)}
                    className="w-40 text-center font-bold p-1 bg-yellow-100 dark:bg-yellow-950/45 border border-amber-300 dark:border-yellow-700/50 rounded font-mono"
                  />
                </div>

                <div className="flex justify-between items-center pb-1">
                  <span className="text-slate-600 dark:text-zinc-400 font-bold">{isRtl ? 'إجمالي عدد القطع بالشحنة:' : 'Number of Parts in Shipment:'}</span>
                  <input 
                    type="number" 
                    value={calcPartsCount} 
                    onChange={(e) => setCalcPartsCount(parseInt(e.target.value) || 0)}
                    className="w-40 text-center font-black p-1 bg-yellow-150 dark:bg-yellow-950/50 border-2 border-indigo-500 rounded font-mono text-indigo-700 dark:text-indigo-400"
                  />
                </div>
              </div>
            </div>

            {/* LOCKED CALCULATED OUTPUTS (White/Grey classic Excel look) */}
            <div className="border border-slate-250 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm font-mono text-xs">
              <div className="bg-slate-700 text-white px-4 py-2.5 font-sans font-bold flex justify-between items-center">
                <span>{isRtl ? 'مخرجات حسابية مغلقة ومحمية' : 'Calculated Output formulas (Locked)'}</span>
                <span className="text-[10px] bg-slate-600 text-slate-100 px-1.5 py-0.5 rounded">FORMULAS</span>
              </div>
              <div className="p-4 space-y-4">
                
                <div className="flex justify-between items-center border-b border-slate-100 dark:border-zinc-850 pb-3">
                  <span className="text-slate-550">{isRtl ? 'معدل سعر صرف العملة المستخدم:' : 'Applied Currency Rate:'}</span>
                  <strong className="text-slate-700 dark:text-zinc-200">{calcRate.toLocaleString()} SDG</strong>
                </div>

                <div className="flex justify-between items-center border-b border-slate-100 dark:border-zinc-850 pb-3">
                  <span className="text-slate-550">{isRtl ? 'قيمة الفاتورة بالجنيه السوداني:' : 'Base Invoice Cost (SDG):'}</span>
                  <strong className="text-slate-700 dark:text-zinc-200">{invoiceCostSDG.toLocaleString()} SDG</strong>
                </div>

                <div className="flex justify-between items-center border-b border-slate-100 dark:border-zinc-850 pb-3">
                  <span className="text-slate-550">{isRtl ? 'مجموع الرسوم والنفقات الجانبية:' : 'Total Extra Expenses (SDG):'}</span>
                  <strong className="text-slate-700 dark:text-zinc-200 text-rose-600">{totalExpensesSDG.toLocaleString()} SDG</strong>
                </div>

                <div className="flex justify-between items-center border-b-2 border-double border-slate-250 dark:border-zinc-800 pb-3 text-sm bg-indigo-50/20 dark:bg-indigo-950/5 p-2 rounded-lg">
                  <span className="text-indigo-700 dark:text-indigo-400 font-bold">{isRtl ? 'التكلفة الكلية للشحنة الواصلة:' : 'Total Shipment Landed Cost:'}</span>
                  <strong className="text-indigo-700 dark:text-indigo-400 font-black">{totalShipmentCostSDG.toLocaleString()} SDG</strong>
                </div>

                <div className="flex justify-between items-center border-b border-slate-100 dark:border-zinc-850 pb-3">
                  <span className="text-slate-550">{isRtl ? 'متوسط تكلفة قطعة الغيار الفردية:' : 'Landed Cost Per Single Part:'}</span>
                  <strong className="text-slate-800 dark:text-zinc-100 text-sm font-black">{costPerPartSDG.toLocaleString()} SDG</strong>
                </div>

                <div className="flex justify-between items-center border-b border-slate-100 dark:border-zinc-850 pb-3">
                  <span className="text-slate-550">{isRtl ? 'التكلفة الفعلية بعد الترسيب الحسابي:' : 'Real Cost SDG:'}</span>
                  <strong className="text-slate-800 dark:text-zinc-100 font-bold">{costPerPartSDG.toLocaleString()} SDG</strong>
                </div>

                <div className="flex justify-between items-center border-b-2 border-double border-slate-250 dark:border-zinc-800 pb-3 text-sm bg-emerald-50/20 dark:bg-emerald-950/5 p-2 rounded-lg">
                  <span className="text-emerald-700 dark:text-emerald-400 font-bold">{isRtl ? 'سعر البيع المقترح للمستهلك (+25%):' : 'Suggested Price (+25% Profit):'}</span>
                  <strong className="text-emerald-700 dark:text-emerald-400 font-black">{suggestedSellingPriceSDG.toLocaleString()} SDG</strong>
                </div>

                <div className="flex justify-between items-center pb-1">
                  <span className="text-emerald-800 dark:text-emerald-500 font-bold">{isRtl ? 'الربح الإجمالي المقدر (Expected Profit):' : 'Expected Gross Profit:'}</span>
                  <strong className="text-indigo-600 dark:text-indigo-400 font-mono text-sm">+{expectedProfitSDG.toLocaleString()} SDG</strong>
                </div>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* ==================== SHEET 4: SUPPLIER COMPARISON ==================== */}
      {currentSheet === 'supplier_comparison' && (
        <div className="space-y-4">
          <div className="p-4 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl space-y-3 flex flex-wrap items-center justify-between gap-4 print:hidden">
            <div>
              <h4 className="text-xs font-bold text-slate-700 dark:text-zinc-200">{isRtl ? 'مقارنة أسعار الموردين وعروض التوريد' : 'Supplier Competitive Quotation Sheets'}</h4>
              <p className="text-[11px] text-slate-500">{isRtl ? 'اختر رقم القطعة لمقارنة أسعار المشتريات من مختلف المستودعات المحلية والخارجية وتحديد الأرخص.' : 'Filter by Part number to display comparative supplier prices and reveal the cheapest quote.'}</p>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1">{isRtl ? 'اختر رقم القطعة:' : 'Select Part Number:'}</label>
              <select 
                value={selectedPartNum} 
                onChange={(e) => setSelectedPartNum(e.target.value)}
                className="text-xs font-mono font-bold p-2 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg text-slate-800 dark:text-zinc-150"
              >
                {products.map(p => <option key={p.id} value={p.partNumber}>{p.partNumber} - {isRtl ? p.nameAr : p.nameEn}</option>)}
              </select>
            </div>
          </div>

          <div className="border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm">
            <div className="bg-indigo-600 text-white px-4 py-3 font-sans font-bold text-xs">
              {isRtl ? `عروض الأسعار المتاحة للمنتج: ${activeCompProduct?.partNumber} | ${activeCompProduct?.nameAr}` : `Competitive quotes: ${activeCompProduct?.partNumber}`}
            </div>
            <table className="w-full text-left font-mono text-[11px] border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-zinc-900 border-b border-slate-250 text-slate-500 dark:text-zinc-400">
                  <th className="px-4 py-2.5">{isRtl ? 'المورد' : 'Supplier'}</th>
                  <th className="px-4 py-2.5">{isRtl ? 'البلد/العملة' : 'Currency'}</th>
                  <th className="px-4 py-2.5">{isRtl ? 'سعر الشراء الأصلي' : 'Purchase Price'}</th>
                  <th className="px-4 py-2.5">{isRtl ? 'سعر الصرف' : 'Exchange Rate'}</th>
                  <th className="px-4 py-2.5">{isRtl ? 'التكلفة الكلية الفعلية' : 'Real cost (SDG)'}</th>
                  <th className="px-4 py-2.5">{isRtl ? 'زمن التوصيل' : 'Lead Time'}</th>
                  <th className="px-4 py-2.5">{isRtl ? 'التقييم' : 'Rating'}</th>
                  <th className="px-4 py-2.5">{isRtl ? 'الخيار الأفضل' : 'Best Quote'}</th>
                </tr>
              </thead>
              <tbody>
                {/* We generate competitive hypothetical quotes based on suppliers to guarantee real comparison and auto-highlight */}
                {suppliers.map((sup, idx) => {
                  const factor = idx === 1 ? 0.92 : idx === 2 ? 1.08 : 1.0; // quote variation
                  const price = activeCompProduct ? activeCompProduct.purchasePriceOriginal * factor : 120 * factor;
                  const rate = activeCompProduct ? activeCompProduct.exchangeRateAtPurchase : 1500;
                  const landed = (price * rate) + (activeCompProduct?.shippingCostSDG || 2500) + (activeCompProduct?.customsSDG || 4000);
                  const isCheapest = idx === 1; // index 1 is best factor (0.92)

                  return (
                    <tr key={sup.id} className={`border-b border-slate-100 dark:border-zinc-850 hover:bg-slate-50/50 dark:hover:bg-zinc-900/10 text-slate-700 dark:text-zinc-300
                      ${isCheapest ? 'bg-emerald-50/50 dark:bg-emerald-950/10 text-emerald-800 dark:text-emerald-400' : ''}`}>
                      <td className="px-4 py-2.5 font-sans font-bold">{isRtl ? sup.nameAr : sup.nameEn}</td>
                      <td className="px-4 py-2.5">{activeCompProduct?.purchaseCurrency || 'AED'}</td>
                      <td className="px-4 py-2.5 font-bold">{price.toLocaleString(undefined, { maximumFractionDigits: 1 })}</td>
                      <td className="px-4 py-2.5">{rate.toLocaleString()}</td>
                      <td className="px-4 py-2.5 font-bold">{landed.toLocaleString(undefined, { maximumFractionDigits: 0 })} SDG</td>
                      <td className="px-4 py-2.5 font-sans">{sup.deliverySpeedDays} {isRtl ? 'يوم' : 'Days'}</td>
                      <td className="px-4 py-2.5 text-amber-500 font-sans">★ {sup.rating}</td>
                      <td className="px-4 py-2.5 font-sans text-xs">
                        {isCheapest ? (
                          <span className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-300 text-[10px] px-2 py-0.5 rounded-full font-bold">
                            {isRtl ? 'أرخص عرض سعري ✓' : 'Cheapest quote ✓'}
                          </span>
                        ) : '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== SHEET 5: PRICE SIMULATOR ==================== */}
      {currentSheet === 'price_simulator' && (
        <div className="space-y-4">
          <div className="p-4 bg-purple-50/30 dark:bg-purple-950/10 rounded-2xl border border-purple-200 dark:border-purple-900/40 space-y-3 print:hidden">
            <h4 className="text-xs font-bold text-purple-800 dark:text-purple-400 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-purple-600" />
              <span>{isRtl ? 'محاكاة تسعير المستهلك المستقبلي على تذبذب أسعار العملة' : 'Exchange Rate Fluctuation Pricing Simulator'}</span>
            </h4>
            <p className="text-[11px] text-purple-750 dark:text-purple-400/80">
              {isRtl 
                ? 'محاكاة التغيرات المستقبلية لأسعار صرف العملة في السوق الموازي لتقدير هوامش الأرباح وتحديد المقترحات قبل الشراء.'
                : 'Simulate AED or USD parallel market shifts to compute target selling price limits and expected future profit margins.'}
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">{isRtl ? 'صنف قطعة الغيار:' : 'Selected Spare Part:'}</label>
                <select 
                  value={simPartNum} 
                  onChange={(e) => setSimPartNum(e.target.value)}
                  className="w-full text-xs font-mono font-bold p-2 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg text-slate-850"
                >
                  {products.map(p => <option key={p.id} value={p.partNumber}>{p.partNumber} - {p.nameAr}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">{isRtl ? 'سعر الشراء الفردي:' : 'Purchase Cost (Original):'}</label>
                <div className="p-2 bg-slate-100 dark:bg-zinc-800 text-xs font-bold font-mono rounded-lg text-slate-800 border border-slate-200 dark:border-zinc-700">
                  {simProduct?.purchasePriceOriginal} {simProduct?.purchaseCurrency}
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">{isRtl ? 'سعر الصرف المستهدف 1:' : 'Future Target Rate 1:'}</label>
                <input 
                  type="number" 
                  value={simFutureRate1} 
                  onChange={(e) => setSimFutureRate1(parseFloat(e.target.value) || 0)}
                  className="w-full text-xs font-mono font-bold p-2 bg-yellow-50 dark:bg-yellow-950/30 border border-amber-300 rounded-lg text-slate-800"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">{isRtl ? 'سعر الصرف المستهدف 2:' : 'Future Target Rate 2:'}</label>
                <input 
                  type="number" 
                  value={simFutureRate2} 
                  onChange={(e) => setSimFutureRate2(parseFloat(e.target.value) || 0)}
                  className="w-full text-xs font-mono font-bold p-2 bg-yellow-50 dark:bg-yellow-950/30 border border-amber-300 rounded-lg text-slate-800"
                />
              </div>
            </div>
          </div>

          <div className="border border-slate-200 dark:border-zinc-850 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm">
            <div className="bg-purple-700 text-white px-4 py-3 font-sans font-bold text-xs">
              {isRtl ? `Price Simulation Matrix: ${simProduct?.partNumber}` : `Pricing Matrix Simulation`}
            </div>
            <table className="w-full text-center font-mono text-[11px] border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-zinc-900 border-b border-slate-250 text-slate-500 dark:text-zinc-400">
                  <th className="px-4 py-3">{isRtl ? 'تحديد سعر الصرف' : 'Exchange Rate Scenario'}</th>
                  <th className="px-4 py-3">SDG Rate</th>
                  <th className="px-4 py-3">{isRtl ? 'تكلفة الوصول (SDG)' : 'Simulated Landed Cost'}</th>
                  <th className="px-4 py-3">{isRtl ? 'سعر البيع المقترح' : 'New Suggested Price (Retail)'}</th>
                  <th className="px-4 py-3">{isRtl ? 'صافي الربح المقدر' : 'Profit Amount'}</th>
                  <th className="px-4 py-3">{isRtl ? 'نسبة الربح %' : 'Profit Percentage'}</th>
                </tr>
              </thead>
              <tbody>
                {/* Current rate row */}
                <tr className="border-b border-slate-100 dark:border-zinc-850">
                  <td className="px-4 py-3 font-sans text-slate-650">{isRtl ? 'سعر الصرف الفعلي الحالي' : 'Current Exchange Rate'}</td>
                  <td className="px-4 py-3 font-bold text-emerald-650">{(simProduct?.exchangeRateAtPurchase || 1500).toLocaleString()}</td>
                  <td className="px-4 py-3 font-bold">{(simProduct?.landedCostSDG || 10000).toLocaleString()} SDG</td>
                  <td className="px-4 py-3 font-bold">{(simProduct?.sellingPriceRetailSDG || 12500).toLocaleString()} SDG</td>
                  <td className="px-4 py-3 font-bold text-indigo-650">+{((simProduct?.sellingPriceRetailSDG || 12500) - (simProduct?.landedCostSDG || 10000)).toLocaleString()} SDG</td>
                  <td className="px-4 py-3 text-indigo-600 font-sans font-bold">{simProduct?.profitMarginRetail || 25}%</td>
                </tr>

                {/* Scenario 1 row */}
                {(() => {
                  const landed1 = (simProduct?.purchasePriceOriginal || 0) * simFutureRate1 + (simProduct?.shippingCostSDG || 0) + (simProduct?.customsSDG || 0);
                  const price1 = landed1 * (1 + (simProduct?.profitMarginRetail || 25) / 100);
                  const profit1 = price1 - landed1;
                  return (
                    <tr className="border-b border-slate-100 dark:border-zinc-850 bg-purple-50/20">
                      <td className="px-4 py-3 font-sans text-purple-850 font-bold">{isRtl ? 'محاكاة السيناريو المستهدف 1' : 'Scenario 1 Fluctuation'}</td>
                      <td className="px-4 py-3 font-bold text-indigo-600">{simFutureRate1.toLocaleString()}</td>
                      <td className="px-4 py-3 font-bold">{landed1.toLocaleString()} SDG</td>
                      <td className="px-4 py-3 font-bold text-purple-700">{price1.toLocaleString(undefined, { maximumFractionDigits: 0 })} SDG</td>
                      <td className="px-4 py-3 font-bold text-indigo-650">+{profit1.toLocaleString(undefined, { maximumFractionDigits: 0 })} SDG</td>
                      <td className="px-4 py-3 text-indigo-600 font-sans font-bold">{(simProduct?.profitMarginRetail || 25)}%</td>
                    </tr>
                  );
                })()}

                {/* Scenario 2 row */}
                {(() => {
                  const landed2 = (simProduct?.purchasePriceOriginal || 0) * simFutureRate2 + (simProduct?.shippingCostSDG || 0) + (simProduct?.customsSDG || 0);
                  const price2 = landed2 * (1 + (simProduct?.profitMarginRetail || 25) / 100);
                  const profit2 = price2 - landed2;
                  return (
                    <tr className="border-b border-slate-100 dark:border-zinc-850 bg-purple-50/40">
                      <td className="px-4 py-3 font-sans text-purple-850 font-bold">{isRtl ? 'محاكاة السيناريو المستهدف 2' : 'Scenario 2 Fluctuation'}</td>
                      <td className="px-4 py-3 font-bold text-indigo-600">{simFutureRate2.toLocaleString()}</td>
                      <td className="px-4 py-3 font-bold">{landed2.toLocaleString()} SDG</td>
                      <td className="px-4 py-3 font-bold text-purple-700">{price2.toLocaleString(undefined, { maximumFractionDigits: 0 })} SDG</td>
                      <td className="px-4 py-3 font-bold text-indigo-650">+{profit2.toLocaleString(undefined, { maximumFractionDigits: 0 })} SDG</td>
                      <td className="px-4 py-3 text-indigo-600 font-sans font-bold">{(simProduct?.profitMarginRetail || 25)}%</td>
                    </tr>
                  );
                })()}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== SHEET 6: PRODUCT HISTORY ==================== */}
      {currentSheet === 'product_history' && (
        <div className="space-y-4">
          <div className="p-4 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl space-y-3 flex flex-wrap items-center justify-between gap-4 print:hidden">
            <div>
              <h4 className="text-xs font-bold text-slate-700 dark:text-zinc-200">{isRtl ? 'سجل حركة الصنف والتعديلات المالية' : 'Part Financial History Log Sheets'}</h4>
              <p className="text-[11px] text-slate-500">{isRtl ? 'عرض تتبع فوري لحركة الشراء، المبيعات وسجل تعديل الأسعار التاريخي للصنف دون أي تعديل للكلفة التاريخية.' : 'View logs of previous purchases, sales, and past rate details per part number.'}</p>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1">{isRtl ? 'اختر قطعة غيار للمتابعة:' : 'Select Spare Part:'}</label>
              <select 
                value={histPartNum} 
                onChange={(e) => setHistPartNum(e.target.value)}
                className="text-xs font-mono font-bold p-2 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg text-slate-850"
              >
                {products.map(p => <option key={p.id} value={p.partNumber}>{p.partNumber} - {p.nameAr}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Purchase Logs Table */}
            <div className="border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm">
              <div className="bg-indigo-650 text-white px-4 py-2.5 font-sans font-bold text-xs flex justify-between">
                <span>{isRtl ? 'سجل تكاليف مشتريات المستودع التاريخي' : 'Storage Purchase History Logs'}</span>
                <span className="text-[10px] bg-indigo-500 px-1.5 rounded">LEDGER 1</span>
              </div>
              <table className="w-full text-left font-mono text-[10px] border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-zinc-900 border-b border-slate-250 text-slate-500">
                    <th className="px-3 py-2">{isRtl ? 'التاريخ' : 'Date'}</th>
                    <th className="px-3 py-2">{isRtl ? 'المورد' : 'Supplier'}</th>
                    <th className="px-3 py-2">{isRtl ? 'الكمية' : 'Qty'}</th>
                    <th className="px-3 py-2">{isRtl ? 'سعر المورد الأصلي' : 'Purchase Cost'}</th>
                    <th className="px-3 py-2">{isRtl ? 'الصرف' : 'Rate'}</th>
                    <th className="px-3 py-2">{isRtl ? 'التكلفة الكلية (SDG)' : 'Landed (SDG)'}</th>
                  </tr>
                </thead>
                <tbody>
                  {histProduct?.purchaseHistory && histProduct.purchaseHistory.length > 0 ? (
                    histProduct.purchaseHistory.map((pur, i) => (
                      <tr key={i} className="border-b border-slate-100 dark:border-zinc-850 hover:bg-slate-50/40 text-slate-700 dark:text-zinc-300">
                        <td className="px-3 py-2 font-sans">{pur.date}</td>
                        <td className="px-3 py-2 font-sans font-bold">{pur.supplierName}</td>
                        <td className="px-3 py-2 font-bold">{pur.quantity}</td>
                        <td className="px-3 py-2">{pur.purchasePrice} {pur.currency}</td>
                        <td className="px-3 py-2">{pur.exchangeRate.toLocaleString()}</td>
                        <td className="px-3 py-2 font-bold text-indigo-600">{pur.landedCostSDG.toLocaleString()} SDG</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="text-center py-6 text-slate-400 italic">
                        {isRtl ? 'لا توجد مشتريات سابقة مسجلة لهذا الصنف' : 'No prior purchase logs recorded for this item.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Sales Logs Table */}
            <div className="border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm">
              <div className="bg-emerald-650 text-white px-4 py-2.5 font-sans font-bold text-xs flex justify-between">
                <span>{isRtl ? 'سجل مبيعات المستهلكين والموزعين' : 'Sales & Dispatch Ledger'}</span>
                <span className="text-[10px] bg-emerald-500 px-1.5 rounded">LEDGER 2</span>
              </div>
              <table className="w-full text-left font-mono text-[10px] border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-zinc-900 border-b border-slate-250 text-slate-500">
                    <th className="px-3 py-2">{isRtl ? 'التاريخ' : 'Date'}</th>
                    <th className="px-3 py-2">{isRtl ? 'العميل' : 'Customer'}</th>
                    <th className="px-3 py-2">{isRtl ? 'الكمية المباعة' : 'Qty'}</th>
                    <th className="px-3 py-2">{isRtl ? 'سعر البيع الفعلي' : 'Selling Price'}</th>
                    <th className="px-3 py-2">{isRtl ? 'هوامش الأرباح' : 'Profit Margin'}</th>
                  </tr>
                </thead>
                <tbody>
                  {histProduct?.sellingHistory && histProduct.sellingHistory.length > 0 ? (
                    histProduct.sellingHistory.map((sel, i) => {
                      const cost = histProduct.landedCostSDG;
                      const profit = sel.sellingPriceSDG - cost;
                      const profitPct = cost > 0 ? (profit / cost) * 100 : 0;
                      return (
                        <tr key={i} className="border-b border-slate-100 dark:border-zinc-850 hover:bg-slate-50/40 text-slate-700 dark:text-zinc-300">
                          <td className="px-3 py-2 font-sans">{sel.date}</td>
                          <td className="px-3 py-2 font-sans font-bold">{sel.customerName}</td>
                          <td className="px-3 py-2 font-bold">{sel.quantity}</td>
                          <td className="px-3 py-2 font-bold">{sel.sellingPriceSDG.toLocaleString()} SDG</td>
                          <td className="px-3 py-2 font-sans">
                            <span className="text-emerald-700 dark:text-emerald-450 font-bold">+{profitPct.toFixed(0)}%</span>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={5} className="text-center py-6 text-slate-400 italic">
                        {isRtl ? 'لا توجد مبيعات سابقة مسجلة لهذا الصنف' : 'No prior customer sales registered yet.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

          </div>
        </div>
      )}

      {/* ==================== SHEET 7: SMART INVENTORY REPORT ==================== */}
      {currentSheet === 'smart_inventory' && (
        <div className="space-y-6">
          
          {/* Key Totals Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 print:grid-cols-4">
            <div className="bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-4 rounded-xl shadow-sm">
              <span className="text-[10px] uppercase font-black tracking-wider text-slate-400 block mb-1">{isRtl ? 'إجمالي عدد الأصناف المسجلة' : 'Total Part Numbers'}</span>
              <strong className="text-lg font-mono font-black text-slate-800 dark:text-zinc-100">{products.length}</strong>
            </div>

            <div className="bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-4 rounded-xl shadow-sm">
              <span className="text-[10px] uppercase font-black tracking-wider text-slate-400 block mb-1">{isRtl ? 'قيمة الأصول بسعر التكلفة الواصلة' : 'Warehouse Landed Cost Value'}</span>
              <strong className="text-lg font-mono font-black text-rose-600">
                {products.reduce((acc, curr) => acc + (curr.landedCostSDG * curr.currentStock), 0).toLocaleString()} SDG
              </strong>
            </div>

            <div className="bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-4 rounded-xl shadow-sm">
              <span className="text-[10px] uppercase font-black tracking-wider text-slate-400 block mb-1">{isRtl ? 'القيمة السوقية الكلية للبيع المقترح' : 'Suggested Selling Retail Value'}</span>
              <strong className="text-lg font-mono font-black text-emerald-600">
                {products.reduce((acc, curr) => acc + (curr.sellingPriceRetailSDG * curr.currentStock), 0).toLocaleString()} SDG
              </strong>
            </div>

            <div className="bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-4 rounded-xl shadow-sm">
              <span className="text-[10px] uppercase font-black tracking-wider text-slate-400 block mb-1">{isRtl ? 'إجمالي الأرباح الكلية المتوقعة' : 'Expected Financial Net Profit'}</span>
              <strong className="text-lg font-mono font-black text-indigo-600">
                {products.reduce((acc, curr) => {
                  const profit = curr.sellingPriceRetailSDG - curr.landedCostSDG;
                  return acc + (profit * curr.currentStock);
                }, 0).toLocaleString()} SDG
              </strong>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Inventory Velocity tracking */}
            <div className="border border-slate-250 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm font-sans">
              <div className="bg-slate-700 text-white px-4 py-2.5 font-bold text-xs">
                {isRtl ? 'معدل تصنيف حركة ودوران المخزون (Velocity Analysis)' : 'Inventory Velocity Distribution'}
              </div>
              <div className="p-4 space-y-3">
                <div className="flex justify-between items-center border-b border-slate-100 dark:border-zinc-850 pb-2">
                  <span className="text-xs font-bold text-emerald-700 dark:text-emerald-500">🚀 {isRtl ? 'بضائع سريعة الحركة والدوران (Fast Moving):' : 'Fast Moving Items:'}</span>
                  <strong className="font-mono text-xs text-slate-800 dark:text-zinc-250">{products.filter(p => p.velocity === 'Fast').length} {isRtl ? 'أصناف' : 'Items'}</strong>
                </div>

                <div className="flex justify-between items-center border-b border-slate-100 dark:border-zinc-850 pb-2">
                  <span className="text-xs font-bold text-amber-700 dark:text-amber-500">🐢 {isRtl ? 'بضائع بطيئة الحركة (Slow Moving):' : 'Slow Moving Items:'}</span>
                  <strong className="font-mono text-xs text-slate-800 dark:text-zinc-250">{products.filter(p => p.velocity === 'Slow').length} {isRtl ? 'أصناف' : 'Items'}</strong>
                </div>

                <div className="flex justify-between items-center pb-1">
                  <span className="text-xs font-bold text-rose-700 dark:text-rose-500">🚫 {isRtl ? 'بضائع ميتة/راكدة (Dead Stock):' : 'Dead Stock / Inactive Asset:'}</span>
                  <strong className="font-mono text-xs text-rose-600 font-bold">{products.filter(p => p.velocity === 'Dead').length} {isRtl ? 'أصناف' : 'Items'}</strong>
                </div>
              </div>
            </div>

            {/* Inventory Stock Age Analysis */}
            <div className="border border-slate-250 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm font-sans">
              <div className="bg-slate-700 text-white px-4 py-2.5 font-bold text-xs">
                {isRtl ? 'تحليل أعمار البضائع والمخزون بالمستودعات' : 'Stock Age Distribution Analysis'}
              </div>
              <div className="p-4 space-y-3">
                <div className="flex justify-between items-center border-b border-slate-100 dark:border-zinc-850 pb-2 text-xs">
                  <span className="text-slate-600 dark:text-zinc-400">🕒 {isRtl ? 'أقل من 30 يوم (بضاعة طازجة):' : 'Under 30 days (Fresh Asset):'}</span>
                  <strong className="font-mono text-slate-800 dark:text-zinc-250">{products.filter(p => (p.stockAgeDays || 12) <= 30).length} {isRtl ? 'أصناف' : 'Items'}</strong>
                </div>

                <div className="flex justify-between items-center border-b border-slate-100 dark:border-zinc-850 pb-2 text-xs">
                  <span className="text-slate-600 dark:text-zinc-400">🕒 {isRtl ? 'بين 31 و 90 يوم:' : '31 to 90 days:'}</span>
                  <strong className="font-mono text-slate-800 dark:text-zinc-250">{products.filter(p => (p.stockAgeDays || 12) > 30 && (p.stockAgeDays || 12) <= 90).length} {isRtl ? 'أصناف' : 'Items'}</strong>
                </div>

                <div className="flex justify-between items-center pb-1 text-xs">
                  <span className="text-slate-600 dark:text-zinc-400">🕒 {isRtl ? 'بين 91 و 180 يوم:' : '91 to 180 days:'}</span>
                  <strong className="font-mono text-slate-800 dark:text-zinc-250">{products.filter(p => (p.stockAgeDays || 12) > 90 && (p.stockAgeDays || 12) <= 180).length} {isRtl ? 'أصناف' : 'Items'}</strong>
                </div>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* Product Master Card Modal backdrop */}
      {selectedMasterProduct && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in no-print">
          <ProductMasterCard 
            product={selectedMasterProduct}
            suppliers={suppliers}
            exchangeRates={exchangeRates}
            isRtl={isRtl}
            onClose={() => setSelectedMasterProduct(null)}
          />
        </div>
      )}

    </div>
  );
}
