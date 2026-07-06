import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";

// Lazy load page components
const Dashboard = React.lazy(() => import("./dashboard/Dashboard"));
const Suppliers = React.lazy(() => import("./suppliers/Suppliers"));
const Inventory = React.lazy(() => import("./inventory/Inventory"));
const Invoicing = React.lazy(() => import("./invoicing/Invoicing"));
const CreateInvoice = React.lazy(() => import("./invoicing/CreateInvoice"));
const SettingsPage = React.lazy(() => import("./settings/Settings"));
const InvoiceDetails = React.lazy(() => import("./invoicing/InvoiceDetails"));
const Customers = React.lazy(() => import("./customers/Customers"));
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

      <Route path="/suppliers" element={<Suppliers />} />
      <Route path="/customers" element={<Customers />} />

      <Route path="/inventory" element={<Inventory />} />

      <Route path="/invoices" element={<Invoicing />} />
      <Route path="/invoices/create" element={<CreateInvoice />} />
      <Route path="/invoices/:id" element={<InvoiceDetails />} />
      <Route path="/invoices/edit/:id" element={<CreateInvoice />} />
      <Route path="/notifications" element={<Notifications />} />
      <Route path="/expenses" element={<ExpenseTracker />} />

      <Route path="/team" element={<Users />} />

      <Route path="/settings" element={<SettingsPage />} />
      <Route path="/settings/profile" element={<UserProfile />} />
      <Route path="/knowledge-base" element={<KnowledgeBase />} />
      {/* Catch all route for protected pages */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};

export default PagesRoutes;
