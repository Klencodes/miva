import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";
import DashboardService from "../../core/services/dashboard";
import {
  Package,
  TrendingUp,
  AlertCircle,
  DollarSign,
  FileText,
  RefreshCw,
  ArrowUp,
  ArrowDown,
  XCircle,
  CheckCircle,
  Clock,
  Activity,
  Layers,
  Receipt,
  Wallet,
  Percent,
} from "lucide-react";
import { toast } from "sonner";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { useStore } from "../../core/contexts/StoreProvider";
import { eventService } from "../../core/services/events";
import { DashboardStats } from "../../core/types";
import { Button, Input } from "../../components/common";
import { usePageTitle } from "../../core/hooks/usePageTitle";
import CustomerLedger from "../customers/CustomerLedger";

// ─── Color Palette ──────────────────────────────────────────────────────────
const COLORS = {
  primary: "#4F46E5",
  success: "#10B981",
  warning: "#F59E0B",
  danger: "#EF4444",
  info: "#3B82F6",
  purple: "#8B5CF6",
  pink: "#EC4899",
  orange: "#F97316",
  teal: "#14B8A6",
  indigo: "#6366F1",
  emerald: "#10B981",
  amber: "#F59E0B",
  rose: "#EF4444",
  slate: "#64748B",
  blue: "#3B82F6",
};

const CHART_COLORS = [
  COLORS.primary,
  COLORS.success,
  COLORS.warning,
  COLORS.danger,
  COLORS.info,
  COLORS.purple,
  COLORS.pink,
  COLORS.orange,
  COLORS.teal,
  COLORS.indigo,
];

// ─── Stat Card Component ──────────────────────────────────────────────────
interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  trend?: {
    value: number;
    direction: "up" | "down" | "neutral";
  };
  subtitle?: string;
  color?: string;
  onClick?: () => void;
}

const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  icon,
  trend,
  subtitle,
  color = COLORS.primary,
  onClick,
}) => {
  return (
    <div
      className={`bg-card border border-border p-6 shadow-sm hover:shadow-md transition-all duration-300 ${onClick ? "cursor-pointer hover:border-primary/30" : ""}`}
      onClick={onClick}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-text-light">{title}</p>
          <p className="text-2xl font-bold text-text mt-1 truncate">{value}</p>
          {subtitle && (
            <p className="text-xs text-text-light mt-1 truncate">{subtitle}</p>
          )}
          {trend && (
            <div className="flex items-center gap-1 mt-2">
              {trend.direction === "up" ? (
                <ArrowUp className="w-4 h-4 text-emerald-500" />
              ) : trend.direction === "down" ? (
                <ArrowDown className="w-4 h-4 text-rose-500" />
              ) : null}
              <span
                className={`text-xs font-medium ${
                  trend.direction === "up"
                    ? "text-emerald-500"
                    : trend.direction === "down"
                      ? "text-rose-500"
                      : "text-text-light"
                }`}
              >
                {trend.value > 0 ? "+" : ""}
                {trend.value}%
              </span>
              <span className="text-xs text-text-light">from last month</span>
            </div>
          )}
        </div>
        <div
          className="p-3 rounded-xl flex-shrink-0 ml-3"
          style={{ backgroundColor: `${color}15` }}
        >
          <div style={{ color }}>{icon}</div>
        </div>
      </div>
    </div>
  );
};

// ─── Empty State Component ──────────────────────────────────────────────────
const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
}> = ({ icon, title, description }) => (
  <div className="flex flex-col items-center justify-center py-8 text-center">
    <div className="p-3 bg-slate-50 rounded-full mb-3">{icon}</div>
    <p className="text-sm font-medium text-text">{title}</p>
    <p className="text-[11px] text-text-light mt-0.5">{description}</p>
  </div>
);

