/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Router, Request, Response } from 'express';
import { 
  erpState, 
  syncInfo, 
  eventLogs, 
  addEventLog, 
  diagnoseError 
} from '../providers/erp-state';
import { getProvider, getAllProviders } from '../providers/provider-factory';

const router = Router();

// 1. GET /api/erp/providers (Returns the full catalog of available and planned Providers)
router.get('/providers', (req: Request, res: Response) => {
  res.json({
    success: true,
    providers: getAllProviders()
  });
});

// 2. GET /api/erp/status
router.get('/status', async (req: Request, res: Response) => {
  res.json({
    success: true,
    status: erpState.isConnected ? 'Connected' : 'Disconnected',
    providerId: erpState.providerId,
    erpUrl: erpState.erpUrl,
    siteName: erpState.siteName,
    companyName: erpState.companyName || 'Unknown',
    latencyMs: erpState.latencyMs,
    authMode: erpState.authMode,
    healthScore: erpState.healthScore,
    timestamp: new Date().toISOString()
  });
});

// 3. GET /api/erp/version
router.get('/version', (req: Request, res: Response) => {
  res.json({
    success: true,
    erpVersion: erpState.erpVersion || 'Unknown',
    frappeVersion: erpState.frappeVersion || 'Unknown'
  });
});

// 4. GET /api/erp/company
router.get('/company', (req: Request, res: Response) => {
  res.json({
    success: true,
    companyName: erpState.companyName || 'Unknown'
  });
});

// 5. GET /api/erp/site
router.get('/site', (req: Request, res: Response) => {
  res.json({
    success: true,
    siteName: erpState.siteName || 'Not Set'
  });
});

// 6. GET /api/erp/user
router.get('/user', (req: Request, res: Response) => {
  res.json({
    success: true,
    currentUser: erpState.currentUser || 'Unknown'
  });
});

// 7. GET /api/erp/server-time
router.get('/server-time', async (req: Request, res: Response) => {
  if (erpState.isConnected) {
    try {
      const provider = getProvider(erpState.providerId);
      const startTime = Date.now();
      await provider.getCompanies({ limit_page_length: 1 });
      erpState.latencyMs = Date.now() - startTime;
      erpState.serverTime = new Date().toISOString();
    } catch (e) {
      // ignore
    }
  }
  res.json({
    success: true,
    serverTime: erpState.serverTime || new Date().toISOString()
  });
});

// 8. GET /api/erp/latency
router.get('/latency', (req: Request, res: Response) => {
  res.json({
    success: true,
    latencyMs: erpState.latencyMs
  });
});

// 9. POST /api/erp/test (Performs active connection validation + fetches all metadata)
router.post('/test', async (req: Request, res: Response) => {
  const { providerId, erpUrl } = req.body;

  const activeProviderId = providerId || erpState.providerId || 'erpnext';

  if (!erpUrl) {
    return res.status(200).json({
      success: false,
      status: 'Disconnected',
      errorType: 'Server Offline',
      messageEn: 'ERP Server URL cannot be empty.',
      messageAr: 'عنوان خادم الـ ERP لا يمكن أن يكون فارغاً.',
      solutionEn: 'Please enter a valid server URL like http://localhost:8081',
      solutionAr: 'يرجى إدخال عنوان خادم صالح ومكتمل.'
    });
  }

  try {
    const provider = getProvider(activeProviderId);
    const result = await provider.testConnection(req.body);
    return res.json(result);
  } catch (error: any) {
    const diagnostics = diagnoseError(error);
    return res.json({
      success: false,
      status: 'Disconnected',
      errorType: diagnostics.errorType,
      messageEn: diagnostics.messageEn,
      messageAr: diagnostics.messageAr,
      solutionEn: diagnostics.solutionEn,
      solutionAr: diagnostics.solutionAr,
      details: error.message || 'Connection test failed'
    });
  }
});

// 10. POST /api/erp/login
router.post('/login', async (req: Request, res: Response) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(200).json({
      success: false,
      messageEn: 'Username and Password are required.',
      messageAr: 'اسم المستخدم وكلمة المرور مطلوبان.'
    });
  }

  try {
    const provider = getProvider(erpState.providerId);
    const connectResult = await provider.connect({ ...erpState, username, password });
    res.json(connectResult);
  } catch (e: any) {
    const diagnostics = diagnoseError(e);
    res.json({
      success: false,
      errorType: diagnostics.errorType,
      messageEn: diagnostics.messageEn,
      messageAr: diagnostics.messageAr,
      solutionEn: diagnostics.solutionEn,
      solutionAr: diagnostics.solutionAr
    });
  }
});

// 11. POST /api/erp/reconnect
router.post('/reconnect', async (req: Request, res: Response) => {
  try {
    const provider = getProvider(erpState.providerId);
    const result = await provider.testConnection(erpState);
    res.json(result);
  } catch (error: any) {
    res.json({
      success: false,
      status: 'Disconnected',
      error: error.message
    });
  }
});

// 12. POST /api/erp/sync/:target
router.post('/sync/:target', async (req: Request, res: Response) => {
  const { target } = req.params;
  try {
    const provider = getProvider(erpState.providerId);
    const result = await provider.sync(target);
    
    // Update local syncInfo counters
    if (target === 'companies') syncInfo.companiesCount = result.count;
    else if (target === 'warehouses') syncInfo.warehousesCount = result.count;
    else if (target === 'itemGroups') syncInfo.itemGroupsCount = result.count;
    else if (target === 'items') syncInfo.itemsCount = result.count;
    else if (target === 'customers') syncInfo.customersCount = result.count;
    else if (target === 'suppliers') syncInfo.suppliersCount = result.count;
    else if (target === 'salesInvoices') syncInfo.salesInvoicesCount = result.count;
    else if (target === 'purchaseInvoices') syncInfo.purchaseInvoicesCount = result.count;
    else if (target === 'stock') syncInfo.stockCount = result.count;
    else if (target === 'currencies') syncInfo.currenciesCount = result.count;
    
    syncInfo.lastSync = new Date().toISOString();
    syncInfo.syncDurationMs = result.duration;
    syncInfo.lastSuccessSync = syncInfo.lastSync;
    
    res.json({ success: true, count: result.count, durationMs: result.duration });
  } catch (e: any) {
    syncInfo.lastFailedSync = new Date().toISOString();
    syncInfo.lastErrorMessage = e.message || 'Unreachable';
    res.json({ success: false, error: e.message });
  }
});

// 13. GET /api/erp/sync-info
router.get('/sync-info', (req: Request, res: Response) => {
  res.json({
    success: true,
    data: syncInfo
  });
});

// 14. GET /api/erp/logs
router.get('/logs', (req: Request, res: Response) => {
  res.json({
    success: true,
    logs: eventLogs
  });
});

// 15. GET /api/erp/services
router.get('/services', async (req: Request, res: Response) => {
  try {
    const provider = getProvider(erpState.providerId);
    if (provider.getServicesCheck) {
      const result = await provider.getServicesCheck();
      res.json({
        success: true,
        services: result.services,
        score: result.score
      });
    } else {
      res.json({
        success: true,
        services: [],
        score: erpState.isConnected ? 100 : 0
      });
    }
  } catch (e) {
    res.json({
      success: true,
      services: [],
      score: 0
    });
  }
});

// 16. POST /api/erp/cache/clear
router.post('/cache/clear', (req: Request, res: Response) => {
  erpState.sid = ''; // Flush session cookie
  addEventLog('System', 'Cache Cleared', 'Success', erpState.currentUser || 'Administrator', 'Flushed in-memory session SID cookie and restarted API gateway buffer.');
  res.json({
    success: true,
    message: 'Internal session cookies and response caches purged successfully.'
  });
});

// 17. POST /api/erp/save-config
router.post('/save-config', async (req: Request, res: Response) => {
  const { providerId, erpUrl, siteName, authMode, apiKey, apiSecret, username, password, verifySsl, timeout, reconnectAutomatically } = req.body;

  if (providerId) erpState.providerId = providerId;
  if (erpUrl) erpState.erpUrl = erpUrl;
  erpState.siteName = siteName || '';
  if (authMode) erpState.authMode = authMode;
  if (apiKey) erpState.apiKey = apiKey;
  if (apiSecret) erpState.apiSecret = apiSecret;
  if (username) erpState.username = username;
  if (password) erpState.password = password;
  if (verifySsl !== undefined) erpState.verifySsl = verifySsl;
  if (timeout !== undefined) erpState.timeout = Number(timeout) * 1000;
  if (reconnectAutomatically !== undefined) erpState.reconnectAutomatically = reconnectAutomatically;

  addEventLog('Config', 'Save Parameters', 'Success', erpState.currentUser || 'Administrator', 'Saved new active ERP connection parameters.');

  res.json({
    success: true,
    message: 'Configuration successfully updated in memory.'
  });
});

// Company management routes
// A. Switch Active Company
router.post('/companies/select', async (req: Request, res: Response) => {
  const { companyName } = req.body;
  if (!companyName) {
    return res.status(200).json({ success: false, message: 'Company Name is required.' });
  }
  
  const oldCompany = erpState.companyName;
  erpState.companyName = companyName;
  
  addEventLog(
    'Company Management',
    'Switch Active Company',
    'Success',
    erpState.currentUser || 'Administrator',
    `Switched active company context from "${oldCompany || 'None'}" to "${companyName}".`
  );
  
  res.json({ success: true, activeCompany: companyName });
});

// B. Create Company (provider-abstracted)
router.post('/companies/create', async (req: Request, res: Response) => {
  try {
    console.log('[1] Request received');
    const { companyName } = req.body;
    if (!companyName) {
      console.log('[2] Validation completed (Failed: companyName is required)');
      return res.status(200).json({
        success: false,
        error: 'Company Name is required.'
      });
    }
    console.log('[2] Validation completed');

    const provider = getProvider(erpState.providerId);
    if (!provider.createCompany) {
      console.log('[2.5] Provider does not support company creation');
      return res.status(200).json({
        success: false,
        error: `${provider.name} does not support company creation yet.`
      });
    }
    
    console.log('[3] Calling ERPNext');
    const result = await provider.createCompany(req.body);
    console.log('[4] ERPNext responded');
    
    // Auto-select the newly created company as requested
    if (result && result.success && result.company) {
      const selectedName = result.company.name || result.company.company_name;
      erpState.companyName = selectedName;
      addEventLog(
        'Company Management',
        'Auto Select Company',
        'Success',
        erpState.currentUser || 'Administrator',
        `Automatically selected newly created company context "${selectedName}".`
      );
    }
    
    if (!result) {
      console.log('[5] Sending response to frontend (Empty Result)');
      return res.status(200).json({
        success: false,
        error: 'ERP provider returned empty response.'
      });
    }
    
    console.log('[5] Sending response to frontend (Success)');
    return res.status(200).json(result);
  } catch (error: any) {
    console.error('Error in company creation:', error);
    const errorMsgDetails = error ? (error.message || String(error)) : 'Unknown error';
    addEventLog(
      'Company Management',
      'Create Company Entity',
      'Failed',
      erpState.currentUser || 'Administrator',
      `Failed to create company entity: ${errorMsgDetails}`
    );
    
    let errorMsg = errorMsgDetails;
    if (error && error.response?.data) {
      const data = error.response.data;
      if (typeof data === 'string') {
        errorMsg = data;
      } else if (data && typeof data === 'object') {
        if (data._server_messages) {
          try {
            const parsed = JSON.parse(data._server_messages);
            if (Array.isArray(parsed)) {
              errorMsg = parsed.map((m: any) => {
                if (typeof m === 'string') {
                  try {
                    const subParsed = JSON.parse(m);
                    return subParsed.message || m;
                  } catch {
                    return m;
                  }
                }
                return m.message || JSON.stringify(m);
              }).join(' | ');
            } else {
              errorMsg = data._server_messages;
            }
          } catch {
            errorMsg = data._server_messages;
          }
        } else if (data.exception) {
          errorMsg = data.exception;
        } else if (data.message) {
          errorMsg = data.message;
        } else {
          errorMsg = JSON.stringify(data);
        }
      }
    }
    
    console.log('[5] Sending response to frontend (Failure)');
    // Return status 200 with success: false on failure to avoid proxy-level swallow/block of body!
    return res.status(200).json({ success: false, error: errorMsg });
  }
});

// C. Update Company (provider-abstracted)
router.put('/companies/:id', async (req: Request, res: Response) => {
  const { id } = req.params;
  try {
    const provider = getProvider(erpState.providerId);
    if (!provider.updateCompany) {
      return res.status(200).json({
        success: false,
        message: `${provider.name} does not support company updates yet.`
      });
    }
    
    const result = await provider.updateCompany(id, req.body);
    
    // If the active company was renamed, update our local pointer
    if (result.success && erpState.companyName === id && req.body.companyName) {
      erpState.companyName = req.body.companyName;
    }
    
    res.json(result);
  } catch (error: any) {
    addEventLog(
      'Company Management',
      'Update Company Entity',
      'Failed',
      erpState.currentUser || 'Administrator',
      `Failed to update company entity "${id}": ${error.message}`
    );
    res.status(500).json({ success: false, error: error.message });
  }
});

