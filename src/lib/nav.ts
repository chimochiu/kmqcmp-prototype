import type { LucideIcon } from 'lucide-react';
import {
  BadgeCheck,
  Blocks,
  Database,
  Fingerprint,
  KeyRound,
  LayoutDashboard,
  LayoutGrid,
  ListTree,
  Network,
  ShieldCheck,
} from 'lucide-react';
import type { Account, Role, SystemMenu, UserRole } from '../types';

export interface PageMeta {
  path: string;
  name: string;
  group: string;
  eyebrow: string;
  icon: LucideIcon;
  keywords: string;
}

interface NavigationGroup {
  label: string;
  paths: string[];
}

const PAGE_DEFINITIONS: PageMeta[] = [
  { path: '/', name: '工作台', group: '总览', eyebrow: 'Workspace', icon: LayoutDashboard, keywords: '首页 总览 工作台 dashboard workspace' },
  { path: '/home', name: '应用广场', group: '总览', eyebrow: 'App Marketplace', icon: LayoutGrid, keywords: '应用广场 主页 共享 应用 使用 下载 app marketplace' },
  { path: '/apps', name: '应用管理', group: '应用管理', eyebrow: 'Application Center', icon: Blocks, keywords: '应用 登记 接入 应用管理 app' },
  { path: '/approvals', name: '授权审批', group: '应用管理', eyebrow: 'Access Governance', icon: BadgeCheck, keywords: '审批 授权 申请 权限 数据范围' },
  { path: '/apis', name: '数据接口中心', group: '数据服务', eyebrow: 'Data API Hub', icon: Database, keywords: '接口 数据 目录 API 文档 调试 数据接口中心' },
  { path: '/gateway', name: '统一 API 网关', group: '数据服务', eyebrow: 'Unified Gateway', icon: Network, keywords: '网关 API 调用 调试 中转 限流' },
  { path: '/identity', name: '身份与权限', group: '安全与组织', eyebrow: 'Identity & Access', icon: Fingerprint, keywords: '北森 单点登录 SSO 组织 人员 身份 权限' },
  { path: '/audit', name: '安全审计', group: '安全与组织', eyebrow: 'Security Audit', icon: ShieldCheck, keywords: '审计 安全 日志 追溯 预警 风险' },
  { path: '/system/menu', name: '菜单管理', group: '系统管理', eyebrow: 'Menu Management', icon: ListTree, keywords: '菜单 目录 按钮 权限标识 路由 系统管理 menu' },
  { path: '/system/permission', name: '权限管理', group: '系统管理', eyebrow: 'Role & Permission', icon: KeyRound, keywords: '角色 权限 菜单权限 数据权限 成员 授权 系统管理 role permission rbac' },
];

// RuoYi 式分组：同一套路径，按角色权限动态裁剪，普通用户组名沿用「我的工作」。
const NAVIGATION: NavigationGroup[] = [
  { label: '总览', paths: ['/', '/home'] },
  { label: '应用管理', paths: ['/apps', '/approvals'] },
  { label: '数据服务', paths: ['/apis', '/gateway'] },
  { label: '安全与组织', paths: ['/identity', '/audit'] },
  { label: '系统管理', paths: ['/system/menu', '/system/permission'] },
];

const DEFAULT_ADMIN_PATHS = PAGE_DEFINITIONS.map((page) => page.path);
const DEFAULT_USER_PATHS = ['/', '/home', '/apps', '/approvals', '/apis'];

export const PAGES = PAGE_DEFINITIONS;
export const PAGE_MAP = Object.fromEntries(PAGES.map((page) => [page.path, page])) as Record<string, PageMeta>;

function rolePage(page: PageMeta, role: UserRole, group: string): PageMeta {
  if (role === 'admin') return { ...page, group };
  if (page.path === '/apps') {
    return { ...page, name: '我的应用', group, eyebrow: 'My Applications', keywords: `${page.keywords} 我的应用` };
  }
  if (page.path === '/approvals') {
    return { ...page, name: '我的申请', group, eyebrow: 'My Requests', keywords: `${page.keywords} 我的申请` };
  }
  return { ...page, group };
}

export function navigationFor(
  role: UserRole,
  allowedPaths?: string[],
): Array<{ label: string; pages: PageMeta[] }> {
  const allowed = new Set(allowedPaths ?? (role === 'admin' ? DEFAULT_ADMIN_PATHS : DEFAULT_USER_PATHS));
  return NAVIGATION.map((group) => {
    const label = role !== 'admin' && group.label === '应用管理' ? '我的工作' : group.label;
    return {
      label,
      pages: group.paths
        .filter((path) => allowed.has(path))
        .map((path) => rolePage(PAGE_MAP[path], role, label)),
    };
  }).filter((group) => group.pages.length > 0);
}

export function pagesFor(role: UserRole, allowedPaths?: string[]): PageMeta[] {
  return navigationFor(role, allowedPaths).flatMap((group) => group.pages);
}

export function pageFor(path: string, role: UserRole, allowedPaths?: string[]): PageMeta {
  const pages = pagesFor(role, allowedPaths);
  return pages.find((page) => page.path === path) ?? pages[0] ?? PAGES[0];
}

/** 菜单树中「状态正常 + 显示 + 祖先均可用」的页面类菜单 id。 */
export function visibleMenuIds(menus: SystemMenu[]): Set<string> {
  const byId = new Map(menus.map((menu) => [menu.id, menu]));
  const usable = (menu: SystemMenu): boolean => {
    if (menu.status !== 'normal' || !menu.visible) return false;
    if (!menu.parentId) return true;
    const parent = byId.get(menu.parentId);
    return parent ? usable(parent) : true;
  };
  return new Set(menus.filter((menu) => menu.type === 'C' && usable(menu)).map((menu) => menu.id));
}

/** 按「账号 → 角色 → 菜单权限 → 可见菜单」计算该账号可访问的路由。 */
export function allowedPathsFor(user: Account, roles: Role[], menus: SystemMenu[]): string[] {
  const role = roles.find((item) => item.accounts.includes(user.id))
    ?? roles.find((item) => item.key === user.role && item.status === 'normal');
  if (!role || role.status !== 'normal') return [];
  const visible = visibleMenuIds(menus);
  const granted = new Set(role.menuIds.filter((id) => visible.has(id)));
  return menus
    .filter((menu) => menu.type === 'C' && granted.has(menu.id) && menu.path)
    .map((menu) => menu.path as string);
}

/** 角色对应的权限点数量（菜单 / 按钮）。 */
export function countRolePermissions(role: Role, menus: SystemMenu[]) {
  const granted = new Set(role.menuIds);
  let pages = 0;
  let buttons = 0;
  for (const menu of menus) {
    if (!granted.has(menu.id)) continue;
    if (menu.type === 'C') pages += 1;
    if (menu.type === 'F') buttons += 1;
  }
  return { pages, buttons, total: pages + buttons };
}
