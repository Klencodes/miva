// services/entityService.ts
import { IResponse } from '../types';
import api, { ENTITIES } from './api';

const entityService = {
  getEntities:       (params: any = {}): Promise<IResponse> => api.get(ENTITIES.BASE, { params }),
  getById:         (id: string): Promise<IResponse> => api.get(ENTITIES.GET_BY_ID(id)),
  getStats:          (): Promise<IResponse> => api.get(ENTITIES.STATS),
  getUsers:          (id: string, params: { page?: number; limit?: number } = {}): Promise<IResponse> =>
                       api.get(ENTITIES.GET_USERS(id), { params }),
  create:            (data: any): Promise<IResponse> => api.post(ENTITIES.BASE, data),
  update:            (id: string, data: any): Promise<IResponse> => api.put(ENTITIES.UPDATE(id), data),
  toggleActive:      (id: string, is_active: boolean): Promise<IResponse> => api.patch(ENTITIES.TOGGLE_ACTIVE(id), { is_active }),
  delete:            (id: string): Promise<IResponse> => api.del(ENTITIES.DELETE(id)),
  permanentDelete:   (id: string): Promise<IResponse> => api.del(ENTITIES.PERMANENT_DELETE(id)),
  bulkCreate:        (entities: any[]): Promise<IResponse[]> =>
                       Promise.all(entities.map(data => entityService.create(data))),
  bulkUpdate:        (updates: { id: string; data: any }[]): Promise<IResponse[]> =>
                       Promise.all(updates.map(({ id, data }) => entityService.update(id, data))),


  getBranches:       (): Promise<IResponse> => api.get(ENTITIES.BASE),
  getBranchById:     ( branchId: string): Promise<IResponse> => api.get(ENTITIES.GET_BRANCH_BY_ID(branchId)),
  createBranch:      (entityId: string, data: any): Promise<IResponse> => api.post(ENTITIES.BRANCH_CREATE(entityId), data),
  deleteBranch:      (branchId: string): Promise<IResponse> => api.del(ENTITIES.BRANCH_DELETE( branchId)),
  toggleBranchActive:(branchId: string, is_active: boolean): Promise<IResponse> =>
                       api.patch(ENTITIES.TOGGLE_BRANCH_STATUS( branchId), { is_active }),
  updateBranch:      (id: string, data: any): Promise<IResponse> => api.put(ENTITIES.BRANCH_UPDATE(id), data),

  // Helper: returns label/value pairs for dropdowns
  getOptions: async (filterActive = true): Promise<{ label: string; value: string }[]> => {
    const res = await entityService.getEntities({ limit: 100, ...(filterActive && { is_active: true }) });
    return (res.results || []).map((e: any) => ({ label: e.name, value: e.id }));
  },
};

export default entityService;