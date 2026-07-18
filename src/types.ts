/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type CurrencyType = 'SDG' | 'SAR' | 'AED' | 'USD';

export interface ExchangeRates {
  USD_to_SDG: number;
  SAR_to_SDG: number;
  AED_to_SDG: number;
  SDG_to_SDG: number; // always 1
  lastUpdatedDate?: string;
  lastUpdatedTime?: string;
  updatedByUser?: string;
}

export interface ExchangeRateHistoryEntry {
  id: string;
  date: string;
  time: string;
  usd: number;
  aed: number;
  sar: number;
  notes: string;
  user: string;
}

export interface ProductPriceHistoryEntry {
  date: string;
  oldPriceWholesale: number;
  newPriceWholesale: number;
  oldPriceRetail: number;
  newPriceRetail: number;
  exchangeRate: number;
  reason: string;
  user: string;
}

export interface ProductPurchaseHistoryEntry {
  date: string;
  supplierName: string;
  quantity: number;
  purchasePrice: number;
  currency: CurrencyType;
  exchangeRate: number;
  landedCostSDG: number;
}

export interface ProductSellingHistoryEntry {
  date: string;
  customerName: string;
  quantity: number;
  sellingPriceSDG: number;
}

export interface Supplier {
  id: string;
  nameAr: string;
  nameEn: string;
  phone: string;
  email: string;
  address: string;
  rating: number; // 1-5 stars
  deliverySpeedDays: number; // Average delivery time in days
  lastPurchaseDate?: string;
  totalOrders: number;
  totalSpentSDG: number;
}

export interface Customer {
  id: string;
  nameAr: string;
  nameEn: string;
  phone: string;
  email: string;
  type: 'Wholesale' | 'Retail' | 'VIP';
  creditLimitSDG: number;
  currentBalanceSDG: number;
  totalPurchasesSDG: number;
  orderCount: number;
}

export interface Vehicle {
  id: string;
  makeAr: string; // e.g. تويوتا
  makeEn: string; // e.g. Toyota
  modelAr: string; // e.g. هايلوكس
  modelEn: string; // e.g. Hilux
  years: string; // e.g. 2015-2022
}

export interface ProductCategory {
  id: string;
  nameAr: string;
  nameEn: string;
  defaultProfitWholesale: number; // % e.g. 15
  defaultProfitRetail: number;    // % e.g. 25
  defaultProfitVIP: number;       // % e.g. 10
}

export interface Product {
  id: string;
  partNumber: string;
  barcode: string;
  nameAr: string;
  nameEn: string;
  categoryId: string;
  manufacturerAr: string;
  manufacturerEn: string;
  supplierId: string;
  vehicleId: string; // Compatible vehicle
  
  // Purchase pricing engine details
  purchaseCurrency: CurrencyType;
  purchasePriceOriginal: number; // Cost in original currency
  exchangeRateAtPurchase: number; // Rate of purchase currency to SDG at that time
  
  // Shared expense ratios (or absolute SDG values per unit)
  shippingCostSDG: number;
  customsSDG: number;
  bankChargesSDG: number;
  transportSDG: number;
  miscExpenseSDG: number;
  
  // Calculated Costs in SDG
  landedCostSDG: number; // Landed = Purchase + Shipping + Customs + Bank + Transport + Misc
  actualCostSDG: number; // Cost after any adjustments/discounts (usually same as landed)
  
  // Custom margins per product
  profitMarginWholesale: number; // %
  profitMarginRetail: number;    // %
  profitMarginVIP: number;       // %
  
  // Calculated suggested selling prices in SDG
  sellingPriceWholesaleSDG: number;
  sellingPriceRetailSDG: number;
  sellingPriceVIPSDG: number;
  suggestedMarketPriceSDG: number;
  
  // Inventory metrics
  currentStock: number;
  availableStock: number;
  reservedStock: number;
  minStockLevel: number; // Trigger for low stock
  maxStockLevel: number; // Trigger for overstock
  
  // Stats
  velocity: 'Fast' | 'Slow' | 'Dead';
  lastSoldDate?: string;

  // Requirement 9: Spare Parts Intelligence
  alternativePartNumbers?: string[];
  oemNumbers?: string[];
  compatibleVehiclesList?: string[];
  compatibleManufacturersList?: string[];
  crossReferences?: string;

