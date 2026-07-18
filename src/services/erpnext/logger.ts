/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface LogEntry {
  id: string;
  timestamp: string;
  level: 'info' | 'success' | 'warn' | 'error';
  service: string;
  messageEn: string;
  messageAr: string;
  details?: string;
  latencyMs?: number;
}

const LOGS_STORAGE_KEY = 'partsflow_erpnext_logs';

export const loadLogs = (): LogEntry[] => {
  try {
    const data = localStorage.getItem(LOGS_STORAGE_KEY);
    if (data) {
      return JSON.parse(data);
    }
  } catch (error) {
    console.error('Failed to load ERPNext logs:', error);
  }
  return [];
};

export const saveLogs = (logs: LogEntry[]): void => {
  try {
    localStorage.setItem(LOGS_STORAGE_KEY, JSON.stringify(logs.slice(0, 100))); // Keep last 100 logs
  } catch (error) {
    console.error('Failed to save ERPNext logs:', error);
  }
};

export const addLog = (
  level: LogEntry['level'],
  service: string,
  messageEn: string,
  messageAr: string,
  details?: string,
  latencyMs?: number
): LogEntry => {
  const newEntry: LogEntry = {
    id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
    timestamp: new Date().toISOString(),
    level,
    service,
    messageEn,
    messageAr,
    details,
    latencyMs,
  };

  const logs = loadLogs();
  logs.unshift(newEntry);
  saveLogs(logs);
  return newEntry;
};

export const clearLogs = (): void => {
  try {
    localStorage.removeItem(LOGS_STORAGE_KEY);
  } catch (error) {
    console.error('Failed to clear ERPNext logs:', error);
  }
};
