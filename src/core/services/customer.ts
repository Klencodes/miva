// services/customerService.ts
import { Customer, IResponse } from '../types';
import api, { CUSTOMERS } from './api';

const customerService = {
  getCustomers:        (params: any = {}): Promise<IResponse> =>
                         api.get(CUSTOMERS.BASE, { params }),
  getById:           (id: string): Promise<IResponse> => api.get(CUSTOMERS.GET_BY_ID(id)),
  getStats:            (): Promise<IResponse> => api.get(CUSTOMERS.STATS),
  create:              (data: Partial<Customer>): Promise<IResponse> => api.post(CUSTOMERS.BASE, data),
  bulkCreate:          (customers: Partial<Customer>[]): Promise<IResponse> => api.post(CUSTOMERS.BULK_CREATE, { customers }),
  update:              (id: string, data: Partial<Customer>): Promise<IResponse> => api.put(CUSTOMERS.UPDATE(id), data),
  toggleActive:        (id: string, is_active: boolean): Promise<IResponse> => api.patch(CUSTOMERS.TOGGLE_ACTIVE(id), { is_active }),
  delete:              (id: string): Promise<IResponse> => api.del(CUSTOMERS.DELETE(id)),
};

export default customerService;