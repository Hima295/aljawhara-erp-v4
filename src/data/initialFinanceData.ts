import { Account, CashBankAccount, CostCenter, FiscalYear, JournalEntry, CurrencyType } from '../types';

export const initialAccounts: Account[] = [
  // Assets (1000 - 1999)
  { id: 'acc-1100', code: '1100', nameEn: 'Current Assets', nameAr: 'الأصول المتداولة', type: 'Asset', balanceSDG: 85250000, balanceOriginal: 85250000, currency: 'SDG', isSystem: true },
  { id: 'acc-1101', code: '1101', nameEn: 'Cash in Hand (Main Box)', nameAr: 'الصندوق الرئيسي (نقداً)', type: 'Asset', parentId: 'acc-1100', balanceSDG: 12500000, balanceOriginal: 12500000, currency: 'SDG', isSystem: true },
  { id: 'acc-1101-2', code: '1101-02', nameEn: 'Cash Box (Omdurman Branch)', nameAr: 'صندوق فرع أمدرمان', type: 'Asset', parentId: 'acc-1100', balanceSDG: 3400000, balanceOriginal: 3400000, currency: 'SDG', isSystem: true },
  { id: 'acc-1102-1', code: '1102-01', nameEn: 'Khartoum Bank (A/C 120499)', nameAr: 'بنك الخرطوم (حساب جاري)', type: 'Asset', parentId: 'acc-1100', balanceSDG: 35000000, balanceOriginal: 35000000, currency: 'SDG', isSystem: true },
  { id: 'acc-1102-2', code: '1102-02', nameEn: 'Faisal Islamic Bank', nameAr: 'بنك فيصل الإسلامي', type: 'Asset', parentId: 'acc-1100', balanceSDG: 18000000, balanceOriginal: 18000000, currency: 'SDG', isSystem: true },
  { id: 'acc-1102-3', code: '1102-03', nameEn: 'Dubai Islamic Bank (AED A/C)', nameAr: 'بنك دبي الإسلامي (بالدرهم)', type: 'Asset', parentId: 'acc-1100', balanceSDG: 8175000, balanceOriginal: 45000, currency: 'AED', isSystem: true }, // 45000 AED * 181.67
  { id: 'acc-1102-4', code: '1102-04', nameEn: 'Al Rajhi Bank (SAR A/C)', nameAr: 'مصرف الراجحي (بالريال)', type: 'Asset', parentId: 'acc-1100', balanceSDG: 8175000, balanceOriginal: 50000, currency: 'SAR', isSystem: true }, // 50000 SAR * 163.50
  { id: 'acc-1103', code: '1103', nameEn: 'Accounts Receivable (Customers)', nameAr: 'العملاء المدينون', type: 'Asset', parentId: 'acc-1100', balanceSDG: 7500000, balanceOriginal: 7500000, currency: 'SDG', isSystem: true },
  { id: 'acc-1104', code: '1104', nameEn: 'Inventory (Automotive Parts)', nameAr: 'مخزون قطع الغيار والسلع', type: 'Asset', parentId: 'acc-1100', balanceSDG: 14500000, balanceOriginal: 14500000, currency: 'SDG', isSystem: true },
  
  { id: 'acc-1200', code: '1200', nameEn: 'Fixed Assets', nameAr: 'الأصول الثابتة', type: 'Asset', balanceSDG: 22000000, balanceOriginal: 22000000, currency: 'SDG' },
  { id: 'acc-1201', code: '1201', nameEn: 'Delivery Vehicles & Trucks', nameAr: 'سيارات التوصيل والشحن', type: 'Asset', parentId: 'acc-1200', balanceSDG: 18000000, balanceOriginal: 18000000, currency: 'SDG' },
  { id: 'acc-1202', code: '1202', nameEn: 'Warehouse Equipment', nameAr: 'معدات وأدوات المستودعات', type: 'Asset', parentId: 'acc-1200', balanceSDG: 4000000, balanceOriginal: 4000000, currency: 'SDG' },

  // Liabilities (2000 - 2999)
  { id: 'acc-2100', code: '2100', nameEn: 'Current Liabilities', nameAr: 'الالتزامات المتداولة', type: 'Liability', balanceSDG: 16500000, balanceOriginal: 16500000, currency: 'SDG', isSystem: true },
  { id: 'acc-2101', code: '2101', nameEn: 'Accounts Payable (Suppliers)', nameAr: 'الموردون الدائنون', type: 'Liability', parentId: 'acc-2100', balanceSDG: 12500000, balanceOriginal: 12500000, currency: 'SDG', isSystem: true },
  { id: 'acc-2102', code: '2102', nameEn: 'Customs Authorities Payable', nameAr: 'هيئة الجمارك المستحقة', type: 'Liability', parentId: 'acc-2100', balanceSDG: 2500000, balanceOriginal: 2500000, currency: 'SDG', isSystem: true },
  { id: 'acc-2103', code: '2103', nameEn: 'Salaries & Benefits Payable', nameAr: 'رواتب وأجور مستحقة للدفع', type: 'Liability', parentId: 'acc-2100', balanceSDG: 1500000, balanceOriginal: 1500000, currency: 'SDG', isSystem: true },

  // Equity (3000 - 3999)
  { id: 'acc-3100', code: '3100', nameEn: 'Owners Equity & Capital', nameAr: 'حقوق الملكية ورأس المال', type: 'Equity', balanceSDG: 90000000, balanceOriginal: 90000000, currency: 'SDG', isSystem: true },
  { id: 'acc-3101', code: '3101', nameEn: 'Paid-in Corporate Capital', nameAr: 'رأس المال المستثمر', type: 'Equity', parentId: 'acc-3100', balanceSDG: 80000000, balanceOriginal: 80000000, currency: 'SDG', isSystem: true },
  { id: 'acc-3102', code: '3102', nameEn: 'Retained Earnings', nameAr: 'الأرباح المحتجزة / المدورة', type: 'Equity', parentId: 'acc-3100', balanceSDG: 10000000, balanceOriginal: 10000000, currency: 'SDG', isSystem: true },

  // Revenue (4000 - 4999)
  { id: 'acc-4100', code: '4100', nameEn: 'Operating Revenue', nameAr: 'الإيرادات التشغيلية المباشرة', type: 'Revenue', balanceSDG: 18500000, balanceOriginal: 18500000, currency: 'SDG', isSystem: true },
  { id: 'acc-4101', code: '4101', nameEn: 'Parts Sales Revenue', nameAr: 'إيرادات مبيعات قطع الغيار', type: 'Revenue', parentId: 'acc-4100', balanceSDG: 18000000, balanceOriginal: 18000000, currency: 'SDG', isSystem: true },
  { id: 'acc-4102', code: '4102', nameEn: 'Services & Fitting Labor Revenue', nameAr: 'إيرادات أجور التركيب والخدمات', type: 'Revenue', parentId: 'acc-4100', balanceSDG: 500000, balanceOriginal: 500000, currency: 'SDG' },
  { id: 'acc-4103', code: '4103', nameEn: 'Foreign Exchange Gain', nameAr: 'أرباح فروقات أسعار الصرف', type: 'Revenue', parentId: 'acc-4100', balanceSDG: 0, balanceOriginal: 0, currency: 'SDG', isSystem: true },

  // Expenses (5000 - 5999)
  { id: 'acc-5100', code: '5100', nameEn: 'Cost of Goods Sold (COGS)', nameAr: 'تكلفة المبيعات والبضائع', type: 'Expense', balanceSDG: 11200000, balanceOriginal: 11200000, currency: 'SDG', isSystem: true },
  { id: 'acc-5101', code: '5101', nameEn: 'Cost of Goods Sold (Parts)', nameAr: 'تكلفة البضاعة المباعة (قطع غيار)', type: 'Expense', parentId: 'acc-5100', balanceSDG: 10000000, balanceOriginal: 10000000, currency: 'SDG', isSystem: true },
  { id: 'acc-5102', code: '5102', nameEn: 'Customs Clearance & Duties', nameAr: 'رسوم ومصاريف التخليص الجمركي', type: 'Expense', parentId: 'acc-5100', balanceSDG: 700000, balanceOriginal: 700000, currency: 'SDG', isSystem: true },
  { id: 'acc-5103', code: '5103', nameEn: 'Shipping, Freight & Logistics', nameAr: 'مصاريف الشحن الدولي والنولون', type: 'Expense', parentId: 'acc-5100', balanceSDG: 350000, balanceOriginal: 350000, currency: 'SDG', isSystem: true },
  { id: 'acc-5104', code: '5104', nameEn: 'Local Transport & Delivery Cost', nameAr: 'النقل الداخلي ومناولة الشحنات', type: 'Expense', parentId: 'acc-5100', balanceSDG: 150000, balanceOriginal: 150000, currency: 'SDG', isSystem: true },

  { id: 'acc-5200', code: '5200', nameEn: 'General & Administrative Expenses', nameAr: 'المصروفات الإدارية والعمومية', type: 'Expense', balanceSDG: 2150000, balanceOriginal: 2150000, currency: 'SDG' },
  { id: 'acc-5201', code: '5201', nameEn: 'Employee Wages & Salaries', nameAr: 'رواتب ومكافآت الموظفين', type: 'Expense', parentId: 'acc-5200', balanceSDG: 1400000, balanceOriginal: 1400000, currency: 'SDG' },
  { id: 'acc-5202', code: '5202', nameEn: 'Rent & Office Lease', nameAr: 'إيجارات المعارض والمستودعات', type: 'Expense', parentId: 'acc-5200', balanceSDG: 450000, balanceOriginal: 450000, currency: 'SDG' },
  { id: 'acc-5203', code: '5203', nameEn: 'Electricity, Water & Telecom', nameAr: 'المياه والكهرباء والاتصالات والإنترنت', type: 'Expense', parentId: 'acc-5200', balanceSDG: 120000, balanceOriginal: 120000, currency: 'SDG' },
  { id: 'acc-5204', code: '5204', nameEn: 'Bank Commissions & Wire Fees', nameAr: 'عمولات ورسوم التحويل البنكي', type: 'Expense', parentId: 'acc-5200', balanceSDG: 80000, balanceOriginal: 80000, currency: 'SDG', isSystem: true },
  { id: 'acc-5205', code: '5205', nameEn: 'Inventory Shrinkage & Write-offs', nameAr: 'خسائر تلف وتلفيات المخزون وبضائع معيبة', type: 'Expense', parentId: 'acc-5200', balanceSDG: 50000, balanceOriginal: 50000, currency: 'SDG', isSystem: true },
  { id: 'acc-5206', code: '5206', nameEn: 'Foreign Exchange Loss', nameAr: 'خسائر فروقات أسعار الصرف', type: 'Expense', parentId: 'acc-5200', balanceSDG: 50000, balanceOriginal: 50000, currency: 'SDG', isSystem: true }
];

