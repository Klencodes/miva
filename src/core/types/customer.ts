/** ==========================================================================================
 * CUSTOMER INTERFACE
 * ==========================================================================================
 */
export interface Customer {
  id?: string;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  tax_id?: string;
  balance?: number;
  wallet_balance?: number;
  notes?: string;
  is_active?: boolean;
  total_invoices?: number;
  total_spent?: number;
  total_paid?: number;
  total_balance?: number;
  recent_invoices?: Array<{
    id: string;
    number: string;
    currency: string;
    total: number;
    status: string;
    created_at: string;
  }>;
  created_by?: string;
  updated_by?: string;
  created_at?: string;
  updated_at?: string;
}

export interface CustomerFilterParams {
  page?: number;
  limit?: number;
  search?: string;
  email?: string;
  phone?: string;
  is_active?: boolean | string;
  min_balance?: number;
  max_balance?: number;
}

export interface CustomerStats {
  totals: {
    total_customers: number;
    active_customers: number;
    inactive_customers: number;
    total_balance: number;
  };
  top_customers: Array<{
    id: string;
    name: string;
    balance: number;
    email?: string;
    phone?: string;
  }>;
}
