import { Building, Mail, Phone, Globe, CreditCard, FileText, MapPin, Hash } from "lucide-react";
import React, { useState, useCallback, useEffect } from "react";
import { toast } from "sonner";
import { useStore } from "../../../core/contexts/StoreProvider";
import { Input, Button } from "../../common";
import organisationService from "../../../core/services/entity";
import { useModal } from "../../../core/hooks/useModal";
import { Entity, Branch } from "../../../core/types";

interface OrganisationProfileForm {
  name: string;
  email: string;
  phone: string;
  website: string;
  address: string;
  city: string;
  state: string;
  country: string;
  zip_code: string;
  registration_number: string;
  tax_id: string;
  branch_name: string;
}

const initialFormState: OrganisationProfileForm = {
  name: "",
  email: "",
  phone: "",
  website: "",
  address: "",
  city: "",
  state: "",
  country: "Ghana",
  zip_code: "",
  registration_number: "",
  tax_id: "",
  branch_name: "Head Quarters",
};

const URL_PATTERN = /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([/\w .-]*)*\/?$/i;
const PHONE_PATTERN = /^[0-9+\-\s()]+$/;

const CreateOrganisationModal: React.FC = () => {
  const { modalRef, modalData } = useModal();
  const { setEntity, setStoreEntities, storeEntities } = useStore();
  const editingOrganisation = modalData as any;
  const isEditing = !!editingOrganisation;
  
  const [form, setForm] = useState<OrganisationProfileForm>(initialFormState);
  const [errors, setErrors] = useState<Partial<OrganisationProfileForm>>({});
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(false);

  // Load editing data if available
  useEffect(() => {
    if (editingOrganisation) {
      setInitialLoading(true);
      const loadOrganisationData = async () => {
        try {
          // If we have full data with branches, use it directly
          if (editingOrganisation.branches) {
            const headquarters = editingOrganisation.branches.find((b:Branch) => b.is_headquarters) || editingOrganisation.branches[0];
            setForm({
              name: editingOrganisation.name || "",
              email: headquarters?.email || editingOrganisation.email || "",
              phone: headquarters?.phone || editingOrganisation.phone || "",
              website: headquarters?.website || editingOrganisation.website || "",
              address: headquarters?.address || editingOrganisation.address || "",
              city: headquarters?.city || editingOrganisation.city || "",
              state: headquarters?.state || editingOrganisation.state || "",
              country: headquarters?.country || editingOrganisation.country || "Ghana",
              zip_code: headquarters?.zip_code || editingOrganisation.zip_code || "",
              registration_number: editingOrganisation.registration_number || "",
              tax_id: editingOrganisation.tax_id || "",
              branch_name: headquarters?.name || "Head Quarters",
            });
          } else {
            // Fetch full organisation details including branches
            const response = await organisationService.getById(editingOrganisation.id);
            if (response?.success && response.results) {
              const org = response.results;
              const headquarters = org.branches?.find((b: Branch) => b.is_headquarters) || org.branches?.[0];
              setForm({
                name: org.name || "",
                email: headquarters?.email || org.email || "",
                phone: headquarters?.phone || org.phone || "",
                website: headquarters?.website || org.website || "",
                address: headquarters?.address || org.address || "",
                city: headquarters?.city || org.city || "",
                state: headquarters?.state || org.state || "",
                country: headquarters?.country || org.country || "Ghana",
                zip_code: headquarters?.zip_code || org.zip_code || "",
                registration_number: org.registration_number || "",
                tax_id: org.tax_id || "",
                branch_name: headquarters?.name || "Head Quarters",
              });
            }
          }
        } catch (error) {
          console.error("Error loading organisation data:", error);
          toast.error("Error", {
            description: "Could not load organisation data",
          });
        } finally {
          setInitialLoading(false);
        }
      };
      loadOrganisationData();
    }
  }, [editingOrganisation]);

  const validate = useCallback(
    (data: OrganisationProfileForm): Partial<OrganisationProfileForm> => {
      const newErrors: Partial<OrganisationProfileForm> = {};
      
      if (!data.name?.trim()) newErrors.name = "Organisation Name is required.";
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
      if (!data.registration_number?.trim()) newErrors.registration_number = "Registration number is required.";
      if (!data.tax_id?.trim()) newErrors.tax_id = "Tax ID is required.";
      if (!data.branch_name?.trim()) newErrors.branch_name = "Branch name is required.";
      
      return newErrors;
    },
    [],
  );

  const handleChange = (name: keyof OrganisationProfileForm) => (value: string) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  const saveOrganisation = async (organisationData: OrganisationProfileForm): Promise<void> => {
    try {
      if (isEditing && editingOrganisation) {
        // Update existing organisation
        const orgPayload = {
          name: organisationData.name,
          registration_number: organisationData.registration_number,
          tax_id: organisationData.tax_id,
        };

        const orgResponse = await organisationService.update(editingOrganisation.id, orgPayload);
        
        if (!orgResponse?.success) {
          throw new Error(orgResponse?.message || "Failed to update organisation.");
        }

        // Update headquarters branch
        const headquarters = editingOrganisation.branches?.find((b: Branch) => b.is_headquarters) || editingOrganisation.branches?.[0];
        
        if (headquarters) {
          const branchPayload = {
            name: organisationData.branch_name,
            email: organisationData.email,
            phone: organisationData.phone,
            website: organisationData.website,
            address: organisationData.address,
            city: organisationData.city,
            state: organisationData.state,
            country: organisationData.country,
            zip_code: organisationData.zip_code,
            is_headquarters: true,
          };

          const branchResponse = await organisationService.updateBranch(headquarters.id, branchPayload);
          
          if (!branchResponse?.success) {
            throw new Error(branchResponse?.message || "Failed to update branch.");
          }
        }

        toast.success("Success", {
          description: "Organisation updated successfully!",
        });

        // Refresh the organisation data
        const updatedOrg = await organisationService.getById(editingOrganisation.id);
        if (updatedOrg?.success && updatedOrg.results) {
          setEntity(updatedOrg.results);
        }

        modalRef?.close({ 
          success: true, 
          data: updatedOrg?.results,
          action: "organisation_updated" 
        });

      } else {
        // Create new organisation with branch
        const payload = {
          name: organisationData.name,
          registration_number: organisationData.registration_number,
          tax_id: organisationData.tax_id,
          email: organisationData.email,
          phone: organisationData.phone,
          website: organisationData.website,
          address: organisationData.address,
          city: organisationData.city,
          state: organisationData.state,
          country: organisationData.country,
          zip_code: organisationData.zip_code,
          branch_name: organisationData.branch_name || "Head Quarters",
          currency: "GHS",
        };

        const response = await organisationService.create(payload);
        
        if (!response?.success) {
          throw new Error(response?.message || "Failed to create organisation.");
        }

        const organisation = response.results?.organisation || response.results;
        
        if (organisation) {
          setEntity(organisation);
          const currentEntities = storeEntities || [];
          const exists = currentEntities.some((e: Entity) => e.id === organisation.id);
          if (!exists) {
            setStoreEntities([...currentEntities, organisation]);
          }
        }

        toast.success("Success", {
          description: response?.message || "Organisation created successfully!",
        });

        modalRef?.close({ 
          success: true, 
          data: organisation,
          action: "organisation_created" 
        });
      }
      
    } catch (error: any) {
      console.error(`Error ${isEditing ? 'updating' : 'creating'} organisation:`, error);
      toast.error("Error", {
        description: error.message || `Failed to ${isEditing ? 'update' : 'create'} organisation.`,
      });
      throw error;
    }
  };

  const onSubmit = async (e: React.FormEvent) => {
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
      await saveOrganisation(form);
    } catch (error) {
      console.error("Form submission error:", error);
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <div className="w-full max-w-[900px] mx-auto">
        <div className="relative overflow-hidden bg-card border border-border px-6 py-20">
          <div className="flex flex-col items-center justify-center gap-4">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            <p className="text-text-light/60">Loading organisation data...</p>
          </div>
        </div>
      </div>
    );
  }

  const isFormValid = Object.keys(validate(form)).length === 0;

  return (
    <div className="w-full max-w-[900px] mx-auto">
      <div
        className={[
          "relative overflow-hidden",
          "bg-card border border-border rounded-xl",
          "flex flex-col max-h-[90vh]",
        ].join(" ")}
      >
        {/* Top gradient bar */}
        <div
          className="absolute inset-x-0 top-0 h-[3px]"
          style={{
            background: "linear-gradient(90deg, var(--primary-color) 0%, #818CF8 100%)",
          }}
          aria-hidden="true"
        />

        {/* Header */}
        <div className="flex flex-col items-center gap-2.5 px-6 pt-8 pb-6 flex-shrink-0">
          <img src="/logo.png" width={250} height={90} alt="MIVA Prestige Ent" />
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-card backdrop-blur-sm border border-border">
            <div className="w-2 h-2 bg-primary rounded-full animate-pulse"></div>
            <span className="text-sm font-medium text-text-light">
              {isEditing ? "Edit Organisation" : "Business Profile Setup"}
            </span>
          </div>
        </div>

        {/* Scrollable Form Content */}
        <div className="flex-1 overflow-y-auto px-6">
          <form  noValidate id="organisation-form">
            {/* Two Column Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pb-6">
              {/* Left Column */}
              <div className="space-y-5">
                <Input
                  label="Organisation Name"
                  placeholder="Enter your organisation name"
                  required
                  name="name"
                  id="name"
                  value={form.name}
                  onChange={handleChange("name")}
                  error={errors.name}
                  prefixIcon={<Building size={16} />}
                />

                <Input
                  label="Email Address"
                  type="email"
                  placeholder="organisation@example.com"
                  required
                  name="email"
                  id="email"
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
                  id="phone"
                  value={form.phone}
                  onChange={handleChange("phone")}
                  error={errors.phone}
                  prefixIcon={<Phone size={16} />}
                />

                <Input
                  label="Website"
                  type="url"
                  placeholder="www.your-organisation.com"
                  name="website"
                  id="website"
                  value={form.website}
                  onChange={handleChange("website")}
                  error={errors.website}
                  prefixIcon={<Globe size={16} />}
                />

                <Input
                  label="Registration Number"
                  placeholder="RC-2024-001"
                  required
                  name="registration_number"
                  id="registration_number"
                  value={form.registration_number}
                  onChange={handleChange("registration_number")}
                  error={errors.registration_number}
                  prefixIcon={<Hash size={16} />}
                />
              </div>

              {/* Right Column */}
              <div className="space-y-5">
                <Input
                  label="Branch Name"
                  placeholder="Head Quarters"
                  required
                  name="branch_name"
                  id="branch_name"
                  value={form.branch_name}
                  onChange={handleChange("branch_name")}
                  error={errors.branch_name}
                  prefixIcon={<CreditCard size={16} />}
                />

                <Input
                  label="Tax ID"
                  placeholder="TIN-123456789"
                  required
                  name="tax_id"
                  id="tax_id"
                  value={form.tax_id}
                  onChange={handleChange("tax_id")}
                  error={errors.tax_id}
                  prefixIcon={<FileText size={16} />}
                />

                <Input
                  label="Address"
                  placeholder="123 Industrial Area"
                  required
                  name="address"
                  id="address"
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
                    id="city"
                    value={form.city}
                    onChange={handleChange("city")}
                    error={errors.city}
                  />

                  <Input
                    label="State/Region"
                    placeholder="Greater Accra"
                    required
                    name="state"
                    id="state"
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
                    id="country"
                    value={form.country}
                    onChange={handleChange("country")}
                    error={errors.country}
                  />

                  <Input
                    label="ZIP/Postal Code"
                    placeholder="GA-123-4567"
                    required
                    name="zip_code"
                    id="zip_code"
                    value={form.zip_code}
                    onChange={handleChange("zip_code")}
                    error={errors.zip_code}
                  />
                </div>
              </div>
            </div>
          </form>
        </div>

        {/* Footer with Buttons - Pinned to bottom */}
        <div className="border-t border-border px-6 py-4 flex-shrink-0 bg-card">
          <div className="flex items-center justify-between">
            <p className="text-[11px] text-text-light/50">
              MIVA Prestige Ent - Hydraulic Management System
            </p>
            <div className="flex items-center gap-3">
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
                onClick={onSubmit}
                disabled={!isFormValid || loading}
                loading={loading}
              >
                {loading 
                  ? (isEditing ? "Updating..." : "Creating...") 
                  : (isEditing ? "Update Organisation" : "Create Organisation")}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateOrganisationModal;