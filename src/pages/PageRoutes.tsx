import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { UserPermissions } from "../core/types";
import { useStore } from "../core/contexts/StoreProvider";

const PermissionRoute: React.FC<{
  permission: keyof UserPermissions;
  children: React.ReactNode;
}> = ({ permission, children }) => {
  const { user } = useStore();
  if (!user?.permissions?.[permission]) {
    return <div className="p-6 text-sm text-text-light">You do not have permission to access this page.</div>;
  }
  return <>{children}</>;
};

// Lazy load page components
const Dashboard = React.lazy(() => import("./dashboard/Dashboard"));
const Suppliers = React.lazy(() => import("./suppliers/Suppliers"));
const Inventory = React.lazy(() => import("./inventory/Inventory"));
const Invoicing = React.lazy(() => import("./invoicing/Invoicing"));
const CreateInvoice = React.lazy(() => import("./invoicing/CreateInvoice"));
const SettingsPage = React.lazy(() => import("./settings/Settings"));
const InvoiceDetails = React.lazy(() => import("./invoicing/InvoiceDetails"));
const Customers = React.lazy(() => import("./customers/Customers"));
const CustomerDetails = React.lazy(() => import("./customers/CustomerDetails"));
const Users = React.lazy(() => import("./team/Users"));
const Notifications = React.lazy(() => import("./notifications/Notifications"));
const ExpenseTracker = React.lazy(() => import("./expenses/ExpenseTracker"));
const KnowledgeBase = React.lazy(() => import("./knowledgebase/KnowledgeBase"));
const UserProfile = React.lazy(() => import("./settings/UserProfile"));

export const PagesRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Root path redirects to store */}
      <Route path="/" element={<Navigate to="/dashboard" replace />} />

      <Route path="/dashboard" element={<Dashboard />} />

      <Route path="/suppliers" element={<PermissionRoute permission="can_view_suppliers"><Suppliers /></PermissionRoute>} />
      <Route path="/customers" element={<Customers />} />
      <Route path="/customers/:id" element={<CustomerDetails />} />

      <Route path="/inventory" element={<PermissionRoute permission="can_view_inventory"><Inventory /></PermissionRoute>} />

      <Route path="/invoices" element={<PermissionRoute permission="can_view_invoices"><Invoicing /></PermissionRoute>} />
      <Route path="/invoices/create" element={<PermissionRoute permission="can_create_invoice"><CreateInvoice /></PermissionRoute>} />
      <Route path="/invoices/:id" element={<PermissionRoute permission="can_view_invoices"><InvoiceDetails /></PermissionRoute>} />
      <Route path="/invoices/edit/:id" element={<PermissionRoute permission="can_edit_invoice"><CreateInvoice /></PermissionRoute>} />
      <Route path="/notifications" element={<PermissionRoute permission="can_view_activity_logs"><Notifications /></PermissionRoute>} />
      <Route path="/expenses" element={<ExpenseTracker />} />

      <Route path="/team" element={<PermissionRoute permission="can_view_users"><Users /></PermissionRoute>} />

      <Route path="/settings" element={<SettingsPage />} />
      <Route path="/settings/profile" element={<UserProfile />} />
      <Route path="/knowledge-base" element={<KnowledgeBase />} />
      {/* Catch all route for protected pages */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};

export default PagesRoutes;
