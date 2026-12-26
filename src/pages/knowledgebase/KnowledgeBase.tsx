// pages/knowledge-base/KnowledgeBase.tsx
import React, { useState, useMemo } from "react";
import { usePageTitle } from "../../core/hooks/usePageTitle";
import {
  Search,
  BookOpen,
  Users,
  Package,
  FileText,
  DollarSign,
  Building2,
  MapPin,
  CreditCard,
  Settings,
  Shield,
  HelpCircle,
  ChevronRight,
  ChevronDown,
  ExternalLink,
  Copy,
  Check,
  Lightbulb,
  AlertCircle,
  CheckCircle,
  XCircle,
  Clock,
  TrendingUp,
  TrendingDown,
  BarChart3,
  PieChart,
  Layers,
  User,
  Mail,
  Phone,
  Globe,
  Hash,
  FileCheck,
  Receipt,
  Truck,
  ShoppingBag,
  Warehouse,
  Calculator,
  Printer,
  Download,
  Send,
  Bell,
  UserCog,
  Building,
  Landmark,
  FolderTree,
  Plus,
  Trash2,
  Edit2,
  Save,
  RefreshCw,
  LogOut,
  Menu,
  Sun,
  Moon,
  Monitor,
  Calendar,
  HardDrive,
  Palette,
} from "lucide-react";
import { Input, Button } from "../../components/common";

// ─── Types ──────────────────────────────────────────────────────────────────
interface KnowledgeArticle {
  id: string;
  title: string;
  category: string;
  icon: React.ReactNode;
  content: React.ReactNode;
  tags: string[];
  author: string;
  updatedAt: string;
  isNew?: boolean;
}

interface Category {
  id: string;
  label: string;
  icon: React.ReactNode;
  description: string;
}

// ─── Article Content Components ──────────────────────────────────────────────

const ArticleGettingStarted = () => (
  <div className="space-y-6">
    <p className="text-text-light">
      Welcome to the MIVA Prestige Ent - Hydraulic Management System! This guide will help you get started with the platform.
    </p>

    <div className="bg-primary-5 border border-primary-20 rounded-lg p-4">
      <h4 className="font-semibold text-text flex items-center gap-2">
        <Lightbulb className="w-4 h-4 text-primary" />
        Quick Start
      </h4>
      <ol className="mt-2 text-sm text-text-light space-y-2 list-decimal list-inside">
        <li>Log in with your credentials</li>
        <li>Select or create an organisation</li>
        <li>Add your first branch location</li>
        <li>Start adding inventory items</li>
        <li>Create your first invoice</li>
      </ol>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="border border-border rounded-lg p-4">
        <h4 className="font-medium text-text flex items-center gap-2">
          <User className="w-4 h-4 text-primary" />
          Account Setup
        </h4>
        <p className="text-sm text-text-light mt-2">
          Create your user account, set up your profile, and configure your preferences.
        </p>
      </div>
      <div className="border border-border rounded-lg p-4">
        <h4 className="font-medium text-text flex items-center gap-2">
          <Building2 className="w-4 h-4 text-primary" />
          Organisation Setup
        </h4>
        <p className="text-sm text-text-light mt-2">
          Create your organisation, add branches, and configure business settings.
        </p>
      </div>
    </div>
  </div>
);

const ArticleOrganisations = () => (
  <div className="space-y-6">
    <p className="text-text-light">
      Organisations are the top-level entities in the system. Each organisation can have multiple branches.
    </p>

    <div className="bg-primary-5 border border-primary-20 rounded-lg p-4">
      <h4 className="font-semibold text-text flex items-center gap-2">
        <Building2 className="w-4 h-4 text-primary" />
        Managing Organisations
      </h4>
      <ul className="mt-2 text-sm text-text-light space-y-2 list-disc list-inside">
        <li><strong>Create:</strong> Click "New Organisation" in the management modal</li>
        <li><strong>Edit:</strong> Click the edit icon (✏️) next to any organisation</li>
        <li><strong>Switch:</strong> Use the Entity Switcher in the header</li>
        <li><strong>Delete:</strong> Click the trash icon and confirm deletion</li>
      </ul>
    </div>

    <div className="border border-border rounded-lg p-4">
      <h4 className="font-medium text-text flex items-center gap-2">
        <MapPin className="w-4 h-4 text-primary" />
        Branches
      </h4>
      <p className="text-sm text-text-light mt-2">
        Each organisation can have multiple branches. The first branch is automatically set as the headquarters.
        Branches can have their own contact details and address.
      </p>
    </div>
  </div>
);

