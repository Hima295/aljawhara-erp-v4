import React from 'react';

export interface DocLinkProps {
  id: string;
  type: 'invoice' | 'purchase_invoice' | 'po' | 'so' | 'journal' | 'shipment' | 'product' | 'customer' | 'supplier' | 'receipt' | 'payment';
  label: string;
  onNavigate?: (tab: string, subTab?: string, docId?: string) => void;
}

export default function DocLink({ id, type, label, onNavigate }: DocLinkProps) {
  if (!onNavigate) {
    return <span className="font-mono font-bold text-slate-800 dark:text-zinc-200">{label}</span>;
  }

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    let tab = '';
    let subTab = '';
    
    switch (type) {
      case 'invoice':
        tab = 'sales';
        subTab = 'invoices';
        break;
      case 'so':
        tab = 'sales';
        subTab = 'orders';
        break;
      case 'customer':
        tab = 'modules';
        subTab = 'customers';
        break;
      case 'purchase_invoice':
        tab = 'purchase';
        subTab = 'invoices';
        break;
      case 'po':
        tab = 'purchase';
        subTab = 'orders';
        break;
      case 'supplier':
        tab = 'modules';
        subTab = 'suppliers';
        break;
      case 'journal':
        tab = 'finance';
        subTab = 'journal';
        break;
      case 'shipment':
        tab = 'modules';
        subTab = 'shipments';
        break;
      case 'product':
        tab = 'modules';
        subTab = 'search';
        break;
      case 'receipt':
      case 'payment':
        tab = 'finance';
        subTab = 'vouchers';
        break;
      default:
        tab = 'dashboard';
    }
    
    onNavigate(tab, subTab, id);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className="text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300 font-mono font-bold hover:underline bg-transparent border-none p-0 inline-flex items-center text-left cursor-pointer transition-colors"
      style={{ background: 'none', border: 'none', padding: 0 }}
    >
      {label}
    </button>
  );
}
