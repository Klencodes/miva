// services/userService.ts
import { IResponse, IUserQueryParams, ICreateUserData, IUpdateUserData } from '../types';
import api, { USERS } from './api';

const userService = {
  getUsers:           (params: IUserQueryParams = {}): Promise<IResponse> => api.get(USERS.BASE, { params }),
  getById:          (id: string): Promise<IResponse> => api.get(USERS.GET_BY_ID(id)),
  getMyEntities:      (): Promise<IResponse> => api.get(USERS.ME_ENTITIES),
  getMyPermissions:   (): Promise<IResponse> => api.get(USERS.ME_PERMISSIONS),
  create:             (data: ICreateUserData): Promise<IResponse> => api.post(USERS.BASE, data),
  update:             (id: string, data: IUpdateUserData): Promise<IResponse> => api.put(USERS.UPDATE(id), data),
  toggleActive:       (id: string, is_active: boolean): Promise<IResponse> => api.patch(USERS.TOGGLE_ACTIVE(id), { is_active }),
  delete:             (id: string): Promise<IResponse> => api.del(USERS.DELETE(id)),
  permanentDelete:    (id: string): Promise<IResponse> => api.del(USERS.PERMANENT_DELETE(id)),
  updatePassword:     (id: string, new_password: string, confirm_password: string): Promise<IResponse> =>
                        api.patch(USERS.UPDATE_PASSWORD(id), { new_password, confirm_password }),
  assignEntity:       (id: string, assignment: any): Promise<IResponse> =>
                        api.post(USERS.ASSIGN_ENTITY(id), assignment),
  assignBranch:       (id: string, assignment: any): Promise<IResponse> =>
                        api.post(USERS.ASSIGN_BRANCH(id), assignment),
  removeEntity:       (id: string, entityId: string): Promise<IResponse> =>
                        api.del(USERS.REMOVE_ENTITY(id, entityId)),
  setPrimaryEntity:   (id: string, entityId: string): Promise<IResponse> =>
                        api.patch(USERS.SET_PRIMARY_ENTITY(id, entityId), {}),
  getUsersByEntity:   (entityId: string, params: { page?: number; limit?: number } = {}): Promise<IResponse> =>
                        api.get(USERS.GET_USERS_BY_ENTITY(entityId), { params }),
  bulkAssignEntities: (assignments: { userId: string; entityId: string; role?: string; isPrimary?: boolean }[]): Promise<IResponse[]> =>
                        Promise.all(assignments.map(({ userId, entityId, role, isPrimary }) =>
                          userService.assignEntity(userId, { entity_id: entityId, role: role as any, is_primary: isPrimary })
                        )),
};

export default userService;