/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ERPNextConfig } from './configuration';

export interface AuthHeaders {
  Authorization: string;
  'Accept': string;
  'Content-Type': string;
}

/**
 * Validates format of API Key and API Secret
 */
export const validateCredentials = (apiKey: string, apiSecret: string): { isValid: boolean; errorEn?: string; errorAr?: string } => {
  if (!apiKey || apiKey.trim() === '') {
    return {
      isValid: false,
      errorEn: 'API Key cannot be empty',
      errorAr: 'مفتاح واجهة برمجة التطبيقات (API Key) لا يمكن أن يكون فارغاً',
    };
  }
  if (!apiSecret || apiSecret.trim() === '') {
    return {
      isValid: false,
      errorEn: 'API Secret cannot be empty',
      errorAr: 'السر الخاص بواجهة برمجة التطبيقات (API Secret) لا يمكن أن يكون فارغاً',
    };
  }

  // Basic check for typical Frappe key formats
  if (apiKey.length < 8) {
    return {
      isValid: false,
      errorEn: 'API Key seems too short (usually 15-16 characters)',
      errorAr: 'يبدو مفتاح API قصيراً جداً (عادة ما يتكون من 15-16 خانة)',
    };
  }

  if (apiSecret.length < 8) {
    return {
      isValid: false,
      errorEn: 'API Secret seems too short (usually 15-16 characters)',
      errorAr: 'يبدو سر الـ API قصيراً جداً (عادة ما يتكون من 15-16 خانة)',
    };
  }

  return { isValid: true };
};

/**
 * Generates Frappe authorization header using API Key and Secret
 * Header Format: token API_KEY:API_SECRET
 */
export const getAuthHeaders = (config: ERPNextConfig): AuthHeaders => {
  const { apiKey, apiSecret } = config;
  return {
    Authorization: `token ${apiKey.trim()}:${apiSecret.trim()}`,
    'Accept': 'application/json',
    'Content-Type': 'application/json',
  };
};