  // Requirement 7: Product History
  purchaseHistory?: ProductPurchaseHistoryEntry[];
  sellingHistory?: ProductSellingHistoryEntry[];
  priceHistory?: ProductPriceHistoryEntry[];

  // Requirement 8: Smart Inventory
  incomingStock?: number;
  stockAgeDays?: number;

  // ERP v3 Advanced Features
  engineCompatibility?: string;
  images?: string[]; // Multiple images support
  warehouse?: string; // Warehouse name
  zone?: string; // Location Zone
  shelf?: string; // Shelf
  bin?: string; // Bin
  locationCode?: string; // Auto-generated or custom location code e.g. WH1-A-Z2-S4-B1
}

export interface PurchaseOrder {
  id: string;
  orderDate: string;
  supplierId: string;
  status: 'Draft' | 'Pending' | 'Shipped' | 'Completed' | 'Cancelled';
  items: {
    productId: string;
    quantity: number;
    purchasePriceOriginal: number;
    purchaseCurrency: CurrencyType;
  }[];
  totalAmountSDG: number;
  purchaseRequestId?: string;
}

export interface PurchaseRequest {
  id: string;
  requestNumber: string;
  requestDate: string;
  productId: string;
  quantity: number;
  requestedBy: string;
  status: 'Draft' | 'Approved' | 'Ordered' | 'Rejected';
  notes?: string;
}

export interface Quotation {
  id: string;
  quoteNumber: string;
  quoteDate: string;
  customerId: string;
  status: 'Draft' | 'Sent' | 'Ordered' | 'Expired';
  items: {
    productId: string;
    quantity: number;
    sellingPriceSDG: number;
  }[];
  totalAmountSDG: number;
  validUntil: string;
  notes?: string;
}

export interface SaleOrder {
  id: string;
  saleOrderNumber: string;
  saleDate: string;
  customerId: string;
  quotationId?: string;
  status: 'Draft' | 'Approved' | 'Invoiced' | 'Cancelled';
  items: {
    productId: string;
    quantity: number;
    sellingPriceSDG: number;
    purchaseCostSDG: number; // Historical cost captured at sale
  }[];
  totalAmountSDG: number;
  totalProfitSDG: number;
  paymentMethod: 'Cash' | 'Bank Transfer' | 'Credit';
  currency: CurrencyType; // Paid in
}

export interface SalesInvoice {
  id: string;
  invoiceNumber: string;
  invoiceDate: string;
  saleOrderId: string;
  customerId: string;
  status: 'Unpaid' | 'Partially Paid' | 'Paid' | 'Overdue';
  items: {
    productId: string;
    quantity: number;
    sellingPriceSDG: number;
  }[];
  totalAmountSDG: number;
  dueDate: string;
  notes?: string;
}

export interface SalesPayment {
  id: string;
  paymentNumber: string;
  paymentDate: string;
  invoiceId: string;
  customerId: string;
  amountPaidSDG: number;
  paymentMethod: 'Cash' | 'Bank Transfer' | 'Check';
  referenceNumber?: string;
}

export interface DeliveryRecord {
  id: string;
  deliveryNumber: string;
  deliveryDate: string;
  saleOrderId: string;
  customerId: string;
  status: 'Pending' | 'Shipped' | 'Delivered';
  carrierName?: string;
  trackingNumber?: string;
  warehouse: 'Warehouse A' | 'Warehouse B' | 'Warehouse C';
  items: {
    productId: string;
    quantity: number;
  }[];
}

export interface WarehouseTransfer {
  id: string;
  transferNumber: string;
  transferDate: string;
  productId: string;
  quantity: number;
  fromWarehouse: 'Warehouse A' | 'Warehouse B' | 'Warehouse C';
  toWarehouse: 'Warehouse A' | 'Warehouse B' | 'Warehouse C';
  status: 'Pending' | 'Completed' | 'Cancelled';
  notes?: string;
  user: string;
}

export interface StockMovement {
  id: string;
  productId: string;
  type: 'Purchase' | 'Sale' | 'Return' | 'Adjustment' | 'Transfer' | 'Damage' | 'Loss' | 'Manual';
  quantity: number; // positive for addition, negative for deduction
  sourceWarehouse?: string;
  destinationWarehouse?: string;
  date: string;
  user: string;
  notes: string;
  referenceId?: string; // Links to Sale ID, Purchase ID, Transfer ID, etc.
}

export interface BackupEntry {
  id: string;
  timestamp: string;
  fileName: string;
  recordCount: number;
  type: 'Auto' | 'Manual';
  dataString: string; // The full JSON snapshot so we can restore it!
}

