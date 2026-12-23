// services/customerService.ts
import { Customer, IResponse } from '../types';
import api, { CUSTOMERS } from './api';

const customerService = {
  getCustomers:        (params: any = {}): Promise<IResponse> =>
                         api.get(CUSTOMERS.BASE, { params }),
  getById:           (id: string): Promise<IResponse> => api.get(CUSTOMERS.GET_BY_ID(id)),
  getStats:            (): Promise<IResponse> => api.get(CUSTOMERS.STATS),
  getWallet:           (id: string, limit = 50): Promise<IResponse> => api.get(CUSTOMERS.GET_WALLET(id), { params: { limit } }),
  getWalletBalances:   (customerIds: string[]): Promise<IResponse> => api.get(CUSTOMERS.WALLET_BALANCES, { params: { customer_ids: customerIds.join(',') } }),
  fundWallet:          (id: string, data: { amount: number; method: 'Cash' | 'MoMo' | 'Bank'; reference?: string; notes?: string }): Promise<IResponse> => api.post(CUSTOMERS.FUND_WALLET(id), data),
  create:              (data: Partial<Customer>): Promise<IResponse> => api.post(CUSTOMERS.BASE, data),
  bulkCreate:          (customers: Partial<Customer>[]): Promise<IResponse> => api.post(CUSTOMERS.BULK_CREATE, { customers }),
  update:              (id: string, data: Partial<Customer>): Promise<IResponse> => api.put(CUSTOMERS.UPDATE(id), data),
  toggleActive:        (id: string, is_active: boolean): Promise<IResponse> => api.patch(CUSTOMERS.TOGGLE_ACTIVE(id), { is_active }),
  delete:              (id: string): Promise<IResponse> => api.del(CUSTOMERS.DELETE(id)),
};

export default customerService;