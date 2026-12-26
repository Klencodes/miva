import { Branch, Customer } from ".";
import { InvItemType, InvItemUnitType, InvItemThreadType } from "./inventory";

/** ==========================================================================================
 * INVOICE INTERFACE
 * ==========================================================================================
 */
export interface Invoice {
  id: string;
  branch_id: string;
  branch: Branch;
  number: string;
  date: string;
  due_date?: string;
  customer: Customer;
  items: InvoiceItem[];
  subtotal: number;
  discount_total: number;
  discount_type: DiscountType;
  discount_rate: number;
  vat: number;
  vat_enabled: boolean;
  nhil: number;
  nhil_enabled: boolean;
  getfund: number;
  getfund_enabled: boolean;
  covid_levy: number;
  covid_levy_enabled: boolean;
  total: number;
  amount_paid: number;
  remaining_balance: number;
  status: InvStatus;
  notes?: string;
  terms?: string;
  currency: string;
  payments: InvoicePayment[];
  payment_status: InvoicePaymentStatus;
  created_by?: string;
  updated_by?: string;
  created_at: string;
  updated_at: string;
}

export type InvoicePaymentStatus = "unpaid" | "paid" | "overdue" | "partially"
export type DiscountType = "percentage" | "fixed";
export type InvStatus = "proforma" | "quoted" | "invoiced" | "cancelled"

export interface InvoiceItem {
  id: string;
  name: string;
  type: InvItemType;
  unit: InvItemUnitType;
  quantity: number;
  part_number?: string;

  specs?: {
    sae?: string;
    pressure?: number;
    thread_type?: InvItemThreadType;
    diameter?: number;
    material?: string;
    part_number?: string;
    angle?: number;
    working_temp?: string;
    assembly_length?: number;
  };
  cost: number;
  price: number;
  description?: string;
  supplier?: string;
  image?: string;
}
export interface InvoicePayment {
  payment_id?: string;
  amount: number;
  method: PaymentType;
  reference?: string;
  bank_branch?: string;
  notes?: string;
  date?: string;
}
export type PaymentType = "Cash" | "MoMo" | "Bank" | "Credit" | "Wallet";
export interface InvoiceFilterParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  date_from?: string;
  date_to?: string;
  customer?: string;
  min_total?: number;
  max_total?: number;
}

export interface InvoiceStats {
  by_status: Array<{
    status: string;
    count: number;
    total_amount: number;
    total_paid: number;
  }>;
  totals: {
    total_invoices: number;
    total_amount: number;
    total_paid: number;
    total_remaining: number;
  };
}