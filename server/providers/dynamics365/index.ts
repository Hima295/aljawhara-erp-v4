/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ERPProvider } from '../provider-interface';

export class Dynamics365Provider implements ERPProvider {
  id = 'dynamics365';
  name = 'Microsoft Dynamics 365 Business Central';
  isPlanned = true;

  async connect(config: any): Promise<any> { throw new Error('Dynamics 365 integration is planned.'); }
  async disconnect(): Promise<any> { throw new Error('Dynamics 365 integration is planned.'); }
  async testConnection(config: any): Promise<any> {
    return {
      success: false,
      status: 'Disconnected',
      messageEn: 'Microsoft Dynamics 365 integration is currently planned for the ALJAWHRA Enterprise roadmap.',
      messageAr: 'تكامل Microsoft Dynamics 365 مخطط له حالياً ضمن خارطة طريق منصة الجوهرة للمؤسسات.'
    };
  }
  async getCompanies() { return { data: [] }; }
  async getWarehouses() { return { data: [] }; }
  async getItemGroups() { return { data: [] }; }
  async getItems() { return { data: [] }; }
  async getCustomers() { return { data: [] }; }
  async getSuppliers() { return { data: [] }; }
  async getStock() { return { data: [] }; }
  async getSales() { return { data: [] }; }
  async getPurchases() { return { data: [] }; }
  async sync() { return { count: 0, duration: 0 }; }
}
