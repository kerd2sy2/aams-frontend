import type { Admin } from './auth';
import type { Employee } from './employee';
import type { Branch } from './system';

export interface InventoryItem {
  id: string;
  name: string;
  type: 'oil' | 'spare_part';
  unit: string;
  barcode?: string;
  quantity: number;
  min_alert: number;
  notes: string;
  branch_quantity?: number;
  created_at: string;
  updated_at: string;
}

export interface InventoryTransaction {
  id: string;
  item_id: string;
  item?: InventoryItem;
  type: 'in' | 'out';
  quantity: number;
  employee_id?: string | null;
  employee?: Employee | null;
  branch_id?: string | null;
  invoice_id?: string | null;
  notes: string;
  created_at: string;
}

export interface PurchaseInvoiceItem {
  id: string;
  invoice_id: string;
  item_id: string;
  item?: InventoryItem;
  quantity: number;
  unit_price: number;
  total_price: number;
  notes?: string;
  created_at?: string;
}

export interface PurchaseInvoice {
  id: string;
  invoice_number: string;
  supplier_name: string;
  invoice_date: string;
  subtotal: number;
  discount: number;
  tax_rate: number;
  tax_amount: number;
  total_amount: number;
  branch_id?: string | null;
  branch?: Branch | null;
  created_by_name?: string;
  notes?: string;
  items?: PurchaseInvoiceItem[];
  created_at: string;
  updated_at?: string;
}

export interface CustodyExpense {
  id: string;
  custody_day_id: string;
  category: 'fuel' | 'license' | 'spare_parts' | 'advance' | 'internet_advance' | 'other' | string;
  amount: number;
  recipient_name: string;
  export_number?: string;
  is_excluded?: boolean;
  image_url?: string;
  created_by_name?: string;
  created_by_username?: string;
  created_at: string;
}

export interface CustodyTotals {
  fuel: number;
  license: number;
  spare_parts: number;
  advance?: number;
  internet_advance?: number;
  other: number;
  [key: string]: number | undefined;
}

export interface CustodyDay {
  id: string;
  branch_id: string | null;
  branch_name: string;
  date: string;
  opening_balance: number;
  added_amount: number;
  custody_value: number;
  total_expenses: number;
  closing_balance: number;
  ledger_image_url?: string;
  totals: CustodyTotals;
  expenses: CustodyExpense[];
  created_at: string;
}

export interface CustodyLog {
  id: string;
  branch_id: string | null;
  branch_name?: string;
  branch?: Branch | null;
  custody_day_id: string;
  date: string;
  action_type: string;
  category: string;
  amount: number;
  description: string;
  recipient_name?: string;
  export_number?: string;
  image_url?: string;
  admin_id?: string | null;
  admin_name: string;
  admin_username: string;
  created_at: string;
}

export interface EmployeeBankAccount {
  id: string;
  employee_id: string;
  employee?: Employee | null;
  bank_name: string;
  iban: string;
  account_owner_name: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}