export interface GoodsReceipt {
  id: string;
  purchaseOrderId: string;
  receiptDate: string;
  receivedBy: string;
  notes?: string;
}

export interface ProductReturn {
  id: string;
  returnDate: string;
  saleOrderId: string;
  productId: string;
  quantity: number;
  refundAmountSDG: number;
  reasonAr: string;
  reasonEn: string;
}

export interface Expense {
  id: string;
  date: string;
  categoryAr: string;
  categoryEn: string;
  amountSDG: number;
  descriptionAr: string;
  descriptionEn: string;
}

export interface CompanySettings {
  companyNameAr: string;
  companyNameEn: string;
  addressAr: string;
  addressEn: string;
  phone: string;
  taxNumber: string;
  backupPath: string;
}

export type UserRole = 'Owner' | 'Manager' | 'Accountant' | 'Sales' | 'Warehouse' | 'Viewer';

export interface AuditLogEntry {
  id: string;
  date: string;
  time: string;
  user: string;
  action: string;
  oldValue: string;
  newValue: string;
  reason: string;
}

export interface Shipment {
  id: string;
  shipmentNumber: string;
  containerNumber: string;
  supplierId: string;
  country: string;
  shippingCompany: string;
  billOfLading: string;
  invoiceNumber: string;
  purchaseDate: string;
  shippingDate: string;
  arrivalDate: string;
  customsClearanceDate: string;
  status: 'Draft' | 'In Transit' | 'Customs' | 'Arrived' | 'Completed';
  invoiceValue: number;
  currency: CurrencyType;
  shippingCost: number;
  insurance: number;
  customs: number;
  transportation: number;
  storage: number;
  otherExpenses: number;
  numberOfCartons: number;
  numberOfParts: number;
  notes: string;
  expenseDistributionMethod: 'Value' | 'Quantity' | 'Weight' | 'Manual';
}

export interface Account {
  id: string;
  code: string;
  nameEn: string;
  nameAr: string;
  type: 'Asset' | 'Liability' | 'Equity' | 'Revenue' | 'Expense';
  parentId?: string;
  currency: CurrencyType;
  balanceSDG: number;
  balanceOriginal: number;
  isSystem?: boolean;
}

export interface JournalEntryLine {
  id: string;
  accountId: string;
  debitSDG: number;
  creditSDG: number;
  debitOriginal: number;
  creditOriginal: number;
  currency: CurrencyType;
  exchangeRate: number;
  notes?: string;
  costCenterId?: string;
  project?: string;
  warehouse?: string;
}

export interface JournalEntry {
  id: string;
  entryNumber: string;
  date: string;
  postingDate: string;
  reference: string;
  notes: string;
  isAutomatic: boolean;
  isRecurring?: boolean;
  status: 'Draft' | 'Approved' | 'Posted' | 'Cancelled';
  lines: JournalEntryLine[];
  costCenterId?: string;
  projectId?: string;
  warehouseId?: string;
  user: string;
  attachments?: string[];
  type?: 'Manual' | 'Automatic' | 'Recurring' | 'Opening' | 'Closing' | 'Adjustment' | 'Reversing';
}

export interface CashBankAccount {
  id: string;
  nameAr: string;
  nameEn: string;
  type: 'Cash' | 'Bank';
  currency: CurrencyType;
  accountNumber?: string;
  bankName?: string;
  ledgerAccountId: string; // Refers to Account.id
  currentBalanceOriginal: number;
  currentBalanceSDG: number;
}

export interface CashBankTransfer {
  id: string;
  transferNumber: string;
  date: string;
  fromAccountId: string; // CashBankAccount.id
  toAccountId: string; // CashBankAccount.id
  amountOriginal: number;
  fromCurrency: CurrencyType;
  toCurrency: CurrencyType;
  amountSDG: number;
  exchangeRate: number;
  reference: string;
  notes: string;
  status: 'Completed' | 'Pending';
  user: string;
}

export interface BankReconciliation {
  id: string;
  bankAccountId: string; // CashBankAccount.id
  statementDate: string;
  statementBalance: number;
  bookBalance: number;
  difference: number;
  reconciledLines: string[]; // journal line IDs
  notes: string;
  status: 'Draft' | 'Completed';
  user: string;
}

