/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { CurrencyType, ExchangeRates, Product } from '../types';

/**
 * Converts any original currency amount to SDG
 */
export function convertToSDG(amount: number, currency: CurrencyType, rates: ExchangeRates): number {
  switch (currency) {
    case 'USD':
      return amount * rates.USD_to_SDG;
    case 'SAR':
      return amount * rates.SAR_to_SDG;
    case 'AED':
      return amount * rates.AED_to_SDG;
    case 'SDG':
    default:
      return amount;
  }
}

/**
 * Converts an SDG amount to other target currencies
 */
export function convertSDGTo(amountSDG: number, targetCurrency: CurrencyType, rates: ExchangeRates): number {
  if (amountSDG === 0) return 0;
  switch (targetCurrency) {
    case 'USD':
      return amountSDG / rates.USD_to_SDG;
    case 'SAR':
      return amountSDG / rates.SAR_to_SDG;
    case 'AED':
      return amountSDG / rates.AED_to_SDG;
    case 'SDG':
    default:
      return amountSDG;
  }
}

/**
 * Full currency breakdown from an SDG amount
 */
export interface CurrencyBreakdown {
  SDG: number;
  SAR: number;
  AED: number;
  USD: number;
}

export function getCurrencyBreakdown(amountSDG: number, rates: ExchangeRates): CurrencyBreakdown {
  return {
    SDG: amountSDG,
    SAR: amountSDG / (rates.SAR_to_SDG || 160),
    AED: amountSDG / (rates.AED_to_SDG || 163),
    USD: amountSDG / (rates.USD_to_SDG || 600)
  };
}

/**
 * Calculates landed cost of a product in SDG
 */
export function calculateLandedCost(
  originalPrice: number,
  currency: CurrencyType,
  rates: ExchangeRates,
  shippingSDG: number,
  customsSDG: number,
  bankChargesSDG: number,
  transportSDG: number,
  miscExpenseSDG: number
): number {
  const baseCostSDG = convertToSDG(originalPrice, currency, rates);
  return baseCostSDG + shippingSDG + customsSDG + bankChargesSDG + transportSDG + miscExpenseSDG;
}

/**
 * Calculates selling price given landed cost and margin percent
 */
export function calculateSellingPrice(landedCostSDG: number, marginPercent: number): number {
  return landedCostSDG * (1 + marginPercent / 100);
}

/**
 * Generates an SVG-compatible visual barcode pattern (Code 128 pseudo-generator)
 * This generates a clean list of bar widths (thin, thick, spaces) based on the barcode string
 */
export function generateBarcodePattern(text: string): { width: number; fill: string }[] {
  // A consistent hashing function to generate visual bars based on barcode characters
  const pattern: { width: number; fill: string }[] = [];
  const cleanText = text.replace(/[^0-9A-Z-]/gi, '') || '000000000';
  
  // Start guard bar
  pattern.push({ width: 2, fill: '#000000' });
  pattern.push({ width: 1, fill: 'transparent' });
  pattern.push({ width: 1, fill: '#000000' });
  pattern.push({ width: 2, fill: 'transparent' });

  for (let i = 0; i < cleanText.length; i++) {
    const code = cleanText.charCodeAt(i);
    // Determine bar segments using bit positions of the character code
    for (let bit = 0; bit < 6; bit++) {
      const isBar = ((code >> bit) & 1) === 1;
      const width = ((code + bit) % 3 === 0) ? 3 : (((code + bit) % 2 === 0) ? 2 : 1);
      pattern.push({
        width: width,
        fill: isBar ? '#000000' : 'transparent',
      });
    }
    // Tiny spacing
    pattern.push({ width: 1, fill: 'transparent' });
  }

  // End guard bar
  pattern.push({ width: 2, fill: '#000000' });
  pattern.push({ width: 1, fill: 'transparent' });
  pattern.push({ width: 3, fill: '#000000' });
  
  return pattern;
}

/**
 * Checks if a selling price represents a loss (under actual cost)
 */
export function checkLossState(sellingPriceSDG: number, landedCostSDG: number): {
  isLoss: boolean;
  lossAmountSDG: number;
  lossPercentage: number;
} {
  const isLoss = sellingPriceSDG < landedCostSDG;
  const lossAmountSDG = isLoss ? landedCostSDG - sellingPriceSDG : 0;
  const lossPercentage = landedCostSDG > 0 ? (lossAmountSDG / landedCostSDG) * 100 : 0;
  return {
    isLoss,
    lossAmountSDG,
    lossPercentage
  };
}
