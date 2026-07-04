import React, { useState, useEffect, useCallback, useMemo } from "react";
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
  Layers,
} from "lucide-react";
import Input from "../../components/common/Input";
import { Button } from "../../components/common";
import { useModal } from "../../core/hooks/useModal";
import { Entity, IUser, UserPermissions } from "../../core/types";
import { Roles } from "../../core/enums/roles";
import UserService from "../../core/services/user";
import { useStore } from "../../core/contexts/StoreProvider";

// Define the form data type
type FormData = Partial<IUser> & {
  password?: string;
  entity_ids?: string[]; // Array of entity UUIDs - user gets all branches under these entities
  branch_ids?: string[]; // Array of branch UUIDs - user gets specific branches
  permissions: UserPermissions;
};




const AddEditUser = () => {
  const { modalRef, modalData } = useModal();
  const { storeEntities, setStoreEntities } = useStore();
  const user = modalData?.user as IUser;
  const editing = !!user;
  const [loading, setLoading] = useState(false);
  
  const defaultPermissions: UserPermissions = {
    can_edit_inventory: false,
    can_delete_inventory: false,
    can_create_invoice: false,
    can_edit_invoice: false,
    can_delete_invoice: false,
    can_build_assembly: false,
    can_manage_users: false,
    can_view_reports: false,
    can_manage_settings: false,
    can_view_activity_logs: false,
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
    permissions: { ...defaultPermissions },
    is_active: true,
    verified: false,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [entitiesWithBranches, setEntitiesWithBranches] = useState<Entity[]>([]);

  useEffect(() => {
    if (user) {
      // Extract entity IDs and branch IDs from user's entities
      const entityIds = user.entities?.map((e) => e.entity_id).filter(Boolean) ?? [];
      const branchIds = user.entities?.map((e) => e.branch_id).filter(Boolean) ?? [];
      
      setFormData({
        ...user,
        entities: user.entities ?? [],
        permissions: user.permissions ?? { ...defaultPermissions },
        is_active: user.is_active ?? true,
        entity_ids: entityIds,
        branch_ids: branchIds,
      });
    }
    //eslint-disable-next-line
  }, [user]);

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
          // Send both entity_ids and branch_ids
          organisation_id: saveData.entity_ids || [], // User gets all branches under these entities
          branch_id: saveData.branch_ids || [], // User gets specific branches
        };
        
        if (saveData.password) {
          apiData.password = saveData.password;
        }

        let result;
        if (editing) {
          result = await UserService.update(user?.id, apiData);
        } else {
          result = await UserService.create(apiData);
        }

        if (result.success) {
          modalData?.close({ action: editing ? "edit" : "add" });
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

  // Build entity options for multi-select
  const entityOptions = useMemo(() => {
    return entitiesWithBranches.map((e) => ({
      value: e.id ?? "",
      label: `${e.name}`,
    }));
  }, [entitiesWithBranches]);

  // Build branch options grouped by entity
  const branchOptions = useMemo(() => {
    const options: { label: string; options: { value: string; label: string }[] }[] = [];
    
    entitiesWithBranches.forEach((entity) => {
      if (entity.branches && entity.branches.length > 0) {
        options.push({
          label: entity.name,
          options: entity.branches.map((branch) => ({
            value: branch.id,
            label: branch.name,
          })),
        });
      }
    });
    
    return options;
  }, [entitiesWithBranches]);

  // Role options
  const roleOptions = [
    { value: Roles.SUPER_ADMIN, label: "Super Admin" },
    { value: Roles.ADMIN, label: "Admin" },
    { value: Roles.SALES, label: "Sales" },
    { value: Roles.TECHNICIAN, label: "Technician" },
    { value: Roles.VIEWER, label: "Viewer" },
  ];

  // Permission groups
  const permissionGroups = [
    {
      title: "Inventory",
      icon: <Package className="w-4 h-4" />,
      permissions: [
        { key: "can_edit_inventory" as const, label: "Edit Inventory" },
        { key: "can_delete_inventory" as const, label: "Delete Inventory" },
        { key: "can_build_assembly" as const, label: "Build Assembly" },
      ],
    },
    {
      title: "Invoices",
      icon: <FileText className="w-4 h-4" />,
      permissions: [
        { key: "can_create_invoice" as const, label: "Create Invoice" },
        { key: "can_edit_invoice" as const, label: "Edit Invoice" },
        { key: "can_delete_invoice" as const, label: "Delete Invoice" },
      ],
    },
    {
      title: "System",
      icon: <Settings className="w-4 h-4" />,
      permissions: [
        { key: "can_manage_users" as const, label: "Manage Users" },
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
                onChange={handleInputChange("role")}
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
              Assign entities (user gets all branches) or specific branches
            </p>

            {/* Entity Selection - User gets ALL branches under these entities */}
            <div className="grid grid-cols-1 gap-4">
              <Input
                type="multi-select"
                label="Entities (All Branches)"
                value={formData.entity_ids || []}
                onChange={handleInputChange("entity_ids")}
                selectOptions={entityOptions}
                selectPlaceholder="Select entities"
                prefixIcon={<BuildingIcon size={14} />}
                disabled={loading || isSubmitting}
                error={errors.entity_ids}
              />
              <p className="text-xs text-text-light -mt-2">
                User will have access to ALL branches under selected entities
              </p>
            </div>

            {/* Branch Selection - User gets specific branches */}
            <div className="grid grid-cols-1 gap-4">
              <Input
                type="multi-select"
                label="Specific Branches"
                value={formData.branch_ids || []}
                onChange={handleInputChange("branch_ids")}
                selectOptions={branchOptions}
                selectPlaceholder="Select specific branches"
                prefixIcon={<Layers size={14} />}
                disabled={loading || isSubmitting}
                error={errors.branch_ids}
              />
              <p className="text-xs text-text-light -mt-2">
                Select specific branches for granular access control
              </p>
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
                  {/* Show entities */}
                  {formData.entity_ids?.map((id) => {
                    const entity = entitiesWithBranches.find((e) => e.id === id);
                    return entity ? (
                      <span
                        key={`entity-${id}`}
                        className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary-10 text-primary"
                      >
                        🏢 {entity.name} (All Branches)
                      </span>
                    ) : null;
                  })}
                  {/* Show branches */}
                  {formData.branch_ids?.map((id) => {
                    const branch = entitiesWithBranches
                      .flatMap(e => e.branches || [])
                      .find(b => b.id === id);
                    const entity = entitiesWithBranches.find(e => 
                      e.branches?.some(b => b.id === id)
                    );
                    return branch ? (
                      <span
                        key={`branch-${id}`}
                        className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-10 text-emerald-700"
                      >
                        📍 {entity?.name} › {branch.name}
                      </span>
                    ) : null;
                  })}
                </div>
              </div>
            ) : null}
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
      <div className="flex justify-end gap-3 border-t border-border p-4">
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