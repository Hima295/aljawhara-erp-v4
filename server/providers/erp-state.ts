/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Enterprise ERP Configuration and Active Telemetry State (Stored in-memory)
export interface ERPState {
  isConnected: boolean;
  providerId: string; // Active provider: e.g. 'erpnext', 'odoo'
  erpUrl: string;
  siteName: string;
  authMode: 'token' | 'password';
  apiKey: string;
  apiSecret: string;
  username: string;
  password: string;
  sid: string; // Active Session cookie for Password Mode
  verifySsl: boolean;
  timeout: number; // in ms
  reconnectAutomatically: boolean;
  erpVersion: string;
  frappeVersion: string;
  currentUser: string;
  companyName: string;
  serverTime: string;
  latencyMs: number;
  healthScore: number;
}

export const erpState: ERPState = {
  isConnected: false,
  providerId: 'erpnext',
  erpUrl: 'http://localhost:8081',
  siteName: '',
  authMode: 'token',
  apiKey: '',
  apiSecret: '',
  username: '',
  password: '',
  sid: '',
  verifySsl: false,
  timeout: 10000,
  reconnectAutomatically: true,
  erpVersion: 'Unknown',
  frappeVersion: 'Unknown',
  currentUser: '',
  companyName: '',
  serverTime: '',
  latencyMs: 0,
  healthScore: 0
};

// Integration Live Synchronization Metadata
export interface SyncInfo {
  lastSync: string;
  syncDurationMs: number;
  itemsCount: number;
  customersCount: number;
  suppliersCount: number;
  warehousesCount: number;
  companiesCount: number;
  currenciesCount: number;
  salesInvoicesCount: number;
  purchaseInvoicesCount: number;
  itemGroupsCount: number;
  stockCount: number;
  lastSuccessSync: string;
  lastFailedSync: string;
  lastErrorMessage: string;
}

export const syncInfo: SyncInfo = {
  lastSync: '',
  syncDurationMs: 0,
  itemsCount: 0,
  customersCount: 0,
  suppliersCount: 0,
  warehousesCount: 0,
  companiesCount: 0,
  currenciesCount: 0,
  salesInvoicesCount: 0,
  purchaseInvoicesCount: 0,
  itemGroupsCount: 0,
  stockCount: 0,
  lastSuccessSync: '',
  lastFailedSync: '',
  lastErrorMessage: ''
};

// Event Logs
export interface EventLog {
  id: string;
  date: string;
  time: string;
  service: string;
  action: string;
  status: 'Success' | 'Warning' | 'Failed';
  user: string;
  details: string;
}

export const eventLogs: EventLog[] = [];

// Local helper to log integration event
export function addEventLog(service: string, action: string, status: 'Success' | 'Warning' | 'Failed', user: string, details: string) {
  const now = new Date();
  const timeStr = now.toTimeString().split(' ')[0];
  eventLogs.unshift({
    id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    date: now.toISOString().split('T')[0],
    time: timeStr,
    service,
    action,
    status,
    user,
    details
  });
  // Keep logs list trimmed to 100 max
  if (eventLogs.length > 100) {
    eventLogs.pop();
  }
}

// ------------------------------------------------------------------
// ERROR DIAGNOSTICS GENERATOR
// ------------------------------------------------------------------
export interface ErrorDiagnostics {
  errorType: string;
  messageEn: string;
  messageAr: string;
  solutionEn: string;
  solutionAr: string;
}