const ArticleInventory = () => (
  <div className="space-y-6">
    <p className="text-text-light">
      The inventory module allows you to track all your hydraulic components and supplies.
    </p>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className="border border-border rounded-lg p-4">
        <h4 className="font-medium text-text flex items-center gap-2">
          <Package className="w-4 h-4 text-primary" />
          Add Items
        </h4>
        <p className="text-sm text-text-light mt-2">
          Add new inventory items with details like name, type, unit, quantity, and pricing.
        </p>
      </div>
      <div className="border border-border rounded-lg p-4">
        <h4 className="font-medium text-text flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-primary" />
          Stock Management
        </h4>
        <p className="text-sm text-text-light mt-2">
          Track stock levels, set reorder thresholds, and get notified of low stock items.
        </p>
      </div>
      <div className="border border-border rounded-lg p-4">
        <h4 className="font-medium text-text flex items-center gap-2">
          <Warehouse className="w-4 h-4 text-primary" />
          Bulk Operations
        </h4>
        <p className="text-sm text-text-light mt-2">
          Upload multiple items at once using Excel or JSON templates.
        </p>
      </div>
    </div>

    <div className="bg-amber-5 border border-amber-20 rounded-lg p-4">
      <h4 className="font-semibold text-text flex items-center gap-2">
        <AlertCircle className="w-4 h-4 text-amber-500" />
        Stock Status Indicators
      </h4>
      <ul className="mt-2 text-sm text-text-light space-y-1 list-disc list-inside">
        <li><span className="text-emerald-500">●</span> In Stock - Quantity above threshold</li>
        <li><span className="text-amber-500">●</span> Low Stock - Quantity at or below threshold</li>
        <li><span className="text-rose-500">●</span> Out of Stock - Quantity is zero</li>
      </ul>
    </div>
  </div>
);

const ArticleInvoices = () => (
  <div className="space-y-6">
    <p className="text-text-light">
      Create and manage professional invoices for your customers.
    </p>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="border border-border rounded-lg p-4">
        <h4 className="font-medium text-text flex items-center gap-2">
          <FileText className="w-4 h-4 text-primary" />
          Creating Invoices
        </h4>
        <ul className="mt-2 text-sm text-text-light space-y-1 list-disc list-inside">
          <li>Select a customer or create a walk-in</li>
          <li>Add items from inventory</li>
          <li>Apply discounts and taxes</li>
          <li>Set payment terms</li>
          <li>Save as proforma or finalise</li>
        </ul>
      </div>
      <div className="border border-border rounded-lg p-4">
        <h4 className="font-medium text-text flex items-center gap-2">
          <CreditCard className="w-4 h-4 text-primary" />
          Managing Payments
        </h4>
        <ul className="mt-2 text-sm text-text-light space-y-1 list-disc list-inside">
          <li>Record partial or full payments</li>
          <li>Multiple payment methods: Cash, Mobile Money, Bank, Credit</li>
          <li>Track payment status (Paid, Partial, Unpaid)</li>
          <li>Mark invoices as paid</li>
        </ul>
      </div>
    </div>

    <div className="bg-primary-5 border border-primary-20 rounded-lg p-4">
      <h4 className="font-semibold text-text flex items-center gap-2">
        <Printer className="w-4 h-4 text-primary" />
        Invoice Actions
      </h4>
      <div className="mt-2 grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
        <span className="px-2 py-1 bg-card rounded border border-border text-center">Print PDF</span>
        <span className="px-2 py-1 bg-card rounded border border-border text-center">Download</span>
        <span className="px-2 py-1 bg-card rounded border border-border text-center">Email</span>
        <span className="px-2 py-1 bg-card rounded border border-border text-center">Duplicate</span>
      </div>
    </div>
  </div>
);