export const initialCashBankAccounts: CashBankAccount[] = [
  { id: 'cb-1', nameAr: 'الصندوق الرئيسي (كاش)', nameEn: 'Main Cash Box', type: 'Cash', currency: 'SDG', ledgerAccountId: 'acc-1101', currentBalanceOriginal: 12500000, currentBalanceSDG: 12500000 },
  { id: 'cb-2', nameAr: 'صندوق فرع أمدرمان', nameEn: 'Omdurman Branch Cash', type: 'Cash', currency: 'SDG', ledgerAccountId: 'acc-1101-2', currentBalanceOriginal: 3400000, currentBalanceSDG: 3400000 },
  { id: 'cb-3', nameAr: 'حساب بنك الخرطوم', nameEn: 'Khartoum Bank A/C', type: 'Bank', currency: 'SDG', ledgerAccountId: 'acc-1102-1', accountNumber: '120499-BOK', bankName: 'Bank of Khartoum', currentBalanceOriginal: 35000000, currentBalanceSDG: 35000000 },
  { id: 'cb-4', nameAr: 'بنك فيصل الإسلامي', nameEn: 'FIB Account', type: 'Bank', currency: 'SDG', ledgerAccountId: 'acc-1102-2', accountNumber: '88730-FIB', bankName: 'Faisal Islamic Bank', currentBalanceOriginal: 18000000, currentBalanceSDG: 18000000 },
  { id: 'cb-5', nameAr: 'بنك دبي الإسلامي (درهم)', nameEn: 'Dubai Islamic Bank (AED)', type: 'Bank', currency: 'AED', ledgerAccountId: 'acc-1102-3', accountNumber: 'DIB-990812-AE', bankName: 'Dubai Islamic Bank', currentBalanceOriginal: 45000, currentBalanceSDG: 8175150 },
  { id: 'cb-6', nameAr: 'مصرف الراجحي (ريال)', nameEn: 'Al Rajhi Bank (SAR)', type: 'Bank', currency: 'SAR', ledgerAccountId: 'acc-1102-4', accountNumber: 'RAJHI-11223-SA', bankName: 'Al Rajhi Bank', currentBalanceOriginal: 50000, currentBalanceSDG: 8175000 }
];

