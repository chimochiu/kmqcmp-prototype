import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { CheckCircle2, Info, TriangleAlert, X } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { AppLayout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { UserDashboard } from './pages/UserDashboard';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { AppsPage } from './pages/AppsPage';
import { ApisPage } from './pages/ApisPage';
import { ApprovalsPage } from './pages/ApprovalsPage';
import { GatewayPage } from './pages/GatewayPage';
import { IdentityPage } from './pages/IdentityPage';
import { AuditPage } from './pages/AuditPage';
import { MenuManagePage } from './pages/system/MenuManagePage';
import { PermissionManagePage } from './pages/system/PermissionManagePage';
import { allowedPathsFor } from './lib/nav';
import { cx } from './lib/utils';

function ToastViewport() {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;
  return (
    <div className="toast-stack" aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => {
        const Icon = toast.tone === 'success' ? CheckCircle2 : toast.tone === 'warning' ? TriangleAlert : Info;
        return (
          <div className={cx('toast', `toast-${toast.tone}`)} key={toast.id} role="status">
            <span className="toast-icon"><Icon size={17} /></span>
            <span>{toast.message}</span>
            <button type="button" onClick={() => dismissToast(toast.id)} aria-label="关闭提示"><X size={15} /></button>
          </div>
        );
      })}
    </div>
  );
}

function ProtectedLayout() {
  const { currentUser } = useApp();
  const location = useLocation();
  if (!currentUser) {
    return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />;
  }
  return <AppLayout />;
}

function LoginRoute() {
  const { currentUser } = useApp();
  if (currentUser) return <Navigate to="/" replace />;
  return <LoginPage />;
}

// 路由守卫按「账号 → 角色 → 菜单权限」放行，而不是写死 admin 角色。
function RequirePath({ path, children }: { path: string; children: ReactNode }) {
  const { currentUser, state } = useApp();
  const allowed = currentUser ? allowedPathsFor(currentUser, state.roles, state.menus) : [];
  if (!allowed.includes(path)) return <Navigate to="/" replace />;
  return <>{children}</>;
}

function RoleHome() {
  const { currentUser } = useApp();
  return currentUser?.role === 'admin' ? <Dashboard /> : <UserDashboard />;
}

// GitHub Pages 部署在子路径时（VITE_BASE=/repo/），路由需要同名 basename。
const routerBasename = import.meta.env.BASE_URL.replace(/\/$/, '');

export default function App() {
  return (
    <BrowserRouter basename={routerBasename || undefined}>
      <AppProvider>
        <Routes>
          <Route path="/login" element={<LoginRoute />} />
          <Route element={<ProtectedLayout />}>
            <Route path="/" element={<RoleHome />} />
            <Route path="/home" element={<RequirePath path="/home"><HomePage /></RequirePath>} />
            <Route path="/apps" element={<RequirePath path="/apps"><AppsPage /></RequirePath>} />
            <Route path="/apis" element={<RequirePath path="/apis"><ApisPage /></RequirePath>} />
            <Route path="/approvals" element={<RequirePath path="/approvals"><ApprovalsPage /></RequirePath>} />
            <Route path="/gateway" element={<RequirePath path="/gateway"><GatewayPage /></RequirePath>} />
            <Route path="/identity" element={<RequirePath path="/identity"><IdentityPage /></RequirePath>} />
            <Route path="/audit" element={<RequirePath path="/audit"><AuditPage /></RequirePath>} />
            <Route path="/system/menu" element={<RequirePath path="/system/menu"><MenuManagePage /></RequirePath>} />
            <Route path="/system/permission" element={<RequirePath path="/system/permission"><PermissionManagePage /></RequirePath>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
        <ToastViewport />
      </AppProvider>
    </BrowserRouter>
  );
}