export function diagnoseError(error: any): ErrorDiagnostics {
  const errorMsg = error.message || '';
  const errorCode = error.code || '';
  const status = error.response ? error.response.status : null;

  // 1. SSL Errors
  if (errorMsg.includes('self signed') || errorMsg.includes('certificate') || errorMsg.includes('SSL') || errorCode.includes('DEPTH_ZERO_SELF_SIGNED_CERT')) {
    return {
      errorType: 'SSL Error',
      messageEn: 'SSL handshake failed. Unsecure or self-signed certificate detected.',
      messageAr: 'فشل التحقق من أمان شهادة SSL. الخادم يستخدم شهادة ذاتية التوقيع غير معروفة.',
      solutionEn: 'Deactivate "SSL Enforce Verification" option in settings and try again.',
      solutionAr: 'قم بإلغاء تفعيل خيار "التحقق من شهادة أمان الاتصال (Verify SSL)" في الإعدادات.'
    };
  }

  // 2. Timeout
  if (errorCode === 'ECONNABORTED' || errorMsg.includes('timeout')) {
    return {
      errorType: 'Connection Timeout',
      messageEn: 'Connection timed out. The ERP server took too long to respond.',
      messageAr: 'انتهت مهلة الاتصال بالخادم. استغرق خادم ERP وقتاً أطول مما يجب للاستجابة.',
      solutionEn: 'Increase the timeout configuration limit or check the server load and firewalls.',
      solutionAr: 'قم بزيادة مهلة الاستجابة في الإعدادات أو تحقق من جدران الحماية بالخادم الخارجي.'
    };
  }

  // 3. Server Offline / Unreachable
  if (errorCode === 'ECONNREFUSED' || errorCode === 'ENOTFOUND' || errorMsg.includes('Network Error')) {
    return {
      errorType: 'Server Offline',
      messageEn: 'Could not connect to ERP Server. The server at the specified URL is offline or unreachable.',
      messageAr: 'تعذر الاتصال بخادم الـ ERP. الخادم الموجود في الرابط المحدد غير متصل أو لا يمكن الوصول إليه.',
      solutionEn: 'Make sure that the ERP service is running at the target URL/port and your local network routing is active.',
      solutionAr: 'تأكد من تشغيل نظام الـ ERP على العنوان والمنفذ المحددين وتأكد من سلامة كابل الشبكة وجهاز التوجيه.'
    };
  }

  // 4. HTTP Status Checks
  if (status) {
    if (status === 401 || status === 403) {
      if (erpState.authMode === 'token') {
        return {
          errorType: 'Authentication Failed',
          messageEn: 'Unauthorized access. The provided API Key or API Secret is invalid.',
          messageAr: 'دخول غير مصرح به. مفتاح واجهة التطبيقات (API Key) أو السر غير صحيح.',
          solutionEn: 'Verify your API access key in the ERP server and regenerate if necessary.',
          solutionAr: 'تأكد من إعدادات مفتاح الواجهة الخاص بالمستخدم في خادم الـ ERP.'
        };
      } else {
        return {
          errorType: 'Authentication Failed',
          messageEn: 'Unauthorized access. The provided Username or Password is correct.',
          messageAr: 'دخول غير مصرح به. اسم المستخدم أو كلمة المرور غير صحيحة.',
          solutionEn: 'Verify your login credentials and ensure the account is active in the ERP system.',
          solutionAr: 'تأكد من اسم المستخدم وكلمة المرور وصلاحية تشغيل الحساب في خادم الـ ERP.'
        };
      }
    }

    if (status === 404) {
      return {
        errorType: 'Unknown Host',
        messageEn: 'ERP REST API endpoint was not found (404 Error).',
        messageAr: 'لم يتم العثور على مسار الواجهة البرمجية بالخادم (خطأ 404).',
        solutionEn: 'Check if the site or instance name matches and is active. Ensure the REST API interface is not disabled.',
        solutionAr: 'تأكد من اسم الموقع وصحة إعدادات خادم الـ ERP الخاص بك.'
      };
    }

    if (status >= 500) {
      return {
        errorType: 'Database Unreachable',
        messageEn: 'Internal ERP server or database error. The database might be unreachable or restarting.',
        messageAr: 'حدث خطأ داخلي في خادم الـ ERP أو قاعدة البيانات. قد تكون قاعدة البيانات غير متاحة أو قيد إعادة التشغيل.',
        solutionEn: 'Check your server console logs, database service status, and network connection.',
        solutionAr: 'راجع سجلات الخادم، وتأكد من عمل خادم قاعدة البيانات بشكل صحيح.'
      };
    }
  }

  // 5. Fallback generic
  return {
    errorType: 'Permission Denied',
    messageEn: `The ERP system denied this connection attempt. Details: ${errorMsg}`,
    messageAr: `رفض نظام الـ ERP محاولة الاتصال المباشرة. تفاصيل: ${errorMsg}`,
    solutionEn: 'Ensure your user account has correct System Manager/API access permissions.',
    solutionAr: 'تأكد من امتلاك الحساب المسجل لصلاحيات كاملة للوصول واستدعاء الكائنات البرمجية.'
  };
}