export const initialCostCenters: CostCenter[] = [
  { id: 'cc-1', code: 'CC-KRT', nameEn: 'Khartoum Main Center', nameAr: 'مركز الخرطوم الرئيسي', type: 'Branch' },
  { id: 'cc-2', code: 'CC-OMD', nameEn: 'Omdurman Retail Site', nameAr: 'موقع أمدرمان للتجزئة', type: 'Branch' },
  { id: 'cc-3', code: 'CC-WHA', nameEn: 'Warehouse A (Central)', nameAr: 'مستودع أ - المركزي', type: 'Warehouse' },
  { id: 'cc-4', code: 'CC-WHB', nameEn: 'Warehouse B (Site)', nameAr: 'مستودع ب - الموقعي', type: 'Warehouse' },
  { id: 'cc-5', code: 'CC-DEPM', nameEn: 'Sales & Marketing Dept', nameAr: 'إدارة المبيعات والتسويق', type: 'Department' },
  { id: 'cc-6', code: 'CC-PRJ-FLEET', nameEn: 'Government Fleet Contract', nameAr: 'مشروع أسطول السيارات الحكومي', type: 'Project' }
];

export const initialFiscalYears: FiscalYear[] = [
  { id: 'fy-2026', year: '2026', startDate: '2026-01-01', endDate: '2026-12-31', status: 'Open', lockedPeriods: ['2026-01', '2026-02', '2026-03'] }
];

