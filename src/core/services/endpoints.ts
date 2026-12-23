// ==================== AUTH ENDPOINTS ====================
export const AUTH = {
  LOGIN: "/auth/login",
  CREATE_ADMIN: "/auth/create-admin",
  LOGOUT: "/auth/logout",
  ME: "/auth/me",
  REFRESH: "/auth/refresh",
  CHECK_USERS: "/auth/check-users",
  SEND_OTP: "/auth/send-otp",
  FORGOT_PASSWORD: "/auth/forgot-password",
  RESET_PASSWORD: "/auth/reset-password",
  VERIFY_OTP: "/auth/verify-otp",
  RESEND_VERIFICATION: "/auth/resend-otp",
  CHANGE_PASSWORD: "/auth/change-password",
} as const;

// ==================== ENTITY ENDPOINTS ====================
export const ENTITIES = {
  BASE: "/entities",
  GET_BY_ID: (id: string) => `/entities/${id}`,
  UPDATE: (id: string) => `/entities/${id}`,
  DELETE: (id: string) => `/entities/${id}`,
  PERMANENT_DELETE: (id: string) => `/entities/${id}/permanent`,
  TOGGLE_ACTIVE: (id: string) => `/entities/${id}/active`,
  STATS: "/entities/stats",
  GET_USERS: (id: string) => `/entities/${id}/users`,
  BRANCH_BASE: "/entities/branches",
  GET_BRANCH_BY_ID: (id: string) => `/entities/branches/${id}`,
  BRANCH_UPDATE: (id: string) => `/entities/branches/${id}`,
  BRANCH_CREATE: (entityId: string) => `/entities/${entityId}/branches`,
  BRANCH_DELETE: (id: string) => `/entities/branches/${id}`,
  TOGGLE_BRANCH_STATUS: (id: string) => `/entities/branches/${id}/toggle-status`,
  BRANCH_STATS: "/entities/branches/stats",
  GET_BRANCH_STATS_BY_ID: (id: string) => `/entities/branches/${id}/stats`,
} as const;

// ==================== USER ENDPOINTS ====================
export const USERS = {
  BASE: "/users",
  GET_BY_ID: (id: string) => `/users/${id}`,
  UPDATE: (id: string) => `/users/${id}`,
  DELETE: (id: string) => `/users/${id}`,
  PERMANENT_DELETE: (id: string) => `/users/${id}/permanent`,
  TOGGLE_ACTIVE: (id: string) => `/users/${id}/active`,
  UPDATE_PASSWORD: (id: string) => `/users/${id}/password`,
  ME: "/users/me",
  ME_ENTITIES: "/users/me/entities",
  ME_PERMISSIONS: "/users/me/permissions",
  ME_PASSWORD: "/users/me/password",
  ASSIGN_ENTITY: (id: string) => `/users/${id}/organisations`,
  ASSIGN_BRANCH: (id: string) => `/users/${id}/branches`,
  REMOVE_ENTITY: (id: string, entityId: string) => `/users/${id}/entities/${entityId}`,
  GET_ENTITIES: (id: string) => `/users/${id}/entities`,
  GET_USERS_BY_ENTITY: (entityId: string) => `/entities/${entityId}/users`,
  SET_PRIMARY_ENTITY: (id: string, entityId: string) => `/users/${id}/entities/${entityId}/primary`,
} as const;

// ==================== CUSTOMER ENDPOINTS ====================
export const CUSTOMERS = {
  BASE: "/customers",
  GET_BY_ID: (id: string) => `/customers/${id}`,
  UPDATE: (id: string) => `/customers/${id}`,
  DELETE: (id: string) => `/customers/${id}`,
  STATS: "/customers/stats",
  BULK_CREATE: "/customers/bulk",
  BULK_UPDATE: "/customers/bulk",
  TOGGLE_ACTIVE: (id: string) => `/customers/${id}/active`,
  EXPORT: "/customers/export",
  WALLET_BALANCES: "/customers/wallet-balances",
  GET_WALLET: (id: string) => `/customers/${id}/wallet`,
  FUND_WALLET: (id: string) => `/customers/${id}/wallet/fund`,
} as const;

// ==================== SUPPLIER ENDPOINTS ====================
export const SUPPLIERS = {
  BASE: "/suppliers",
  GET_ALL: "/suppliers",
  GET_BY_ID: (id: string) => `/suppliers/${id}`,
  CREATE: "/suppliers",
  UPDATE: (id: string) => `/suppliers/${id}`,
  DELETE: (id: string) => `/suppliers/${id}`,
  SEARCH: "/suppliers/search",
  STATS: "/suppliers/stats",
  BULK_CREATE: "/suppliers/bulk",
  BULK_UPDATE: "/suppliers/bulk",
} as const;

