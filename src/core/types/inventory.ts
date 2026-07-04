
/** ==========================================================================================
 * INVENTORY INTERFACE
 * ==========================================================================================
 */
export type InvItemType = 'hose' | 'fitting' | 'ferrule' | 'assembly' | 'adapter' | 'coupling' | 'other';
export type InvItemUnitType = 'meters' | 'feet' | 'pieces';
export type InvItemThreadType = 'BSP' | 'JIC' | 'NPT' | 'ORFS' | 'SAE' | 'Komatsu' | 'Metric';

export interface InventoryItem {
  id: string;
  branch_id: string;
  name: string;
  part_number?: string;
  type: InvItemType;
  unit: InvItemUnitType;
  quantity: number;
  reorder_threshold: number;
  cost: number;
  price: number;
  supplier?: string;
  image?: string;
  metadata?: Record<string, any>; // Flexible - can hold anything
  created_by?: string;
  updated_by?: string;
  created_at: string;
  updated_at: string;
  stock_status?: 'in_stock' | 'low_stock' | 'out_of_stock';
  total_value?: number;
  total_price_value?: number;
}
export interface InventoryFilterParams {
  page?: number;
  limit?: number;
  search?: string;
  type?: string;
  min_quantity?: number;
  max_quantity?: number;
  min_price?: number;
  max_price?: number;
  stock_status?: 'in_stock' | 'low_stock' | 'out_of_stock';
  supplier?: string;
}