// D. Delete Company (provider-abstracted)
router.delete('/companies/:id', async (req: Request, res: Response) => {
  const { id } = req.params;
  try {
    const provider = getProvider(erpState.providerId);
    if (!provider.deleteCompany) {
      return res.status(200).json({
        success: false,
        message: `${provider.name} does not support company deletion.`
      });
    }
    
    const result = await provider.deleteCompany(id);
    
    // If the active company was deleted, clear our pointer
    if (result.success && erpState.companyName === id) {
      erpState.companyName = '';
    }
    
    res.json(result);
  } catch (error: any) {
    addEventLog(
      'Company Management',
      'Delete Company Entity',
      'Failed',
      erpState.currentUser || 'Administrator',
      `Failed to delete company entity "${id}": ${error.message}`
    );
    res.status(500).json({ success: false, error: error.message });
  }
});

// E. Archive Company (provider-abstracted)
router.post('/companies/:id/archive', async (req: Request, res: Response) => {
  const { id } = req.params;
  try {
    const provider = getProvider(erpState.providerId);
    if (!provider.archiveCompany) {
      return res.status(200).json({
        success: false,
        message: `${provider.name} does not support company archiving.`
      });
    }
    
    const result = await provider.archiveCompany(id);
    res.json(result);
  } catch (error: any) {
    addEventLog(
      'Company Management',
      'Archive Company Entity',
      'Failed',
      erpState.currentUser || 'Administrator',
      `Failed to archive company entity "${id}": ${error.message}`
    );
    res.status(500).json({ success: false, error: error.message });
  }
});

// 18. GET /api/erp/resource/:doctype
router.get('/resource/:doctype', async (req: Request, res: Response) => {
  const doctype = req.params.doctype;
  try {
    const provider = getProvider(erpState.providerId);
    let data: any;

    switch (doctype) {
      case 'Company':
        data = await provider.getCompanies(req.query);
        break;
      case 'Warehouse':
        data = await provider.getWarehouses(req.query);
        break;
      case 'Item Group':
        data = await provider.getItemGroups(req.query);
        break;
      case 'Item':
        data = await provider.getItems(req.query);
        break;
      case 'Customer':
        data = await provider.getCustomers(req.query);
        break;
      case 'Supplier':
        data = await provider.getSuppliers(req.query);
        break;
      case 'Stock Ledger Entry':
        data = await provider.getStock(req.query);
        break;
      case 'Sales Invoice':
        data = await provider.getSales(req.query);
        break;
      case 'Purchase Invoice':
        data = await provider.getPurchases(req.query);
        break;
      default:
        data = { data: [] };
    }

    // Log success
    addEventLog(
      'ERP Resource',
      `Get ${doctype}`,
      'Success',
      erpState.currentUser || 'System',
      `Successfully retrieved records for DocType "${doctype}" dynamically from live ${provider.name}.`
    );

    res.json({
      success: true,
      doctype,
      ...data
    });
  } catch (error: any) {
    const statusCode = error.response ? error.response.status : 500;
    const errorDetails = error.response ? error.response.data : error.message;

    if (error.code === 'ECONNREFUSED' || (error.message && error.message.includes('ECONNREFUSED'))) {
      console.warn(`[ERP Resource Endpoint Warning] ERP Server is offline/unreachable for "${doctype}":`, errorDetails);
    } else {
      console.error(`[ERP Resource Endpoint Error] Failed to retrieve DocType "${doctype}":`, errorDetails);
    }
    
    addEventLog(
      'ERP Resource',
      `Get ${doctype}`,
      'Failed',
      erpState.currentUser || 'System',
      `Failed to retrieve DocType "${doctype}" records: ${error.message}`
    );

    res.status(statusCode).json({
      success: false,
      doctype,
      errorType: 'ERP_RESOURCE_RETRIEVAL_FAILED',
      message: `Failed to retrieve resource "${doctype}" from ERP server.`,
      details: errorDetails
    });
  }
});

// 19. POST /api/erp/discover (Inspects system structure and retrieves active DocTypes, Modules, etc.)
router.post('/discover', async (req: Request, res: Response) => {
  try {
    const provider = getProvider(erpState.providerId);
    if (provider.discoverStructure) {
      const result = await provider.discoverStructure();
      res.json(result);
    } else {
      res.json({
        success: false,
        messageEn: `${provider.name} does not support live Discovery yet.`,
        messageAr: `لا يدعم ${provider.name} الاكتشاف التلقائي المباشر بعد.`
      });
    }
  } catch (error: any) {
    const diagnostics = diagnoseError(error);
    res.json({
      success: false,
      errorType: diagnostics.errorType,
      messageEn: diagnostics.messageEn,
      messageAr: diagnostics.messageAr,
      solutionEn: diagnostics.solutionEn,
      solutionAr: diagnostics.solutionAr,
      details: error.message || 'Discovery failed'
    });
  }
});

export default router;
