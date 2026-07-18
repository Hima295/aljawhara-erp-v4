/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Router } from 'express';
import { ERPNextController } from '../controllers/erpnext.controller';

const router = Router();
const controller = new ERPNextController();

// Support both GET and POST for testing connections
router.get('/test', controller.testConnection);
router.post('/test', controller.testConnection);

// Metadata endpoints
router.get('/version', controller.getVersion);
router.get('/system', controller.getSystemInfo);

// Resource retrieval endpoints
router.get('/items', controller.getItems);
router.get('/customers', controller.getCustomers);
router.get('/suppliers', controller.getSuppliers);
router.get('/warehouses', controller.getWarehouses);
router.get('/stock', controller.getStock);

// Data sync endpoints (scaffolded as requested for future phases)
router.post('/sync/items', controller.syncItems);
router.post('/sync/customers', controller.syncCustomers);
router.post('/sync/suppliers', controller.syncSuppliers);

export default router;
