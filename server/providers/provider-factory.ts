/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ERPProvider } from './provider-interface';
import { ERPNextProvider } from './erpnext';
import { OdooProvider } from './odoo';
import { SAPBusinessOneProvider } from './sap-business-one';
import { SAPS4HanaProvider } from './sap-s4hana';
import { Dynamics365Provider } from './dynamics365';
import { NetSuiteProvider } from './netsuite';
import { DolibarrProvider } from './dolibarr';
import { TrytonProvider } from './tryton';
import { ERP5Provider } from './erp5';
import { OpenbravoProvider } from './openbravo';
import { XTupleProvider } from './xtuple';
import { AkauntingProvider } from './akaunting';
import { CustomRESTProvider } from './custom';

const providers: Record<string, ERPProvider> = {
  erpnext: new ERPNextProvider(),
  odoo: new OdooProvider(),
  'sap-business-one': new SAPBusinessOneProvider(),
  'sap-s4hana': new SAPS4HanaProvider(),
  dynamics365: new Dynamics365Provider(),
  netsuite: new NetSuiteProvider(),
  dolibarr: new DolibarrProvider(),
  tryton: new TrytonProvider(),
  erp5: new ERP5Provider(),
  openbravo: new OpenbravoProvider(),
  xtuple: new XTupleProvider(),
  akaunting: new AkauntingProvider(),
  custom: new CustomRESTProvider(),
};

export function getProvider(id: string): ERPProvider {
  const provider = providers[id];
  if (!provider) {
    throw new Error(`Provider with ID "${id}" is not supported.`);
  }
  return provider;
}

export function getAllProviders() {
  return Object.values(providers).map(p => ({
    id: p.id,
    name: p.name,
    isPlanned: p.isPlanned
  }));
}
