import React, { useState, useCallback, useEffect, useMemo } from "react";
import { toast } from "sonner";
import { 
  Mail, 
  Phone, 
  Globe, 
  MapPin, 
  CreditCard,
  X,
  Building2,
  Loader2,
} from "lucide-react";
import entityService from "../../../core/services/entity";
import { Input, Button } from "../../common";
import { useModal } from "../../../core/hooks/useModal";
import { Entity, Branch } from "../../../core/types";
import userService from "../../../core/services/user";

interface BranchForm {
  name: string;
  email: string;
  phone: string;
  website: string;
  address: string;
  city: string;
  state: string;
  country: string;
  zip_code: string;
  entity_id: string;
  is_headquarters: boolean;
}

const initialFormState: BranchForm = {
  name: "",
  email: "",
  phone: "",
  website: "",
  address: "",
  city: "",
  state: "",
  country: "Ghana",
  zip_code: "",
  entity_id: "",
  is_headquarters: false,
};

const URL_PATTERN = /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([/\w .-]*)*\/?$/i;
const PHONE_PATTERN = /^[0-9+\-\s()]+$/;

const CreateBranchModal = () => {
  const { modalRef, modalData } = useModal();
  const editingBranch = modalData?.branch as Branch | null;
  const isEditing = !!editingBranch;
  const orgId = modalData?.entity_id;
  const [form, setForm] = useState<BranchForm>(initialFormState);
  const [errors, setErrors] = useState<Partial<BranchForm>>({});
  const [loading, setLoading] = useState(false);
  const [organisations, setOrganisations] = useState<Entity[]>([]);
  const [loadingOrgs, setLoadingOrgs] = useState(false);
  const [initialLoading, setInitialLoading] = useState(false);

  // Fetch organisations for dropdown
  useEffect(() => {
    const fetchOrganisations = async () => {
      setLoadingOrgs(true);
      try {
        const response = await userService.getMyEntities();
        const orgs = response?.results || [];
        setOrganisations(orgs);
        
        // If editing, populate form with branch data
        if (editingBranch) {
          setInitialLoading(true);
          try {
            // Get the organisation ID from branch or modal data
            const organisationId = orgId || editingBranch.entity_id || "";
            
            // Set form with branch data
            setForm({
              name: editingBranch.name || "",
              email: editingBranch.email || "",
              phone: editingBranch.phone || "",
              website: editingBranch.website || "",
              address: editingBranch.address || "",
              city: editingBranch.city || "",
              state: editingBranch.state || "",
              country: editingBranch.country || "Ghana",
              zip_code: editingBranch.zip_code || "",
              entity_id: organisationId,
              is_headquarters: editingBranch.is_headquarters || false,
            });
          } catch (error) {
            console.error("Error loading branch data:", error);
            toast.error("Error", {
              description: "Could not load branch data",
            });
          } finally {
            setInitialLoading(false);
          }
        } else if (modalData?.entity_id) {
          setForm(prev => ({ ...prev, entity_id: modalData.entity_id }));
        } else if (!form.entity_id && orgs.length > 0) {
          setForm(prev => ({ ...prev, entity_id: orgs[0].id }));
        }
      } catch (error) {
        console.error("Failed to fetch organisations:", error);
        toast.error("Error", {
          description: "Could not load organisations",
        });
      } finally {
        setLoadingOrgs(false);
      }
    };

    fetchOrganisations();

  }, [editingBranch, modalData?.entity_id, orgId, form.entity_id]);

  const validate = useCallback(
    (data: BranchForm): Partial<BranchForm> => {
      const newErrors: Partial<BranchForm> = {};
      
      if (!data.name?.trim()) {
        newErrors.name = "Branch name is required.";
      }
      
      if (!data.email?.trim()) {
        newErrors.email = "Email is required.";
      } else if (!/^\S+@\S+$/i.test(data.email)) {
        newErrors.email = "Invalid email format.";
      }
      
      if (!data.phone?.trim()) {
        newErrors.phone = "Phone number is required.";
      } else if (!PHONE_PATTERN.test(data.phone)) {
        newErrors.phone = "Invalid phone number format.";
      }
      
      if (data.website?.trim() && !URL_PATTERN.test(data.website)) {
        newErrors.website = "Invalid URL format.";
      }
      
      if (!data.address?.trim()) newErrors.address = "Address is required.";
      if (!data.city?.trim()) newErrors.city = "City is required.";
      if (!data.state?.trim()) newErrors.state = "State/Region is required.";
      if (!data.country?.trim()) newErrors.country = "Country is required.";
      if (!data.zip_code?.trim()) newErrors.zip_code = "ZIP/Postal code is required.";
      if (!data.entity_id) newErrors.entity_id = "Please select an organisation.";
      
      return newErrors;
    },
    [],
  );

  const handleChange = (name: keyof BranchForm) => (value: any) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const newErrors = validate(form);
    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      toast.error("Validation Error", {
        description: "Please correct the highlighted fields.",
      });
      return;
    }

    setLoading(true);

    try {
      const branchData = {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        website: form.website.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        country: form.country.trim(),
        zip_code: form.zip_code.trim(),
        entity_id: form.entity_id,
        is_headquarters: form.is_headquarters,
      };

      let response;
      if (isEditing && editingBranch) {
        // Update existing branch
        response = await entityService.updateBranch(editingBranch.id, branchData);
      } else {
        // Create new branch
        response = await entityService.createBranch(orgId, branchData);
      }
      
      if (!response.success) {
        throw new Error(response.message || `Failed to ${isEditing ? 'update' : 'create'} branch.`);
      }

      toast.success("Success", {
        description: response.message || `Branch ${isEditing ? 'updated' : 'created'} successfully!`,
      });

      modalRef?.close({ 
        success: true, 
        data: response.results,
        action: isEditing ? "branch_updated" : "branch_created"
      });
    } catch (error: any) {
      console.error(`Error ${isEditing ? 'updating' : 'creating'} branch:`, error);
      
      let errorMessage = `Failed to ${isEditing ? 'update' : 'create'} branch.`;
      if (error.message?.includes("already exists")) {
        errorMessage = "A branch with this email already exists.";
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      toast.error("Error", {
        description: errorMessage,
      });
    } finally {
      setLoading(false);
    }
  };

  // Get organisation name for display
  const selectedOrgName = useMemo(() => {
    const org = organisations.find(o => o.id === form.entity_id);
    return org?.name || "";
  }, [organisations, form.entity_id]);

  if (initialLoading) {
    return (
      <div className="w-full max-w-[600px]">
        <div className="relative bg-card border border-border rounded-xl overflow-hidden">
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            <p className="text-text-light/60">Loading branch data...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[600px]">
      <div className="relative bg-card border border-border rounded-xl overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border flex-shrink-0">
          <div>
            <h2 className="text-lg font-semibold text-text-light">
              {isEditing ? "Edit Branch" : "Add Branch"}
            </h2>
            <p className="text-sm text-text-light/60">
              {isEditing 
                ? `Update ${editingBranch?.name || 'branch'} details` 
                : "Create a new branch for your organisation"}
            </p>
          </div>
          <button
            onClick={() => modalRef?.close()}
            className="p-1 hover:bg-white/[0.05] rounded-lg transition-colors"
            disabled={loading}
          >
            <X size={20} className="text-text-light" />
          </button>
        </div>

        {/* Scrollable Form Content */}
        <div className="flex-1 overflow-y-auto px-6">
          <form  id="branch-form" className="py-6">
            <div className="space-y-5">
              {/* Parent Organisation Selector */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-text-light">
                  Organisation <span className="text-rose-400">*</span>
                </label>
                <div className="relative">
                  <select
                    value={form.entity_id}
                    onChange={(e) => handleChange("entity_id")(e.target.value)}
                    className={[
                      "w-full px-3 py-2.5 rounded-lg bg-card border",
                      "text-text-light text-sm appearance-none",
                      "focus:outline-none focus:ring-2 focus:ring-primary/60",
                      "transition-colors duration-200",
                      errors.entity_id ? "border-rose-400" : "border-border",
                      loadingOrgs || isEditing ? "opacity-50 cursor-not-allowed" : "",
                    ].join(" ")}
                    disabled={loadingOrgs || isEditing}
                  >
                    <option value="">Select an organisation</option>
                    {organisations.map((org) => (
                      <option key={org.id} value={org.id}>
                        {org.name}
                      </option>
                    ))}
                  </select>
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                    {loadingOrgs ? (
                      <Loader2 size={16} className="animate-spin text-text-light/40" />
                    ) : (
                      <Building2 size={16} className="text-text-light/40" />
                    )}
                  </div>
                </div>
                {errors.entity_id && (
                  <p className="text-xs text-rose-400 mt-1">{errors.entity_id}</p>
                )}
                {selectedOrgName && (
                  <p className="text-xs text-text-light/50 mt-1">
                    {isEditing ? "Editing branch in:" : "Adding branch to:"} <span className="text-text-light font-medium">{selectedOrgName}</span>
                  </p>
                )}
              </div>

              {/* Branch Type Indicator */}
              {form.is_headquarters && (
                <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3 flex items-center gap-2">
                  <Building2 size={16} className="text-amber-400" />
                  <p className="text-sm text-amber-400 font-medium">
                    This is the headquarters branch
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4">
                <Input
                  label="Branch Name"
                  placeholder="Main Shop, Accra Branch, etc."
                  required
                  name="name"
                  value={form.name}
                  onChange={handleChange("name")}
                  error={errors.name}
                  prefixIcon={<CreditCard size={16} />}
                />

                <Input
                  label="Email Address"
                  type="email"
                  placeholder="branch@example.com"
                  required
                  name="email"
                  value={form.email}
                  onChange={handleChange("email")}
                  error={errors.email}
                  prefixIcon={<Mail size={16} />}
                />

                <Input
                  label="Phone Number"
                  type="tel"
                  placeholder="+233 20 123 4567"
                  required
                  name="phone"
                  value={form.phone}
                  onChange={handleChange("phone")}
                  error={errors.phone}
                  prefixIcon={<Phone size={16} />}
                />

                <Input
                  label="Website"
                  type="url"
                  placeholder="www.branch.com"
                  name="website"
                  value={form.website}
                  onChange={handleChange("website")}
                  error={errors.website}
                  prefixIcon={<Globe size={16} />}
                />
              </div>

              <Input
                label="Address"
                placeholder="123 Industrial Area"
                required
                name="address"
                value={form.address}
                onChange={handleChange("address")}
                error={errors.address}
                prefixIcon={<MapPin size={16} />}
              />

              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="City"
                  placeholder="Accra"
                  required
                  name="city"
                  value={form.city}
                  onChange={handleChange("city")}
                  error={errors.city}
                />

                <Input
                  label="State/Region"
                  placeholder="Greater Accra"
                  required
                  name="state"
                  value={form.state}
                  onChange={handleChange("state")}
                  error={errors.state}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Country"
                  placeholder="Ghana"
                  required
                  name="country"
                  value={form.country}
                  onChange={handleChange("country")}
                  error={errors.country}
                />

                <Input
                  label="ZIP/Postal Code"
                  placeholder="GA-123-4567"
                  required
                  name="zip_code"
                  value={form.zip_code}
                  onChange={handleChange("zip_code")}
                  error={errors.zip_code}
                />
              </div>
            </div>
          </form>
        </div>

        {/* Footer with Buttons - Pinned to bottom */}
        <div className="border-t border-border px-6 py-4 flex-shrink-0 bg-card">
          <div className="flex items-center justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => modalRef?.close()}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              onClick={handleSubmit}
              disabled={loading}
              loading={loading}
            >
              {loading 
                ? (isEditing ? "Updating..." : "Creating...") 
                : (isEditing ? "Update Branch" : "Create Branch")}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateBranchModal;