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
import { UserPage } from './pages/system/UserPage';
import { RolePage } from './pages/system/RolePage';
import { MenuPage } from './pages/system/MenuPage';
import { DeptPage } from './pages/system/DeptPage';
import { OrgPage } from './pages/system/OrgPage';
import { PostPage } from './pages/system/PostPage';
import { DictPage } from './pages/system/DictPage';
import { ConfigPage } from './pages/system/ConfigPage';
import { NoticePage } from './pages/system/NoticePage';
import { LoginLogPage, OperLogPage } from './pages/system/LogPage';
import { FilePage } from './pages/system/FilePage';
import { ClientPage } from './pages/system/ClientPage';
import { ApiKeyPage } from './pages/system/ApiKeyPage';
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
            <Route path="/system/user" element={<RequirePath path="/system/user"><UserPage /></RequirePath>} />
            <Route path="/system/role" element={<RequirePath path="/system/role"><RolePage /></RequirePath>} />
            <Route path="/system/menu" element={<RequirePath path="/system/menu"><MenuPage /></RequirePath>} />
            <Route path="/system/dept" element={<RequirePath path="/system/dept"><DeptPage /></RequirePath>} />
            <Route path="/system/org" element={<RequirePath path="/system/org"><OrgPage /></RequirePath>} />
            <Route path="/system/post" element={<RequirePath path="/system/post"><PostPage /></RequirePath>} />
            <Route path="/system/dict" element={<RequirePath path="/system/dict"><DictPage /></RequirePath>} />
            <Route path="/system/config" element={<RequirePath path="/system/config"><ConfigPage /></RequirePath>} />
            <Route path="/system/notice" element={<RequirePath path="/system/notice"><NoticePage /></RequirePath>} />
            <Route path="/system/log/oper" element={<RequirePath path="/system/log/oper"><OperLogPage /></RequirePath>} />
            <Route path="/system/log/login" element={<RequirePath path="/system/log/login"><LoginLogPage /></RequirePath>} />
            <Route path="/system/file" element={<RequirePath path="/system/file"><FilePage /></RequirePath>} />
            <Route path="/system/client" element={<RequirePath path="/system/client"><ClientPage /></RequirePath>} />
            <Route path="/system/apikey" element={<RequirePath path="/system/apikey"><ApiKeyPage /></RequirePath>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
        <ToastViewport />
      </AppProvider>
    </BrowserRouter>
  );
}
