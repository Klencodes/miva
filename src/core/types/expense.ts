/** ==========================================================================================
 * EXPENSE INTERFACE
 * ==========================================================================================
 */
export interface Expense {
  id: string;
  title: string;
  description?: string;
  amount: number;
  category: string;
  sub_category?: string;
  date: string;
  payment_method: "cash" | "bank" | "mobile_money" | "credit_card";
  status: "pending" | "paid";
  receipt_url?: string;
  vendor?: string;
  vendor_contact?: string;
  created_by: string;
  created_at: string;
  updated_at: string;
  paid_by?: string;
  paid_at?: string;
  metadata?: Record<string, any>;
}

export interface ExpenseCategory {
  id: string;
  name: string;
  icon: string;
  color: string;
  budget?: number;
  spent?: number;
}

export interface ExpenseFormData {
  branch_id: string;
  title: string;
  description: string;
  amount: string;
  category: string;
  sub_category: string;
  date: string;
  payment_method: string;
  vendor: string;
  vendor_contact: string;
  status: string;
  receipt?: File | null;
}
export interface ExpenseFilters {
  search?: string;
  category?: string;
  status?: string;
  payment_method?: string;
  vendor?: string;
  start_date?: string;
  end_date?: string;
  entity_id?: string;
  page?: number;
  limit?: number;
  sort_by?: string;
  sort_order?: "asc" | "desc";
}
