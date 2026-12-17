/** ==========================================================================================
 * USER INTERFACE
 * ==========================================================================================
 */
export interface IUser {
  id: string;
  primary_entity_id?: string;
  name: string;
  first_name?: string;
  last_name?: string;
  email: string;
  phone: string;
  address?: string;
  role: UserRole;
  avatar?: string;
  last_login?: string;
  permissions?: UserPermissions;
  password?: string;
  created_at?: string;
  updated_at?: string;
  verified?: boolean;
  is_active?: boolean;
  auth_token?: string;
  entities?: {
    entity_id: string;
    branch_id: string;
    is_primary: boolean;
  }[];
}

export type UserRole = "super_admin" | "admin" | "sales" | "technician" | "viewer";
export type OTPType = "verification" | "password_reset";

export interface UserPermissions {
  can_view_inventory: boolean;
  can_create_inventory: boolean;
  can_edit_inventory: boolean;
  can_delete_inventory: boolean;
  can_view_suppliers: boolean;
  can_create_suppliers: boolean;
  can_edit_suppliers: boolean;
  can_delete_suppliers: boolean;
  can_view_users: boolean;
  can_create_users: boolean;
  can_edit_users: boolean;
  can_delete_users: boolean;
  can_view_invoices: boolean;
  can_create_invoice: boolean;
  can_edit_invoice: boolean;
  can_delete_invoice: boolean;
  can_build_assembly: boolean;
  can_manage_users: boolean;
  can_manage_customers: boolean;
  can_manage_suppliers: boolean;
  can_view_reports: boolean;
  can_manage_settings: boolean;
  can_view_activity_logs: boolean;
  can_adjust_stock: boolean;
  can_adjust_price: boolean;
}

export interface ActivityLog {
  id: string;
  userId: string;
  userName: string;
  action: string;
  details: string;
  timestamp: Date;
  ipAddress?: string;
}

export interface IUserQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  role?: string;
  is_active?: boolean | string;
}

export interface ICreateUserData {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  phone: string;
  address?: string;
  role?: string;
  permissions?: Partial<UserPermissions>;
  verified?: boolean;
  entities?: string[];
}

export interface IUpdateUserData {
  name?: string;
  phone?: string;
  address?: string;
  role?: string;
  permissions?: Partial<UserPermissions>;
  verified?: boolean;
  is_active?: boolean;
}
