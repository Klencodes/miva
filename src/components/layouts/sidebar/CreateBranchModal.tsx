// components/sidebar/CreateBranchModal.tsx
import React, { useState, useCallback } from "react";
import { toast } from "sonner";
import { 
  Mail, 
  Phone, 
  Globe, 
  MapPin, 
  CreditCard,
  X,
} from "lucide-react";
import { useStore } from "../../../core/contexts/StoreProvider";
import entity from "../../../core/services/entity";
import { Input, Button } from "../../common";


interface BranchForm {
  email: string;
  phone: string;
  website: string;
  address: string;
  city: string;
  state: string;
  branch: string;
  parent_id?: string;
}

interface CreateBranchModalProps {
  data: { parent_id?: string };
  onClose: () => void;
  onSuccess: (data: any) => void;
}

const initialFormState: BranchForm = {
  email: "",
  phone: "",
  website: "",
  address: "",
  city: "",
  state: "",
  branch: "",
  parent_id: "",
};

const URL_PATTERN = /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([/\w .-]*)*\/?$/i;
const PHONE_PATTERN = /^[0-9+\-\s()]+$/;

const CreateBranchModal: React.FC<CreateBranchModalProps> = ({ 
  data, 
  onClose, 
  onSuccess 
}) => {
  const [form, setForm] = useState<BranchForm>({
    ...initialFormState,
    parent_id: data?.parent_id || "",
  });
  const [errors, setErrors] = useState<Partial<BranchForm>>({});
  const [loading, setLoading] = useState(false);
  const { storeEntities } = useStore();

  // Get available organizations for parent selection
  const organizations = storeEntities.filter(e => !e.parent_id || e.parent_id === e.uuid);

  const validate = useCallback(
    (data: BranchForm): Partial<BranchForm> => {
      const newErrors: Partial<BranchForm> = {};
      
      if (!data.email) {
        newErrors.email = "Email is required.";
      } else if (!/^\S+@\S+$/i.test(data.email)) {
        newErrors.email = "Invalid email format.";
      }
      if (!data.phone) {
        newErrors.phone = "Phone number is required.";
      } else if (!PHONE_PATTERN.test(data.phone)) {
        newErrors.phone = "Invalid phone number format.";
      }
      if (data.website && !URL_PATTERN.test(data.website)) {
        newErrors.website = "Invalid URL format.";
      }
      if (!data.address) newErrors.address = "Address is required.";
      if (!data.city) newErrors.city = "City is required.";
      if (!data.state) newErrors.state = "State/Region is required.";
      if (!data.branch) newErrors.branch = "Branch name is required.";
      if (!data.parent_id) newErrors.parent_id = "Please select an organisation.";
      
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
      // Create branch with parent_id
      const branchData = {
        ...form,
        // Use the organization's data as base
        name: organizations.find(o => o.uuid === form.parent_id)?.name || form.branch,
        parent_id: form.parent_id,
      };

      const response = await entity.create(branchData);
      
      if (!response.success) {
        throw new Error(response.message || "Failed to create branch.");
      }

      toast.success("Success", {
        description: response.message || "Branch created successfully!",
      });

      onSuccess(response.results);
      onClose();
    } catch (error: any) {
      toast.error("Error", {
        description: error.message || "Failed to create branch.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-[600px]">
      <div className="relative bg-card border border-border rounded-xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div>
            <h2 className="text-lg font-semibold text-text-light">Add Branch</h2>
            <p className="text-sm text-text-light/60">Create a new branch for your organisation</p>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-white/[0.05] rounded-lg transition-colors"
          >
            <X size={20} className="text-text-light" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          <div className="space-y-5">
            {/* Parent Organisation Selector */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-text-light">
                Organisation <span className="text-rose-400">*</span>
              </label>
              <select
                value={form.parent_id}
                onChange={(e) => handleChange("parent_id")(e.target.value)}
                className={[
                  "w-full px-3 py-2.5 rounded-lg bg-card border",
                  "text-text-light text-sm",
                  "focus:outline-none focus:ring-2 focus:ring-primary/60",
                  "transition-colors duration-200",
                  errors.parent_id ? "border-rose-400" : "border-border",
                ].join(" ")}
              >
                <option value="">Select an organisation</option>
                {organizations.map((org) => (
                  <option key={org.uuid} value={org.uuid}>
                    {org.name}
                  </option>
                ))}
              </select>
              {errors.parent_id && (
                <p className="text-xs text-rose-400 mt-1">{errors.parent_id}</p>
              )}
            </div>

            <Input
              label="Branch Name"
              placeholder="Main Shop, Accra Branch, etc."
              required
              name="branch"
              value={form.branch}
              onChange={handleChange("branch")}
              error={errors.branch}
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
          </div>

          <div className="mt-6 pt-6 border-t border-border flex items-center justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
              loading={loading}
            >
              Create Branch
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateBranchModal;