import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Layout from "./components/Layout";

import Login from "./pages/Login";
import Register from "./pages/Register";

import CustomerDashboard from "./pages/customer/CustomerDashboard";
import Transfer from "./pages/customer/Transfer";
import Transactions from "./pages/customer/Transactions";

import AnalystDashboard from "./pages/analyst/AnalystDashboard";
import CaseQueue from "./pages/analyst/CaseQueue";
import CaseDetail from "./pages/analyst/CaseDetail";
import AllTransactions from "./pages/analyst/AllTransactions";

import AdminDashboard from "./pages/admin/AdminDashboard";
import Users from "./pages/admin/Users";
import Wallets from "./pages/admin/Wallets";
import Audit from "./pages/admin/Audit";

import AlertsPage from "./pages/shared/AlertsPage";

// Helper: wrap a page in the app shell + role guard.
function Page({ roles, children }: { roles: any; children: React.ReactNode }) {
  return (
    <ProtectedRoute roles={roles}>
      <Layout>{children}</Layout>
    </ProtectedRoute>
  );
}

// Sends a logged-in user to their home dashboard.
function Home() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={`/${user.role}`} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Customer */}
      <Route path="/customer" element={<Page roles={["customer"]}><CustomerDashboard /></Page>} />
      <Route path="/customer/transfer" element={<Page roles={["customer"]}><Transfer /></Page>} />
      <Route path="/customer/transactions" element={<Page roles={["customer"]}><Transactions /></Page>} />

      {/* Analyst */}
      <Route path="/analyst" element={<Page roles={["analyst", "admin"]}><AnalystDashboard /></Page>} />
      <Route path="/analyst/cases" element={<Page roles={["analyst", "admin"]}><CaseQueue /></Page>} />
      <Route path="/analyst/cases/:id" element={<Page roles={["analyst", "admin"]}><CaseDetail /></Page>} />
      <Route path="/analyst/alerts" element={<Page roles={["analyst", "admin"]}><AlertsPage /></Page>} />
      <Route path="/analyst/transactions" element={<Page roles={["analyst", "admin"]}><AllTransactions /></Page>} />

      {/* Admin */}
      <Route path="/admin" element={<Page roles={["admin"]}><AdminDashboard /></Page>} />
      <Route path="/admin/users" element={<Page roles={["admin"]}><Users /></Page>} />
      <Route path="/admin/wallets" element={<Page roles={["admin"]}><Wallets /></Page>} />
      <Route path="/admin/alerts" element={<Page roles={["admin"]}><AlertsPage /></Page>} />
      <Route path="/admin/audit" element={<Page roles={["admin"]}><Audit /></Page>} />

      <Route path="*" element={<Home />} />
    </Routes>
  );
}
