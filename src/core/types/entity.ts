export interface Entity {
  id: string;
  name: string;
  registration_number: string;
  tax_id: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  user_role: string;
  is_primary: boolean;
  currency: string;
  country: string;
  metadata: any;
  branches: Branch[];
}

export interface Branch {
  id: string;
  entity_id: string;
  name: string;
  email: string;
  phone: string;
  website: string;
  address: string;
  city: string;
  state: string;
  country: string;
  zip_code: string;
  is_headquarters: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  user_role: string;
  metadata: any;
  is_primary: boolean;
}

export interface IUserEntity {
  entity_id: string;
  branch_id: string;
  is_primary: boolean;
}