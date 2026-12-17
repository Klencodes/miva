import React, { useState, useEffect, useCallback } from "react";
import {
  X,
  Save,
  User,
  Mail,
  Phone,
  MapPin,
  Shield,
  Key,
  Package,
  FileText,
  Settings,
  BuildingIcon,
  XCircle,
} from "lucide-react";
import Input from "../../components/common/Input";
import { Button } from "../../components/common";
import { useModal } from "../../core/hooks/useModal";
import { Entity, IUser, UserPermissions, Branch, UserRole } from "../../core/types";
import { Roles } from "../../core/enums/roles";
import UserService from "../../core/services/user";
import { useStore } from "../../core/contexts/StoreProvider";

// Define the form data type
type FormData = Partial<IUser> & {
  password?: string;
  entity_ids?: string[]; // Array of entity UUIDs - user gets all branches under these entities
  branch_ids?: string[]; // Array of branch UUIDs - user gets specific branches
  permissions: UserPermissions
};

const AddEditUser = () => {
  const { modalRef, modalData } = useModal();
  // eslint-disable-next-line
  const { storeEntities, setStoreEntities, user: currentUser } = useStore();
  const user = modalData?.user as IUser;
  const editing = !!user;
  const [loading, setLoading] = useState(false);
  
  const defaultPermissions: UserPermissions = {
    can_view_inventory: false,
    can_create_inventory: false,
    can_edit_inventory: false,
    can_delete_inventory: false,
    can_view_suppliers: false,
    can_create_suppliers: false,
    can_edit_suppliers: false,
    can_delete_suppliers: false,
    can_view_users: false,
    can_create_users: false,
    can_edit_users: false,
    can_delete_users: false,
    can_view_invoices: false,
    can_create_invoice: false,
    can_edit_invoice: false,
    can_delete_invoice: false,
    can_build_assembly: false,
    can_manage_suppliers: false,
    can_manage_customers: false,
    can_manage_users: false,
    can_view_reports: false,
    can_manage_settings: false,
    can_view_activity_logs: false,
    can_adjust_stock: false,
    can_adjust_price: false,
  };

  const roleDefaults = (role: string): UserPermissions => {
    const permissions = { ...defaultPermissions };
    if (role === Roles.SUPER_ADMIN) {
      return Object.fromEntries(Object.keys(permissions).map((key) => [key, true])) as unknown as UserPermissions;
    }
    if (role === Roles.ADMIN) {
      return {
        ...permissions,
        can_view_inventory: true, can_create_inventory: true, can_edit_inventory: true,
        can_view_suppliers: true, can_create_suppliers: true, can_edit_suppliers: true, can_delete_suppliers: true,
        can_view_users: true, can_create_users: true, can_edit_users: true, can_delete_users: true,
        can_view_invoices: true, can_create_invoice: true, can_edit_invoice: true,
        can_build_assembly: true, can_manage_users: true, can_manage_suppliers: true,
        can_manage_customers: true, can_view_reports: true, can_view_activity_logs: true,
        can_adjust_stock: true, can_adjust_price: true,
      };
    }
    if (role === Roles.SALES) {
      return { ...permissions, can_view_inventory: true, can_view_invoices: true, can_create_invoice: true, can_edit_invoice: true, can_view_reports: true };
    }
    if (role === Roles.TECHNICIAN) {
      return { ...permissions, can_view_inventory: true, can_edit_inventory: true, can_build_assembly: true };
    }
    return { ...permissions, can_view_inventory: true, can_view_suppliers: true, can_view_invoices: true, can_view_reports: true };
  };

  const [formData, setFormData] = useState<FormData>({
    entity_ids: [],
    branch_ids: [],
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    address: "",
    role: Roles.SALES,
    entities: [],
    permissions: roleDefaults(Roles.SALES),
    is_active: true,
    verified: false,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [entitiesWithBranches, setEntitiesWithBranches] = useState<Entity[]>([]);


  // Handle editing pre-selection
  useEffect(() => {
    if (user && entitiesWithBranches.length > 0) {
      // Extract entity IDs and branch IDs from user's entities
      // Handle both old and new data structures
      let entityIds: string[] = [];
      let branchIds: string[] = [];
      
      if (user.entities && user.entities.length > 0) {
        // Check if entities have the new structure with nested entity/branch objects
        if (user.entities[0]?.entity_id) {
          // New structure: entities contain nested entity and branch objects
          entityIds = user.entities
            .map((e) => e?.entity_id)
            .filter(Boolean) as string[];
          branchIds = user.entities
            .map((e) => e.branch_id)
            .filter(Boolean) as string[];
        } else {
          // Old structure: entities have entity_id and branch_id directly
          entityIds = user.entities
            .map((e) => e.entity_id)
            .filter(Boolean) as string[];
          branchIds = user.entities
            .map((e) => e.branch_id)
            .filter(Boolean) as string[];
        }
      }
      
      // If user has no entities, set empty arrays and return
      if (entityIds.length === 0 && branchIds.length === 0) {
        setFormData(prev => ({
          ...prev,
          entity_ids: [],
          branch_ids: [],
        }));
       
        return;
      }
      
      // Convert branch IDs to compound keys for display
      const branchKeys = branchIds.map(id => {
        const entity = entitiesWithBranches.find(e => 
          e.branches?.some(b => b.id === id)
        );
        return entity ? `${entity.id}|${id}` : id;
      });
      
      // Determine which entities have ALL their branches selected
      const entitiesWithAllBranches = entitiesWithBranches
        .filter(entity => {
          const entityBranches = entity.branches?.map(b => b.id) || [];
          const userBranchesForEntity = branchIds.filter(branchId => 
            entity.branches?.some(b => b.id === branchId)
          );
          return entityBranches.length > 0 && 
                 entityBranches.every(id => userBranchesForEntity.includes(id));
        })
        .map(e => e.id);
      
      // Combine entity IDs from user with entities that have all branches
      const combinedEntityIds = Array.from(new Set([...entityIds, ...entitiesWithAllBranches]));
      
      // Remove branch IDs that are covered by entity selections
      const filteredBranchKeys = branchKeys.filter(key => {
        if (key.includes('|')) {
          const entityId = key.split('|')[0];
          return !combinedEntityIds.includes(entityId);
        }
        return true;
      });
      
      setFormData(prev => ({
        ...prev,
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        email: user.email || '',
        phone: user.phone || '',
        address: user.address || '',
        role: user.role || Roles.SALES,
        permissions: user.permissions ?? { ...defaultPermissions },
        is_active: user.is_active ?? true,
        verified: user.verified ?? false,
        entity_ids: combinedEntityIds,
        branch_ids: filteredBranchKeys,
        entities: user.entities ?? [],
      }));
      
  
    }
    //eslint-disable-next-line
  }, [user, entitiesWithBranches]);

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.first_name?.trim()) {
      newErrors.first_name = "First name is required";
    }
    if (!formData.last_name?.trim()) {
      newErrors.last_name = "Last name is required";
    }

    if (!formData.email?.trim()) {
      newErrors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Invalid email format";
    }

    if (!formData.phone?.trim()) {
      newErrors.phone = "Phone number is required";
    }

    if (!formData.role) {
      newErrors.role = "Role is required";
    }

    if (!editing && !formData.password) {
      newErrors.password = "Password is required for new users";
    } else if (!editing && formData.password && formData.password.length < 6) {
      newErrors.password = "Password must be at least 6 characters";
    }

    // Validate at least one entity OR branch is selected
    const hasEntities = formData.entity_ids && formData.entity_ids.length > 0;
    const hasBranches = formData.branch_ids && formData.branch_ids.length > 0;
    
    if (!hasEntities && !hasBranches) {
      newErrors.assignment = "At least one entity or branch must be assigned";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) {
      setIsSubmitting(true);
      try {
        const saveData = { ...formData };
        
        // Remove password if empty
        if (!saveData.password) {
          delete saveData.password;
        }

        // Extract actual branch IDs from compound keys
        const actualBranchIds = (saveData.branch_ids || []).map(id => 
          id.includes('|') ? id.split('|')[1] : id
        );

        // Prepare data for API
        const apiData: any = {
          first_name: saveData.first_name || "",
          last_name: saveData.last_name || "",
          email: saveData.email || "",
          phone: saveData.phone || "",
          address: saveData.address || "",
          role: saveData.role || Roles.SALES,
          permissions: saveData.permissions,
          is_active: saveData.is_active ?? true,
          entity_ids: saveData.entity_ids || [],
          branch_ids: actualBranchIds,
        };
        
        if (saveData.password) {
          apiData.password = saveData.password;
        }

        let response;
        if (editing) {
          response = await UserService.update(user?.id, apiData);
        } else {
          response = await UserService.create(apiData);
        }

        if (response.success) {
          modalRef?.close({success: true, action: editing ? "edit" : "add" });
        }
      } catch (error) {
        console.error("Error saving user:", error);
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  // Handle all input changes
  const handleInputChange = (field: keyof FormData) => (value: any) => {
    const actualValue =
      value?.target?.value !== undefined ? value.target.value : value;

    setFormData((prev: FormData) => ({ ...prev, [field]: actualValue }));
    if (errors[field as string]) {
      setErrors((prev) => ({ ...prev, [field as string]: "" }));
    }
    // Clear assignment error if either entities or branches are selected
    if (field === "entity_ids" || field === "branch_ids") {
      setErrors((prev) => ({ ...prev, assignment: "" }));
    }
  };

  // Handle permission changes
  const handlePermissionChange = (permission: keyof UserPermissions) => {
    setFormData((prev: FormData) => ({
      ...prev,
      permissions: {
        ...prev.permissions,
        [permission]: !prev.permissions[permission],
      },
    }));
  };

  const handleClose = () => {
    if (!isSubmitting) {
      modalRef?.close();
    }
  };

  const fetchEntities = useCallback(async () => {
    try {
      setLoading(true);
      const res = await UserService.getMyEntities();
      const entities: Entity[] = res?.results || [];

      // Filter out the "ALL_ENTITIES" entity
      const filteredEntities = entities.filter(
        (e: Entity) => e.id !== "ALL_ENTITIES" && e.id !== "all-entities",
      );
      
      setEntitiesWithBranches(filteredEntities);
      setStoreEntities(filteredEntities);
    } catch (err) {
      console.error("Failed to load entities:", err);
    } finally {
      setLoading(false);
    }
  }, [setStoreEntities]);

  useEffect(() => {
    fetchEntities();
  }, [fetchEntities]);

  // Get all branches for display purposes
  const getAllBranches = useCallback((): Branch[] => {
    return entitiesWithBranches.flatMap(entity => entity.branches || []);
  }, [entitiesWithBranches]);

  // Get branch details by ID (handles compound keys)
  const getBranchById = useCallback((branchId: string): Branch | undefined => {
    const actualBranchId = branchId.includes('|') ? branchId.split('|')[1] : branchId;
    return getAllBranches().find(branch => branch.id === actualBranchId);
  }, [getAllBranches]);

  // Get entity by branch ID (handles compound keys)
  const getEntityByBranchId = useCallback((branchId: string): Entity | undefined => {
    const actualBranchId = branchId.includes('|') ? branchId.split('|')[1] : branchId;
    return entitiesWithBranches.find(entity => 
      entity.branches?.some(branch => branch.id === actualBranchId)
    );
  }, [entitiesWithBranches]);

  // Handle entity selection (selects all branches under the entity)
  const handleEntityToggle = (entityId: string) => {
    const currentEntitySelection = formData.entity_ids || [];
    let newEntitySelection: string[];
    
    if (currentEntitySelection.includes(entityId)) {
      // Deselect entity - remove it from entity_ids
      newEntitySelection = currentEntitySelection.filter(id => id !== entityId);
      
      // Also remove all branches belonging to this entity
      const entity = entitiesWithBranches.find(e => e.id === entityId);
      if (entity) {
        const branchKeysToRemove = entity.branches?.map(branch => `${entityId}|${branch.id}`) || [];
        const currentBranchSelection = formData.branch_ids || [];
        const newBranchSelection = currentBranchSelection.filter(
          key => !branchKeysToRemove.includes(key)
        );
        setFormData(prev => ({
          ...prev,
          entity_ids: newEntitySelection,
          branch_ids: newBranchSelection
        }));
     
      }
    } else {
      // Select entity - add it to entity_ids
      newEntitySelection = [...currentEntitySelection, entityId];
      
      // Remove all branches belonging to this entity from branch selection
      const entity = entitiesWithBranches.find(e => e.id === entityId);
      if (entity) {
        const branchKeysToRemove = entity.branches?.map(branch => `${entityId}|${branch.id}`) || [];
        const currentBranchSelection = formData.branch_ids || [];
        const newBranchSelection = currentBranchSelection.filter(
          key => !branchKeysToRemove.includes(key)
        );
        setFormData(prev => ({
          ...prev,
          entity_ids: newEntitySelection,
          branch_ids: newBranchSelection
        }));
      
      }
    }
    
    // Clear assignment error
    setErrors(prev => ({ ...prev, assignment: "" }));
  };

  // Handle branch selection toggle
  const handleBranchToggle = (entityId: string, branchId: string) => {
    const key = `${entityId}|${branchId}`;
    const currentBranchSelection = formData.branch_ids || [];
    const currentEntitySelection = formData.entity_ids || [];
    
    // Check if the entity is already selected (which would include all branches)
    if (currentEntitySelection.includes(entityId)) {
      // If entity is selected, we need to deselect the entity first
      // Then add all branches except this one (or just handle individual branch)
      const newEntitySelection = currentEntitySelection.filter(id => id !== entityId);
      
      // Get all branches for this entity
      const entity = entitiesWithBranches.find(e => e.id === entityId);
      const allBranchKeys = entity?.branches?.map(branch => `${entityId}|${branch.id}`) || [];
      
      // Start with all branches of this entity (since we're deselecting the entity)
      let newBranchSelection = allBranchKeys;
      
      // If the branch is being deselected, remove it from the list
      if (currentBranchSelection.includes(key)) {
        newBranchSelection = newBranchSelection.filter(k => k !== key);
      }
      
      // Remove any existing branches from this entity that were previously selected
      const otherBranches = currentBranchSelection.filter(
        k => !k.startsWith(`${entityId}|`)
      );
      newBranchSelection = [...newBranchSelection, ...otherBranches];
      
      setFormData(prev => ({
        ...prev,
        entity_ids: newEntitySelection,
        branch_ids: newBranchSelection
      }));
     
    } else {
      // Entity not selected, handle branch normally
      let newBranchSelection: string[];
      if (currentBranchSelection.includes(key)) {
        newBranchSelection = currentBranchSelection.filter(id => id !== key);
      } else {
        newBranchSelection = [...currentBranchSelection, key];
      }
      
      setFormData(prev => ({
        ...prev,
        branch_ids: newBranchSelection
      }));
    }
    
    // Clear assignment error
    setErrors(prev => ({ ...prev, assignment: "" }));
  };

  // Check if a branch is selected
  const isBranchSelected = (entityId: string, branchId: string): boolean => {
    const key = `${entityId}|${branchId}`;
    return (formData.branch_ids || []).includes(key);
  };

  // Check if an entity is selected
  const isEntitySelected = (entityId: string): boolean => {
    return (formData.entity_ids || []).includes(entityId);
  };

  // Role options
  const roleOptions = [
    { value: Roles.SUPER_ADMIN, label: "Super Admin" },
    { value: Roles.ADMIN, label: "Admin" },
    { value: Roles.SALES, label: "Sales" },
    { value: Roles.TECHNICIAN, label: "Technician" },
    { value: Roles.VIEWER, label: "Viewer" },
  ].filter((option) => currentUser?.role === Roles.SUPER_ADMIN || ![Roles.ADMIN, Roles.SUPER_ADMIN].includes(option.value as any));

  const handleRoleChange = (value: string) => {
    setFormData((previous) => ({ ...previous, role: value as any, permissions: roleDefaults(value) }));
  };

  // Permission groups
  const permissionGroups = [
    {
      title: "Inventory",
      icon: <Package className="w-4 h-4" />,
      permissions: [
        { key: "can_view_inventory" as const, label: "View Inventory" },
        { key: "can_create_inventory" as const, label: "Create Inventory" },
        { key: "can_edit_inventory" as const, label: "Edit Inventory" },
        { key: "can_delete_inventory" as const, label: "Delete Inventory" },
        { key: "can_build_assembly" as const, label: "Build Assembly" },
        { key: "can_adjust_stock" as const, label: "Adjust Inventory" },
        { key: "can_adjust_price" as const, label: "Adjust Price" },
      ],
    },
    {
      title: "Invoices",
      icon: <FileText className="w-4 h-4" />,
      permissions: [
        { key: "can_view_invoices" as const, label: "View Invoices" },
        { key: "can_create_invoice" as const, label: "Create Invoice" },
        { key: "can_edit_invoice" as const, label: "Edit Invoice" },
        { key: "can_delete_invoice" as const, label: "Delete Invoice" },
      ],
    },
    {
      title: "System",
      icon: <Settings className="w-4 h-4" />,
      permissions: [
        { key: "can_view_users" as const, label: "View Users" },
        { key: "can_create_users" as const, label: "Create Users" },
        { key: "can_edit_users" as const, label: "Edit / Update Users" },
        { key: "can_delete_users" as const, label: "Delete Users" },
        { key: "can_manage_customers" as const, label: "Manage Customers" },
        { key: "can_view_suppliers" as const, label: "View Suppliers" },
        { key: "can_create_suppliers" as const, label: "Create Suppliers" },
        { key: "can_edit_suppliers" as const, label: "Edit / Update Suppliers" },
        { key: "can_delete_suppliers" as const, label: "Delete Suppliers" },
        { key: "can_view_reports" as const, label: "View Reports" },
        { key: "can_manage_settings" as const, label: "Manage Settings" },
        { key: "can_view_activity_logs" as const, label: "View Activity Logs" },
      ],
    },
  ];

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex-shrink-0 border-b border-border px-6 py-4 flex justify-between items-center bg-card">
        <div>
          <h3 className="text-lg font-semibold text-text">
            {editing ? "Edit User" : "Add New User"}
          </h3>
          <p className="text-sm text-text-light">
            {editing
              ? "Update user information and permissions"
              : "Enter user details and set permissions"}
          </p>
        </div>
        <button
          onClick={handleClose}
          className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
          disabled={isSubmitting}
        >
          <X className="w-5 h-5 text-text-light" />
        </button>
      </div>

      {/* Form */}
      <div className="flex-1 overflow-y-auto space-y-6 pb-4">
        <form className="p-6 space-y-6" onSubmit={handleSubmit}>
          {/* Basic Information */}
          <div className="space-y-4">
            <h4 className="text-sm font-medium text-text-light flex items-center gap-2">
              <User className="w-4 h-4" />
              Personal Information
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                type="text"
                label="First Name"
                placeholder="John"
                value={formData.first_name}
                onChange={handleInputChange("first_name")}
                error={errors.first_name}
                prefixIcon={<User size={16} />}
                required
                name="first_name"
              />
              <Input
                type="text"
                label="Last Name"
                placeholder="Doe"
                value={formData.last_name}
                onChange={handleInputChange("last_name")}
                error={errors.last_name}
                prefixIcon={<User size={16} />}
                required
                name="last_name"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Phone Number"
                value={formData.phone || ""}
                onChange={handleInputChange("phone")}
                placeholder="024-123-4567"
                error={errors.phone}
                prefixIcon={<Phone className="w-4 h-4" />}
                required
                disabled={isSubmitting}
              />
              <Input
                label="Email Address"
                type="email"
                value={formData.email || ""}
                onChange={handleInputChange("email")}
                placeholder="user@email.com"
                error={errors.email}
                prefixIcon={<Mail className="w-4 h-4" />}
                required
                disabled={isSubmitting}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Role"
                type="select"
                value={formData.role || Roles.VIEWER}
                onChange={handleRoleChange}
                selectOptions={roleOptions}
                selectPlaceholder="Select role"
                error={errors.role}
                prefixIcon={<Shield className="w-4 h-4" />}
                disabled={isSubmitting}
                required
              />
              <Input
                label="Address"
                value={formData.address || ""}
                onChange={handleInputChange("address")}
                placeholder="123 Street Name, City"
                prefixIcon={<MapPin className="w-4 h-4" />}
                disabled={isSubmitting}
              />
            </div>
          </div>

          {/* Entity & Branch Assignment */}
          <div className="space-y-4 border-t border-border pt-4">
            <h4 className="text-sm font-medium text-text-light flex items-center gap-2">
              <BuildingIcon className="w-4 h-4" />
              Access Assignment
            </h4>
            <p className="text-xs text-text-light">
              Select organizations to grant access to all branches, or select specific branches individually
            </p>            

            {/* Entity and Branch Selection */}
            <div className="grid grid-cols-1 gap-4">
              
              <div className="border border-border rounded-lg p-4 max-h-72 overflow-y-auto space-y-3">
                {loading ? (
                  <p className="text-sm text-text-light">Loading...</p>
                ) : entitiesWithBranches.length === 0 ? (
                  <p className="text-sm text-text-light">No entities available</p>
                ) : (
                  entitiesWithBranches.map((entity) => {
                    const entitySelected = isEntitySelected(entity.id);
                    
                    return (
                      <div key={entity.id} className="space-y-1 border-b border-border pb-3 last:border-b-0 last:pb-0">
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={entitySelected}
                            onChange={() => handleEntityToggle(entity.id)}
                            disabled={isSubmitting}
                            className="w-4 h-4 text-primary border-slate-300 rounded focus:ring-primary"
                          />
                          <label className="text-sm font-medium text-text cursor-pointer">
                            {entity.name}
                            <span className="ml-2 text-xs text-text-light font-normal">
                              ({entity.branches?.length || 0} branches)
                            </span>
                          </label>
                          {entitySelected && (
                            <span className="text-xs text-primary-600 bg-primary-10 px-2 py-0.5 rounded-full">
                              All branches
                            </span>
                          )}
                        </div>
                        <div className="ml-6 space-y-1">
                          {entity.branches && entity.branches.length > 0 ? (
                            entity.branches
                              .sort((a, b) => {
                                if (a.is_headquarters && !b.is_headquarters) return -1;
                                if (!a.is_headquarters && b.is_headquarters) return 1;
                                return a.name.localeCompare(b.name);
                              })
                              .map((branch) => {
                                const isSelected = isBranchSelected(entity.id, branch.id);
                                const isDisabled = entitySelected || isSubmitting;
                                return (
                                  <label
                                    key={branch.id}
                                    className={`flex items-center gap-2 text-sm px-2 py-1 rounded ${
                                      isDisabled 
                                        ? 'cursor-not-allowed opacity-50' 
                                        : 'cursor-pointer hover:bg-slate-50'
                                    }`}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={isSelected || entitySelected}
                                      onChange={() => handleBranchToggle(entity.id, branch.id)}
                                      disabled={isDisabled}
                                      className="w-4 h-4 text-primary border-slate-300 rounded focus:ring-primary"
                                    />
                                    <span>
                                      {branch.is_headquarters ? '🏢' : '📍'} {branch.name}
                                    </span>
                                    {branch.is_headquarters && (
                                      <span className="text-xs text-text-light font-medium">(HQ)</span>
                                    )}
                                    {entitySelected && (
                                      <span className="text-xs text-text-light ml-1">(included via organization)</span>
                                    )}
                                  </label>
                                );
                              })
                          ) : (
                            <p className="text-xs text-text-light ml-2">No branches</p>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
              <p className="text-xs text-text-light -mt-2">
                Tip: Select an organization to automatically include all its branches
              </p>
              {errors.branch_ids && (
                <p className="text-sm text-rose-500">{errors.branch_ids}</p>
              )}
            </div>

            {/* Assignment error */}
            {errors.assignment && (
              <p className="text-sm text-rose-500">{errors.assignment}</p>
            )}

            {/* Display selected assignments */}
            {(formData.entity_ids && formData.entity_ids.length > 0) || 
             (formData.branch_ids && formData.branch_ids.length > 0) ? (
              <div className="mt-2 p-3 bg-slate-50 rounded-lg border border-border">
                <p className="text-xs font-medium text-text-light mb-2">Assigned Access:</p>
                <div className="flex flex-wrap gap-2">
                  {/* Show entities (organizations) */}
                  {formData.entity_ids?.map((id) => {
                    const entity = entitiesWithBranches.find((e) => e.id === id);
                    return entity ? (
                      <span
                        key={`entity-${id}`}
                        className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary-10 text-primary"
                      >
                        🏢 {entity.name} 
                        <span className="ml-1 text-[10px] opacity-70">
                          (All {entity.branches?.length || 0} branches)
                        </span>
                      </span>
                    ) : null;
                  })}
                  {/* Show branches (only those not covered by entity selection) */}
                  {formData.branch_ids?.map((id) => {
                    const branch = getBranchById(id);
                    const entity = getEntityByBranchId(id);
                    // Check if this branch is already covered by an entity selection
                    const isCoveredByEntity = entity && formData.entity_ids?.includes(entity.id);
                    if (isCoveredByEntity) return null; // Skip if already covered
                    
                    return branch && entity ? (
                      <span
                        key={`branch-${id}`}
                        className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-10 text-emerald-700"
                      >
                        {branch.is_headquarters ? '🏢' : '📍'} 
                        {entity.name} › {branch.name}
                        {branch.is_headquarters && (
                          <span className="ml-1 text-[10px] font-bold">(HQ)</span>
                        )}
                      </span>
                    ) : null;
                  })}
                </div>
              </div>
            ) : (
              <div className="mt-2 p-3 bg-amber-50 rounded-lg border border-amber-200">
                <p className="text-xs text-amber-700 flex items-center gap-2">
                  <XCircle className="w-4 h-4" />
                  No organizations or branches assigned yet
                </p>
              </div>
            )}
          </div>

          {/* Password */}
          <div className="space-y-4 border-t border-border pt-4">
            <h4 className="text-sm font-medium text-text-light flex items-center gap-2">
              <Key className="w-4 h-4" />
              {editing ? "Change Password (Optional)" : "Set Password"}
            </h4>

            <Input
              type={showPassword ? "text" : "password"}
              label="Password"
              value={formData.password || ""}
              onChange={handleInputChange("password")}
              placeholder={
                editing ? "Leave blank to keep current" : "Enter password"
              }
              error={errors.password}
              prefixIcon={<Key className="w-4 h-4" />}
              suffixIcon={
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-text-light hover:text-text"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              }
              disabled={isSubmitting}
              required={!editing}
            />
          </div>

          {/* Permissions */}
          <div className="space-y-4 border-t border-border pt-4">
            <h4 className="text-sm font-medium text-text-light flex items-center gap-2">
              <Shield className="w-4 h-4" />
              Permissions
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {permissionGroups.map((group) => (
                <div
                  key={group.title}
                  className="border border-border rounded-lg p-4 space-y-3"
                >
                  <div className="flex items-center gap-2 text-sm font-medium text-text">
                    {group.icon}
                    {group.title}
                  </div>
                  {group.permissions.map((perm) => (
                    <div key={perm.key} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id={perm.key}
                        checked={formData.permissions?.[perm.key] || false}
                        onChange={() => handlePermissionChange(perm.key)}
                        disabled={isSubmitting}
                        className="w-4 h-4 text-primary border-slate-300 rounded focus:ring-primary"
                      />
                      <label
                        htmlFor={perm.key}
                        className="text-sm text-text-light cursor-pointer"
                      >
                        {perm.label}
                      </label>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </form>
      </div>
      
      {/* Actions */}
      <div className="flex justify-end gap-3 border-t border-border p-4 bg-card">
        <Button
          type="button"
          variant="outline"
          onClick={handleClose}
          disabled={isSubmitting}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          onClick={handleSubmit}
          className="flex items-center gap-2"
          disabled={isSubmitting}
        >
          <Save className="w-4 h-4" />
          {isSubmitting ? "Saving..." : editing ? "Update User" : "Create User"}
        </Button>
      </div>
    </div>
  );
};

export default AddEditUser;