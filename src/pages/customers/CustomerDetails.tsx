// features/customers/CustomerDetails.tsx
import React, { useState, useEffect } from "react";
import {
  ArrowLeft,
  Edit,
  Mail,
  Phone,
  MapPin,
  CreditCard,
  Building,
  FileText,
  Calendar,
  User,
  RefreshCw,
  ExternalLink,
} from "lucide-react";
import { Button } from "../../components/common";
import { useModal } from "../../core/hooks/useModal";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { DateFormatEnums, formatDate } from "../../core/utils/date-format";
import CustomerService from "../../core/services/customer";
import { toast } from "sonner";
import { Customer } from "../../core/types";
import { useStore } from "../../core/contexts/StoreProvider";
import CustomerLedger from "./CustomerLedger";
import AddEditCustomer from "./AddEditCustomer";
import { usePageTitle } from "../../core/hooks/usePageTitle";

const CustomerDetail = () => {
  const { openModal } = useModal();
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams<{ id: string }>();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const { entity, user } = useStore();
  usePageTitle(customer ? `${customer.name} · Customer` : "Customer Details");

  useEffect(() => {
    let active = true;
    const loadCustomer = async () => {
      setLoading(true);
      const stateCustomer = location.state?.customer as Customer | undefined;
      if (active) setCustomer(stateCustomer && stateCustomer.id === id ? stateCustomer : null);
      try {
        if (!id) throw new Error("Customer not found");
        const response = await CustomerService.getById(id);
        if (active && response.success && response.results) {
          setCustomer(response.results.customer || response.results);
        } else if (active && !stateCustomer) {
          setCustomer(null);
        }
      } catch (error: any) {
        if (active && !stateCustomer) setCustomer(null);
        toast.error("Error", {
          description: error.message || "Failed to load customer details",
        });
      } finally {
        if (active) setLoading(false);
      }
    };
    loadCustomer();
    return () => { active = false; };
  }, [id, location.state]);

  // Fetch fresh customer data
  const fetchCustomerData = async () => {
    if (!customer?.id) return;

    try {
      setRefreshing(true);
      const response = await CustomerService.getById(customer.id);

      if (response.success && response.results) {
        setCustomer(response.results.customer || response.results);
        toast.success("Success", { description: "Customer data refreshed" });
      }
    } catch (error: any) {
      console.error("Error refreshing customer data:", error);
      toast.error("Error", {
        description: error.message || "Failed to refresh customer data",
      });
    } finally {
      setRefreshing(false);
    }
  };

  const handleEdit = async () => {
    if (!customer) return;
    const result = await openModal(AddEditCustomer, {
      data: { customer },
      size: "xl",
      side: "right",
    });
    if (result?.success && result.customer) setCustomer(result.customer);
  };

  if (loading && !customer) {
    return <div className="p-8 text-center text-text-light">Loading customer details…</div>;
  }

  if (!customer) {
    return (
      <div className="p-8 text-center">
        <p className="text-text-light">Customer not found.</p>
        <Button variant="ghost" onClick={() => navigate("/customers")} className="mt-3">
          Back to Customers
        </Button>
      </div>
    );
  }

  const handleViewInvoices = () => {
    navigate(`/invoices?customer=${customer.id}`);
  };

  const handleCreateInvoice = () => {
    navigate(`/invoices/create`, {
      state: {
        customer: {
          name: customer.name,
          email: customer.email,
          phone: customer.phone,
          address: customer.address,
        },
      },
    });
  };

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Header */}
      <div className="bg-card border border-border rounded-xl px-5 py-4 flex flex-wrap justify-between items-center gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate("/customers")}
            className="p-2 hover:bg-background rounded-lg transition-colors"
            aria-label="Back to customers"
          >
            <ArrowLeft className="w-5 h-5 text-text-light" />
          </button>
          <div className="w-12 h-12 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-semibold text-xl">
            {customer.name?.charAt(0).toUpperCase()}
          </div>
          <div>
            <h3 className="text-xl font-bold text-text">{customer.name}</h3>
            <p className="text-sm text-text-light">Customer Details</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchCustomerData}
            disabled={refreshing}
            className="p-2 hover:bg-background rounded-lg transition-colors disabled:opacity-50"
            title="Refresh customer data"
          >
            <RefreshCw
              className={`w-4 h-4 text-text-light ${refreshing ? "animate-spin" : ""}`}
            />
          </button>
          {user?.permissions?.can_manage_customers && (
            <Button
              onClick={handleEdit}
              className="flex items-center gap-2"
              size="sm"
            >
              <Edit className="w-4 h-4" />
              Edit
            </Button>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="space-y-6">
        {/* Status Badge & Info */}
        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`px-3 py-1 rounded-full text-sm font-medium ${
              customer.is_active !== false
                ? "bg-emerald-100 text-emerald-700"
                : "bg-red-100 text-red-700"
            }`}
          >
            {customer.is_active !== false ? "Active" : "Inactive"}
          </span>
          <span className="text-sm text-text-light flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            Joined:{" "}
            {formatDate(customer.created_at, DateFormatEnums.DATE_TIME_SHORT)}
          </span>
          {customer.total_invoices !== undefined && (
            <span className="text-sm text-text-light flex items-center gap-1">
              <FileText className="w-3 h-3" />
              Invoices: {customer.total_invoices || 0}
            </span>
          )}
          {customer.total_spent !== undefined && customer.total_spent > 0 && (
            <span className="text-sm text-text-light flex items-center gap-1">
              <CreditCard className="w-3 h-3" />
              Total Spent: {entity?.currency || "GHC"}{" "}
              {customer.total_spent?.toFixed(2) || "0.00"}
            </span>
          )}
        </div>

        {/* Customer Info Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-background p-4 rounded-lg border border-border">
            <div className="flex items-center gap-2 text-text-light mb-2">
              <User className="w-4 h-4" />
              <span className="text-sm font-medium">Name</span>
            </div>
            <p className="text-text font-medium">{customer.name}</p>
          </div>

          <div className="bg-background p-4 rounded-lg border border-border">
            <div className="flex items-center gap-2 text-text-light mb-2">
              <Mail className="w-4 h-4" />
              <span className="text-sm font-medium">Email</span>
            </div>
            <p className="text-text font-medium">
              {customer.email || "Not provided"}
            </p>
          </div>

          <div className="bg-background p-4 rounded-lg border border-border">
            <div className="flex items-center gap-2 text-text-light mb-2">
              <Phone className="w-4 h-4" />
              <span className="text-sm font-medium">Phone</span>
            </div>
            <p className="text-text font-medium">
              {customer.phone || "Not provided"}
            </p>
          </div>

          <div className="bg-background p-4 rounded-lg border border-border">
            <div className="flex items-center gap-2 text-text-light mb-2">
              <CreditCard className="w-4 h-4" />
              <span className="text-sm font-medium">Opening balance</span>
            </div>
            <p
              className={`text-xl font-bold ${(customer.balance || 0) > 0 ? "text-amber-600" : "text-emerald-600"}`}
            >
              {entity?.currency || "GHC"} {(customer.balance || 0).toFixed(2)}
            </p>
            {customer.total_balance !== undefined && (
              <p className="text-sm text-text-light mt-1">
                Invoice balance due: {entity?.currency || "GHC"} {" "}
                {customer.total_balance?.toFixed(2) || "0.00"}
              </p>
            )}
            <p className="text-xs text-text-light mt-1">Invoice-by-invoice balances and payments are in the customer ledger below.</p>
          </div>

          {customer.address && (
            <div className="bg-background p-4 rounded-lg border border-border md:col-span-2">
              <div className="flex items-center gap-2 text-text-light mb-2">
                <MapPin className="w-4 h-4" />
                <span className="text-sm font-medium">Address</span>
              </div>
              <p className="text-text font-medium">{customer.address}</p>
            </div>
          )}

          {customer.tax_id && (
            <div className="bg-background p-4 rounded-lg border border-border">
              <div className="flex items-center gap-2 text-text-light mb-2">
                <Building className="w-4 h-4" />
                <span className="text-sm font-medium">Tax ID</span>
              </div>
              <p className="text-text font-medium">{customer.tax_id}</p>
            </div>
          )}
        </div>

        <CustomerLedger customerName={customer.name} />

        {/* Notes */}
        {customer.notes && (
          <div className="bg-background p-4 rounded-lg border border-border">
            <h3 className="font-semibold text-text mb-2">Notes</h3>
            <p className="text-text-light whitespace-pre-wrap">
              {customer.notes}
            </p>
          </div>
        )}

        {/* Quick Actions */}
        <div className="flex flex-wrap gap-3 pt-4 border-t border-border">
          <Button
            onClick={handleCreateInvoice}
            className="flex items-center gap-2"
          >
            <FileText className="w-4 h-4" />
            Create Invoice
          </Button>
          <Button
            onClick={handleViewInvoices}
            variant="ghost"
            className="flex items-center gap-2"
          >
            <ExternalLink className="w-4 h-4" />
            View All Invoices
          </Button>
        </div>
      </div>
    </div>
  );
};

export default CustomerDetail;
