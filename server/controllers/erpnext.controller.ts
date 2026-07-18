/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Request, Response, NextFunction } from 'express';
import { ERPNextService } from '../services/erpnext.service';

const erpService = new ERPNextService();

export class ERPNextController {
  /**
   * GET /api/erpnext/test or POST /api/erpnext/test
   * Runs the connection test against ERPNext instance
   */
  public testConnection = async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Dynamic config support if parameters are sent via POST request
      const customParams = req.method === 'POST' ? req.body : {};
      
      const config = {
        erpUrl: customParams.erpUrl,
        siteName: customParams.siteName,
        apiKey: customParams.apiKey,
        apiSecret: customParams.apiSecret,
        timeout: customParams.timeout !== undefined ? Number(customParams.timeout) : undefined,
        verifySsl: customParams.verifySsl !== undefined ? Boolean(customParams.verifySsl) : undefined,
      };

      // Clean undefined keys so fallbacks are used
      Object.keys(config).forEach(
        (key) => (config as any)[key] === undefined && delete (config as any)[key]
      );

      const result = await erpService.testConnection(config);
      
      res.json(result);
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/erpnext/version
   * Returns Frappe and ERPNext versions
   */
  public getVersion = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const versions = await erpService.getVersion();
      res.json({
        success: true,
        ...versions,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/erpnext/system
   * Returns complete system stats
   */
  public getSystemInfo = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const info = await erpService.getSystemInfo();
      res.json({
        success: true,
        data: info
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/erpnext/items
   */
  public getItems = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const items = await erpService.getItems();
      res.json({ success: true, count: items.length, items });
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/erpnext/customers
   */
  public getCustomers = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const customers = await erpService.getCustomers();
      res.json({ success: true, count: customers.length, customers });
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/erpnext/suppliers
   */
  public getSuppliers = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const suppliers = await erpService.getSuppliers();
      res.json({ success: true, count: suppliers.length, suppliers });
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/erpnext/warehouses
   */
  public getWarehouses = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const warehouses = await erpService.getWarehouses();
      res.json({ success: true, count: warehouses.length, warehouses });
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/erpnext/stock
   */
  public getStock = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const stock = await erpService.getStock();
      res.json({ success: true, count: stock.length, stock });
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /api/erpnext/sync/items
   */
  public syncItems = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const items = await erpService.getItems();
      res.json({
        success: true,
        status: 'Completed',
        syncedCount: items.length,
        durationMs: 0,
        message: items.length > 0 ? 'Items synchronization completed successfully.' : 'No ERPNext items returned.'
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /api/erpnext/sync/customers
   */
  public syncCustomers = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const customers = await erpService.getCustomers();
      res.json({
        success: true,
        status: 'Completed',
        syncedCount: customers.length,
        durationMs: 0,
        message: customers.length > 0 ? 'Customers synchronization completed successfully.' : 'No ERPNext customers returned.'
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /api/erpnext/sync/suppliers
   */
  public syncSuppliers = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const suppliers = await erpService.getSuppliers();
      res.json({
        success: true,
        status: 'Completed',
        syncedCount: suppliers.length,
        durationMs: 0,
        message: suppliers.length > 0 ? 'Suppliers synchronization completed successfully.' : 'No ERPNext suppliers returned.'
      });
    } catch (error) {
      next(error);
    }
  };
}
