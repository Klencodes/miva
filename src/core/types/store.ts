import { Entity, Branch } from "./entity";
import { IUser } from "./user";

export interface StoreShape {
  user: IUser | null;
  entity: Entity | null;
  storeEntities: Entity[];
  initializationComplete: boolean;
  adminExists: boolean | null;
  checkingAdmin: boolean;
  userRef: React.MutableRefObject<IUser | null>;
  isAuthenticatedRef: React.MutableRefObject<boolean>;
  entityRef: React.MutableRefObject<Entity | null>;
  isAuthenticated: boolean;
  hasStoreEntities: boolean;
  userRole: string | null;
  setUser: (userData: IUser | null) => void;
  logout: () => Promise<void>;
  setEntity: (newEntity: Entity | null) => void;
  setStoreEntities: (newEntities: Entity[] | null) => void;
  checkAuthStatus: () => Promise<{ isValid: boolean }>;
  checkAdminExists: (forceCheck?: boolean) => Promise<boolean>;
  branch: Branch | null;
  setBranch: (branch: Branch | null) => void;
  branchRef: React.MutableRefObject<Branch | null>;
}
