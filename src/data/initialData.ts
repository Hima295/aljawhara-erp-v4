/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  ExchangeRates,
  Supplier,
  Customer,
  Vehicle,
  ProductCategory,
  Product,
  SaleOrder,
  ProductReturn,
  Expense,
  CompanySettings
} from '../types';

export const initialExchangeRates: ExchangeRates = {
  USD_to_SDG: 0,
  SAR_to_SDG: 0,
  AED_to_SDG: 0,
  SDG_to_SDG: 1
};

export const initialCompanySettings: CompanySettings = {
  companyNameAr: '',
  companyNameEn: '',
  addressAr: '',
  addressEn: '',
  phone: '',
  taxNumber: '',
  backupPath: ''
};

export const initialCategories: ProductCategory[] = [];
export const initialVehicles: Vehicle[] = [];
export const initialSuppliers: Supplier[] = [];
export const initialCustomers: Customer[] = [];
export const initialProducts: Product[] = [];
export const initialSales: SaleOrder[] = [];
export const initialReturns: ProductReturn[] = [];
export const initialExpenses: Expense[] = [];
