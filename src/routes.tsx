// src/IRoutes.tsx
import { lazy, Suspense } from "react";
import {
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
import CommonLayout from "./components/layouts/CommonLayout";
import FullLayout from "./components/layouts/FullLayout";
import Loader from "./components/common/Loader";
import { useStore } from "./core/contexts/StoreProvider";


const AuthRoutes = lazy(() => import("./pages/auth/AuthRoutes"));
const PagesRoutes = lazy(() => import("./pages/PageRoutes"));
const CreateAdmin = lazy(() => import("./pages/auth/CreateAdmin"));

const ScreenLoader = () => (
  <div className="flex items-center justify-center min-h-screen bg-[#0F172A]">
    <Loader />
  </div>
);

// ─── AdminGuard ────────────────────────────────────────────────────────────────
const AdminGuard = ({ children }: { children: React.ReactNode }) => {
  const { adminExists, checkingAdmin, initializationComplete } = useStore();
  const location = useLocation();

  if (!initializationComplete || checkingAdmin) return <ScreenLoader />;

  // Admin already exists — send away from the create-admin page
  // if (adminExists) {
  //   return <Navigate to="/account/login" state={{ from: location }} replace />;
  // }

  return <FullLayout>{children}</FullLayout>;
};

// ─── ProtectedRoute ────────────────────────────────────────────────────────────
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const {
    isAuthenticated, // ← derived state
    initializationComplete,
    adminExists,
    checkingAdmin,
  } = useStore();
  const location = useLocation();

  if (checkingAdmin || !initializationComplete) return <ScreenLoader />;

  if (!adminExists) {
    return <Navigate to="/account/create-admin" replace />;
  }
  
  // if (!isAuthenticated) {
  //   return <Navigate to="/account/login" state={{ from: location }} replace />;
  // }

  return <CommonLayout>{children}</CommonLayout>;
};

// ─── PublicRoute ──────────────────────────────────────────────────────────────
const PublicRoute = ({ children }: { children: React.ReactNode }) => {
  const {
    user,           // ← state, not ref
    isAuthenticated, // ← derived state, not ref
    initializationComplete,
    adminExists,
    checkingAdmin,
  } = useStore();
  const location = useLocation();

  if (!initializationComplete || checkingAdmin) return <ScreenLoader />;

  if (!adminExists && location.pathname !== "/account/create-admin") {
    return <Navigate to="/account/create-admin" replace />;
  }

  if (isAuthenticated) {
    const verified = user?.verified;
    const canCreateOrganisation = user?.role === "admin" || user?.role === "super_admin";
    const hasNoEntities = (user?.entities?.length ?? 0) === 0;

    // Step 1: Must verify first
    if (!verified && location.pathname !== "/account/verify") {
      return <Navigate to="/account/verify" replace />;
    }

    // Step 2: Verified but no entities
    if (verified && hasNoEntities && canCreateOrganisation && location.pathname !== "/account/create-organisation") {
      return <Navigate to="/account/create-organisation" replace />;
    }

 if (verified && hasNoEntities && !canCreateOrganisation && location.pathname !== "/account/access-denied") {
      return <Navigate to="/account/access-denied" replace />;
    }

    // Step 3: Fully set up — redirect away from public routes
    if (verified && !hasNoEntities) {
      return <Navigate to="/dashboard" replace />;
    }
  }

  return <FullLayout>{children}</FullLayout>;
};

// ─── AppRoutes ────────────────────────────────────────────────────────────────
const IRoutes = () => {
  const { initializationComplete, checkingAdmin } = useStore();

  if (!initializationComplete || checkingAdmin) return <ScreenLoader />;

  return (
    <Suspense fallback={<ScreenLoader />}>
      <Routes>
        <Route
          path="/account/create-admin"
          element={
            <AdminGuard>
              <CreateAdmin />
            </AdminGuard>
          }
        />
        <Route
          path="/account/*"
          element={
            <PublicRoute>
              <AuthRoutes />
            </PublicRoute>
          }
        />
        <Route
          path="/*"
          element={
            <ProtectedRoute>
              <PagesRoutes />
            </ProtectedRoute>
          }
        />
      </Routes>
    </Suspense>
  );
};

export default IRoutes;
