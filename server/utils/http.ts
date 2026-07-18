/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import https from 'https';
import { getERPNextConfig } from '../config/erpnext';

/**
 * Creates a pre-configured Axios instance for ERPNext communication
 */
export const createERPNextHttpClient = (customConfig?: {
  erpUrl?: string;
  apiKey?: string;
  apiSecret?: string;
  timeout?: number;
  verifySsl?: boolean;
}): AxiosInstance => {
  const envConfig = getERPNextConfig();
  
  const url = customConfig?.erpUrl || envConfig.erpUrl;
  const key = customConfig?.apiKey || envConfig.apiKey;
  const secret = customConfig?.apiSecret || envConfig.apiSecret;
  const timeoutMs = customConfig?.timeout !== undefined ? customConfig.timeout * 1000 : envConfig.timeout;
  const verifySsl = customConfig?.verifySsl !== undefined ? customConfig.verifySsl : envConfig.verifySsl;

  // Connection pooling & SSL configuration
  const httpsAgent = new https.Agent({
    keepAlive: true,
    maxSockets: 50,
    keepAliveMsecs: 1000,
    rejectUnauthorized: verifySsl,
  });

  const headers: Record<string, string> = {
    'Accept': 'application/json',
    'Content-Type': 'application/json',
  };

  if (key && secret) {
    headers['Authorization'] = `token ${key.trim()}:${secret.trim()}`;
  }

  const instance = axios.create({
    baseURL: url,
    timeout: timeoutMs,
    headers,
    httpsAgent,
  });

  // Request Interceptor (Logging)
  instance.interceptors.request.use(
    (config: InternalAxiosRequestConfig) => {
      (config as any).metadata = { startTime: performance.now() };
      return config;
    },
    (error) => Promise.reject(error)
  );

  // Retry Interceptor (Handling transient network failures)
  instance.interceptors.response.use(
    (response) => response,
    async (error) => {
      const config = error.config;
      if (!config) return Promise.reject(error);

      // Define retry parameters
      config.retryCount = config.retryCount ?? 0;
      const MAX_RETRIES = 2;

      // Only retry on network errors or 5xx server errors
      const isNetworkError = !error.response;
      const isServerError = error.response && error.response.status >= 500;

      if ((isNetworkError || isServerError) && config.retryCount < MAX_RETRIES) {
        config.retryCount += 1;
        
        // Exponential backoff delay
        const delay = Math.pow(2, config.retryCount) * 200;
        await new Promise((resolve) => setTimeout(resolve, delay));
        
        // Resend request
        return instance(config);
      }

      return Promise.reject(error);
    }
  );

  return instance;
};
