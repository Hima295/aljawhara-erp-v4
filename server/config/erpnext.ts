/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import dotenv from 'dotenv';
dotenv.config();

export interface ERPNextBackendConfig {
  erpUrl: string;
  siteName: string;
  apiKey: string;
  apiSecret: string;
  timeout: number; // in milliseconds
  verifySsl: boolean;
}

export const getERPNextConfig = (): ERPNextBackendConfig => {
  return {
    erpUrl: (process.env.ERP_URL || 'https://demo.erpnext.com').replace(/\/$/, ''),
    siteName: process.env.ERP_SITE || 'demo.erpnext.com',
    apiKey: process.env.ERP_API_KEY || '',
    apiSecret: process.env.ERP_API_SECRET || '',
    timeout: parseInt(process.env.ERP_TIMEOUT || '10', 10) * 1000,
    verifySsl: process.env.VERIFY_SSL !== 'false',
  };
};
