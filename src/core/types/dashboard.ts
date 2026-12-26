/** ==========================================================================================
 * DASHBOARD INTERFACE
 * ==========================================================================================
 */
export interface DashboardStats {
  summary: {
      total_items: number;
      total_invoices: number;
      total_revenue: number;
      total_expenses: number;
      net_profit: number;
      pending_invoices: number;
      low_stock_items: number;
    };
  inventory: {
    total_items: number;
    total_quantity: number;
    total_value: number;
    total_price: number;
    avg_cost: number;
    avg_price: number;
  };
  invoices: {
    total_invoices: number;
    total_amount: number;
    total_discount: number;
    total_paid: number;
    total_remaining: number;
      pending_count: number;
      paid_count: number;
      overdue_count: number;
  };
  receivables: {
    total_owing: number;
    customer_count: number;
    customers: Array<{
      name: string;
      email?: string;
      phone?: string;
      total_owing: number;
      invoice_count: number;
    }>;
  };
  recent_transactions: Array<{
    id: string;
    type: "invoice" | "payment";
    description: string;
    amount: number;
    date: string;
    status: string;
    reference?: string;
  }>;
  weekly_sales: Array<{
    day: string;
    amount: number;
    count: number;
  }>;
  top_selling_items: Array<{
    id: string;
    name: string;
    quantity: number;
    revenue: number;
  }>;
  inventory_by_type: Array<{
    name: string;
    count: number;
    quantity: number;
    value: number;
  }>;
  low_stock: {
    low_stock: number;
    out_of_stock: number;
    total: number;
  };
  invoice_status_breakdown: {
    proforma: { count: number; amount: number };
    invoiced: { count: number; amount: number };
    partially: { count: number; amount: number };
    paid: { count: number; amount: number };
    cancelled: { count: number; amount: number };
    overdue: { count: number; amount: number };
  };
  entities: {
    id: string;
    name: string;
    branch_count: number;
    is_active: boolean;
  }[];
  branches: {
    id: string;
    name: string;
    entity_id: string;
    invoice_count: number;
    inventory_count: number;
    is_active: boolean;
  }[];
  expenses: {
      total_expenses: number;
      count: number;
      avg_amount: number;
      pending_count: number;
      paid_count: number;
      pending_amount: number;
      paid_amount: number;
    },
}