export interface ReceiptVoucher {
  id: string;
  voucherNumber: string;
  date: string;
  customerId?: string;
  receivedFrom: string;
  amountOriginal: number;
  currency: CurrencyType;
  exchangeRate: number;
  amountSDG: number;
  paymentMethod: 'Cash' | 'Bank Transfer' | 'Cheque' | 'Card';
  cashBankAccount: string; // CashBankAccount.id
  referenceNumber?: string;
  notes: string;
  status: 'Draft' | 'Approved' | 'Posted';
  type: 'Customer Receipt' | 'Advance Payment' | 'Partial Payment' | 'Bank Deposit' | 'Other Revenue';
  user: string;
}

export interface PaymentVoucher {
  id: string;
  voucherNumber: string;
  date: string;
  supplierId?: string;
  paidTo: string;
  amountOriginal: number;
  currency: CurrencyType;
  exchangeRate: number;
  amountSDG: number;
  paymentMethod: 'Cash' | 'Bank Transfer' | 'Cheque' | 'Card';
  cashBankAccount: string; // CashBankAccount.id
  referenceNumber?: string;
  notes: string;
  status: 'Draft' | 'Approved' | 'Posted';
  type: 'Supplier Payment' | 'Expense Payment' | 'Salary Payment' | 'Other';
  expenseCategoryId?: string; // links to ledger Account.id
  user: string;
}

export interface CostCenter {
  id: string;
  code: string;
  nameEn: string;
  nameAr: string;
  type: 'Branch' | 'Warehouse' | 'Department' | 'Project';
}

export interface FiscalYear {
  id: string;
  year: string;
  startDate: string;
  endDate: string;
  status: 'Open' | 'Closed' | 'Locked';
  lockedPeriods: string[]; // Array of strings like "2026-07"
}

export interface EnterpriseAuditTrail {
  id: string;
  timestamp: string;
  user: string;
  role: string;
  action: string;
  module: string;
  recordId: string;
  oldValue: string;
  newValue: string;
  reason: string;
  ipAddress?: string;
  device?: string;
}

export interface PurchaseInvoice {
  id: string;
  invoiceNumber: string;
  supplierId: string;
  purchaseDate: string;
  dueDate: string;
  currency: CurrencyType;
  exchangeRate: number;
  warehouse: 'Warehouse A' | 'Warehouse B' | 'Warehouse C';
  items: {
    productId: string;
    quantity: number;
    unitCostOriginal: number;
    discountPercent: number;
    taxPercent: number;
    shippingAllocationSDG: number;
    customsAllocationSDG: number;
  }[];
  notes?: string;
  attachments?: string[];
  totalAmountSDG: number;
  status: 'Unpaid' | 'Paid' | 'Cancelled' | 'Returned';
}

export interface AppNotification {
  id: string;
  titleEn: string;
  titleAr: string;
  messageEn: string;
  messageAr: string;
  category: 'Stock' | 'Finance' | 'Shipment' | 'Security' | 'System' | 'Approval';
  priority: 'High' | 'Medium' | 'Low';
  date: string;
  time: string;
  isRead: boolean;
  relatedScreen: {
    tab: string;
    subTab?: string;
    documentId?: string;
  };
}

export interface Branch {
  id: string;
  nameAr: string;
  nameEn: string;
  code: string;
  cityEn: string;
  cityAr: string;
  phone: string;
  email: string;
  isActive: boolean;
}

export interface Company {
  id: string;
  nameAr: string;
  nameEn: string;
  abbreviation: string;
  typeEn: string; // e.g. "Genuine Parts", "Trading", "Automotive", etc.
  typeAr: string;
  countryEn: string;
  countryAr: string;
  cityEn: string;
  cityAr: string;
  addressEn: string;
  addressAr: string;
  phone: string;
  email: string;
  currency: CurrencyType;
  fiscalYear: string;
  taxNumber: string;
  defaultWarehouse: string;
  defaultCostCenter: string;
  defaultPriceList: string;
  syncStatus: 'Live' | 'Sync Pending' | 'Offline';
  provider: string; // e.g. "ERPNext", "Odoo", "SAP"
  lastSyncTime?: string;
  branches: Branch[];
  isArchived: boolean;
}

export interface CompanyAuditLog {
  id: string;
  timestamp: string;
  user: string;
  actionEn: string;
  actionAr: string;
  detailsEn: string;
  detailsAr: string;
  status: 'Success' | 'Warning' | 'Failed';
  companyId?: string;
  provider?: string;
}