const ArticleExpenses = () => (
  <div className="space-y-6">
    <p className="text-text-light">
      Track and manage all business expenses efficiently.
    </p>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className="border border-border rounded-lg p-4">
        <h4 className="font-medium text-text flex items-center gap-2">
          <Plus className="w-4 h-4 text-primary" />
          Add Expenses
        </h4>
        <p className="text-sm text-text-light mt-2">
          Record expenses with title, amount, category, and payment method.
        </p>
      </div>
      <div className="border border-border rounded-lg p-4">
        <h4 className="font-medium text-text flex items-center gap-2">
          <Clock className="w-4 h-4 text-primary" />
          Track Status
        </h4>
        <p className="text-sm text-text-light mt-2">
          Monitor expense status: Pending or Paid. Mark expenses as paid when settled.
        </p>
      </div>
      <div className="border border-border rounded-lg p-4">
        <h4 className="font-medium text-text flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-primary" />
          Analytics
        </h4>
        <p className="text-sm text-text-light mt-2">
          View expense trends, category breakdowns, and monthly summaries.
        </p>
      </div>
    </div>

    <div className="border border-border rounded-lg p-4">
      <h4 className="font-medium text-text flex items-center gap-2">
        <PieChart className="w-4 h-4 text-primary" />
        Expense Categories
      </h4>
      <div className="mt-2 flex flex-wrap gap-2">
        {['Office Supplies', 'Utilities', 'Rent', 'Salaries', 'Marketing', 'Transport', 'Equipment', 'Food & Drinks', 'Software', 'Maintenance', 'Insurance', 'Travel', 'Training', 'Other'].map(cat => (
          <span key={cat} className="text-xs px-2 py-1 bg-card border border-border rounded-full">{cat}</span>
        ))}
      </div>
    </div>
  </div>
);

const ArticleDashboard = () => (
  <div className="space-y-6">
    <p className="text-text-light">
      The dashboard provides a comprehensive overview of your business performance.
    </p>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="border border-border rounded-lg p-4">
        <h4 className="font-medium text-text flex items-center gap-2">
          <Building2 className="w-4 h-4 text-primary" />
          Entity & Branch Filtering
        </h4>
        <p className="text-sm text-text-light mt-2">
          Use the Entity Switcher in the header to filter data by organisation or specific branch.
        </p>
      </div>
      <div className="border border-border rounded-lg p-4">
        <h4 className="font-medium text-text flex items-center gap-2">
          <Calendar className="w-4 h-4 text-primary" />
          Date Range Filter
        </h4>
        <p className="text-sm text-text-light mt-2">
          Filter dashboard data by date range to view specific periods.
        </p>
      </div>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
      <div className="bg-card border border-border p-3 text-center">
        <p className="text-xs text-text-light">Revenue</p>
        <p className="text-lg font-bold text-text">GHS 0.00</p>
      </div>
      <div className="bg-card border border-border p-3 text-center">
        <p className="text-xs text-text-light">Inventory Value</p>
        <p className="text-lg font-bold text-text">GHS 0.00</p>
      </div>
      <div className="bg-card border border-border p-3 text-center">
        <p className="text-xs text-text-light">Expenses</p>
        <p className="text-lg font-bold text-text">GHS 0.00</p>
      </div>
      <div className="bg-card border border-border p-3 text-center">
        <p className="text-xs text-text-light">Net Profit</p>
        <p className="text-lg font-bold text-text">GHS 0.00</p>
      </div>
    </div>

    <div className="bg-primary-5 border border-primary-20 rounded-lg p-4">
      <h4 className="font-semibold text-text flex items-center gap-2">
        <RefreshCw className="w-4 h-4 text-primary" />
        Refresh Data
      </h4>
      <p className="text-sm text-text-light mt-1">
        Click the refresh button to update dashboard data with the latest information.
      </p>
    </div>
  </div>
);

const ArticleUsers = () => (
  <div className="space-y-6">
    <p className="text-text-light">
      Manage user accounts and access permissions for your team.
    </p>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="border border-border rounded-lg p-4">
        <h4 className="font-medium text-text flex items-center gap-2">
          <Users className="w-4 h-4 text-primary" />
          User Roles
        </h4>
        <ul className="mt-2 text-sm text-text-light space-y-1">
          <li><strong>Super Admin:</strong> Full system access</li>
          <li><strong>Admin:</strong> Manage users, inventory, invoices</li>
          <li><strong>Sales:</strong> Create and manage invoices</li>
          <li><strong>Technician:</strong> Manage inventory and assemblies</li>
          <li><strong>Viewer:</strong> Read-only access</li>
        </ul>
      </div>
      <div className="border border-border rounded-lg p-4">
        <h4 className="font-medium text-text flex items-center gap-2">
          <Shield className="w-4 h-4 text-primary" />
          Permissions
        </h4>
        <ul className="mt-2 text-sm text-text-light space-y-1 list-disc list-inside">
          <li>Edit/Delete Inventory</li>
          <li>Create/Edit/Delete Invoices</li>
          <li>Build Assemblies</li>
          <li>Manage Users</li>
          <li>View Reports</li>
          <li>Manage Settings</li>
        </ul>
      </div>
    </div>

    <div className="bg-amber-5 border border-amber-20 rounded-lg p-4">
      <h4 className="font-semibold text-text flex items-center gap-2">
        <AlertCircle className="w-4 h-4 text-amber-500" />
        Entity & Branch Access
      </h4>
      <p className="text-sm text-text-light mt-1">
        Users can be assigned to organisations (all branches) or specific branches for granular access control.
      </p>
    </div>
  </div>
);

const ArticleSettings = () => (
  <div className="space-y-6">
    <p className="text-text-light">
      Configure your organisation settings and preferences.
    </p>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className="border border-border rounded-lg p-4">
        <h4 className="font-medium text-text flex items-center gap-2">
          <Building2 className="w-4 h-4 text-primary" />
          Company Settings
        </h4>
        <ul className="mt-2 text-sm text-text-light space-y-1 list-disc list-inside">
          <li>Organisation name</li>
          <li>Contact details</li>
          <li>Address information</li>
          <li>Registration & Tax IDs</li>
          <li>Currency</li>
        </ul>
      </div>
      <div className="border border-border rounded-lg p-4">
        <h4 className="font-medium text-text flex items-center gap-2">
          <Calculator className="w-4 h-4 text-primary" />
          Tax Settings
        </h4>
        <ul className="mt-2 text-sm text-text-light space-y-1 list-disc list-inside">
          <li>VAT rate</li>
          <li>NHIL rate</li>
          <li>GETFund rate</li>
          <li>COVID-19 Levy</li>
          <li>Enable/Disable each tax</li>
        </ul>
      </div>
      <div className="border border-border rounded-lg p-4">
        <h4 className="font-medium text-text flex items-center gap-2">
          <FileText className="w-4 h-4 text-primary" />
          Invoice Settings
        </h4>
        <ul className="mt-2 text-sm text-text-light space-y-1 list-disc list-inside">
          <li>Invoice prefix</li>
          <li>Footer text</li>
          <li>Watermark</li>
        </ul>
      </div>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="border border-border rounded-lg p-4">
        <h4 className="font-medium text-text flex items-center gap-2">
          <Palette className="w-4 h-4 text-primary" />
          Theme
        </h4>
        <p className="text-sm text-text-light mt-2">
          Choose between Light, Dark, or System theme.
        </p>
        <div className="mt-2 flex gap-2">
          <span className="px-2 py-1 bg-white border border-border rounded text-xs">Light</span>
          <span className="px-2 py-1 bg-slate-800 border border-border rounded text-xs text-white">Dark</span>
          <span className="px-2 py-1 bg-card border border-border rounded text-xs">System</span>
        </div>
      </div>
      <div className="border border-border rounded-lg p-4">
        <h4 className="font-medium text-text flex items-center gap-2">
          <HardDrive className="w-4 h-4 text-primary" />
          Backup
        </h4>
        <p className="text-sm text-text-light mt-2">
          Backup your data to a USB drive as Excel files.
        </p>
        <Button className="mt-2" size="sm" variant="outline">
          <Download className="w-4 h-4 mr-1" />
          Backup Now
        </Button>
      </div>
    </div>
  </div>
);

