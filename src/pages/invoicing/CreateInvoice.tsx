// CreateInvoice.tsx
import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { useNavigate, useLocation, useParams } from "react-router-dom";
import {
  Plus,
  Trash2,
  Search,
  User,
  FileText,
  CreditCard,
  Phone,
  Mail,
  Check,
  ArrowLeft,
  Hash,
  MapPin,
  X,
  Calendar,
  Clock,
  UserPlus,
} from "lucide-react";
import Input, { SelectOption } from "../../components/common/Input";
import { Button } from "../../components/common";
import { useTheme } from "../../core/contexts/ThemeProvider";
import InvoiceService from "../../core/services/invoice";
import { toast } from "sonner";
import {
  InventoryItem,
  InvItemType,
  InvItemUnitType,
  InvoicePayment,
} from "../../core/types";
import InventoryService from "../../core/services/inventory";
import { eventService } from "../../core/services/events";
import { useStore } from "../../core/contexts/StoreProvider";
import CustomerService from "../../core/services/customer";
import { generateCode } from "../../core/utils/id-generator";
import { useDebounce } from "../../core/hooks/useDebounce";
import { usePageTitle } from "../../core/hooks/usePageTitle";
import QuickCustomerModal from "./QuickCustomerModal";

interface FormInvoiceItem {
  id: string;
  name: string;
  part_number?: string;
  type: string;
  unit: string;
  quantity: number;
  price: number;
  cost: number;
  total: number;
  metadata?: Record<string, any>;
}

interface Customer {
  id?: string;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  tax_id?: string;
}

