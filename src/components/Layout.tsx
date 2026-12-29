import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { allowedPathsFor, navigationFor, pageFor } from '../lib/nav';
import { cx } from '../lib/utils';
import type { Account, UserRole } from '../types';
import { Avatar, Badge, Modal } from './ui';
import { CommandPalette } from './CommandPalette';

export function BrandMark({ small = false }: { small?: boolean }) {
  return (
    <span className={cx('brand-symbol', small && 'brand-symbol-small')} aria-hidden="true">
      <img src={`${import.meta.env.BASE_URL}brand-logo.webp`} alt="" draggable={false} />
    </span>
  );
}

const roleLabel = (role: UserRole) => (role === 'admin' ? '平台管理员' : '普通用户');

function RySidebar({
  user,
  allowedPaths,
  collapsed,
  mobileOpen,
  onClose,
}: {
  user: Account;
  allowedPaths: string[];
  collapsed: boolean;
  mobileOpen: boolean;
  onClose: () => void;
}) {
  const { state, resetDemo, toast } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const groups = navigationFor(user.role, allowedPaths);
  const [subOpen, setSubOpen] = useState<Record<string, boolean>>({});
  const pendingCount = state.approvals.filter(
    (approval) => approval.status === 'pending' && (user.role === 'admin' || approval.applicant === user.name),
  ).length;

  useEffect(() => {
    onClose();
    // Close the mobile drawer after a route change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  const handleReset = () => {
    resetDemo();
    navigate('/login');
    toast('演示数据已恢复到初始状态，请重新登录');
  };

  return (
    <>
      {mobileOpen && <div className="ry-sidebar-scrim" onClick={onClose} aria-hidden="true" />}
      <aside
        className={cx('ry-sidebar', collapsed && 'is-collapsed', mobileOpen && 'is-mobile-open')}
        aria-label="主导航"
      >
        <div className="ry-logo">
          <BrandMark small={collapsed} />
          {!collapsed && (
            <div className="ry-logo-copy">
              <strong>KMQCMP</strong>
              <span>集团质控管理平台</span>
            </div>
          )}
          <button className="ry-sidebar-close" type="button" onClick={onClose} aria-label="关闭导航">
            <X size={18} />
          </button>
        </div>

        <div className="ry-menu-scroll">
          <nav className="ry-side-nav" aria-label="平台菜单">
            {groups.map((group) => (
              <div className="ry-menu-group" key={group.label}>
                {!collapsed && <div className="ry-menu-label nav-group-label">{group.label}</div>}
                {group.pages.map((page) => {
                  const Icon = page.icon;
                  const isApprovals = page.path === '/approvals';
                  if (page.children) {
                    const childActive = page.children.some((child) => child.path === location.pathname);
                    const open = subOpen[page.name] ?? childActive;
                    if (collapsed) {
                      return page.children.map((child) => {
                        const ChildIcon = child.icon;
                        return (
                          <NavLink
                            key={child.path}
                            to={child.path}
                            title={child.name}
                            aria-label={child.name}
                            className={({ isActive }) => cx('nav-item ry-menu-item', isActive && 'is-active')}
                            onClick={onClose}
                          >
                            <ChildIcon className="ry-menu-icon" size={17} strokeWidth={1.9} />
                          </NavLink>
                        );
                      });
                    }
                    return (
                      <div className="ry-submenu" key={page.path}>
                        <button
                          type="button"
                          className={cx('nav-item ry-menu-item ry-submenu-toggle', childActive && 'is-parent-active', open && 'is-open')}
                          aria-expanded={open}
                          onClick={() => setSubOpen((prev) => ({ ...prev, [page.name]: !open }))}
                        >
                          <Icon className="ry-menu-icon" size={17} strokeWidth={1.9} />
                          <span className="ry-menu-text">{page.name}</span>
                          <ChevronDown className="ry-submenu-chevron" size={15} aria-hidden="true" />
                        </button>
                        {open && (
                          <div className="ry-submenu-list">
                            {page.children.map((child) => {
                              const ChildIcon = child.icon;
                              return (
                                <NavLink
                                  key={child.path}
                                  to={child.path}
                                  aria-label={child.name}
                                  className={({ isActive }) => cx('nav-item ry-menu-item ry-submenu-item', isActive && 'is-active')}
                                  onClick={onClose}
                                >
                                  <ChildIcon className="ry-menu-icon" size={16} strokeWidth={1.9} />
                                  <span className="ry-menu-text">{child.name}</span>
                                </NavLink>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  }
                  return (
                    <NavLink
                      key={page.path}
                      to={page.path}
                      end={page.path === '/'}
                      title={collapsed ? page.name : undefined}
                      aria-label={page.name}
                      className={({ isActive }) => cx('nav-item ry-menu-item', isActive && 'is-active')}
                      onClick={onClose}
                    >
                      <Icon className="ry-menu-icon" size={17} strokeWidth={1.9} />
                      {!collapsed && <span className="ry-menu-text">{page.name}</span>}
                      {isApprovals && pendingCount > 0 && !collapsed && (
                        <span className="nav-count ry-menu-count">{pendingCount}</span>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        <div className="ry-sidebar-foot">
          {!collapsed && (
            <div className="ry-sidebar-trust">
              <ShieldCheck size={13} />
              <span>统一身份认证 · 全链路审计</span>
            </div>
          )}
          <button className="ry-sidebar-reset" type="button" onClick={handleReset} title="重置演示数据">
            <RotateCcw size={13} />
            {!collapsed && <span>重置演示数据</span>}
          </button>
          {!collapsed && <small className="ry-sidebar-version">KMQCMP Prototype v5.4.0</small>}
        </div>
      </aside>
    </>
  );
}

function Topbar({
  user,
  allowedPaths,
  collapsed,
  onToggleSidebar,
  onOpenPalette,
  onOpenHelp,
}: {
  user: Account;
  allowedPaths: string[];
  collapsed: boolean;
  onToggleSidebar: () => void;
  onOpenPalette: () => void;
  onOpenHelp: () => void;
}) {
  const { state, logout, toast } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const page = pageFor(location.pathname, user.role, allowedPaths);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const pending = state.approvals
    .filter(
      (approval) =>
        approval.status === 'pending' && (user.role === 'admin' || approval.applicant === user.name),
    )
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  const openRisks = user.role === 'admin' ? state.riskAlerts.filter((alert) => alert.status === 'open') : [];
  const notificationCount = pending.length + openRisks.length;

  useEffect(() => {
    setNotifOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (notifOpen && notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [notifOpen]);

  const handleLogout = () => {
    logout();
    navigate('/login');
    toast('已安全退出登录', 'info');
  };

  return (
    <header className="ry-navbar">
      <button
        className="ry-hamburger"
        type="button"
        onClick={onToggleSidebar}
        aria-label={collapsed ? '展开侧边栏' : '收起侧边栏'}
        title={collapsed ? '展开侧边栏' : '收起侧边栏'}
      >
        {collapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
      </button>
      <Menu className="ry-mobile-menu-icon" size={19} aria-hidden="true" />

      <nav className="ry-breadcrumb" aria-label="面包屑">
        <NavLink to="/" end>首页</NavLink>
        <ChevronRight size={12} />
        {location.pathname !== '/' && (
          <>
            <span>{page.group}</span>
            <ChevronRight size={12} />
          </>
        )}
        <strong>{page.name}</strong>
      </nav>

      <div className="ry-nav-actions">
        <button className="ry-search-trigger" type="button" onClick={onOpenPalette} aria-label="打开全平台搜索">
          <Search size={15} />
          <span>搜索</span>
          <kbd>⌘ K</kbd>
        </button>

        <span className="ry-env-pill"><i />演示环境</span>

        <div className="ry-notif-wrap" ref={notifRef}>
          <button
            className="ry-icon-btn"
            type="button"
            aria-label={`通知，${notificationCount} 条待处理`}
            aria-expanded={notifOpen}
            onClick={() => setNotifOpen((open) => !open)}
          >
            <Bell size={17} />
            {notificationCount > 0 && <span className="ry-notif-dot" />}
          </button>
          {notifOpen && (
            <div className="ry-dropdown ry-notif-panel">
              <div className="ry-dropdown-head">
                <strong>{user.role === 'admin' ? '待处理提醒' : '我的提醒'}</strong>
                <Badge tone="lime">{notificationCount}</Badge>
              </div>
              {pending.slice(0, 2).map((approval) => (
                <button
                  key={approval.id}
                  type="button"
                  className="ry-notif-item"
                  onClick={() => { setNotifOpen(false); navigate(`/approvals?id=${approval.id}`); }}
                >
                  <span className="ry-notif-icon amber"><ShieldCheck size={15} /></span>
                  <span>
                    <strong>{user.role === 'admin' ? '数据权限申请待审批' : '数据权限申请审批中'}</strong>
                    <small>{approval.applicant} · {approval.id}</small>
                  </span>
                </button>
              ))}
              {openRisks.slice(0, 1).map((risk) => (
                <button
                  key={risk.id}
                  type="button"
                  className="ry-notif-item"
                  onClick={() => { setNotifOpen(false); navigate(`/audit?risk=${risk.id}`); }}
                >
                  <span className="ry-notif-icon orange"><Bell size={15} /></span>
                  <span>
                    <strong>{risk.title}</strong>
                    <small>{risk.time} · 风险提示</small>
                  </span>
                </button>
              ))}
              <div className="ry-dropdown-foot">
                {user.role === 'admin' ? (
                  <>
                    <button type="button" onClick={() => { setNotifOpen(false); navigate('/approvals'); }}>查看全部审批</button>
                    <button type="button" onClick={() => { setNotifOpen(false); navigate('/audit'); }}>前往安全审计</button>
                  </>
                ) : (
                  <>
                    <button type="button" onClick={() => { setNotifOpen(false); navigate('/approvals'); }}>查看我的申请</button>
                    <button type="button" onClick={() => { setNotifOpen(false); navigate('/home'); }}>去应用广场</button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        <button className="ry-icon-btn" type="button" onClick={onOpenHelp} aria-label="原型使用说明">
          <CircleHelp size={17} />
        </button>

        <div className="topbar-identity" role="group" aria-label="当前登录信息">
          <Avatar name={user.name} size={29} color="#e0f5f2" />
          <span className="topbar-identity-copy">
            <strong>{user.name}</strong>
            <small>{user.org} · {roleLabel(user.role)}</small>
          </span>
          <button className="ry-logout" type="button" onClick={handleLogout} aria-label="退出登录" title="退出登录">
            <LogOut size={15} />
          </button>
        </div>
      </div>
    </header>
  );
}

function RyTagsView({ user, allowedPaths }: { user: Account; allowedPaths: string[] }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [tags, setTags] = useState<string[]>(['/']);

  useEffect(() => {
    if (!allowedPaths.includes(location.pathname)) return;
    setTags((current) => (
      current.includes(location.pathname) ? current : [...current, location.pathname].slice(-8)
    ));
    // The allowed paths are derived from the role; roles do not change without a remount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname, user.role, allowedPaths]);

  const closeTag = (path: string, event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    const nextTags = tags.filter((tag) => tag !== path);
    setTags(nextTags.length > 0 ? nextTags : ['/']);
    if (location.pathname === path) navigate(nextTags[nextTags.length - 1] ?? '/');
  };

  return (
    <div className="ry-tags-view" aria-label="已打开页面">
      <div className="ry-tags-scroll">
        {tags.map((path) => {
          const page = pageFor(path, user.role, allowedPaths);
          const active = location.pathname === path;
          return (
            <span className={cx('ry-tag', active && 'is-active')} key={path}>
              <NavLink to={path} end={path === '/'}>{page.name}</NavLink>
              {path !== '/' && (
                <button type="button" aria-label={`关闭 ${page.name}`} onClick={(event) => closeTag(path, event)}>
                  <X size={11} />
                </button>
              )}
            </span>
          );
        })}
      </div>
      <span className="ry-tags-hint">多标签页</span>
    </div>
  );
}

function HelpContent({ role }: { role: UserRole }) {
  const steps = role === 'admin'
    ? [
        ['01', '看全局', '在工作台查看平台运行指标、待办审批与需要关注的风险。'],
        ['02', '审应用', '进入应用管理，查看应用登记信息与接入资料。'],
        ['03', '管授权', '进入授权审批，查看数据权限申请，填写意见并通过或驳回。'],
        ['04', '看调用', '在统一 API 网关查看调用流水、调用趋势与安全策略。'],
        ['05', '查留痕', '在安全审计中按 traceId 找到调用，查看身份、范围与脱敏字段。'],
      ]
    : [
        ['01', '逛广场', '在应用广场发现集团已发布、可共享使用的质控应用。'],
        ['02', '传应用', '在我的应用上传质控应用，补充业务用途与负责人信息。'],
        ['03', '找接口', '在数据接口中心选择接口、数据范围与字段，提交权限申请。'],
        ['04', '看进度', '在我的申请查看审批进度、授权范围与驳回意见。'],
        ['05', '看使用', '回到工作台查看我的应用调用量、启动次数与 API 授权情况。'],
      ];
  return (
    <div className="help-intro">
      <div className="help-note">
        <ShieldCheck size={18} />
        <p>这是一个可交互的系统原型：应用上传、授权审批、网关调用与审计日志会真实联动，演示数据保存在当前浏览器本机。</p>
      </div>
      <div className="help-steps">
        {steps.map(([num, title, desc]) => (
          <div className="help-step" key={num}>
            <span>{num}</span>
            <div>
              <strong>{title}</strong>
              <p>{desc}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="help-scope">
        <strong>演示说明</strong>
        <p>登录页不再选择身份：系统按账号所属角色自动进入对应工作台。管理员账号进入治理后台，其余账号进入普通用户工作台；菜单与角色权限可在「系统管理」中调整。</p>
      </div>
    </div>
  );
}

export function AppLayout() {
  const { state, currentUser } = useApp();
  const navigate = useNavigate();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (!currentUser) return null;

  const allowedPaths = allowedPathsFor(currentUser, state.roles, state.menus);
  const pendingCount = state.approvals.filter(
    (approval) => approval.status === 'pending' && (currentUser.role === 'admin' || approval.applicant === currentUser.name),
  ).length;

  const toggleSidebar = () => {
    if (window.matchMedia('(max-width: 1024px)').matches) {
      setMobileNavOpen(true);
    } else {
      setCollapsed((value) => !value);
    }
  };

  return (
    <div className={cx('ry-shell', collapsed && 'is-collapsed')}>
      <a href="#main" className="skip-link">跳到主要内容</a>
      <RySidebar
        user={currentUser}
        allowedPaths={allowedPaths}
        collapsed={collapsed}
        mobileOpen={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
      />
      <div className="ry-main">
        <Topbar
          user={currentUser}
          allowedPaths={allowedPaths}
          collapsed={collapsed}
          onToggleSidebar={toggleSidebar}
          onOpenPalette={() => setPaletteOpen(true)}
          onOpenHelp={() => setHelpOpen(true)}
        />
        <RyTagsView user={currentUser} allowedPaths={allowedPaths} />
        <main id="main" className="ry-main-content">
          <Outlet />
        </main>
        <footer className="ry-footer">
          <span>© 2026 KMQCMP · 集团质控管理平台</span>
          <span>集团质量管理部 · 原型版本 v5.4.0</span>
        </footer>
      </div>
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <Modal open={helpOpen} onClose={() => setHelpOpen(false)} title="原型导览" subtitle="用 2 分钟了解从应用到数据的使用路径" size="md">
        <HelpContent role={currentUser.role} />
        <div className="help-actions">
          <button className="btn btn-primary" type="button" onClick={() => { setHelpOpen(false); navigate('/'); }}>开始体验</button>
        </div>
      </Modal>
      <span className="sr-only" aria-live="polite">
        {currentUser.role === 'admin' ? pendingCount + ' 条待审批' : pendingCount + ' 条申请审批中'}
      </span>
    </div>
  );
}