// ==================== INVENTORY ENDPOINTS ====================
export const INVENTORY = {
  BASE: "/inventory",
  GET_ALL: "/inventory",
  GET_BY_ID: (id: string) => `/inventory/${id}`,
  GET_BY_PART_NUMBER: (partNumber: string) => `/inventory/part-number/${partNumber}`,
  CREATE: "/inventory",
  UPDATE: (id: string) => `/inventory/${id}`,
  DELETE: (id: string) => `/inventory/${id}`,
  ADJUST_STOCK: (id: string) => `/inventory/${id}/stock`,
  LOW_STOCK: "/inventory/low-stock",
  STATS: "/inventory/stats",
  BULK_CREATE: "/inventory/bulk",
  SEARCH: "/inventory/search",
  CATEGORIES: "/inventory/categories",
  TYPES: "/inventory/types",
} as const;

// ==================== INVOICE ENDPOINTS ====================
export const INVOICES = {
  BASE: "/invoices",
  GET_ALL: "/invoices",
  GET_BY_ID: (id: string) => `/invoices/${id}`,
  GET_BY_NUMBER: (number: string) => `/invoices/number/${number}`,
  CREATE: "/invoices",
  UPDATE: (id: string) => `/invoices/${id}`,
  DELETE: (id: string) => `/invoices/${id}`,
  ADD_PAYMENT: (id: string) => `/invoices/${id}/payments`,
  MARK_AS_PAID: (id: string) => `/invoices/${id}/paid`,
  CANCEL: (id: string) => `/invoices/${id}/cancel`,
  STATS: "/invoices/stats",
  NEXT_NUMBER: "/invoices/next-number",
  OVERDUE: "/invoices/overdue",
  SEND: (id: string) => `/invoices/${id}/send`,
  BULK_CREATE: "/invoices/bulk",
  EXPORT: (id: string) => `/invoices/${id}/export`,
  GET_BY_CUSTOMER: (customerId: string) => `/invoices/customer/${customerId}`,
} as const;

// ==================== EXPENSE ENDPOINTS ====================
export const EXPENSES = {
  BASE: "/expenses",
  GET_ALL: "/expenses",
  GET_BY_ID: (id: string) => `/expenses/${id}`,
  CREATE: "/expenses",
  UPDATE: (id: string) => `/expenses/${id}`,
  DELETE: (id: string) => `/expenses/${id}`,
  MARK_AS_PAID: (id: string) => `/expenses/${id}/pay`,
  STATS: "/expenses/stats",
  CATEGORY_BREAKDOWN: "/expenses/stats/categories",
  STATUS_BREAKDOWN: "/expenses/stats/status",
  OPTIONS: "/expenses/options",
  BULK_CREATE: "/expenses/bulk",
} as const;

// ==================== DASHBOARD ENDPOINTS ====================
export const DASHBOARD = {
  BASE: "/dashboard",
  STATS: "/dashboard/stats",
  WEEKLY_SALES: "/dashboard/weekly-sales",
  TOP_SELLING: "/dashboard/top-selling",
  INVENTORY_BY_TYPE: "/dashboard/inventory-by-type",
  LOW_STOCK: "/dashboard/low-stock",
  MONTHLY_REVENUE: "/dashboard/monthly-revenue",
  CUSTOMER_STATS: "/dashboard/customer-stats",
} as const;

// ==================== REPORT ENDPOINTS ====================
export const REPORTS = {
  BASE: "/reports",
  GET_ALL: "/reports",
  GET_BY_ID: (id: string) => `/reports/${id}`,
  CREATE: "/reports",
  UPDATE: (id: string) => `/reports/${id}`,
  DELETE: (id: string) => `/reports/${id}`,
  GENERATE: "/reports/generate",
  EXPORT: (id: string) => `/reports/${id}/export`,
  SCHEDULE: "/reports/schedule",
  SCHEDULES: "/reports/schedules",
  DELETE_SCHEDULE: (id: string) => `/reports/schedules/${id}`,
} as const;

// ==================== PAYMENT ENDPOINTS ====================
export const PAYMENTS = {
  BASE: "/payments",
  GET_ALL: "/payments",
  GET_BY_ID: (id: string) => `/payments/${id}`,
  CREATE: "/payments",
  UPDATE: (id: string) => `/payments/${id}`,
  DELETE: (id: string) => `/payments/${id}`,
  STATS: "/payments/stats",
  METHODS: "/payments/methods",
} as const;

// ==================== SETTINGS ENDPOINTS ====================
export const SETTINGS = {
  BASE: "/settings",
  GET_ALL: "/settings",
  GET_BY_KEY: (key: string) => `/settings/${key}`,
  UPDATE: (key: string) => `/settings/${key}`,
  BULK_UPDATE: "/settings/bulk",
  RESET: "/settings/reset",
} as const;

// ==================== HEALTH ENDPOINTS ====================
export const HEALTH = {
  BASE: "/health",
} as const;