// ─── Knowledge Base Data ────────────────────────────────────────────────────

const knowledgeData: KnowledgeArticle[] = [
  {
    id: "getting-started",
    title: "Getting Started",
    category: "Overview",
    icon: <BookOpen className="w-4 h-4" />,
    content: <ArticleGettingStarted />,
    tags: ["overview", "setup", "quick-start"],
    author: "System Admin",
    updatedAt: "2026-07-01",
    isNew: true,
  },
  {
    id: "organisations",
    title: "Organisations & Branches",
    category: "Management",
    icon: <Building2 className="w-4 h-4" />,
    content: <ArticleOrganisations />,
    tags: ["organisations", "branches", "management"],
    author: "System Admin",
    updatedAt: "2026-07-01",
  },
  {
    id: "inventory",
    title: "Inventory Management",
    category: "Operations",
    icon: <Package className="w-4 h-4" />,
    content: <ArticleInventory />,
    tags: ["inventory", "stock", "products"],
    author: "System Admin",
    updatedAt: "2026-07-01",
  },
  {
    id: "invoices",
    title: "Invoicing",
    category: "Operations",
    icon: <FileText className="w-4 h-4" />,
    content: <ArticleInvoices />,
    tags: ["invoices", "payments", "billing"],
    author: "System Admin",
    updatedAt: "2026-07-01",
  },
  {
    id: "expenses",
    title: "Expense Tracking",
    category: "Financial",
    icon: <DollarSign className="w-4 h-4" />,
    content: <ArticleExpenses />,
    tags: ["expenses", "tracking", "financial"],
    author: "System Admin",
    updatedAt: "2026-07-01",
  },
  {
    id: "dashboard",
    title: "Dashboard & Analytics",
    category: "Analytics",
    icon: <BarChart3 className="w-4 h-4" />,
    content: <ArticleDashboard />,
    tags: ["dashboard", "analytics", "reports"],
    author: "System Admin",
    updatedAt: "2026-07-01",
  },
  {
    id: "users",
    title: "User Management",
    category: "Administration",
    icon: <Users className="w-4 h-4" />,
    content: <ArticleUsers />,
    tags: ["users", "roles", "permissions"],
    author: "System Admin",
    updatedAt: "2026-07-01",
  },
  {
    id: "settings",
    title: "Settings & Configuration",
    category: "Administration",
    icon: <Settings className="w-4 h-4" />,
    content: <ArticleSettings />,
    tags: ["settings", "configuration", "preferences"],
    author: "System Admin",
    updatedAt: "2026-07-01",
  },
];

// ─── Categories ─────────────────────────────────────────────────────────────

const categories: Category[] = [
  { id: "all", label: "All Articles", icon: <BookOpen className="w-4 h-4" />, description: "All knowledge base articles" },
  { id: "Overview", label: "Overview", icon: <HelpCircle className="w-4 h-4" />, description: "Getting started and overview" },
  { id: "Management", label: "Management", icon: <Building2 className="w-4 h-4" />, description: "Organisation and branch management" },
  { id: "Operations", label: "Operations", icon: <Package className="w-4 h-4" />, description: "Inventory and invoicing" },
  { id: "Financial", label: "Financial", icon: <DollarSign className="w-4 h-4" />, description: "Expenses and financial tracking" },
  { id: "Analytics", label: "Analytics", icon: <BarChart3 className="w-4 h-4" />, description: "Dashboard and reports" },
  { id: "Administration", label: "Administration", icon: <Shield className="w-4 h-4" />, description: "Users and settings" },
];

// ─── Main Component ──────────────────────────────────────────────────────────

