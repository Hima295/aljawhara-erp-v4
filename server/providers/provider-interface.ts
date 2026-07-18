/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ERPProvider {
  id: string;
  name: string;
  isPlanned: boolean;

  connect(config: any): Promise<any>;
  disconnect(): Promise<any>;
  testConnection(config: any): Promise<any>;
  
  getCompanies(queryParams?: any): Promise<any>;
  getWarehouses(queryParams?: any): Promise<any>;
  getItemGroups(queryParams?: any): Promise<any>;
  getItems(queryParams?: any): Promise<any>;
  getCustomers(queryParams?: any): Promise<any>;
  getSuppliers(queryParams?: any): Promise<any>;
  getStock(queryParams?: any): Promise<any>;
  getSales(queryParams?: any): Promise<any>;
  getPurchases(queryParams?: any): Promise<any>;
  
  sync(entity: string): Promise<any>;
  
  // Enterprise Company Management
  createCompany?(data: any): Promise<any>;
  updateCompany?(id: string, data: any): Promise<any>;
  deleteCompany?(id: string): Promise<any>;
  archiveCompany?(id: string): Promise<any>;
  
  discoverStructure?(): Promise<any>;
  
  getServicesCheck?(): Promise<{
    score: number;
    services: Array<{
      id: string;
      nameEn: string;
      nameAr: string;
      status: 'Running' | 'Warning' | 'Offline';
    }>;
  }>;
}
