import {
  ChevronRight,
  LayoutDashboard,
  ListTodoIcon,
  LogOut,
  SendToBack,
  Settings2Icon,
  UserRoundCogIcon,
  Bell,
  ContrastIcon,
} from "lucide-react";
import React, { useEffect, useCallback } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useStore } from "../../core/contexts/StoreProvider";

// ─── Types ────────────────────────────────────────────────────────────────────
interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  href: string;
  badge?: string | null;
  badgeVariant?: "accent" | "success" | "warning";
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  isMobile: boolean;
}

// ─── Nav Groups Config ────────────────────────────────────────────────────────
const NAV_GROUPS: NavGroup[] = [
  {
    label: "Overview",
    items: [
      {
        id: "dashboard",
        label: "Dashboard",
        icon: <LayoutDashboard size={20} />,
        href: "/dashboard",
        badge: null,
      },
    ],
  },
  {
    label: "Main",
    items: [
      {
        id: "invoice",
        label: "Invoicing",
        icon: <ListTodoIcon size={20} />,
        href: "/invoices",
        badge: null,
        badgeVariant: "warning",
      },
      {
        id: "inventory",
        label: "Inventory",
        icon: <SendToBack size={20} />,
        href: "/inventory",
        badge: null,
        badgeVariant: "success",
      },
    ],
  },
  {
    label: "Business",
    items: [
      {
        id: "customers",
        label: "Customers",
        icon: <UserRoundCogIcon size={20} />,
        href: "/customers",
        badge: null,
      },
      {
        id: "suppliers",
        label: "Suppliers",
        icon: <UserRoundCogIcon size={20} />,
        href: "/suppliers",
        badge: null,
      },
    ],
  },
  {
    label: "Workspace",
    items: [
      {
        id: "teams",
        label: "Team",
        icon: <UserRoundCogIcon size={20} />,
        href: "/team",
        badge: null,
      },
      {
        id: "notifications",
        label: "Notifications",
        icon: <Bell size={20} />,
        href: "/notifications",
        badge: null,
        badgeVariant: "warning",
      },
    ],
  },
  {
    label: "Expense",
    items: [
      {
        id: "expenses",
        label: "Expenses",
        icon: <ContrastIcon size={20} />,
        href: "/expenses",
        badge: null,
      },
    ],
  },
  {
    label: "System",
    items: [
      {
        id: "settings",
        label: "Settings",
        icon: <Settings2Icon size={20} />,
        href: "/settings",
        badge: null,
      },
    ],
  },
];

// ─── Badge Variants ───────────────────────────────────────────────────────────
const badgeStyles: Record<string, string> = {
  accent: "bg-sky-400/15 text-sky-400",
  primary: "bg-primary-10 text-primary",
  success: "bg-emerald-400/15 text-emerald-400",
  warning: "bg-amber-400/15 text-amber-400",
};

// ─── User Footer ──────────────────────────────────────────────────────────────
const UserFooter: React.FC = () => {
  const { user, logout } = useStore();

  const initials = user?.name
    ? user.name
        .split(" ")
        .map((n: string) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "?";

  const roleLabel = user?.role
    ? user.role.charAt(0).toUpperCase() + user.role.slice(1).replace("_", " ")
    : "";

  return (
    <div className="px-3 py-4 border-t border-white/[0.06]">
      <button
        className="flex items-center gap-3 w-full px-3 py-2.5 text-left
          hover:bg-white/[0.05] transition-colors duration-200
          focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60"
      >
        <div
          className="w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center
          bg-gradient-to-br from-sky-400 to-indigo-400 text-white text-xs font-bold"
        >
          {initials}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[13.5px] font-semibold text-text-light truncate">
            {user?.name || "Unknown"}
          </p>
          <p className="text-[11.5px] text-text truncate">{roleLabel}</p>
        </div>
        <span className="text-text-light flex-shrink-0">
          <ChevronRight size={14} />
        </span>
      </button>

      <button
        onClick={() => logout()}
        className="mt-1 flex items-center gap-3 w-full px-3 py-2 text-left
          text-sm text-text-light hover:text-rose-400 hover:bg-rose-400/[0.06]
          transition-colors duration-200
          focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/60"
      >
        <span className="opacity-70">
          <LogOut size={15} />
        </span>
        <span className="text-[13px] font-medium">Sign out</span>
      </button>
    </div>
  );
};

// ─── Sidebar Component ────────────────────────────────────────────────────────
const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose, isMobile }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useStore();

  const hasDashboardAccess = user?.role === "admin" || user?.role === "super_admin";

  const getFilteredNavGroups = useCallback(() => {
    return NAV_GROUPS.map((group) => {
      return {
        ...group,
        items: group.items.filter((item) => {
          if (item.id === "dashboard") return hasDashboardAccess;
          if (item.id === "teams") return !!user?.permissions?.can_view_users;
          if (item.id === "notifications") return !!user?.permissions?.can_view_activity_logs;
          if (item.id === "invoice") return !!user?.permissions?.can_view_invoices;
          if (item.id === "inventory") return !!user?.permissions?.can_view_inventory;
          if (item.id === "suppliers") return !!user?.permissions?.can_view_suppliers;
          if (item.id === "expenses" || item.id === "settings") return hasDashboardAccess;
          return true;
        }),
      };
    }).filter((group) => group.items.length > 0);
  }, [hasDashboardAccess, user?.permissions]);

  const handleNavigation = useCallback(
    (href: string) => {
      if (isMobile) {
        onClose();
      }
      navigate(href);
    },
    [isMobile, onClose, navigate],
  );

  useEffect(() => {
    if (location.pathname === "/dashboard" && !hasDashboardAccess) {
      navigate("/invoices");
    }
  }, [location.pathname, hasDashboardAccess, navigate]);

  const isActive = (href: string) =>
    href === "/"
      ? location.pathname === "/"
      : location.pathname.startsWith(href);

  const filteredNavGroups = getFilteredNavGroups();

  return (
    <>
      {isMobile && (
        <div
          className={[
            "fixed inset-0 z-40",
            "transition-opacity duration-300",
            isOpen
              ? "opacity-100 pointer-events-auto"
              : "opacity-0 pointer-events-none",
          ].join(" ")}
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={[
          "fixed top-16 bottom-0 left-0 z-50 bg-card",
          "w-[260px] flex flex-col",
          "border-r border-border",
          "overflow-y-auto overflow-x-hidden",
          "transition-transform duration-[280ms] ease-[cubic-bezier(0.4,0,0.2,1)]",
          isOpen ? "translate-x-0" : "-translate-x-full",
          isMobile && isOpen ? "shadow-[0_8px_40px_rgba(0,0,0,0.5)]" : "",
        ].join(" ")}
        aria-label="Sidebar navigation"
      >
        {/* Entity Switcher removed - now in Header */}

        <nav className="flex-1 px-3 py-5 flex flex-col gap-7">
          {filteredNavGroups.map((group) => (
            <div key={group.label}>
              <p className="px-2.5 mb-1.5 text-[10.5px] font-semibold tracking-[0.1em] uppercase text-text-light select-none">
                {group.label}
              </p>

              <ul className="flex flex-col gap-0.5">
                {group.items.map((item) => {
                  const active = isActive(item.href);
                  return (
                    <li key={item.id}>
                      <NavLink
                        to={item.href}
                        onClick={(e) => {
                          e.preventDefault();
                          handleNavigation(item.href);
                        }}
                        className={[
                          "flex items-center gap-3 p-3 rounded-lg",
                          "text-sm font-medium w-full",
                          "transition-all duration-200",
                          active
                            ? "bg-primary-30 text-primary shadow-[inset_3px_0_0_var(--primary-color)]"
                            : "text-text hover:bg-white/[0.05] hover:text-primary",
                        ].join(" ")}
                        aria-current={active ? "page" : undefined}
                      >
                        <span
                          className={[
                            "flex-shrink-0",
                            active ? "opacity-100" : "opacity-70",
                          ].join(" ")}
                        >
                          {item.icon}
                        </span>
                        <span className="flex-1 truncate">{item.label}</span>
                        {item.badge && (
                          <span
                            className={[
                              "text-[10px] font-bold px-1.5 py-0.5 rounded-full",
                              badgeStyles[item.badgeVariant ?? "accent"],
                            ].join(" ")}
                          >
                            {item.badge}
                          </span>
                        )}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <UserFooter />
      </aside>
    </>
  );
};

export default Sidebar;