const KnowledgeBase: React.FC = () => {
  usePageTitle("Knowledge Base");

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedArticle, setSelectedArticle] = useState<KnowledgeArticle | null>(null);
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());
  const [copied, setCopied] = useState(false);

  // ── Filtered Articles ─────────────────────────────────────────────────────

  const filteredArticles = useMemo(() => {
    return knowledgeData.filter(article => {
      const matchesSearch = article.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        article.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase())) ||
        article.category.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = selectedCategory === "all" || article.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [searchQuery, selectedCategory]);

  // ── Get Category Icon ─────────────────────────────────────────────────────

  const getCategoryIcon = (categoryName: string) => {
    const found = categories.find(c => c.label === categoryName);
    return found?.icon || <HelpCircle className="w-4 h-4" />;
  };

  // ── Toggle Section ────────────────────────────────────────────────────────

  const toggleSection = (id: string) => {
    setExpandedSections(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // ── Copy Link ─────────────────────────────────────────────────────────────

  const copyLink = (articleId: string) => {
    const url = `${window.location.origin}/knowledge-base?article=${articleId}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // ── Set Initial Article from URL ─────────────────────────────────────────

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const articleId = params.get('article');
    if (articleId) {
      const article = knowledgeData.find(a => a.id === articleId);
      if (article) setSelectedArticle(article);
    }
  }, []);

  return (
    <div className="h-full bg-background">
      <div className="max-w-7xl mx-auto px-4 py-6">

        {/* ── Header ───────────────────────────────────────────────────────── */}

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <BookOpen className="w-6 h-6 text-primary" />
              <h1 className="text-2xl font-bold text-text">Knowledge Base</h1>
            </div>
            <p className="text-text-light text-sm mt-1">
              Find answers, guides, and documentation for using the MIVA Prestige Ent system
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-text-light">
              {knowledgeData.length} articles
            </span>
          </div>
        </div>

        {/* ── Search & Filter ──────────────────────────────────────────────── */}

        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="flex-1">
            <Input
              type="search"
              placeholder="Search articles..."
              value={searchQuery}
              onChange={setSearchQuery}
              prefixIcon={<Search size={16} />}
            />
          </div>
          <div className="flex gap-2 overflow-x-auto pb-2">
            {categories.map(cat => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors flex items-center gap-1.5 ${
                  selectedCategory === cat.id
                    ? 'bg-primary text-white'
                    : 'bg-card border border-border text-text-light hover:bg-white/5'
                }`}
              >
                {cat.icon}
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* ── Main Content ────────────────────────────────────────────────── */}

        <div className="flex flex-col lg:flex-row gap-6">
          {/* ── Sidebar ────────────────────────────────────────────────────── */}

          <div className="lg:w-80 flex-shrink-0">
            <div className="bg-card border border-border rounded-xl overflow-hidden sticky top-6">
              <div className="px-4 py-3 border-b border-border">
                <h3 className="text-sm font-semibold text-text">Articles</h3>
                <p className="text-xs text-text-light">
                  {filteredArticles.length} {filteredArticles.length === 1 ? 'result' : 'results'}
                </p>
              </div>
              <div className="max-h-[600px] overflow-y-auto p-2 space-y-1">
                {filteredArticles.length === 0 ? (
                  <div className="text-center py-8">
                    <HelpCircle className="w-8 h-8 text-text-light/30 mx-auto mb-2" />
                    <p className="text-sm text-text-light">No articles found</p>
                    <p className="text-xs text-text-light/50">Try adjusting your search</p>
                  </div>
                ) : (
                  filteredArticles.map(article => (
                    <button
                      key={article.id}
                      onClick={() => setSelectedArticle(article)}
                      className={`w-full text-left px-3 py-2 rounded-lg transition-colors ${
                        selectedArticle?.id === article.id
                          ? 'bg-primary/10 text-primary'
                          : 'hover:bg-white/5 text-text-light'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-text-light/50">{article.icon}</span>
                        <span className="text-sm font-medium flex-1 truncate">{article.title}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[10px] text-text-light/50">{article.category}</span>
                        {article.isNew && (
                          <span className="text-[8px] px-1.5 py-0.5 bg-primary/20 text-primary rounded-full">New</span>
                        )}
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* ── Article Content ───────────────────────────────────────────── */}

          <div className="flex-1 min-w-0">
            {selectedArticle ? (
              <div className="bg-card border border-border rounded-xl overflow-hidden">
                {/* Article Header */}
                <div className="px-6 py-4 border-b border-border">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-text-light/50">{selectedArticle.icon}</span>
                        <h2 className="text-xl font-bold text-text">{selectedArticle.title}</h2>
                        {selectedArticle.isNew && (
                          <span className="text-[10px] px-2 py-0.5 bg-primary/20 text-primary rounded-full">New</span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 mt-1">
                        <span className="text-xs text-text-light/50">{selectedArticle.category}</span>
                        <span className="text-xs text-text-light/30">•</span>
                        <span className="text-xs text-text-light/50">Updated {selectedArticle.updatedAt}</span>
                        <span className="text-xs text-text-light/30">•</span>
                        <span className="text-xs text-text-light/50">By {selectedArticle.author}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button
                        onClick={() => copyLink(selectedArticle.id)}
                        className="p-2 rounded-lg hover:bg-white/5 transition-colors text-text-light/50 hover:text-text-light"
                        title="Copy link"
                      >
                        {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                      </button>
                      <button
                        onClick={() => window.open(`/knowledge-base?article=${selectedArticle.id}`, '_blank')}
                        className="p-2 rounded-lg hover:bg-white/5 transition-colors text-text-light/50 hover:text-text-light"
                        title="Open in new tab"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {selectedArticle.tags.map(tag => (
                      <span key={tag} className="text-[9px] px-2 py-0.5 bg-white/5 rounded-full text-text-light/50">
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Article Body */}
                <div className="px-6 py-6 prose prose-sm prose-invert max-w-none">
                  {selectedArticle.content}
                </div>

                {/* Article Footer */}
                <div className="px-6 py-3 border-t border-border bg-white/5">
                  <div className="flex items-center justify-between text-xs text-text-light/50">
                    <span>Was this article helpful?</span>
                    <div className="flex items-center gap-2">
                      <button className="px-3 py-1 bg-white/5 hover:bg-white/10 rounded transition-colors">👍 Yes</button>
                      <button className="px-3 py-1 bg-white/5 hover:bg-white/10 rounded transition-colors">👎 No</button>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-card border border-border rounded-xl p-12 text-center">
                <BookOpen className="w-16 h-16 text-text-light/20 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-text">Select an Article</h3>
                <p className="text-text-light text-sm mt-2 max-w-md mx-auto">
                  Choose an article from the sidebar to view its content. Browse by category or use the search to find what you need.
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {categories.slice(0, 4).map(cat => (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedCategory(cat.id)}
                      className="px-3 py-1.5 rounded-full text-xs bg-card border border-border text-text-light hover:bg-white/5 transition-colors flex items-center gap-1.5"
                    >
                      {cat.icon}
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── Related Articles ────────────────────────────────────────────── */}

        {selectedArticle && (
          <div className="mt-8">
            <h3 className="text-sm font-semibold text-text mb-3">Related Articles</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {knowledgeData
                .filter(a => a.id !== selectedArticle.id && a.category === selectedArticle.category)
                .slice(0, 3)
                .map(article => (
                  <button
                    key={article.id}
                    onClick={() => setSelectedArticle(article)}
                    className="bg-card border border-border rounded-xl p-4 text-left hover:border-primary/30 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-text-light/50">{article.icon}</span>
                      <span className="text-sm font-medium text-text">{article.title}</span>
                    </div>
                    <p className="text-xs text-text-light/50 mt-1">{article.category}</p>
                  </button>
                ))}
            </div>
          </div>
        )}

        {/* ── Footer ──────────────────────────────────────────────────────── */}

        <div className="mt-8 pt-6 border-t border-border text-center">
          <p className="text-xs text-text-light/50">
            MIVA Prestige Ent - Hydraulic Management System v1.0 • Need more help?{' '}
            <a href="#" className="text-primary hover:underline">Contact Support</a>
          </p>
        </div>
      </div>
    </div>
  );
};

export default KnowledgeBase;