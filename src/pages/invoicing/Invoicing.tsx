// Invoicing.tsx
import { useState, useRef, useEffect, useMemo } from 'react';
import { Plus } from 'lucide-react';
import { Button, DataTable } from '../../components/common';
import { ColumnDef } from '../../components/common/Datatable';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Invoice, Branch } from '../../core/types';
import InvoiceService from "../../core/services/invoice";
import { eventService } from '../../core/services/events';
import { usePageTitle } from '../../core/hooks/usePageTitle';
import ConfirmModal from '../../components/common/ConfirmModal';
import { useModal } from '../../core/hooks/useModal';
import { generateCode } from '../../core/utils/id-generator';
import { useStore } from '../../core/contexts/StoreProvider';
import { DateFormatEnums } from '../../core/utils/date-format';

const Invoicing = () => {
  const navigate = useNavigate();
  usePageTitle("Invoices");
  const { openModal } = useModal();
  const { entity, branch, user } = useStore();

  // ── State ──────────────────────────────────────────────────────────────────
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPayment, setFilterPayment] = useState('all');
  const [page, setPage] = useState(1);
  const [count, setCount] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);
  const LIMIT = 10;

  // ── Refs ─────────────────────────────────────────────────────────────────
  const searchRef = useRef(searchQuery);
  const filterStatusRef = useRef(filterStatus);
  const filterPaymentRef = useRef(filterPayment);
  const pageRef = useRef(page);
  const storeBranchRef = useRef(branch); 

  useEffect(() => { storeBranchRef.current = branch; }, [branch]);
  useEffect(() => { searchRef.current = searchQuery; }, [searchQuery]);
  useEffect(() => { filterStatusRef.current = filterStatus; }, [filterStatus]);
  useEffect(() => { filterPaymentRef.current = filterPayment; }, [filterPayment]);
  useEffect(() => { pageRef.current = page; }, [page]);

  // ── Get branches from entity ──────────────────────────────────────────────
  const branches = useMemo(() => {
    if (!entity?.branches) return [];
    return entity.branches;
  }, [entity]);


  // ── Helper functions ──────────────────────────────────────────────────────
  const getPaymentMethod = (invoice: Invoice): string => {
    if (!invoice) return 'Cash';
    if (invoice.payments && Array.isArray(invoice.payments) && invoice.payments.length > 0) {
      return invoice.payments[0].method || 'Cash';
    }
    return 'Cash';
  };

  const getPaymentStatus = (invoice: Invoice): string => {
    if (!invoice) return 'Unpaid';
    if (invoice.remaining_balance <= 0) return 'Paid';
    if (invoice.amount_paid > 0) return 'Partial';
    return 'Unpaid';
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      invoiced: 'bg-emerald-100 text-emerald-700',
      quoted: 'bg-amber-100 text-amber-700',
      proforma: 'bg-slate-100 text-slate-700',
      cancelled: 'bg-red-100 text-red-700',
      paid: 'bg-emerald-100 text-emerald-700',
      partially: 'bg-amber-100 text-amber-700',
      overdue: 'bg-red-100 text-red-700',
    };
    return colors[status] || 'bg-slate-100 text-slate-700';
  };

  const getPaymentStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      Paid: 'bg-emerald-100 text-emerald-700',
      Partial: 'bg-amber-100 text-amber-700',
      Unpaid: 'bg-red-100 text-red-700',
    };
    return colors[status] || 'bg-slate-100 text-slate-700';
  };

  const getPaymentMethodIcon = (method: string) => {
    const icons: Record<string, string> = {
      Cash: '💵',
      MoMo: '📱',
      Bank: '🏦',
      Credit: '📋',
    };
    return icons[method] || '💰';
  };

  // ── Fetch ─────────────────────────────────────────────────────────────────
  const fetchInvoices = useRef(async () => {
    try {
      setLoading(true);
      const params: any = {
        page: pageRef.current,
        limit: LIMIT,
      };

      if (searchRef.current) {
        params.search = searchRef.current;
      }

      if (filterStatusRef.current !== 'all') {
        params.status = filterStatusRef.current;
      }

      if (filterPaymentRef.current !== 'all') {
        params.payment_status = filterPaymentRef.current;
      }

      if (storeBranchRef.current) {
        params.branch_id = storeBranchRef.current.id;
      }

      const response = await InvoiceService.getInvoices(params);

      if (response.success) {
        setInvoices(response.results || []);
        setCount(response.count || 0);
      } else {
        toast.error('Error', { description: response.message || 'Failed to load invoices' });
      }
    } catch (error: any) {
      console.error('Error fetching invoices:', error);
      toast.error('Error', { description: error.message || 'Failed to load invoices' });
    } finally {
      setLoading(false);
    }
  }).current;

  // ── Trigger fetch ──────────────────────────────────────────────────────────
  useEffect(() => {
    fetchInvoices();
    //eslint-disable-next-line
  }, [page, searchQuery, filterStatus, filterPayment, refreshKey, branch]);

  // ── Listen for refresh events ──────────────────────────────────────────────
  useEffect(() => {
    const handleRefresh = () => setRefreshKey(prev => prev + 1);
    eventService.onRefresh(handleRefresh);
    return () => eventService.offRefresh(handleRefresh);
  }, []);

  // ── Handlers ───────────────────────────────────────────────────────────────
  const handleSearch = (query: string) => {
    searchRef.current = query;
    pageRef.current = 1;
    setSearchQuery(query);
  };

  const handleFilter = (filter: string) => {
    const statusValues = ['all', 'invoiced', 'quoted', 'proforma', 'cancelled', 'paid', 'partially', 'overdue'];
    const paymentValues = ['all', 'Paid', 'Partial', 'Unpaid'];

    if (statusValues.includes(filter)) {
      filterStatusRef.current = filter;
      setFilterStatus(filter);
    } else if (paymentValues.includes(filter)) {
      filterPaymentRef.current = filter;
      setFilterPayment(filter);
    }

    pageRef.current = 1;
    setPage(1);
  };

  const handleSort = (sortValue: string) => {
    if (!sortValue) return;
    const [field, direction] = sortValue.split('_');
    const dir = direction as 'asc' | 'desc';

    setInvoices((prev) =>
      [...prev].sort((a, b) => {
        let cmp = 0;

        switch (field) {
          case 'number':
            cmp = a.number.localeCompare(b.number);
            break;
          case 'customer':
            cmp = (a.customer?.name || '').localeCompare(b.customer?.name || '');
            break;
          case 'date':
            cmp = new Date(a.date).getTime() - new Date(b.date).getTime();
            break;
          case 'total':
            cmp = a.total - b.total;
            break;
          case 'status':
            cmp = a.status.localeCompare(b.status);
            break;
          case 'paymentMethod': {
            const methodA = getPaymentMethod(a);
            const methodB = getPaymentMethod(b);
            cmp = methodA.localeCompare(methodB);
            break;
          }
          case 'paymentStatus': {
            const statusA = getPaymentStatus(a);
            const statusB = getPaymentStatus(b);
            cmp = statusA.localeCompare(statusB);
            break;
          }
          default:
            cmp = 0;
        }

        return dir === 'asc' ? cmp : -cmp;
      })
    );
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
  };

  // ── Navigation handlers ──────────────────────────────────────────────────
  const onNewInvoice = () => {
    navigate('/invoices/create');
  };

  const onViewInvoice = (invoice: Invoice) => {
    navigate(`/invoices/${invoice.id}`, { state: { invoice } });
  };

  const onPrintInvoice = (invoice: Invoice) => {
    navigate(`/invoices/${invoice.id}`, { state: { invoice, print: true } });
  };

  const onEditInvoice = (invoice: Invoice) => {
    navigate(`/invoices/edit/${invoice.id}`, {
      state: {
        invoice: {
          ...invoice,
          date: invoice.date,
          dueDate: invoice.due_date,
          createdAt: invoice.created_at,
          updatedAt: invoice.updated_at,
        }
      }
    });
  };

  const onCopyInvoice = async (invoice: Invoice) => {
    if (!invoice) return;

    try {
      const copyData = {
        branch_id: invoice.branch_id || (branch?.id || ''),
        customer: {
          name: invoice.customer.name,
          email: invoice.customer.email || "",
          phone: invoice.customer.phone || "",
          address: invoice.customer.address || "",
          tax_id: invoice.customer.tax_id || "",
        },
        items: invoice.items.map((item) => ({
          id: item.id,
          name: item.name,
          part_number: item.part_number,
          type: item.type,
          unit: item.unit,
          quantity: item.quantity,
          price: item.price,
          cost: item.cost || 0,
          specs: item.specs || {},
        })),
        number: generateCode(entity?.metadata?.invoice_prefix),
        date: new Date().toISOString(),
        discount_type: invoice.discount_type || "percentage",
        discount_rate: invoice.discount_rate || 0,
        vat: invoice.vat || 0,
        notes: `Duplicate of ${invoice.number}${invoice.notes ? ` - ${invoice.notes}` : ""}`,
        terms: invoice.terms || "Due on Receipt",
        currency: invoice.currency || entity?.currency,
        status: "proforma" as any,
        payments: [],
        amount_paid: 0,
      };

      const response = await InvoiceService.create(copyData);

      if (response.success) {
        toast.success("Success", {
          description: `Invoice ${invoice.number} duplicated successfully`,
        });
        const duplicatedInvoice = response.results.invoice || response.results;
        navigate(`/invoices/${duplicatedInvoice.id}`);
      }
    } catch (error: any) {
      console.error("Error duplicating invoice:", error);
      toast.error("Error", {
        description: error.message || "Failed to duplicate invoice",
      });
    }
  };

  const onMarkAsPaid = async (invoiceId: string) => {
    try {
      const response = await InvoiceService.markAsPaid(invoiceId);
      if (response.success) {
        toast.success('Success', { description: 'Invoice marked as paid successfully' });
        fetchInvoices();
      }
    } catch (error: any) {
      console.error('Error marking invoice as paid:', error);
      toast.error('Error', { description: error.message || 'Failed to mark invoice as paid' });
    }
  };

  const onCancelInvoice = async (invoiceId: string) => {
    try {
      const result = await openModal(ConfirmModal, {
        data: {
          title: 'Cancel Invoice',
          message: 'Are you sure you want to cancel this invoice?',
          confirmText: 'Cancel Invoice',
          variant: 'warning',
        },
      });
      if (result?.confirmed) {
        const response = await InvoiceService.cancel(invoiceId);
        if (response.success) {
          toast.success('Success', { description: 'Invoice cancelled successfully' });
          fetchInvoices();
        }
      }
    } catch (error: any) {
      console.error('Error cancelling invoice:', error);
      toast.error('Error', { description: error.message || 'Failed to cancel invoice' });
    }
  };

  const onDeleteInvoice = async (invoiceId: string) => {
    try {
      const result = await openModal(ConfirmModal, {
        data: {
          title: 'Delete Invoice',
          message: 'This action cannot be undone.',
          confirmText: 'Delete',
          variant: 'danger',
        },
      });
      if (result?.confirmed) {
        const response = await InvoiceService.delete(invoiceId);
        if (response.success) {
          toast.success('Success', { description: 'Invoice deleted successfully' });
          fetchInvoices();
        }
      }
    } catch (error: any) {
      console.error('Error deleting invoice:', error);
      toast.error('Error', { description: error.message || 'Failed to delete invoice' });
    }
  };

  // ── Column definitions ─────────────────────────────────────────────────────
  const columns: ColumnDef[] = [
    {
      header: 'INVOICE #',
      sortable: true,
      sortField: 'number',
      value: (item: Invoice) => item.number,
      type: 'column',
      bold: true,
      onClick: (item: Invoice) => onViewInvoice(item),
    },
    {
      header: 'CUSTOMER',
      sortable: true,
      sortField: 'customer',
      value: (item: Invoice) => item.customer?.name || "Walk-In",
      type: 'column',
    },
    {
      header: 'BRANCH',
      value: (item: Invoice) => {
        if (!item.branch_id) return '—';
        const branch = branches.find((b: Branch) => b.id === item.branch_id);
        return branch?.name || '—';
      },
      type: 'column',
    },
    {
      header: 'DATE',
      sortable: true,
      sortField: 'date',
      value: (item: Invoice) => item.date,
      type: 'date',
      format: DateFormatEnums.MEDIUM_DATE,
    },
    {
      header: 'TOTAL',
      sortable: true,
      sortField: 'total',
      value: (item: Invoice) => `${entity?.currency} ${item.total.toFixed(2)}`,
      type: 'column',
      bold: true,
    },
    {
      header: 'PAYMENT PROGRESS',
      value: (item: Invoice) => {
        const percent = item.total > 0 ? (item.amount_paid / item.total) * 100 : 0;
        return (
          <div className="w-32">
            <div className="flex justify-between text-xs mb-1">
              <span className="text-text-light">Paid</span>
              <span className="font-medium">{percent.toFixed(0)}%</span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all ${
                  percent >= 100 ? 'bg-emerald-500' :
                  percent > 0 ? 'bg-amber-500' :
                  'bg-red-500'
                }`}
                style={{ width: `${Math.min(percent, 100)}%` }}
              />
            </div>
            <div className="flex justify-between text-xs mt-1">
              <span className="text-emerald-600">{entity?.currency} {item.amount_paid.toFixed(2)}</span>
              <span className="text-text-light">{entity?.currency} {item.total.toFixed(2)}</span>
            </div>
          </div>
        );
      },
      type: 'column',
    },
    {
      header: 'PAYMENT',
      sortable: true,
      sortField: 'paymentMethod',
      value: (item: Invoice) => {
        const method = getPaymentMethod(item);
        return `${getPaymentMethodIcon(method)} ${method}`;
      },
      type: 'column',
    },
    {
      header: 'STATUS',
      sortable: true,
      sortField: 'status',
      value: (item: Invoice) => item.status,
      type: 'status',
      statusClasses: (item: Invoice) => getStatusColor(item.status),
    },
    {
      header: 'PAYMENT STATUS',
      sortable: true,
      sortField: 'paymentStatus',
      value: (item: Invoice) => getPaymentStatus(item),
      type: 'status',
      statusClasses: (item: Invoice) => getPaymentStatusColor(getPaymentStatus(item)),
    },
  ];

  // ── Row actions ────────────────────────────────────────────────────────────
  const getCustomActions = (item: Invoice) => {
    const actions = [];
    const paymentStatus = getPaymentStatus(item);

    actions.push({
      title: 'View Details',
      icon: 'view',
      handler: () => onViewInvoice(item),
    });

    actions.push({
      title: 'Print / PDF',
      icon: 'copy',
      handler: () => onPrintInvoice(item),
    });

    if (user?.permissions?.can_edit_invoice && (item.status === 'proforma' || item.status === 'quoted')) {
      actions.push({
        title: 'Edit',
        icon: 'edit',
        handler: () => onEditInvoice(item),
      });
    }

    if (user?.permissions?.can_create_invoice) {
      actions.push({
        title: 'Duplicate',
        icon: 'copy',
        handler: () => onCopyInvoice(item),
      });
    }

    if (user?.permissions?.can_edit_invoice && (item.status === 'invoiced' || paymentStatus === 'Partial') && paymentStatus !== 'Paid') {
      actions.push({
        title: 'Mark as Paid',
        icon: 'check',
        handler: () => onMarkAsPaid(item.id),
        classes: 'text-emerald-600',
      });
    }
    // if ((item.status === 'invoiced' || paymentStatus === 'Partial') && paymentStatus !== 'Paid') {
    //   actions.push({
    //     title: 'make Payment',
    //     icon: 'check',
    //     handler: () => onMarkAsPaid(item.id),
    //     classes: 'text-emerald-600',
    //   });
    // }

    if (user?.permissions?.can_edit_invoice && item.status !== 'cancelled' && item.status !== 'proforma') {
      actions.push({
        title: 'Cancel Invoice',
        icon: 'delete',
        handler: () => onCancelInvoice(item.id),
        classes: 'text-danger',
      });
    }

    if (user?.permissions?.can_delete_invoice && (item.status === 'proforma' || item.status === 'quoted')) {
      actions.push({
        title: 'Delete',
        icon: 'delete',
        handler: () => onDeleteInvoice(item.id),
        classes: 'text-danger',
      });
    }

    return actions;
  };

  // ── Filter / sort option lists ─────────────────────────────────────────────
  const filterOptions = [
    { value: 'all', label: 'All Statuses' },
    { value: 'invoiced', label: 'Invoiced' },
    { value: 'quoted', label: 'Quoted' },
    { value: 'proforma', label: 'Proforma' },
    { value: 'cancelled', label: 'Cancelled' },
    { value: 'paid', label: 'Paid' },
    { value: 'partially', label: 'Partially Paid' },
    { value: 'overdue', label: 'Overdue' },
    { value: 'all', label: 'All Payments' },
    { value: 'Paid', label: 'Paid' },
    { value: 'Partial', label: 'Partial' },
    { value: 'Unpaid', label: 'Unpaid' },
  ];

  const sortOptions = [
    { value: 'date_desc', label: 'Newest First' },
    { value: 'date_asc', label: 'Oldest First' },
    { value: 'total_desc', label: 'Highest Total' },
    { value: 'total_asc', label: 'Lowest Total' },
    { value: 'customer_asc', label: 'Customer A-Z' },
    { value: 'customer_desc', label: 'Customer Z-A' },
    { value: 'status_asc', label: 'Status A-Z' },
    { value: 'status_desc', label: 'Status Z-A' },
    { value: 'paymentStatus_asc', label: 'Payment Status A-Z' },
    { value: 'paymentStatus_desc', label: 'Payment Status Z-A' },
  ];

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="">
      <div className="flex justify-between items-center pb-4">
        <div>
          <h2 className="text-2xl font-bold text-text">Invoices</h2>
          <p className="text-text-light text-sm">Manage and track all your invoices</p>
        </div>
        {user?.permissions?.can_create_invoice && (
          <Button onClick={onNewInvoice}>
            <Plus className="w-5 h-5" />
            New Invoice
          </Button>
        )}
      </div>

      <DataTable
        columns={columns}
        data={invoices}
        loading={loading}
        placeholder="Search by invoice number, customer, or email..."
        searchLabel="Search Invoices"
        noDataMessage={
          searchQuery || filterStatus !== 'all' || filterPayment !== 'all'
            ? 'No invoices match your filters'
            : 'No invoices found. Create your first invoice!'
        }
        addButtonText={user?.permissions?.can_create_invoice ? "Create Invoice" : undefined}
        page={page}
        limit={LIMIT}
        count={count}
        filterOptions={filterOptions}
        sortOptions={sortOptions}
        customActions={getCustomActions}
        onSearch={handleSearch}
        onFilter={handleFilter}
        onSort={handleSort}
        onPageChange={handlePageChange}
        onAdd={user?.permissions?.can_create_invoice ? onNewInvoice : undefined}
      />
    </div>
  );
};

export default Invoicing;