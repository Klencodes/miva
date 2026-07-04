
/** ==========================================================================================
 * SUPPLIER INTERFACE
 * ==========================================================================================
 */
export interface Supplier {
  id: string;
  name: string;
  address: string;
  email: string;
  phone_number: string;
  secondary_number: string;
  phone_code: string;
  secondary_code: string;
  created_at?: string | Date;
  updated_at?: string | Date;
  total_orders?: number;
  total_spent?: number;
  status?: "active" | "inactive";
}