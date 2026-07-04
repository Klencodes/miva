// services/expenseService.ts
import { IResponse, ExpenseFilters, ExpenseFormData } from '../types';
import api, { EXPENSES } from './api';

export const DEFAULT_CATEGORIES = [
  'Office Supplies','Utilities','Rent','Salaries','Marketing',
  'Transport','Equipment','Food & Drinks','Software','Maintenance',
  'Insurance','Travel','Training','Other',
];

export const CATEGORY_ICONS: Record<string, string> = {
  'Office Supplies':'📎', Utilities:'💡', Rent:'🏠', Salaries:'👨‍💼',
  Marketing:'📢', Transport:'🚗', Equipment:'🖥️', 'Food & Drinks':'🍕',
  Software:'💻', Maintenance:'🔧', Insurance:'🛡️', Travel:'✈️',
  Training:'📚', Other:'📦',
};

export const DEFAULT_STATUSES = ['pending', 'paid'];
export const DEFAULT_PAYMENT_METHODS = ['cash', 'bank', 'mobile_money', 'credit_card'];

type DateEntityFilter = { 
  start_date?: string; 
  end_date?: string; 
  entity_id?: string;
  branch_id?: string;
  category?: string;
  status?: string;
  search?: string;
};

interface StatsFilters extends DateEntityFilter {
  include_trend?: boolean;
  months?: number;
}

const expenseService = {
  // Local helpers (no API call)
  getCategoryIcon: (name: string) => CATEGORY_ICONS[name] || '📦',
  
  getCategoriesWithIcons: (cats: string[] = DEFAULT_CATEGORIES) =>
    cats.map(name => ({ 
      name, 
      icon: CATEGORY_ICONS[name] || '📦' 
    })),

  // ─── API Methods ──────────────────────────────────────────────────────────

  // Create a new expense
  create: (data: ExpenseFormData): Promise<IResponse> => 
    api.post('/expenses', data),

  // Get expenses with pagination and filters
  getExpenses: (filters: ExpenseFilters = {}): Promise<IResponse> =>  api.get('/expenses', { params: filters }),

  // Update expense
  update: (uuid: string, data: Partial<ExpenseFormData>): Promise<IResponse> => 
    api.put(`/expenses/${uuid}`, data),

  // Mark expense as paid
  markAsPaid: (uuid: string): Promise<IResponse> => 
    api.patch(`/expenses/${uuid}/pay`, {}),

  // Delete expense
  delete: (uuid: string): Promise<IResponse> => 
    api.del(`/expenses/${uuid}`),

  // ─── Statistics ──────────────────────────────────────────────────────────

  /**
   * Get combined expense statistics including:
   * - Overall stats (total, average, min, max)
   * - Status breakdown (pending vs paid)
   * - Category breakdown
   * - Monthly trend (optional)
   * 
   * @param filters - Filter options (entity_id, branch_id, start_date, end_date, category, status, search)
   * @param includeTrend - Whether to include monthly trend data
   * @param months - Number of months for trend data (default: 12)
   */
  getStats: (
    filters: StatsFilters = {}, 
    includeTrend: boolean = false, 
    months: number = 12
  ): Promise<IResponse> => {
    const params: any = { ...filters };
    
    // Remove non-query params
    delete params.include_trend;
    delete params.months;
    
    // Add trend params
    if (includeTrend) {
      params.include_trend = 'true';
      params.months = months;
    }
    
    return api.get(EXPENSES.STATS, { params });
  },

};

export default expenseService;