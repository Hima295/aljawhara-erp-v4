/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ERPNextConfig {
  erpUrl: string;
  siteName: string;
  authMode: 'token' | 'password';
  apiKey: string;
  apiSecret: string;
  username?: string;
  password?: string;
  timeout: number; // in seconds
  verifySsl: boolean;
  reconnectAutomatically?: boolean;
  isConnected: boolean;
}

const STORAGE_KEY = 'partsflow_erpnext_config';

const DEFAULT_CONFIG: ERPNextConfig = {
  erpUrl: 'http://localhost:8081',
  siteName: '',
  authMode: 'token',
  apiKey: '',
  apiSecret: '',
  username: '',
  password: '',
  timeout: 10,
  verifySsl: false,
  reconnectAutomatically: true,
  isConnected: false,
};

export const loadConfig = (): ERPNextConfig => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (data) {
      const parsed = JSON.parse(data);
      return { ...DEFAULT_CONFIG, ...parsed };
    }
  } catch (error) {
    console.error('Failed to load ERPNext configuration:', error);
  }
  return { ...DEFAULT_CONFIG };
};

export const saveConfig = (config: ERPNextConfig): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch (error) {
    console.error('Failed to save ERPNext configuration:', error);
  }
};

export const clearConfig = (): void => {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.error('Failed to clear ERPNext configuration:', error);
  }
};
