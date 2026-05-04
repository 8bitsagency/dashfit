import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { MemberAuthProvider, useMemberAuth } from './context/MemberAuthContext';
import { canAccess } from './utils/permissions';
import Layout from './components/layout/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Members from './pages/Members';
import Payments from './pages/Payments';
import Access from './pages/Access';
import Inventory from './pages/Inventory';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import Plans from './pages/Plans';
import Expenses from './pages/Expenses';
import Routines from './pages/Routines';
import Classes from './pages/Classes';
import Staff from './pages/Staff';
import Sales from './pages/Sales';
import DailyClosing from './pages/DailyClosing';
import LandingPage from './pages/LandingPage';
import DashFitLanding from './pages/DashFitLanding';

// Admin imports
import AdminLayout from './components/layout/AdminLayout';
import TenantList from './pages/admin/TenantList';
import TenantForm from './pages/admin/TenantForm';
import TenantSetupWizard from './pages/admin/TenantSetupWizard';

// Portal imports
import PortalLayout from './components/portal/PortalLayout';
import PortalLogin from './pages/portal/PortalLogin';
import PortalHome from './pages/portal/PortalHome';
import PortalClasses from './pages/portal/PortalClasses';
import PortalRoutines from './pages/portal/PortalRoutines';
import PortalRoutineDetail from './pages/portal/PortalRoutineDetail';
import PortalProgress from './pages/portal/PortalProgress';
import PortalAccount from './pages/portal/PortalAccount';
import PortalPayments from './pages/portal/PortalPayments';

function ProtectedRoute({ children, section }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-500">Cargando...</div>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  if (section && !canAccess(user.role, section)) return <Navigate to="/dashboard" replace />;
  return children;
}

function RoleRoute({ section, children }) {
  const { user } = useAuth();
  if (!canAccess(user?.role, section)) return <Navigate to="/dashboard" replace />;
  return children;
}

function MemberProtectedRoute({ children }) {
  const { member, loading } = useMemberAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-950">
        <div className="text-primary-400 text-xl font-bold">DashFit</div>
      </div>
    );
  }

  if (!member) return <Navigate to="/app/login" replace />;
  return children;
}

function PortalRoutes() {
  const { member, loading } = useMemberAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-950">
        <div className="text-primary-400 text-xl font-bold">DashFit</div>
      </div>
    );
  }

  return (
    <Routes>
      <Route path="login" element={member ? <Navigate to="/app" replace /> : <PortalLogin />} />
      <Route element={<MemberProtectedRoute><PortalLayout /></MemberProtectedRoute>}>
        <Route index element={<PortalHome />} />
        <Route path="classes" element={<PortalClasses />} />
        <Route path="routines" element={<PortalRoutines />} />
        <Route path="routines/:id" element={<PortalRoutineDetail />} />
        <Route path="progress" element={<PortalProgress />} />
        <Route path="account" element={<PortalAccount />} />
        <Route path="payments" element={<PortalPayments />} />
      </Route>
      <Route path="*" element={<Navigate to="/app" replace />} />
    </Routes>
  );
}

export default function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900">
        <h1 className="text-3xl font-bold text-primary-400">DashFit</h1>
      </div>
    );
  }

  const defaultRoute = user?.role === 'superadmin' ? '/admin' : '/dashboard';

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to={defaultRoute} replace /> : <Login />} />
      <Route
        path="/app/*"
        element={
          <MemberAuthProvider>
            <PortalRoutes />
          </MemberAuthProvider>
        }
      />
      {/* Super admin routes */}
      <Route
        element={
          <ProtectedRoute section="admin">
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/admin" element={<TenantList />} />
        <Route path="/admin/tenants/setup" element={<TenantSetupWizard />} />
        <Route path="/admin/tenants/new" element={<TenantForm />} />
        <Route path="/admin/tenants/:id" element={<TenantForm />} />
      </Route>
      {/* Landing for unauthenticated users, dashboard for authenticated */}
      <Route path="/" element={user ? <Navigate to="/dashboard" replace /> : <DashFitLanding />} />
      {/* Gym management routes */}
      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/members" element={<RoleRoute section="members"><Members /></RoleRoute>} />
        <Route path="/payments" element={<RoleRoute section="payments"><Payments /></RoleRoute>} />
        <Route path="/access" element={<RoleRoute section="access"><Access /></RoleRoute>} />
        <Route path="/inventory" element={<RoleRoute section="inventory"><Inventory /></RoleRoute>} />
        <Route path="/sales" element={<RoleRoute section="sales"><Sales /></RoleRoute>} />
        <Route path="/daily-closing" element={<RoleRoute section="daily-closing"><DailyClosing /></RoleRoute>} />
        <Route path="/reports" element={<RoleRoute section="reports"><Reports /></RoleRoute>} />
        <Route path="/plans" element={<RoleRoute section="plans"><Plans /></RoleRoute>} />
        <Route path="/routines" element={<RoleRoute section="routines"><Routines /></RoleRoute>} />
        <Route path="/classes" element={<RoleRoute section="classes"><Classes /></RoleRoute>} />
        <Route path="/expenses" element={<RoleRoute section="expenses"><Expenses /></RoleRoute>} />
        <Route path="/staff" element={<RoleRoute section="staff"><Staff /></RoleRoute>} />
        <Route path="/settings" element={<RoleRoute section="settings"><Settings /></RoleRoute>} />
      </Route>
      <Route path="/gym/:slug" element={<LandingPage />} />
      <Route path="*" element={<Navigate to={user ? defaultRoute : '/'} replace />} />
    </Routes>
  );
}