// ─── Main Dashboard Component ─────────────────────────────────────────────
const Dashboard: React.FC = () => {
  const { user, branch, entity, setBranch, setEntity } = useStore();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dashboardData, setDashboardData] = useState<DashboardStats | null>(
    null,
  );
  const [selectedOwingCustomer, setSelectedOwingCustomer] = useState<
    string | null
  >(null);
  const storeBranchRef = useRef(branch);

  useEffect(() => {
    storeBranchRef.current = branch;
  }, [branch]); // NEW

  usePageTitle("Insights");
  const [dateRange, setDateRange] = useState<{
    start: Date | null;
    end: Date | null;
  }>({
    start: null,
    end: null,
  });

  const currentSelectionLabel = useMemo(() => {
    if (!entity) return "Select Organisation";
    return branch
      ? `${entity.name} › ${branch.name}`
      : `${entity.name} › All Branches`;
  }, [entity, branch]);
  // ── Fetch Dashboard Data ──────────────────────────────────────────────────
  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);

      const params: any = {};

      if (dateRange.start) {
        const startDate = new Date(dateRange.start);
        startDate.setUTCHours(0, 0, 0, 0);
        params.date_from = startDate.toISOString();
      }
      if (dateRange.end) {
        const endDate = new Date(dateRange.end);
        endDate.setUTCHours(23, 59, 59, 999);
        params.date_to = endDate.toISOString();
      }

      if (storeBranchRef.current) {
        params.branch_id = storeBranchRef.current.id;
      }

      const response = await DashboardService.getStats(
        params.date_from,
        params.date_to,
        params.branch_id,
      );

      if (response.success) {
        const data = response.results as DashboardStats;
        setDashboardData(data);
      } else {
        toast.error("Error", {
          description: response.message || "Failed to load dashboard data",
        });
      }
    } catch (error: any) {
      console.error("Error fetching dashboard data:", error);
      toast.error("Error", {
        description: error.message || "Failed to load dashboard data",
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
    // eslint-disable-next-line
  }, [dateRange, branch]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData, dateRange]);

  useEffect(() => {
    const handleRefresh = () => fetchDashboardData();
    eventService.onRefresh(handleRefresh);
    return () => eventService.offRefresh(handleRefresh);
  }, [fetchDashboardData]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchDashboardData();
    toast.success("Success", { description: "Dashboard refreshed" });
  };

  const viewOrgsOverview = useCallback(async () => {
    setEntity({
      id: "ALL_ENTITIES",
      name: "All Entities",
      registration_number: "SYS-344498543",
      tax_id: "",
      is_active: false,
      created_at: "",
      updated_at: "",
      user_role: "",
      is_primary: false,
      currency: "GHS",
      country: "",
      metadata: undefined,
      branches: [],
    });
    setBranch(null);
    //eslint-disable-next-line
  }, [entity, branch, setEntity, setBranch]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="text-text-light mt-4">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const data = dashboardData;
  if (!data) return null;

  const {
    summary,
    inventory,
    invoices,
    receivables,
    expenses,
    weekly_sales,
    top_selling_items,
    inventory_by_type,
    recent_transactions,
    invoice_status_breakdown,
    low_stock,
  } = data;

  // ── Status Configuration ──────────────────────────────────────────────────
  const statusConfig: Record<
    string,
    { label: string; icon: any; color: string; bg: string; bar: string }
  > = {
    paid: {
      label: "Paid",
      icon: CheckCircle,
      color: "text-emerald-600",
      bg: "bg-emerald-50",
      bar: "bg-emerald-500",
    },
    invoiced: {
      label: "Invoiced",
      icon: FileText,
      color: "text-blue-600",
      bg: "bg-blue-50",
      bar: "bg-blue-500",
    },
    partially: {
      label: "Partially Paid",
      icon: Clock,
      color: "text-amber-600",
      bg: "bg-amber-50",
      bar: "bg-amber-500",
    },
    overdue: {
      label: "Overdue",
      icon: AlertCircle,
      color: "text-rose-600",
      bg: "bg-rose-50",
      bar: "bg-rose-500",
    },
    proforma: {
      label: "Proforma",
      icon: FileText,
      color: "text-slate-600",
      bg: "bg-slate-50",
      bar: "bg-slate-400",
    },
    quoted: {
      label: "Quoted",
      icon: FileText,
      color: "text-indigo-600",
      bg: "bg-indigo-50",
      bar: "bg-indigo-400",
    },
    cancelled: {
      label: "Cancelled",
      icon: XCircle,
      color: "text-rose-600",
      bg: "bg-rose-50",
      bar: "bg-rose-400",
    },
  };

  return (
    <div className="space-y-6 mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text">Business Insights</h1>
          <p className="text-text-light text-sm">
            Welcome back, {user?.first_name || "User"}! Here's your business
            overview.
          </p>
        </div>
        <div className="flex items-center gap-3 w-full sm:w-auto flex-wrap">
          <div className="flex-1 sm:flex-initial min-w-[180px]">
            <Input
              label="Date Range"
              type="date-range"
              value={dateRange}
              onChange={setDateRange}
              placeholder="Select date range"
            />
          </div>
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="p-2 hover:bg-background rounded-lg transition-colors disabled:opacity-50 flex-shrink-0"
          >
            <RefreshCw
              className={`w-5 h-5 text-text-light ${refreshing ? "animate-spin" : ""}`}
            />
          </button>
        </div>
      </div>

      {/* Current Selection Badge */}
      <div className="flex flex-row justify-between items-center">
        <div className="flex items-center gap-2 px-3 py-1.5 bg-primary-5 rounded-full w-fit">
          <Layers className="w-3.5 h-3.5 text-primary" />
          <span className="text-xs font-medium text-primary">
            {currentSelectionLabel}
          </span>
          {branch?.id && branch?.id !== "ALL_ENTITIES" && (
            <span className="text-[10px] text-text-light bg-white/50 px-2 py-0.5 rounded-full">
              Branch
            </span>
          )}
          {entity?.id === "ALL_ENTITIES" && (
            <span className="text-[10px] text-text-light bg-white/50 px-2 py-0.5 rounded-full">
              All Organisations
            </span>
          )}
        </div>

        {entity?.id !== "ALL_ENTITIES" && (
          <div className="flex items-center w-fit">
            <Button variant="ghost" onClick={() => viewOrgsOverview()}>
              View All Organisation Overview
            </Button>
          </div>
        )}
      </div>

      {/* Summary Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard
          title="Total Revenue"
          value={`${entity?.currency} ${summary.total_revenue.toFixed(2)}`}
          icon={<DollarSign className="w-6 h-6" />}
          subtitle={`${invoices.total_invoices} invoices`}
          color={COLORS.success}
        />
        <StatCard
          title="Discounts Given"
          value={`${entity?.currency || "GHS"} ${(invoices.total_discount || 0).toFixed(2)}`}
          icon={<Percent className="w-6 h-6" />}
          subtitle="Total discounts on invoices in this date range"
          color={COLORS.purple}
        />
        <StatCard
          title="Total Inventory Value"
          value={`${entity?.currency} ${inventory.total_value.toFixed(2)}`}
          icon={<Package className="w-6 h-6" />}
          subtitle={`${inventory.total_items} items · ${inventory.total_quantity} units`}
          color={COLORS.primary}
        />
        <StatCard
          title="Total Expenses"
          value={`${entity?.currency} ${expenses.total_expenses.toFixed(2)}`}
          icon={<Receipt className="w-6 h-6" />}
          subtitle={`${expenses.count} transactions`}
          color={COLORS.danger}
        />
        <StatCard
          title="Net Profit"
          value={`${entity?.currency} ${summary.net_profit.toFixed(2)}`}
          icon={<TrendingUp className="w-6 h-6" />}
          subtitle={`${summary.pending_invoices} pending invoices`}
          color={summary.net_profit >= 0 ? COLORS.success : COLORS.danger}
        />
        <StatCard
          title="Total Customer Owing"
          value={`${entity?.currency || "GHS"} ${receivables.total_owing.toFixed(2)}`}
          icon={<Wallet className="w-6 h-6" />}
          subtitle={`${receivables.customer_count} customers with outstanding invoices`}
          color={COLORS.warning}
        />
      </div>

      {/* Quick Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="bg-card border border-border p-4 text-center">
          <p className="text-2xl font-bold text-text">
            {invoices.total_invoices}
          </p>
          <p className="text-xs text-text-light">Total Invoices</p>
        </div>
        <div className="bg-card border border-border p-4 text-center">
          <p className="text-2xl font-bold text-text">
            {invoices.pending_count}
          </p>
          <p className="text-xs text-text-light">Pending</p>
        </div>
        <div className="bg-card border border-border p-4 text-center">
          <p className="text-2xl font-bold text-text">{invoices.paid_count}</p>
          <p className="text-xs text-text-light">Paid</p>
        </div>
        <div className="bg-card border border-border p-4 text-center">
          <p className="text-2xl font-bold text-text">
            {invoices.overdue_count}
          </p>
          <p className="text-xs text-text-light">Overdue</p>
        </div>
        <div className="bg-card border border-border p-4 text-center">
          <p className="text-2xl font-bold text-text">{low_stock.total}</p>
          <p className="text-xs text-text-light">Low Stock</p>
        </div>
      </div>

      {/* Customer receivables */}
      <section className="bg-card border border-border shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-border flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-text">
              Customers with outstanding balances
            </h3>
            <p className="text-[11px] text-text-light mt-1">
              Current unpaid invoice balances. Select a customer to review
              invoices and payments.
            </p>
          </div>
          <span className="text-sm font-semibold text-amber-600">
            {entity?.currency || "GHS"} {receivables.total_owing.toFixed(2)}{" "}
            total owing
          </span>
        </div>
        {receivables.customers.length === 0 ? (
          <EmptyState
            icon={<Wallet className="w-6 h-6 text-text-light/40" />}
            title="No outstanding customer balances"
            description="Issued invoices with unpaid amounts will appear here."
          />
        ) : (
          <div className="divide-y divide-border">
            {receivables.customers.map((customer) => (
              <div key={`${customer.name}-${customer.email || ""}`}>
                <button
                  type="button"
                  className="w-full px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-left hover:bg-background transition-colors"
                  aria-expanded={selectedOwingCustomer === customer.name}
                  onClick={() =>
                    setSelectedOwingCustomer((current) =>
                      current === customer.name ? null : customer.name,
                    )
                  }
                >
                  <span className="min-w-0">
                    <span className="block font-medium text-text">
                      {customer.name}
                    </span>
                    <span className="block text-xs text-text-light mt-0.5">
                      {[customer.email, customer.phone]
                        .filter(Boolean)
                        .join(" · ") || "Customer"}{" "}
                      · {customer.invoice_count} outstanding{" "}
                      {customer.invoice_count === 1 ? "invoice" : "invoices"}
                    </span>
                  </span>
                  <span className="font-semibold text-amber-600">
                    {entity?.currency || "GHS"}{" "}
                    {customer.total_owing.toFixed(2)}
                  </span>
                </button>
                {selectedOwingCustomer === customer.name && (
                  <div className="px-4 pb-4">
                    <CustomerLedger customerName={customer.name} />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Weekly Sales Chart */}
        <div className="bg-card border border-border p-6 shadow-sm hover:shadow-md transition-shadow duration-300">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h3 className="text-sm font-semibold text-text">Weekly Sales</h3>
              <p className="text-[11px] text-text-light">
                Last 7 days performance
              </p>
            </div>
            <span className="px-2.5 py-1 text-[11px] font-medium bg-primary-5 text-primary rounded-full">
              {weekly_sales.length} days
            </span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weekly_sales}>
                <defs>
                  <linearGradient
                    id="salesGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="5%"
                      stopColor={COLORS.primary}
                      stopOpacity={0.3}
                    />
                    <stop
                      offset="95%"
                      stopColor={COLORS.primary}
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="day" stroke="#9CA3AF" fontSize={11} />
                <YAxis stroke="#9CA3AF" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "white",
                    border: "1px solid #E5E7EB",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                  formatter={(value: any) => [
                    `GHC ${value.toFixed(2)}`,
                    "Revenue",
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="amount"
                  stroke={COLORS.primary}
                  fill="url(#salesGradient)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Inventory by Type */}
        <div className="bg-card border border-border p-6 shadow-sm hover:shadow-md transition-shadow duration-300">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h3 className="text-sm font-semibold text-text">
                Inventory by Type
              </h3>
              <p className="text-[11px] text-text-light">
                Distribution across categories
              </p>
            </div>
            <span className="px-2.5 py-1 text-[11px] font-medium bg-primary-5 text-primary rounded-full">
              {inventory.total_items} items
            </span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={inventory_by_type}
                  dataKey="quantity"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label={({ name, percent }: any) =>
                    name && percent > 0.05
                      ? `${name} ${(percent * 100).toFixed(0)}%`
                      : ""
                  }
                  labelLine={false}
                >
                  {inventory_by_type.map((entry: any, index: number) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={CHART_COLORS[index % CHART_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "white",
                    border: "1px solid #E5E7EB",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                  formatter={(value: any) => [`${value} units`, "Quantity"]}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Invoice Status & Top Selling & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Invoice Status */}
        <div className="lg:col-span-1 bg-card border border-border overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-300">
          <div className="px-5 py-4 border-b border-border bg-gradient-to-br from-primary-5/15 to-transparent">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary-10 rounded-xl">
                  <FileText className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-text">
                    Invoice Status
                  </h3>
                  <p className="text-[11px] text-text-light">
                    Real-time breakdown
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 text-[11px] font-medium bg-primary-5 text-primary rounded-full whitespace-nowrap">
                {invoices.total_invoices || 0} total
              </span>
            </div>
          </div>
          <div className="p-4 space-y-3">
            {Object.keys(invoice_status_breakdown).filter(
              (key) =>
                invoice_status_breakdown[
                  key as keyof typeof invoice_status_breakdown
                ]?.count > 0,
            ).length === 0 ? (
              <EmptyState
                icon={<FileText className="w-6 h-6 text-text-light/40" />}
                title="No invoice data"
                description="Create your first invoice to get started"
              />
            ) : (
              Object.entries(invoice_status_breakdown)
                .filter(([_, data]) => data?.count > 0)
                .sort(
                  ([statusA], [statusB]) =>
                    [
                      "paid",
                      "invoiced",
                      "partially",
                      "overdue",
                      "proforma",
                      "quoted",
                      "cancelled",
                    ].indexOf(statusA) -
                    [
                      "paid",
                      "invoiced",
                      "partially",
                      "overdue",
                      "proforma",
                      "quoted",
                      "cancelled",
                    ].indexOf(statusB),
                )
                .map(([status, data]) => {
                  const total = invoices.total_invoices || 1;
                  const percentage = (data.count / total) * 100;
                  const config = statusConfig[status] || statusConfig.proforma;
                  const Icon = config.icon;
                  return (
                    <div key={status} className="group">
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <div
                            className={`p-1 rounded-full ${config.bg} flex-shrink-0`}
                          >
                            <Icon className={`w-3.5 h-3.5 ${config.color}`} />
                          </div>
                          <span className="text-sm font-medium text-text truncate">
                            {config.label}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <span className="font-semibold text-text text-sm">
                            {data.count}
                          </span>
                          <span
                            className={`text-xs font-medium ${config.color}`}
                          >
                            {percentage > 0
                              ? `${Math.round(percentage)}%`
                              : "0%"}
                          </span>
                        </div>
                      </div>
                      <div className="w-full h-2 bg-background rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-700 ease-out ${config.bar}`}
                          style={{ width: `${Math.min(percentage, 100)}%` }}
                        />
                      </div>
                    </div>
                  );
                })
            )}
          </div>
        </div>

        {/* Top Selling Items */}
        <div className="lg:col-span-1 bg-card border border-border overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-300">
          <div className="px-5 py-4 border-b border-border bg-gradient-to-br from-emerald-5/15 to-transparent">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-emerald-10 rounded-xl">
                  <TrendingUp className="w-4 h-4 text-emerald-600" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-text">
                    Top Selling
                  </h3>
                  <p className="text-[11px] text-text-light">
                    Best performing items
                  </p>
                </div>
              </div>
            </div>
          </div>
          <div className="p-4 space-y-2.5">
            {top_selling_items.length === 0 ? (
              <EmptyState
                icon={<Package className="w-6 h-6 text-text-light/40" />}
                title="No sales data"
                description="Start selling to see your top items"
              />
            ) : (
              top_selling_items.slice(0, 5).map((item: any, index: number) => {
                const maxRevenue = top_selling_items[0]?.revenue || 1;
                const progress = (item.revenue / maxRevenue) * 100;
                const rankStyles = [
                  "bg-amber-100 text-amber-700",
                  "bg-slate-200 text-slate-700",
                  "bg-amber-50/80 text-amber-600",
                  "bg-blue-50 text-blue-600",
                  "bg-slate-50 text-slate-500",
                ];
                const barColors = [
                  "bg-amber-500",
                  "bg-slate-400",
                  "bg-amber-400",
                  "bg-blue-500",
                  "bg-slate-300",
                ];
                return (
                  <div key={item.id || index} className="group">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${rankStyles[index] || rankStyles[4]}`}
                      >
                        {index + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-medium text-text truncate">
                            {item.name}
                          </span>
                          <span className="text-sm font-semibold text-emerald-600 whitespace-nowrap">
                            GHC {item.revenue.toFixed(2)}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 mt-0.5">
                          <span className="text-[11px] text-text-light">
                            {item.quantity} units
                          </span>
                          <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-700 ${barColors[index] || barColors[4]}`}
                              style={{ width: `${Math.min(progress, 100)}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="lg:col-span-1 bg-card border border-border overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-300">
          <div className="px-5 py-4 border-b border-border bg-gradient-to-br from-indigo-5/15 to-transparent">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-indigo-10 rounded-xl">
                  <Activity className="w-4 h-4 text-indigo-600" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-text">
                    Recent Activity
                  </h3>
                  <p className="text-[11px] text-text-light">
                    Latest transactions
                  </p>
                </div>
              </div>
            </div>
          </div>
          <div className="p-4 space-y-3">
            {recent_transactions.length === 0 ? (
              <EmptyState
                icon={<Activity className="w-6 h-6 text-text-light/40" />}
                title="No recent activity"
                description="Transactions will appear here"
              />
            ) : (
              recent_transactions
                .slice(0, 4)
                .map((transaction: any, idx: number) => (
                  <div
                    key={transaction.id || idx}
                    className="flex items-start gap-3 pb-3 border-b border-border last:border-0 last:pb-0"
                  >
                    <div
                      className={`p-2 rounded-xl ${transaction.type === "invoice" ? "bg-blue-50" : "bg-emerald-50"}`}
                    >
                      {transaction.type === "invoice" ? (
                        <FileText
                          className={`w-4 h-4 ${transaction.status === "paid" ? "text-emerald-600" : "text-blue-600"}`}
                        />
                      ) : (
                        <DollarSign className="w-4 h-4 text-emerald-600" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-text truncate">
                        {transaction.description}
                      </p>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                            transaction.status === "paid" ||
                            transaction.status === "completed"
                              ? "bg-emerald-50 text-emerald-700"
                              : transaction.status === "pending"
                                ? "bg-amber-50 text-amber-700"
                                : "bg-rose-50 text-rose-700"
                          }`}
                        >
                          {transaction.status}
                        </span>
                        <span className="text-[10px] text-text-light">
                          {new Date(transaction.date).toLocaleDateString(
                            undefined,
                            { month: "short", day: "numeric" },
                          )}
                        </span>
                        {transaction.amount > 0 && (
                          <span className="text-[10px] font-medium text-emerald-600 ml-auto">
                            +GHC {transaction.amount.toFixed(2)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))
            )}
          </div>
        </div>
      </div>

      {/* Entities & Branches Overview */}
      {/* <div className="bg-card border border-border overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-300">
        <div className="px-5 py-4 border-b border-border bg-gradient-to-br from-slate-5/15 to-transparent">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-slate-10 rounded-xl">
                <Building2 className="w-4 h-4 text-slate-600" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-text">Organisations & Branches</h3>
                <p className="text-[11px] text-text-light">Overview of all entities</p>
              </div>
            </div>
            <span className="px-2.5 py-1 text-[11px] font-medium bg-primary-5 text-primary rounded-full">
              {entities.length} organisations · {branches.length} branches
            </span>
          </div>
        </div>
        <div className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {entities.map((entity: DashboardEntity) => {
              const entityBranches = branches.filter((b: DashboardBranch) => b.entity_id === entity.id);
              return (
                <div key={entity.id} className="border border-border rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-2 mb-2">
                    <Building className="w-4 h-4 text-primary" />
                    <span className="font-medium text-text">{entity.name}</span>
                    {!entity.is_active && (
                      <span className="text-[9px] px-1.5 py-0.5 bg-rose-500/20 text-rose-400 rounded-full">Inactive</span>
                    )}
                  </div>
                  <div className="flex items-center gap-4 text-xs text-text-light">
                    <span>{entity.branch_count} branches</span>
                    <span>•</span>
                    <span>{entityBranches.reduce((sum: number, b: DashboardBranch) => sum + b.invoice_count, 0)} invoices</span>
                    <span>•</span>
                    <span>{entityBranches.reduce((sum: number, b: DashboardBranch) => sum + b.inventory_count, 0)} items</span>
                  </div>
                  {entityBranches.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {entityBranches.slice(0, 3).map((branch: DashboardBranch) => (
                        <span key={branch.id} className="text-[9px] px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded-full">
                          {branch.name}
                          {branch.is_headquarters && " ⭐"}
                        </span>
                      ))}
                      {entityBranches.length > 3 && (
                        <span className="text-[9px] px-1.5 py-0.5 text-text-light">+{entityBranches.length - 3} more</span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div> */}

      {/* Expense & Profit Summary */}
      {/* <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-card border border-border p-4 shadow-sm">
          <p className="text-xs text-text-light">Total Expenses</p>
          <p className="text-xl font-bold text-text">
            {entity?.currency} {expenses.total_expenses.toFixed(2)}
          </p>
          <p className="text-xs text-text-light mt-1">
            {expenses.count} transactions
          </p>
        </div>
        <div className="bg-card border border-border p-4 shadow-sm">
          <p className="text-xs text-text-light">Pending Expenses</p>
          <p className="text-xl font-bold text-amber-600">
            {entity?.currency} {expenses.pending_amount.toFixed(2)}
          </p>
          <p className="text-xs text-text-light mt-1">
            {expenses.pending_count} pending
          </p>
        </div>
        <div className="bg-card border border-border p-4 shadow-sm">
          <p className="text-xs text-text-light">Paid Expenses</p>
          <p className="text-xl font-bold text-emerald-600">
            {entity?.currency} {expenses.paid_amount.toFixed(2)}
          </p>
          <p className="text-xs text-text-light mt-1">
            {expenses.paid_count} paid
          </p>
        </div>
      </div> */}
    </div>
  );
};

export default Dashboard;
