import { useEffect, useState } from "react";
import { Building, Mail, MapPin, Phone, User, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "../../components/common";
import Input from "../../components/common/Input";
import CustomerService from "../../core/services/customer";
import type { Customer } from "../../core/types";

interface QuickCustomerModalProps {
  open: boolean;
  initialName?: string;
  onClose: () => void;
  onCreated: (customer: Customer) => void;
}

export default function QuickCustomerModal({
  open,
  initialName = "",
  onClose,
  onCreated,
}: QuickCustomerModalProps) {
  const [name, setName] = useState(initialName);
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [taxId, setTaxId] = useState("");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName(initialName);
      setEmail("");
      setPhone("");
      setAddress("");
      setTaxId("");
      setNotes("");
      setErrors({});
    }
  }, [open, initialName]);

  useEffect(() => {
    if (!open) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !saving) onClose();
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [open, saving, onClose]);

  if (!open) return null;

  const validate = () => {
    const nextErrors: Record<string, string> = {};
    if (!name.trim()) nextErrors.name = "Customer name is required";
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      nextErrors.email = "Enter a valid email address";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      const response = await CustomerService.create({
        name: name.trim(),
        email: email.trim() || undefined,
        phone: phone.trim() || undefined,
        address: address.trim() || undefined,
        tax_id: taxId.trim() || undefined,
        notes: notes.trim() || undefined,
        is_active: true,
      });

      const customer = (response.results?.customer || response.results) as Customer;
      if (!customer?.id) throw new Error("Customer was created but no ID was returned");

      toast.success("Customer created", {
        description: `${customer.name} was added and selected for this invoice.`,
      });
      onCreated(customer);
    } catch (error: any) {
      toast.error("Could not create customer", {
        description: error?.message || "Please check the details and try again.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-customer-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-border bg-card shadow-2xl">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <div>
            <h2 id="quick-customer-title" className="text-lg font-semibold text-text">
              Add New Customer
            </h2>
            <p className="mt-0.5 text-sm text-text-light">
              Create the customer without leaving this invoice.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg p-2 text-text-light hover:bg-background"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="grid gap-4 overflow-y-auto p-6 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Input
                label="Customer Name *"
                value={name}
                onChange={setName}
                placeholder="Customer or company name"
                error={errors.name}
                prefixIcon={<User className="h-4 w-4" />}
                required
                disabled={saving}
              />
            </div>
            <Input
              label="Email"
              type="email"
              value={email}
              onChange={setEmail}
              placeholder="customer@example.com"
              error={errors.email}
              prefixIcon={<Mail className="h-4 w-4" />}
              disabled={saving}
            />
            <Input
              label="Phone"
              value={phone}
              onChange={setPhone}
              placeholder="Phone number"
              prefixIcon={<Phone className="h-4 w-4" />}
              disabled={saving}
            />
            <div className="sm:col-span-2">
              <Input
                label="Address"
                value={address}
                onChange={setAddress}
                placeholder="Street address, city"
                prefixIcon={<MapPin className="h-4 w-4" />}
                disabled={saving}
              />
            </div>
            <div className="sm:col-span-2">
              <Input
                label="Tax ID"
                value={taxId}
                onChange={setTaxId}
                placeholder="Optional tax identification number"
                prefixIcon={<Building className="h-4 w-4" />}
                disabled={saving}
              />
            </div>
            <div className="sm:col-span-2">
              <Input
                type="textarea"
                label="Notes"
                value={notes}
                onChange={setNotes}
                rows={3}
                placeholder="Optional customer notes"
                disabled={saving}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-border bg-background px-6 py-4">
            <Button type="button" variant="ghost" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving || !name.trim()}>
              {saving ? "Creating..." : "Create & Select"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