const CreateInvoice = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams<{ id: string }>();
  const [loading, setLoading] = useState(false);
  const [LoadingInventory, setLoadingInventory] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [invoiceUuid, setInvoiceUuid] = useState<string>("");

  // Customer state
  const [selectedCustomer, setSelectedCustomer] = useState<string>("");
  const [customerSearch, setCustomerSearch] = useState("");
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [isSearchingCustomers, setIsSearchingCustomers] = useState(false);
  const { entity, branch } = useStore();

  // --- Normal modal (no useModal, no page leave) ---
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [pendingCustomerName, setPendingCustomerName] = useState("");

  const openAddCustomerModal = (prefillName = "") => {
    setPendingCustomerName(prefillName.trim());
    setShowCustomerDropdown(false);
    setShowCustomerModal(true);
  };

  const closeCustomerModal = () => {
    setShowCustomerModal(false);
    setPendingCustomerName("");
  };

  // Branch state
  const [selectedBranch, setSelectedBranch] = useState<string>("");

  // Debounced customer search
  const debouncedCustomerSearch = useDebounce(customerSearch, 500);

  // Item search state
  const [itemSearch, setItemSearch] = useState("");
  const [showItemDropdown, setShowItemDropdown] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState<string>("");

  // Invoice details
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [invoiceDate, setInvoiceDate] = useState(
    new Date().toISOString().split("T")[0],
  );
  const [dueDate, setDueDate] = useState("");
  const [notes, setNotes] = useState("");
  const [terms, setTerms] = useState("Net 30");

  // Items
  const [items, setItems] = useState<FormInvoiceItem[]>([]);
  const [itemQuantity, setItemQuantity] = useState(1);
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([]);

  // Payment
  const [paymentMethod, setPaymentMethod] = useState<
    "Cash" | "MoMo" | "Bank" | "Credit"
  >("Cash");
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [paymentReference, setPaymentReference] = useState("");
  const [bankBranch, setbankBranch] = useState("");
  const [showPaymentSection, setShowPaymentSection] = useState(false);
  const [customerWalletBalance, setCustomerWalletBalance] = useState(0);
  const [walletLoading, setWalletLoading] = useState(false);
  const [useWalletBalance, setUseWalletBalance] = useState(false);

  // Discount & Tax
  const [discountType, setDiscountType] = useState<"percentage" | "fixed">(
    "percentage",
  );
  const [discountRate, setDiscountRate] = useState(0);

  // Focus states
  const [isDiscountFocused, setIsDiscountFocused] = useState(false);
  const [isPaymentFocused, setIsPaymentFocused] = useState(false);

  const { isDark } = useTheme();
  usePageTitle("Create Invoice");

  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    setSelectedBranch(branch?.id || "");
  }, [entity, branch]);

  // Get tax rates from entity metadata
  const taxRates = useMemo(() => {
    const metadata = entity?.metadata || {};
    let metadataObj = metadata;
    if (metadata instanceof Map) {
      metadataObj = Object.fromEntries(metadata);
    }
    return {
      vat: metadataObj.vat || 0,
      nhil: metadataObj.nhil || 0,
      getfund: metadataObj.getfund || 0,
      covid_levy: metadataObj.covid_levy || 0,
      vat_enabled: metadataObj.vat_enabled ?? false,
      nhil_enabled: metadataObj.nhil_enabled ?? false,
      getfund_enabled: metadataObj.getfund_enabled ?? false,
      covid_levy_enabled: metadataObj.covid_levy_enabled ?? false,
    };
  }, [entity?.metadata]);

  const branchOptions: SelectOption[] = useMemo(() => {
    if (!entity) return [];
    const branchList = Array.isArray(entity.branches)
      ? entity.branches
      : entity.branches
        ? [entity.branches]
        : [];
    return branchList.map((branch) => ({
      value: branch.id,
      label: branch.name,
    }));
    // eslint-disable-next-line
  }, [entity, branch]);

  // Load inventory items
  const fetchInventoryItem = useCallback(async () => {
    setLoadingInventory(true);
    try {
      const res = await InventoryService.getItems({ page: 1, limit: 20000 });
      if (res.success) {
        const items = res.results?.items || res.results || [];
        setInventoryItems(items);
      } else {
        setInventoryItems([]);
      }
    } catch (error) {
      setInventoryItems([]);
      toast.error("Error", {
        description: "Failed to load inventory items. Please try again.",
      });
    } finally {
      setLoadingInventory(false);
    }
  }, []);

  useEffect(() => {
    fetchInventoryItem();
  }, [fetchInventoryItem]);

  useEffect(() => {
    const handleRefresh = () => {
      fetchInventoryItem();
    };
    eventService.onRefresh(handleRefresh);
    return () => {
      eventService.offRefresh(handleRefresh);
    };
  }, [fetchInventoryItem]);

  // Fetch customers
  const fetchCustomers = useCallback(async () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    try {
      setIsSearchingCustomers(true);
      const params: any = {
        page: 1,
        limit: 10,
      };
      if (debouncedCustomerSearch) {
        params.search = debouncedCustomerSearch;
      }
      const response = await CustomerService.getCustomers({
        ...params,
        signal: abortControllerRef.current.signal,
      });
      if (response.success) {
        const customerData = response.results || [];
        setCustomers(customerData);
      }
    } catch (error: any) {
      if (error.name === "AbortError" || error.code === "ERR_CANCELED") {
        return;
      }
      console.error("Error fetching customers:", error);
    } finally {
      setIsSearchingCustomers(false);
    }
  }, [debouncedCustomerSearch]);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  // Generate invoice number
  useEffect(() => {
    if (!isEditing && !invoiceNumber) {
      setInvoiceNumber(generateCode(entity?.metadata?.invoice_prefix));
    }
  }, [isEditing, invoiceNumber, entity]);

  // Auto-set due date
  useEffect(() => {
    if (!isEditing && invoiceDate) {
      const date = new Date(invoiceDate);
      let daysToAdd = 30;
      switch (terms) {
        case "Due on Receipt": daysToAdd = 0; break;
        case "Net 15": daysToAdd = 15; break;
        case "Net 30": daysToAdd = 30; break;
        case "Net 45": daysToAdd = 45; break;
        case "Net 60": daysToAdd = 60; break;
        default: daysToAdd = 30;
      }
      date.setDate(date.getDate() + daysToAdd);
      setDueDate(date.toISOString().split("T")[0]);
    }
  }, [invoiceDate, terms, isEditing]);

  // Load invoice for editing
  useEffect(() => {
    const stateCustomer = location.state?.customer as Customer | undefined;
    if (!id && stateCustomer?.name) {
      const savedCustomer = customers.find((customer) =>
        (stateCustomer.id && customer.id === stateCustomer.id) || customer.name === stateCustomer.name,
      );
      setSelectedCustomer(savedCustomer?.id || stateCustomer.id || "");
      setCustomerSearch(stateCustomer.name);
    }

    const loadInvoice = async () => {
      const stateInvoice = location.state?.invoice;
      if (stateInvoice) {
        setIsEditing(true);
        setInvoiceUuid(stateInvoice.id || stateInvoice.id);
        setInvoiceNumber(stateInvoice.number);
        setInvoiceDate(stateInvoice.date?.split("T")[0] || new Date().toISOString().split("T")[0]);
        setDueDate(stateInvoice.due_date?.split("T")[0] || "");
        setNotes(stateInvoice.notes || "");
        setTerms(stateInvoice.terms || "Net 30");
        setSelectedBranch(stateInvoice.branch_id || (branch?.id || ""));

        const customer = customers.find((c) => c.name === stateInvoice.customer?.name);
        if (customer?.id) {
          setSelectedCustomer(customer.id);
          setCustomerSearch(customer.name);
        }
        if (Array.isArray(stateInvoice.items)) {
          setItems(stateInvoice.items.map((item: any) => ({
            ...item,
            part_number: item.part_number || "",
            total: item.price * item.quantity,
            metadata: item.metadata || {},
          })));
        }
        setPaymentMethod(stateInvoice.paymentMethod || "Cash");
        setPaymentAmount(stateInvoice.amount_paid || 0);
        setDiscountType(stateInvoice.discount_type || "percentage");
        setDiscountRate(stateInvoice.discount_rate || 0);
        return;
      }

      if (id) {
        try {
          setLoading(true);
          const response = await InvoiceService.getByUuid(id);
          if (response.success && response.results) {
            const invoice = response.results.invoice || response.results;
            setIsEditing(true);
            setInvoiceUuid(invoice.id);
            setInvoiceNumber(invoice.number);
            setInvoiceDate(invoice.date?.split("T")[0] || new Date().toISOString().split("T")[0]);
            setDueDate(invoice.due_date?.split("T")[0] || "");
            setNotes(invoice.notes || "");
            setTerms(invoice.terms || "Net 30");
            setSelectedBranch(invoice.branch_id || (branch?.id || ""));

            const customer = customers.find((c) => c.name === invoice.customer?.name);
            if (customer?.id) {
              setSelectedCustomer(customer.id);
              setCustomerSearch(customer.name);
            }
            if (Array.isArray(invoice.items)) {
              setItems(invoice.items.map((item: any) => ({
                ...item,
                part_number: item.part_number || "",
                total: item.price * item.quantity,
                metadata: item.metadata || {},
              })));
            }
            setPaymentMethod(invoice.paymentMethod || "Cash");
            setPaymentAmount(invoice.amount_paid || 0);
            setDiscountType(invoice.discount_type || "percentage");
            setDiscountRate(invoice.discount_rate || 0);
          }
        } catch (error) {
          console.error("Error loading invoice:", error);
          toast.error("Error", { description: "Failed to load invoice data" });
        } finally {
          setLoading(false);
        }
      }
    };
    loadInvoice();
  }, [id, location.state, customers, branch]);

  useEffect(() => {
    let active = true;
    setUseWalletBalance(false);
    setCustomerWalletBalance(0);
    if (!selectedCustomer || !entity?.id || entity.id === "ALL_ENTITIES") {
      setWalletLoading(false);
      return () => { active = false; };
    }

    setWalletLoading(true);
    CustomerService.getWallet(selectedCustomer, 1)
      .then((response) => {
        if (active && response.success) setCustomerWalletBalance(response.results?.balance || 0);
      })
      .catch((error) => {
        if (active) {
          setCustomerWalletBalance(0);
          console.error("Unable to load customer wallet balance:", error);
        }
      })
      .finally(() => {
        if (active) setWalletLoading(false);
      });

    return () => { active = false; };
  }, [selectedCustomer, entity?.id]);

  // Calculations
  const subtotal = useMemo(() => {
    return items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }, [items]);

  const discountTotal = useMemo(() => {
    const requestedDiscount = discountType === "percentage"
      ? (subtotal * discountRate) / 100
      : discountRate;
    return Math.min(subtotal, Math.max(0, requestedDiscount));
  }, [subtotal, discountType, discountRate]);

  const netSubtotal = subtotal - discountTotal;

  const vat = useMemo(() => {
    if (taxRates.vat_enabled && taxRates.vat > 0) {
      return netSubtotal * (taxRates.vat / 100);
    }
    return 0;
  }, [netSubtotal, taxRates.vat_enabled, taxRates.vat]);

  const nhil = useMemo(() => {
    if (taxRates.nhil_enabled && taxRates.nhil > 0) {
      return netSubtotal * (taxRates.nhil / 100);
    }
    return 0;
  }, [netSubtotal, taxRates.nhil_enabled, taxRates.nhil]);

  const getfund = useMemo(() => {
    if (taxRates.getfund_enabled && taxRates.getfund > 0) {
      return netSubtotal * (taxRates.getfund / 100);
    }
    return 0;
  }, [netSubtotal, taxRates.getfund_enabled, taxRates.getfund]);

  const covidLevy = useMemo(() => {
    if (taxRates.covid_levy_enabled && taxRates.covid_levy > 0) {
      return netSubtotal * (taxRates.covid_levy / 100);
    }
    return 0;
  }, [netSubtotal, taxRates.covid_levy_enabled, taxRates.covid_levy]);

  const total = netSubtotal + vat + nhil + getfund + covidLevy;
  const walletAppliedAmount = !isEditing && useWalletBalance
    ? Math.min(customerWalletBalance, total)
    : 0;
  const remainingBalance = total - walletAppliedAmount - paymentAmount;
  const balanceLabel = remainingBalance < 0 ? "Change" : "Owing";

  // Options
  const paymentMethodOptions: SelectOption[] = [
    { value: "Cash", label: "Cash" },
    { value: "MoMo", label: "Mobile Money" },
    { value: "Bank", label: "Bank Transfer" },
    { value: "Credit", label: "Credit" },
  ];

  const discountTypeOptions: SelectOption[] = [
    { value: "percentage", label: "Percentage (%)" },
    { value: "fixed", label: `Fixed Amount (${entity?.currency})` },
  ];

  const termsOptions: SelectOption[] = [
    { value: "Due on Receipt", label: "Due on Receipt" },
    { value: "Net 15", label: "Net 15" },
    { value: "Net 30", label: "Net 30" },
    { value: "Net 45", label: "Net 45" },
    { value: "Net 60", label: "Net 60" },
  ];

  const filteredCustomers = useMemo(() => {
    if (!customerSearch) return customers;
    const search = customerSearch.toLowerCase();
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(search) ||
        c.email?.toLowerCase().includes(search) ||
        c.phone?.toLowerCase().includes(search),
    );
  }, [customers, customerSearch]);

  const selectedCustomerData = useMemo(() => {
    return customers.find((c) => c.id === selectedCustomer);
  }, [customers, selectedCustomer]);

  // Show "Add ..." when typed text has no exact match
  const trimmedSearch = customerSearch.trim();
  const hasExactCustomerMatch = useMemo(
    () =>
      filteredCustomers.some(
        (c) => c.name.toLowerCase() === trimmedSearch.toLowerCase(),
      ),
    [filteredCustomers, trimmedSearch],
  );
  const showAddCustomerOption =
    trimmedSearch.length > 0 && !hasExactCustomerMatch && !isSearchingCustomers;

  const filteredItems = useMemo(() => {
    if (!itemSearch) return inventoryItems;
    const search = itemSearch.toLowerCase();
    return inventoryItems.filter(
      (item) =>
        item.name.toLowerCase().includes(search) ||
        (item.part_number && item.part_number.toLowerCase().includes(search)) ||
        item.type.toLowerCase().includes(search),
    );
  }, [inventoryItems, itemSearch]);

  const selectedItemData = useMemo(() => {
    return inventoryItems.find((i) => i.id === selectedItemId);
  }, [inventoryItems, selectedItemId]);

  // Add item
  const addItem = () => {
    if (!selectedItemId) return;
    const inventoryItem = inventoryItems.find((i) => i.id === selectedItemId);
    if (!inventoryItem) return;
    if (inventoryItem?.quantity < itemQuantity) {
      toast.error("Insufficient stock", {
        description: `Not enough ${inventoryItem?.name} stock (${inventoryItem?.quantity} available, ${itemQuantity} requested)`,
      });
      return;
    }

    const existingItem = items.find((i) => i.id === selectedItemId);
    if (existingItem) {
      setItems((prev) =>
        prev.map((i) =>
          i.id === selectedItemId
            ? {
                ...i,
                quantity: i.quantity + itemQuantity,
                total: (i.quantity + itemQuantity) * i.price,
              }
            : i,
        ),
      );
    } else {
      setItems((prev) => [
        ...prev,
        {
          id: inventoryItem.id,
          name: inventoryItem.name,
          part_number: inventoryItem.part_number || "",
          type: inventoryItem.type || "other",
          unit: inventoryItem.unit || "pieces",
          quantity: itemQuantity,
          price: inventoryItem.price,
          cost: inventoryItem.cost || 0,
          total: itemQuantity * inventoryItem.price,
          metadata: inventoryItem.metadata || {},
        },
      ]);
    }
    setSelectedItemId("");
    setItemSearch("");
    setShowItemDropdown(false);
    setItemQuantity(1);
  };

  const removeItem = (itemId: string) => {
    setItems((prev) => prev.filter((i) => i.id !== itemId));
  };

  const updateItemQuantity = (itemId: string, newQuantity: number) => {
    if (newQuantity < 1) return;
    setItems((prev) =>
      prev.map((i) =>
        i.id === itemId
          ? { ...i, quantity: newQuantity, total: newQuantity * i.price }
          : i,
      ),
    );
  };

  // Submit invoice
  const handleSubmit = async (status: "proforma" | "invoiced" = "invoiced") => {
    if (items.length === 0) {
      toast.error("Validation Error", {
        description: "Please add at least one item",
      });
      return;
    }

    if (!selectedBranch) {
      toast.error("Validation Error", {
        description: "Please select a branch",
      });
      return;
    }

    setLoading(true);
    try {
      const customer = customers.find((c) => c.id === selectedCustomer);
      const payments: InvoicePayment[] = [];
      if (paymentAmount > 0) {
        payments.push({
          amount: paymentAmount,
          method: paymentMethod,
          reference: paymentReference || undefined,
          bank_branch: bankBranch || undefined,
        });
      }

      const invoiceData = {
        branch_id: selectedBranch,
        number: isEditing ? invoiceNumber : generateCode(entity?.metadata?.invoice_prefix),
        date: invoiceDate,
        due_date: dueDate || undefined,
        customer_id: customer?.id || undefined,
        customer: {
          name: customer?.name || "Walk-In-Client",
          email: customer?.email || "",
          phone: customer?.phone || "",
          address: customer?.address || "",
          tax_id: customer?.tax_id || "",
        },
        items: items.map((item) => ({
          id: item.id,
          name: item.name,
          part_number: item.part_number || "",
          type: item.type as InvItemType,
          unit: item.unit as InvItemUnitType,
          quantity: item.quantity,
          price: item.price,
          cost: item.cost || 0,
          metadata: item.metadata || {},
        })),
        discount_type: discountType,
        discount_rate: discountRate,
        vat_enabled: taxRates.vat_enabled,
        vat_rate: taxRates.vat_enabled ? taxRates.vat : 0,
        nhil_enabled: taxRates.nhil_enabled,
        nhil_rate: taxRates.nhil_enabled ? taxRates.nhil : 0,
        getfund_enabled: taxRates.getfund_enabled,
        getfund_rate: taxRates.getfund_enabled ? taxRates.getfund : 0,
        covid_levy_enabled: taxRates.covid_levy_enabled,
        covid_levy_rate: taxRates.covid_levy_enabled ? taxRates.covid_levy : 0,
        notes: notes || undefined,
        terms: terms || "Due on Receipt",
        currency: entity?.currency,
        status: status,
        payments: payments,
        amount_paid: paymentAmount + walletAppliedAmount,
        wallet_amount: walletAppliedAmount,
      };

      let response;
      if (isEditing && invoiceUuid) {
        response = await InvoiceService.update(invoiceUuid, invoiceData);
      } else {
        response = await InvoiceService.create(invoiceData);
      }

      if (response.success) {
        const invoice = response.results;
        toast.success("Success", {
          description:
            status === "proforma"
              ? `Proforma invoice ${invoice.number} saved!`
              : `Invoice ${invoice?.number} ${isEditing ? "updated" : "created"} successfully!`,
        });
        navigate(`/invoices/${invoice.id}`, {
          state: { invoice, success: true },
        });
      }
    } catch (error: any) {
      console.error("Error saving invoice:", error);
      toast.error("Error", {
        description: error.message || "Failed to save invoice. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCustomerSave = (customerData: Customer) => {
    if (!customerData?.id) {
      closeCustomerModal();
      return;
    }
    // Upsert in list, then auto-select — stays on invoice page
    setCustomers((prev) => {
      const exists = prev.some((c) => c.id === customerData.id);
      return exists
        ? prev.map((c) => (c.id === customerData.id ? customerData : c))
        : [...prev, customerData];
    });
    setSelectedCustomer(customerData.id);
    setCustomerSearch(customerData.name);
    setShowCustomerDropdown(false);
    closeCustomerModal();
  };

  return (
    <div className="h-full p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="bg-card shadow-sm p-6 mb-6 border border-border flex justify-between items-center flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate("/invoices")}
              className="p-2 hover:bg-slate-100 transition-colors rounded-lg"
            >
              <ArrowLeft className="w-5 h-5 text-slate-600" />
            </button>
            <div>
              <h1 className="text-2xl font-bold text-text">
                {isEditing ? "Edit Invoice" : "Create New Invoice"}
              </h1>
              <p className="text-text-light text-sm">
                {isEditing
                  ? `Editing ${invoiceNumber}`
                  : "Generate a professional invoice"}
              </p>
            </div>
          </div>
          <div className="text-right">
            <div className="text-sm text-text-light">Total</div>
            <div className="text-2xl font-bold text-emerald-600">
              {entity?.currency} {total.toFixed(2)}
            </div>
          </div>
        </div>

        {!isEditing && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
            {[
              "Customer & details",
              "Add items",
              "Review total",
              "Payment (optional)",
            ].map((step, index) => (
              <div key={step} className="flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-10 text-xs font-bold text-primary">
                  {index + 1}
                </span>
                <span className="text-xs font-medium text-text">{step}</span>
              </div>
            ))}
          </div>
        )}

        {/* Main Form */}
        <div className="bg-card shadow-sm border border-border overflow-hidden">
          <div className="p-6 space-y-6">
            {/* Customer, Branch & Invoice Details */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Customer Selection */}
              <div className="bg-background p-4 border border-border">
                <h4 className="font-semibold text-text mb-3 flex items-center gap-2">
                  <User className="w-4 h-4" />
                  Customer Information
                </h4>
                <p className="text-xs text-text-light mb-3">Choose who this invoice is for. Leave the customer blank for a walk-in sale.</p>
                <div className="space-y-3">
                  <div className="relative">
                    <Input
                      type="search"
                      label="Search customer"
                      placeholder="Search customer by name, email, or phone..."
                      value={customerSearch}
                      onChange={(value: string) => {
                        setCustomerSearch(value);
                        setShowCustomerDropdown(true);
                        // Typing a new name clears the previous selection
                        if (selectedCustomer) setSelectedCustomer("");
                      }}
                      onFocus={() => setShowCustomerDropdown(true)}
                      prefixIcon={<Search size={15} />}
                    />
                    {showCustomerDropdown && (
                      <div className="absolute z-10 w-full bg-background border border-border shadow-lg mt-1 max-h-64 overflow-y-auto rounded-lg">
                        {isSearchingCustomers ? (
                          <div className="p-3 text-sm text-text-light flex items-center justify-center">
                            <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin mr-2" />
                            Searching...
                          </div>
                        ) : (
                          <>
                            {filteredCustomers.length > 0 ? (
                              filteredCustomers.map((c) => (
                                <div
                                  key={c.id}
                                  className={`${isDark ? "hover:bg-slate-800" : "hover:bg-slate-50"} p-3 cursor-pointer border-b border-border transition-colors`}
                                  onClick={() => {
                                    if (c.id) {
                                      setSelectedCustomer(c.id);
                                      setCustomerSearch(c.name);
                                      setShowCustomerDropdown(false);
                                    }
                                  }}
                                >
                                  <div className="font-medium text-text">{c.name}</div>
                                  {c.email && (
                                    <div className="text-xs text-text-light flex items-center gap-1">
                                      <Mail className="w-3 h-3" />
                                      {c.email}
                                    </div>
                                  )}
                                  {c.phone && (
                                    <div className="text-xs text-text-light flex items-center gap-1">
                                      <Phone className="w-3 h-3" />
                                      {c.phone}
                                    </div>
                                  )}
                                </div>
                              ))
                            ) : (
                              <div className="p-3 text-sm text-text-light">
                                {customerSearch ? "No customers found" : "Type to search customers"}
                              </div>
                            )}

                            {/* Add on the fly — shows when no exact match */}
                            {showAddCustomerOption && (
                              <button
                                type="button"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => openAddCustomerModal(trimmedSearch)}
                                className="w-full p-3 flex items-center gap-2 text-left text-sm font-medium text-primary bg-primary-5 hover:bg-primary-10 border-t border-border transition-colors"
                              >
                                <UserPlus className="w-4 h-4 shrink-0" />
                                <span className="truncate">
                                  Add &quot;{trimmedSearch}&quot; as new customer
                                </span>
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    )}
                  </div>

                  {selectedCustomerData && (
                    <div className="bg-primary-5 p-3 border border-primary-20 rounded-lg flex items-start gap-3">
                      <div className="bg-emerald-100 p-2 rounded-full">
                        <Check className="w-5 h-5 text-emerald-600" />
                      </div>
                      <div className="flex-1">
                        <div className="font-medium text-text">{selectedCustomerData.name}</div>
                        {selectedCustomerData.email && (
                          <div className="text-sm text-text-light flex items-center gap-1">
                            <Mail className="w-3 h-3" />
                            {selectedCustomerData.email}
                          </div>
                        )}
                        {selectedCustomerData.phone && (
                          <div className="text-sm text-text-light flex items-center gap-1">
                            <Phone className="w-3 h-3" />
                            {selectedCustomerData.phone}
                          </div>
                        )}
                      </div>
                      <button
                        onClick={() => {
                          setSelectedCustomer("");
                          setCustomerSearch("");
                        }}
                        className="text-text-light hover:text-danger transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  <div className="flex gap-2">
                    <Button
                      onClick={() => openAddCustomerModal(customerSearch)}
                      variant="outline"
                      className="flex-1"
                      disabled={loading}
                    >
                      <UserPlus className="w-4 h-4 mr-2" />
                      Add Customer
                    </Button>
                  </div>
                </div>
              </div>

              {/* Branch Selection */}
              <div className="bg-background p-4 border border-border">
                <h4 className="font-semibold text-text mb-2 flex items-center gap-2">
                  <MapPin className="w-4 h-4" />
                  Invoice Location
                </h4>
                <p className="text-xs text-text-light mb-3">Select the branch that is issuing this invoice.</p>
                {entity && entity?.branches.length > 0 ? (
                  <Input
                    type="select"
                    label="Select Branch"
                    labelType="default"
                    value={selectedBranch}
                    onChange={(value: string) => setSelectedBranch(value)}
                    selectOptions={branchOptions}
                    prefixIcon={<MapPin size={14} />}
                    required
                  />
                ) : (
                  <p className="text-sm text-text-light">No branches available</p>
                )}
              </div>

              {/* Invoice Details */}
              <div className="bg-background p-4 border border-border">
                <h4 className="font-semibold text-text mb-3 flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  Invoice Details
                </h4>
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2">
                    <Input
                      type="text"
                      label="Invoice Number"
                      labelType="default"
                      value={invoiceNumber}
                      disabled
                      prefixIcon={<Hash size={14} />}
                    />
                  </div>
                  <div className="col-span-2">
                    <Input
                      type="date"
                      label="Invoice Date"
                      labelType="default"
                      value={invoiceDate}
                      onChange={(value: string) => setInvoiceDate(value)}
                      prefixIcon={<Calendar size={14} />}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Items Section */}
            <div className="bg-background p-4 border border-border">
              <h4 className="font-semibold text-text mb-3 flex items-center gap-2">
                <FileText className="w-4 h-4" />
                2. Add items to the invoice
              </h4>
              <p className="text-xs text-text-light mb-3">Search your inventory, choose a quantity, then select Add. You can adjust quantities or remove items in the list.</p>
              <div className="flex flex-wrap gap-3">
                <div className="flex-1 min-w-[200px] relative">
                  <Input
                    type="search"
                    placeholder="Search items by name, part number, or type..."
                    value={itemSearch}
                    onChange={(value: string) => {
                      setItemSearch(value);
                      setShowItemDropdown(true);
                      if (selectedItemId && value !== selectedItemData?.name) {
                        setSelectedItemId("");
                      }
                    }}
                    onFocus={() => setShowItemDropdown(true)}
                    prefixIcon={<Search size={15} />}
                  />
                  {showItemDropdown && itemSearch && (
                    <div className="absolute z-10 w-full bg-background border border-border shadow-lg mt-1 max-h-48 overflow-y-auto rounded-lg">
                      {LoadingInventory ? (
                        <div className="p-3 text-sm text-text-light flex items-center justify-center">
                          <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin mr-2" />
                          Loading items...
                        </div>
                      ) : filteredItems.length > 0 ? (
                        filteredItems.map((item) => (
                          <div
                            key={item.id}
                            className={`${isDark ? "hover:bg-slate-800" : "hover:bg-slate-50"} p-3 cursor-pointer border-b border-border last:border-0 transition-colors`}
                            onClick={() => {
                              setSelectedItemId(item.id);
                              setItemSearch(
                                item.part_number
                                  ? `${item.name} (${item.part_number})`
                                  : item.name,
                              );
                              setShowItemDropdown(false);
                            }}
                          >
                            <div className="font-medium text-text">{item.name}</div>
                            <div className="flex items-center gap-2 text-xs text-text-light">
                              {item.part_number && <span>Part #: {item.part_number}</span>}
                              <span>Type: {item.type}</span>
                              <span>{item.quantity} available</span>
                              <span className="font-medium text-emerald-600">
                                {entity?.currency} {item.price.toFixed(2)}
                              </span>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="p-3 text-sm text-text-light">No items found</div>
                      )}
                    </div>
                  )}
                  {selectedItemData && !showItemDropdown && (
                    <div className="mt-1 p-2 bg-primary-5 border border-primary-20 rounded-lg flex items-center justify-between">
                      <div>
                        <span className="font-medium text-text">{selectedItemData.name}</span>
                        {selectedItemData.part_number && (
                          <span className="text-xs text-text-light ml-2">
                            #{selectedItemData.part_number}
                          </span>
                        )}
                        <span className="text-xs text-text-light ml-2">
                          {selectedItemData.quantity} available
                        </span>
                      </div>
                      <button
                        onClick={() => {
                          setSelectedItemId("");
                          setItemSearch("");
                        }}
                        className="text-text-light hover:text-danger transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
                <div className="w-24">
                  <Input
                    type="number"
                    label="Qty"
                    labelType="floating"
                    value={itemQuantity}
                    onChange={(value: number) => setItemQuantity(Math.max(1, value || 1))}
                    min={1}
                    step={1}
                  />
                </div>
                <Button onClick={addItem} disabled={!selectedItemId || LoadingInventory}>
                  <Plus className="w-4 h-4" />
                  Add
                </Button>
              </div>

              {/* Items Table */}
              <div className="mt-4 border border-border overflow-hidden rounded-lg">
                <table className="w-full">
                  <thead className="bg-background border-b border-border">
                    <tr>
                      <th className="px-4 py-3 text-left text-sm font-medium text-text-light">Item</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-text-light">Part #</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-text-light">Type</th>
                      <th className="px-4 py-3 text-right text-sm font-medium text-text-light">Qty</th>
                      <th className="px-4 py-3 text-right text-sm font-medium text-text-light">Price</th>
                      <th className="px-4 py-3 text-right text-sm font-medium text-text-light">Total</th>
                      <th className="px-4 py-3 text-center text-sm font-medium text-text-light">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {items.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-8 text-center text-text-light">
                          No items added yet
                        </td>
                      </tr>
                    ) : (
                      items.map((item) => (
                        <tr key={item.id} className="hover:bg-background transition-colors">
                          <td className="px-4 py-3 text-text">{item.name}</td>
                          <td className="px-4 py-3 text-text-light text-sm">{item.part_number || "—"}</td>
                          <td className="px-4 py-3 text-text-light text-sm">{item.type}</td>
                          <td className="px-4 py-3">
                            <input
                              type="number"
                              value={item.quantity}
                              onChange={(e) => updateItemQuantity(item.id, parseInt(e.target.value) || 1)}
                              className="w-16 p-1.5 border border-border text-right rounded focus:ring-2 focus:ring-primary transition-all"
                              min="1"
                            />
                          </td>
                          <td className="px-4 py-3 text-right text-text-light">{entity?.currency} {item.price.toFixed(2)}</td>
                          <td className="px-4 py-3 text-right font-medium text-text">{entity?.currency} {item.total.toFixed(2)}</td>
                          <td className="px-4 py-3 text-center">
                            <button
                              onClick={() => removeItem(item.id)}
                              className="text-red-500 hover:text-red-700 p-1 hover:bg-red-50 rounded transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Discount & Tax */}
            <div className="bg-background p-4 border border-border">
              <h4 className="font-semibold text-text mb-1">3. Review pricing</h4>
              <p className="text-xs text-text-light mb-3">Discount is applied before configured taxes. The summary below updates as you make changes.</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Input
                    type="select"
                    label="Discount Type"
                    labelType="default"
                    value={discountType}
                    onChange={(value: any) => setDiscountType(value)}
                    selectOptions={discountTypeOptions}
                  />
                </div>
                <div>
                  <Input
                    type="number"
                    label={discountType === "percentage" ? "Discount %" : `Discount Amount (${entity?.currency})`}
                    labelType="default"
                    value={isDiscountFocused && discountRate === 0 ? "" : discountRate}
                    onChange={(value: number) => {
                      const numValue = value === null || value === undefined ? 0 : Number(value);
                      const maxDiscount = discountType === "percentage" ? 100 : subtotal;
                      setDiscountRate(Math.min(maxDiscount, Math.max(0, numValue)));
                    }}
                    onFocus={() => setIsDiscountFocused(true)}
                    onBlur={() => setIsDiscountFocused(false)}
                    min={0}
                    max={discountType === "percentage" ? 100 : subtotal}
                    step={discountType === "percentage" ? 1 : 0.01}
                  />
                  {discountType === "fixed" && (
                    <p className="text-xs text-text-light mt-1">Discount cannot be greater than the item subtotal ({entity?.currency} {subtotal.toFixed(2)}).</p>
                  )}
                </div>
              </div>
            </div>

            {/* Totals */}
            <div className="bg-background p-4 border border-border">
              <div className="max-w-sm ml-auto space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-text-light">Subtotal:</span>
                  <span className="text-text">{entity?.currency} {subtotal.toFixed(2)}</span>
                </div>
                {discountTotal > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-text-light">Discount:</span>
                    <span className="text-red-600">-{entity?.currency} {discountTotal.toFixed(2)}</span>
                  </div>
                )}
                {taxRates.vat_enabled && taxRates.vat > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-text-light">{`VAT (${taxRates.vat}%)`}</span>
                    <span className="text-text">{entity?.currency} {vat.toFixed(2)}</span>
                  </div>
                )}
                {taxRates.nhil_enabled && taxRates.nhil > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-text-light">{`NHIL (${taxRates.nhil}%)`}</span>
                    <span className="text-text">{entity?.currency} {nhil.toFixed(2)}</span>
                  </div>
                )}
                {taxRates.getfund_enabled && taxRates.getfund > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-text-light">{`GETFund (${taxRates.getfund}%):`}</span>
                    <span className="text-text">{entity?.currency} {getfund.toFixed(2)}</span>
                  </div>
                )}
                {taxRates.covid_levy_enabled && taxRates.covid_levy > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-text-light">{`COVID-19 Levy (${taxRates.covid_levy}%):`}</span>
                    <span className="text-text">{entity?.currency} {covidLevy.toFixed(2)}</span>
                  </div>
                )}
                <div className="border-t border-border pt-2 flex justify-between font-bold">
                  <span className="text-text">Total:</span>
                  <span className="text-emerald-600 text-lg">{entity?.currency} {total.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Payment Section */}
            <div className="bg-background p-4 border border-border">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h4 className="font-semibold text-text flex items-center gap-2">
                  <CreditCard className="w-4 h-4" />
                    4. Payment (optional)
                  </h4>
                  <p className="text-xs text-text-light mt-1">You can record a payment now or create the invoice with the full balance due.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPaymentSection(!showPaymentSection)}
                  className="text-sm text-primary hover:underline"
                >
                  {showPaymentSection ? "Hide payment form" : "Record a payment"}
                </button>
              </div>

              {!isEditing && selectedCustomerData && (
                <div className="mb-4 rounded-lg border border-primary-20 bg-primary-5 p-3">
                  <label className="flex cursor-pointer items-start gap-3">
                    <input
                      type="checkbox"
                      checked={useWalletBalance}
                      disabled={walletLoading || customerWalletBalance <= 0 || total <= 0}
                      onChange={(event) => {
                        const shouldUseWallet = event.target.checked;
                        setUseWalletBalance(shouldUseWallet);
                        if (shouldUseWallet) {
                          const walletAmount = Math.min(customerWalletBalance, total);
                          setPaymentAmount((current) => Math.min(current, Math.max(0, total - walletAmount)));
                          if (total > walletAmount) setShowPaymentSection(true);
                        }
                      }}
                      className="mt-0.5 h-4 w-4 accent-primary"
                    />
                    <span className="flex-1">
                      <span className="block text-sm font-semibold text-text">Use customer wallet balance</span>
                      <span className="mt-0.5 block text-xs text-text-light">
                        {walletLoading
                          ? "Checking available wallet funds…"
                          : `Available: ${entity?.currency || "GHS"} ${customerWalletBalance.toFixed(2)}. Funds are applied to this invoice before any additional payment.`}
                      </span>
                    </span>
                  </label>
                  {useWalletBalance && (
                    <div className="mt-3 grid grid-cols-1 gap-2 border-t border-primary-20 pt-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                      <div><span className="block text-xs text-text-light">From wallet</span><strong className="text-primary">{entity?.currency} {walletAppliedAmount.toFixed(2)}</strong></div>
                      <div><span className="block text-xs text-text-light">Wallet balance after</span><strong className="text-text">{entity?.currency} {Math.max(0, customerWalletBalance - walletAppliedAmount).toFixed(2)}</strong></div>
                      <div><span className="block text-xs text-text-light">Additional payment</span><strong className="text-emerald-600">{entity?.currency} {paymentAmount.toFixed(2)}</strong></div>
                      <div><span className="block text-xs text-text-light">Still owing</span><strong className={remainingBalance > 0 ? "text-amber-600" : "text-text"}>{entity?.currency} {Math.max(0, remainingBalance).toFixed(2)}</strong></div>
                    </div>
                  )}
                </div>
              )}

              {showPaymentSection && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <Input
                        type="select"
                        label="Payment Method"
                        labelType="default"
                        value={paymentMethod}
                        onChange={(value: any) => setPaymentMethod(value)}
                        selectOptions={paymentMethodOptions}
                      />
                    </div>
                    <div>
                      <Input
                        type="number"
                        label={`Amount Paid (${entity?.currency})`}
                        labelType="default"
                        value={isPaymentFocused && paymentAmount === 0 ? "" : paymentAmount}
                        onChange={(value: number) => {
                          const numValue = value === null || value === undefined ? 0 : Number(value);
                          setPaymentAmount(Math.min(Math.max(0, total - walletAppliedAmount), Math.max(0, numValue)));
                        }}
                        onFocus={() => setIsPaymentFocused(true)}
                        onBlur={() => setIsPaymentFocused(false)}
                        min={0}
                        max={Math.max(0, total - walletAppliedAmount)}
                        step={0.01}
                      />
                    </div>
                    {paymentMethod === "Bank" && (
                      <div>
                        <Input
                          type="text"
                          label="Bank Name & Branch"
                          labelType="default"
                          placeholder="Bank Name & Branch..."
                          value={bankBranch}
                          onChange={(value: string) => setbankBranch(value)}
                        />
                      </div>
                    )}
                    {(paymentMethod === "Bank" || paymentMethod === "MoMo") && (
                      <div>
                        <Input
                          type="text"
                          label="Transaction ID"
                          labelType="default"
                          placeholder="Transaction Id"
                          value={paymentReference}
                          onChange={(value: string) => setPaymentReference(value)}
                        />
                      </div>
                    )}
                  </div>

                  {paymentMethod === "Credit" && (
                    <div className="bg-primary-5 p-4 border border-primary-20 rounded-lg">
                      <div className="flex items-center gap-2 text-primary mb-3">
                        <CreditCard className="w-4 h-4" />
                        <span className="font-semibold">Credit Payment Details</span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-text-light mb-1">Due Date</label>
                          <Input
                            type="date"
                            value={dueDate}
                            onChange={(value: string) => setDueDate(value)}
                            prefixIcon={<Calendar size={14} />}
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-text-light mb-1">Payment Terms</label>
                          <Input
                            type="select"
                            value={terms}
                            onChange={(value: string) => setTerms(value)}
                            selectOptions={termsOptions}
                            prefixIcon={<Clock size={14} />}
                          />
                        </div>
                        <div className="md:col-span-2">
                          <div className="bg-background p-3 rounded-lg border border-border">
                            <div className="flex justify-between items-center">
                              <span className="text-text-light">Total Amount Due:</span>
                              <span className="text-lg font-bold text-primary">{entity?.currency} {total.toFixed(2)}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  <div
                    className={`p-3 border rounded-lg ${
                      remainingBalance < 0
                        ? "bg-success-5 border-success-20 text-success"
                        : "bg-danger-5 border-danger-20 text-danger"
                    }`}
                  >
                    <p className="text-sm">
                      <span className="font-semibold">{balanceLabel}:</span>{" "}
                      {entity?.currency} {Math.abs(remainingBalance).toFixed(2)}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Notes */}
            <div>
              <Input
                type="textarea"
                label="Notes (Optional)"
                labelType="default"
                placeholder="Add any additional notes or instructions..."
                value={notes}
                onChange={(value: string) => setNotes(value)}
                rows={3}
              />
            </div>
          </div>

          {/* Footer Actions */}
          <div className="p-6 border-t border-border bg-background flex flex-wrap justify-between items-center gap-4">
            <Button onClick={() => navigate("/invoices")} variant="danger">
              Cancel
            </Button>
            <div className="flex gap-3 flex-wrap">
              <Button onClick={() => handleSubmit("proforma")} variant="ghost" disabled={loading}>
                Save Proforma
              </Button>
              <Button onClick={() => handleSubmit("invoiced")} disabled={loading || items.length === 0}>
                {loading ? (
                  <div className="w-5 h-5 border-2 border-border border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <Check className="w-5 h-5" />
                    {isEditing ? "Update Invoice" : "Create Invoice"}
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Customer Modal — normal inline modal, stays on this page */}
      {showCustomerModal && (
        <QuickCustomerModal
          open={showCustomerModal}
          initialName={pendingCustomerName}
          onClose={closeCustomerModal}
          onCreated={handleCustomerSave}
        />
      )}
    </div>
  );
};

export default CreateInvoice;