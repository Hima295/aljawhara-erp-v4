import { JournalEntry, JournalEntryLine, Account, CurrencyType, ExchangeRates } from '../types';

// Helper to generate a unique ID
export const generateId = (prefix: string) => `${prefix}-${Math.random().toString(36).substr(2, 9)}`;

// Helper to get formatted date
export const getTodayDate = () => new Date().toISOString().split('T')[0];

interface AutoEntryParams {
  type: 'Sales Invoice' | 'Receipt Voucher' | 'Purchase Invoice' | 'Payment Voucher' | 'Inventory Adjustment' | 'Shipment Costs' | 'Inventory Revaluation' | 'Currency Revaluation' | 'Stock Transfer' | 'Returns' | 'Expense Entry';
  referenceId: string;
  referenceNumber: string;
  date: string;
  amountSDG: number;
  amountOriginal?: number;
  currency?: CurrencyType;
  exchangeRate?: number;
  customerId?: string;
  supplierId?: string;
  cashBankAccountId?: string; // e.g. 'acc-1101' for Cash
  expenseAccountId?: string; // for expense categories
  costCenterId?: string;
  warehouseId?: string;
  notes: string;
  user: string;
  // Item detail breakdown for inventory costs
  inventoryCostSDG?: number;
  additionalCosts?: {
    customsSDG?: number;
    shippingSDG?: number;
    transportSDG?: number;
  };
}

export function generateAutoJournalEntry(params: AutoEntryParams, accounts: Account[], exchangeRates: ExchangeRates): JournalEntry {
  const {
    type,
    referenceNumber,
    date,
    amountSDG,
    amountOriginal = amountSDG,
    currency = 'SDG',
    exchangeRate = 1,
    cashBankAccountId,
    expenseAccountId,
    costCenterId,
    notes,
    user,
    inventoryCostSDG = 0,
    additionalCosts = {}
  } = params;

  const entryId = generateId('jv');
  const postingDate = date;
  const lines: JournalEntryLine[] = [];

  const addLine = (accountId: string, debitSDG: number, creditSDG: number, lineNotes: string) => {
    const acc = accounts.find(a => a.id === accountId);
    const accCurrency = acc?.currency || 'SDG';
    const rate = Number(exchangeRates[`${accCurrency}_to_SDG` as keyof ExchangeRates]) || 1;

    // Convert SDG back to original currency if the ledger account is multi-currency
    const debitOriginal = accCurrency === 'SDG' ? debitSDG : Math.round((debitSDG / rate) * 100) / 100;
    const creditOriginal = accCurrency === 'SDG' ? creditSDG : Math.round((creditSDG / rate) * 100) / 100;

    lines.push({
      id: generateId('jvl'),
      accountId,
      debitSDG: Math.round(debitSDG * 100) / 100,
      creditSDG: Math.round(creditSDG * 100) / 100,
      debitOriginal,
      creditOriginal,
      currency: accCurrency,
      exchangeRate: rate,
      notes: lineNotes,
      costCenterId
    });
  };

  switch (type) {
    case 'Sales Invoice': {
      // 1. Debit Accounts Receivable (acc-1103)
      addLine('acc-1103', amountSDG, 0, `Sales Invoice ${referenceNumber} - Customer Debit`);
      // 2. Credit Parts Sales Revenue (acc-4101)
      addLine('acc-4101', 0, amountSDG, `Sales Invoice ${referenceNumber} - Parts Revenue`);

      if (inventoryCostSDG > 0) {
        // 3. Debit Cost of Goods Sold (acc-5101)
        addLine('acc-5101', inventoryCostSDG, 0, `COGS for Invoice ${referenceNumber}`);
        // 4. Credit Inventory (acc-1104)
        addLine('acc-1104', 0, inventoryCostSDG, `Inventory release for Invoice ${referenceNumber}`);
      }
      break;
    }

    case 'Receipt Voucher': {
      const targetBankLedgerId = cashBankAccountId || 'acc-1101'; // Default cash in hand
      // 1. Debit Bank/Cash Account
      addLine(targetBankLedgerId, amountSDG, 0, `Receipt Voucher ${referenceNumber} - Funds received`);
      // 2. Credit Accounts Receivable (acc-1103)
      addLine('acc-1103', 0, amountSDG, `Receipt Voucher ${referenceNumber} - Customer receipt`);
      break;
    }

    case 'Purchase Invoice': {
      // Landed inventory cost going to Inventory Account
      const purchasePartValue = amountSDG;
      // 1. Debit Inventory Account (acc-1104)
      addLine('acc-1104', purchasePartValue, 0, `Purchase Ingestion ${referenceNumber} - Parts Assets`);
      // 2. Credit Supplier Payables (acc-2101)
      addLine('acc-2101', 0, purchasePartValue, `Purchase Order ${referenceNumber} - Supplier Credit`);
      break;
    }

    case 'Shipment Costs': {
      const customs = additionalCosts.customsSDG || 0;
      const shipping = additionalCosts.shippingSDG || 0;
      const transport = additionalCosts.transportSDG || 0;
      const totalCosts = customs + shipping + transport;

      if (totalCosts > 0) {
        // Debit Inventory (acc-1104) because landed cost increases inventory value
        addLine('acc-1104', totalCosts, 0, `Landed shipment expenses capitalized - Ref ${referenceNumber}`);

        // Credit Accounts Payable or Cash
        if (customs > 0) {
          addLine('acc-2102', 0, customs, `Accrued Customs Clearances - Ref ${referenceNumber}`);
        }
        if (shipping > 0) {
          addLine('acc-2101', 0, shipping, `Accrued Shipping and Freight Payables - Ref ${referenceNumber}`);
        }
        if (transport > 0) {
          addLine('acc-1101', 0, transport, `Cash paid for local inland transport - Ref ${referenceNumber}`);
        }
      }
      break;
    }

    case 'Payment Voucher': {
      const sourceBankLedgerId = cashBankAccountId || 'acc-1101';
      // 1. Debit Supplier Accounts Payable (acc-2101)
      addLine('acc-2101', amountSDG, 0, `Payment Voucher ${referenceNumber} - Supplier Debt Settled`);
      // 2. Credit Cash/Bank Asset
      addLine(sourceBankLedgerId, 0, amountSDG, `Payment Voucher ${referenceNumber} - Cash disbursed`);
      break;
    }

    case 'Expense Entry': {
      const sourceBankLedgerId = cashBankAccountId || 'acc-1101';
      const expenseLedgerId = expenseAccountId || 'acc-5203'; // Defaults to utilities
      // 1. Debit Expense Account
      addLine(expenseLedgerId, amountSDG, 0, `Expense Vchr ${referenceNumber} - G&A Debit`);
      // 2. Credit Cash/Bank Asset
      addLine(sourceBankLedgerId, 0, amountSDG, `Expense Vchr ${referenceNumber} - Outflow`);
      break;
    }

    case 'Returns': {
      // Customer return
      // 1. Debit Parts Revenue (or Sales Returns)
      addLine('acc-4101', amountSDG, 0, `Product Return ${referenceNumber} - Sales Debit Reversal`);
      // 2. Credit Customer Accounts Receivable or cash
      addLine('acc-1103', 0, amountSDG, `Product Return ${referenceNumber} - Customer Credit Settlement`);

      if (inventoryCostSDG > 0) {
        // COGS Reversal: Debit Inventory, Credit COGS
        addLine('acc-1104', inventoryCostSDG, 0, `Inventory restoration - Return ${referenceNumber}`);
        addLine('acc-5101', 0, inventoryCostSDG, `COGS reversal - Return ${referenceNumber}`);
      }
      break;
    }

    case 'Inventory Adjustment': {
      const isAddition = amountSDG > 0;
      const absAmount = Math.abs(amountSDG);

      if (isAddition) {
        // Gain: Debit Inventory, Credit Services/Other Revenue
        addLine('acc-1104', absAmount, 0, `Inventory Adjustment Addition - Ref ${referenceNumber}`);
        addLine('acc-4102', 0, absAmount, `Stock gain recognition - Ref ${referenceNumber}`);
      } else {
        // Loss: Debit Inventory Losses Expense, Credit Inventory
        addLine('acc-5205', absAmount, 0, `Inventory Write-off Loss - Ref ${referenceNumber}`);
        addLine('acc-1104', 0, absAmount, `Damaged/Missing Inventory release - Ref ${referenceNumber}`);
      }
      break;
    }

    case 'Inventory Revaluation': {
      const isGain = amountSDG > 0;
      const absAmount = Math.abs(amountSDG);

      if (isGain) {
        addLine('acc-1104', absAmount, 0, `Inventory Revaluation Surplus - Ref ${referenceNumber}`);
        addLine('acc-4103', 0, absAmount, `Unrealized Inventory holding gain`);
      } else {
        addLine('acc-5205', absAmount, 0, `Inventory Revaluation Deficit (LCM) - Ref ${referenceNumber}`);
        addLine('acc-1104', 0, absAmount, `Inventory value markdown`);
      }
      break;
    }

    case 'Currency Revaluation': {
      const isGain = amountSDG > 0;
      const absAmount = Math.abs(amountSDG);

      if (isGain) {
        // Debit Cash/Bank currency account, Credit FX Gain
        if (cashBankAccountId) {
          addLine(cashBankAccountId, absAmount, 0, `FX Revaluation surplus on account`);
        } else {
          addLine('acc-1102-3', absAmount, 0, `FX Revaluation surplus (DIB)`);
        }
        addLine('acc-4103', 0, absAmount, `Realized/Unrealized FX rate gain`);
      } else {
        // Debit FX Loss, Credit Cash/Bank currency account
        addLine('acc-5206', absAmount, 0, `Realized/Unrealized FX rate loss`);
        if (cashBankAccountId) {
          addLine(cashBankAccountId, 0, absAmount, `FX Revaluation deficit on account`);
        } else {
          addLine('acc-1102-3', 0, absAmount, `FX Revaluation deficit (DIB)`);
        }
      }
      break;
    }

    case 'Stock Transfer': {
      // Rebalancing: Credits Warehouse A, Debits Warehouse B (normally no value change, but cost center change is posted)
      // Standard stock transfer doesn't change general ledger unless warehouses are tracked in separate ledger accounts,
      // but to show Cost Center tracking we can debit/credit the same inventory account with different cost center IDs.
      addLine('acc-1104', amountSDG, 0, `Stock transfer receipt - Ref ${referenceNumber}`);
      addLine('acc-1104', 0, amountSDG, `Stock transfer issue - Ref ${referenceNumber}`);
      break;
    }

    default:
      break;
  }

  // Ensure entries are perfectly balanced (Debits === Credits)
  const totalDebit = lines.reduce((sum, l) => sum + l.debitSDG, 0);
  const totalCredit = lines.reduce((sum, l) => sum + l.creditSDG, 0);

  if (Math.abs(totalDebit - totalCredit) > 0.01) {
    const diff = totalDebit - totalCredit;
    // Inject a rounding adjustment line to make it perfectly balanced
    if (diff > 0) {
      addLine('acc-5204', 0, diff, `Auto rounding adjustment`);
    } else {
      addLine('acc-5204', Math.abs(diff), 0, `Auto rounding adjustment`);
    }
  }

  return {
    id: entryId,
    entryNumber: referenceNumber.startsWith('JV') ? referenceNumber : `JV-${getTodayDate()}-${Math.floor(1000 + Math.random() * 9000)}`,
    date,
    postingDate,
    reference: referenceNumber,
    notes,
    isAutomatic: true,
    status: 'Posted',
    lines,
    user,
    type: 'Automatic'
  };
}

// Function to calculate updated account balances based on journal entry lines
export function postJournalEntryToBalances(entry: JournalEntry, currentAccounts: Account[]): Account[] {
  if (entry.status !== 'Posted') return currentAccounts;

  return currentAccounts.map(acc => {
    let debitSum = 0;
    let creditSum = 0;
    let originalDebitSum = 0;
    let originalCreditSum = 0;

    entry.lines.forEach(line => {
      if (line.accountId === acc.id) {
        debitSum += line.debitSDG;
        creditSum += line.creditSDG;
        originalDebitSum += line.debitOriginal;
        originalCreditSum += line.creditOriginal;
      }
    });

    if (debitSum === 0 && creditSum === 0) return acc;

    let balanceSDGDiff = 0;
    let balanceOriginalDiff = 0;

    if (acc.type === 'Asset' || acc.type === 'Expense') {
      balanceSDGDiff = debitSum - creditSum;
      balanceOriginalDiff = originalDebitSum - originalCreditSum;
    } else {
      // Liabilities, Equity, Revenue
      balanceSDGDiff = creditSum - debitSum;
      balanceOriginalDiff = originalCreditSum - originalDebitSum;
    }

    return {
      ...acc,
      balanceSDG: acc.balanceSDG + balanceSDGDiff,
      balanceOriginal: acc.balanceOriginal + balanceOriginalDiff
    };
  });
}
