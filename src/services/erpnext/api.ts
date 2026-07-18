/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ERPNextConfig } from './configuration';
import { getAuthHeaders } from './authentication';

/**
 * Enterprise Frappe REST API base client class to prove the modular design
 */
export class FrappeRESTClient {
  private config: ERPNextConfig;

  constructor(config: ERPNextConfig) {
    this.config = config;
  }

  /**
   * Helper to perform low-level HTTP requests to Frappe REST endpoint
   */
  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const baseUrl = this.config.erpUrl.replace(/\/$/, '');
    const url = `${baseUrl}/api/resource/${endpoint}`;
    
    const headers = {
      ...getAuthHeaders(this.config),
      ...(options.headers || {}),
    } as any;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), (this.config.timeout || 10) * 1000);

    try {
      const response = await fetch(url, {
        ...options,
        headers,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`Frappe Resource HTTP Error: ${response.status} ${response.statusText}`);
      }

      const body = await response.json();
      return body.data as T;
    } catch (error: any) {
      clearTimeout(timeoutId);
      throw error;
    }
  }

  /**
   * Placeholder to fetch any DocType resources (e.g. 'Item', 'Supplier', 'Customer')
   * In future synchronization phases, these generic methods will execute real sync routines.
   */
  public async getList<T>(doctype: string, filters?: Record<string, any>, fields: string[] = ['name']): Promise<T[]> {
    let endpoint = doctype;
    const queryParams = new URLSearchParams();
    
    if (fields && fields.length > 0) {
      queryParams.append('fields', JSON.stringify(fields));
    }
    if (filters) {
      queryParams.append('filters', JSON.stringify(filters));
    }

    const queryString = queryParams.toString();
    if (queryString) {
      endpoint += `?${queryString}`;
    }

    return this.request<T[]>(endpoint, { method: 'GET' });
  }

  public async getDocument<T>(doctype: string, docname: string): Promise<T> {
    return this.request<T>(`${doctype}/${encodeURIComponent(docname)}`, { method: 'GET' });
  }

  public async createDocument<T>(doctype: string, data: Record<string, any>): Promise<T> {
    return this.request<T>(doctype, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  public async updateDocument<T>(doctype: string, docname: string, data: Record<string, any>): Promise<T> {
    return this.request<T>(`${doctype}/${encodeURIComponent(docname)}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  public async deleteDocument(doctype: string, docname: string): Promise<void> {
    await this.request<any>(`${doctype}/${encodeURIComponent(docname)}`, {
      method: 'DELETE',
    });
  }
}
