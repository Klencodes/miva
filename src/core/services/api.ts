// config/api.ts - Fixed error handling
import axios, { AxiosInstance, AxiosResponse, AxiosError, InternalAxiosRequestConfig, AxiosRequestHeaders } from 'axios';
import { IUser, Entity } from '../types';
import { getStoredItem, USER_KEY, ENTITY_KEY } from '../hooks/useStore';
import {
  AUTH, CUSTOMERS, DASHBOARD, ENTITIES, EXPENSES, HEALTH,
  INVENTORY, INVOICES, PAYMENTS, REPORTS, SETTINGS, SUPPLIERS, USERS,
} from './endpoints';

interface RequestConfig extends InternalAxiosRequestConfig {
  _skipAuth?: boolean;
  _skipEntity?: boolean;
}

// Endpoints that don't need an X-Entity header
const PUBLIC_PREFIXES = [ENTITIES.BASE, HEALTH.BASE, AUTH.CHECK_USERS, USERS.ME_ENTITIES];

function needsEntity(url: string = ''): boolean {
  const path = url.split('?')[0];
  if (
    path === CUSTOMERS.WALLET_BALANCES ||
    /^\/customers\/[^/]+\/wallet(?:\/fund)?$/.test(path)
  ) return true;
  if (path === CUSTOMERS.BASE || path.startsWith(CUSTOMERS.BASE + '/')) return false;
  return !PUBLIC_PREFIXES.some(p => path === p || path.startsWith(p + '/'));
}

const client: AxiosInstance = axios.create({
  baseURL: process.env.NODE_ENV === "development" ? process.env.REACT_APP_API_URL_DEV : process.env.REACT_APP_API_URL_PROD,
  timeout: 30000,
  headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
});

client.interceptors.request.use((config: RequestConfig) => {
  if (!config._skipAuth) {
    const token = getStoredItem<IUser | null>(USER_KEY, null)?.auth_token?.replace(/^"|"$/g, '');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }

  if (!config._skipEntity && needsEntity(config.url)) {
    const entity = getStoredItem<Entity | null>(ENTITY_KEY, null);
    if (entity?.id) config.headers['X-Entity'] = entity.id;
    else delete config.headers['X-Entity'];
  } else {
    delete config.headers['X-Entity'];
  }

  if (process.env.NODE_ENV !== 'production') {
    // console.log(`🌐 ${config.method?.toUpperCase()} ${config.url}`, config.data ?? '');
  }

  return config;
});

client.interceptors.response.use(
  (res: AxiosResponse) => res,
  (err: AxiosError) => {
    const requestConfig = err.config as RequestConfig | undefined;
    if (err.response?.status === 401 && !requestConfig?._skipAuth) {
      localStorage.removeItem(USER_KEY);
      localStorage.removeItem(ENTITY_KEY);
      localStorage.removeItem('BRANCH');
      window.location.href = '/account/login';
    }
    
    // ✅ Extract and throw the error message from response
    const errorData = err.response?.data as any;
    if (errorData?.message) {
      // Create a new error with the message from the server
      const customError = new Error(errorData.message);
      // Preserve the response data for additional info
      (customError as any).response = err.response;
      (customError as any).status = err.response?.status;
      return Promise.reject(customError);
    }
    
    return Promise.reject(err);
  }
);

const apiClient = {
  postNoToken: <T>(url: string, data?: any, config?: Partial<RequestConfig>) => 
    client.post<T>(url, data, { ...config, _skipAuth: true, _skipEntity: true } as RequestConfig).then(r => r.data),
  getNoToken: <T>(url: string, config?: Partial<RequestConfig>) => 
    client.get<T>(url, { ...config, _skipAuth: true, _skipEntity: true } as RequestConfig).then(r => r.data),  
  get: <T>(url: string, config?: Partial<RequestConfig>) => 
    client.get<T>(url, config).then(r => r.data),
  post: <T>(url: string, data?: any, config?: Partial<RequestConfig>) => 
    client.post<T>(url, data, config).then(r => r.data),
  put: <T>(url: string, data?: any, config?: Partial<RequestConfig>) => 
    client.put<T>(url, data, config).then(r => r.data),
  patch: <T>(url: string, data?: any, config?: Partial<RequestConfig>) => 
    client.patch<T>(url, data, config).then(r => r.data),
  del: <T>(url: string, config?: Partial<RequestConfig>) => 
    client.delete<T>(url, config).then(r => r.data),

  upload: <T>(url: string, file: File, fieldName: string = 'file', onProgress?: (pct: number) => void, config?: Partial<RequestConfig>): Promise<T> => {
  const form = new FormData();
  form.append(fieldName, file);
  
  return client.post<T>(url, form, {...config, headers: {...config?.headers,'Content-Type': 'multipart/form-data',} as AxiosRequestHeaders, 
    onUploadProgress: (e: any) => {
      if (onProgress && e.total) {
        onProgress(Math.round((e.loaded * 100) / e.total));
      }
    },
  }).then(r => r.data);
},

  getUser: () => getStoredItem<IUser | null>(USER_KEY, null),
  getEntity: () => getStoredItem<Entity | null>(ENTITY_KEY, null),
  clearAuth: () => { localStorage.removeItem(USER_KEY); localStorage.removeItem(ENTITY_KEY); },
  setEntity: (entity: Entity | null) =>
    entity ? localStorage.setItem(ENTITY_KEY, JSON.stringify(entity)) : localStorage.removeItem(ENTITY_KEY),
  requiresEntityContext: needsEntity,
};

export default apiClient;
export { AUTH, CUSTOMERS, DASHBOARD, ENTITIES, EXPENSES, HEALTH, INVENTORY, INVOICES, PAYMENTS, REPORTS, SETTINGS, SUPPLIERS, USERS };