export const initialJournalEntries: JournalEntry[] = [
  {
    id: 'jv-init-1',
    entryNumber: 'JV-2026-0001',
    date: '2026-01-01',
    postingDate: '2026-01-01',
    reference: 'OB-2026',
    notes: 'Opening entries for the fiscal year 2026',
    isAutomatic: false,
    status: 'Posted',
    type: 'Opening',
    user: 'System Accountant',
    lines: [
      { id: 'jvl-1', accountId: 'acc-3101', debitSDG: 0, creditSDG: 80000000, debitOriginal: 0, creditOriginal: 80000000, currency: 'SDG', exchangeRate: 1, notes: 'Opening Capital Injection' },
      { id: 'jvl-2', accountId: 'acc-1101', debitSDG: 12500000, creditSDG: 0, debitOriginal: 12500000, creditOriginal: 0, currency: 'SDG', exchangeRate: 1, notes: 'Opening Cash' },
      { id: 'jvl-2-2', accountId: 'acc-1101-2', debitSDG: 3400000, creditSDG: 0, debitOriginal: 3400000, creditOriginal: 0, currency: 'SDG', exchangeRate: 1, notes: 'Opening Cash (Branch)' },
      { id: 'jvl-3', accountId: 'acc-1102-1', debitSDG: 35000000, creditSDG: 0, debitOriginal: 35000000, creditOriginal: 0, currency: 'SDG', exchangeRate: 1, notes: 'Opening Bank of Khartoum' },
      { id: 'jvl-4', accountId: 'acc-1102-2', debitSDG: 18000000, creditSDG: 0, debitOriginal: 18000000, creditOriginal: 0, currency: 'SDG', exchangeRate: 1, notes: 'Opening Faisal Islamic Bank' },
      { id: 'jvl-5', accountId: 'acc-1102-3', debitSDG: 8175150, creditSDG: 0, debitOriginal: 45000, creditOriginal: 0, currency: 'AED', exchangeRate: 181.67, notes: 'Opening DIB AED' },
      { id: 'jvl-6', accountId: 'acc-1102-4', debitSDG: 8175000, creditSDG: 0, debitOriginal: 50000, creditOriginal: 0, currency: 'SAR', exchangeRate: 163.50, notes: 'Opening Al Rajhi SAR' },
      { id: 'jvl-7', accountId: 'acc-1103', debitSDG: 7500000, creditSDG: 0, debitOriginal: 7500000, creditOriginal: 0, currency: 'SDG', exchangeRate: 1, notes: 'Opening AR Balance' },
      { id: 'jvl-8', accountId: 'acc-1104', debitSDG: 14500000, creditSDG: 0, debitOriginal: 14500000, creditOriginal: 0, currency: 'SDG', exchangeRate: 1, notes: 'Opening Spares Inventory' },
      { id: 'jvl-9', accountId: 'acc-1201', debitSDG: 18000000, creditSDG: 0, debitOriginal: 18000000, creditOriginal: 0, currency: 'SDG', exchangeRate: 1, notes: 'Opening Vehicles' },
      { id: 'jvl-10', accountId: 'acc-1202', debitSDG: 4000000, creditSDG: 0, debitOriginal: 4000000, creditOriginal: 0, currency: 'SDG', exchangeRate: 1, notes: 'Opening Warehouse Assets' },
      { id: 'jvl-11', accountId: 'acc-2101', debitSDG: 0, creditSDG: 12500000, debitOriginal: 0, creditOriginal: 12500000, currency: 'SDG', exchangeRate: 1, notes: 'Opening Supplier Payables' },
      { id: 'jvl-12', accountId: 'acc-2102', debitSDG: 0, creditSDG: 2500000, debitOriginal: 0, creditOriginal: 2500000, currency: 'SDG', exchangeRate: 1, notes: 'Opening Customs Payable' },
      { id: 'jvl-13', accountId: 'acc-2103', debitSDG: 0, creditSDG: 1500000, debitOriginal: 0, creditOriginal: 1500000, currency: 'SDG', exchangeRate: 1, notes: 'Opening Accrued Salaries' },
      { id: 'jvl-14', accountId: 'acc-3102', debitSDG: 0, creditSDG: 10000000, debitOriginal: 0, creditOriginal: 10000000, currency: 'SDG', exchangeRate: 1, notes: 'Opening Retained Earnings' }
    ]
  }
];
