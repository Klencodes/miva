import { IResponse } from '../types';
import api, { DASHBOARD } from './api';

const dashboardService = {
  getStats:              (date_from?: string, date_to?: string, branch_id?: string): Promise<IResponse> =>
                           api.get(DASHBOARD.STATS, { params: { date_from, date_to, branch_id } }),
  // getInventoryStats:     (): Promise<IResponse> => api.get(DASHBOARD.INVENTORY),
  // getInvoiceStats:       (date_from?: string, date_to?: string): Promise<IResponse> => api.get(DASHBOARD.INVOICES, { params: { date_from, date_to } }),
  getWeeklySales:        (date_from?: string, date_to?: string): Promise<IResponse> =>
                           api.get(DASHBOARD.WEEKLY_SALES, { params: { date_from, date_to } }),
  getTopSelling:         (limit = 5, date_from?: string, date_to?: string): Promise<IResponse> =>
                           api.get(DASHBOARD.TOP_SELLING, { params: { limit, date_from, date_to } }),
  // getRecentTransactions: (limit = 10): Promise<IResponse> => api.get(DASHBOARD.RECENT_TRANSACTIONS, { params: { limit } }),
  getMonthlyRevenue:     (months = 12): Promise<IResponse> =>
                           api.get(DASHBOARD.MONTHLY_REVENUE, { params: { months } }),
  // getCustomerStats:      (): Promise<IResponse> => api.get(DASHBOARD.CUSTOMERS),
  getInventoryByType:    (): Promise<IResponse> => api.get(DASHBOARD.INVENTORY_BY_TYPE),
  getLowStockCount:      (): Promise<IResponse> => api.get(DASHBOARD.LOW_STOCK),
  // getInvoiceStatus:      (): Promise<IResponse> => api.get(DASHBOARD.INVOICE_STATUS),
};

export default dashboardService;