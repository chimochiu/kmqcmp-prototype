import type { LucideIcon } from 'lucide-react';
import {
  BadgeCheck,
  Blocks,
  BookOpen,
  Briefcase,
  Building2,
  Database,
  FileClock,
  Files,
  Fingerprint,
  KeyRound,
  LayoutDashboard,
  LayoutGrid,
  ListTree,
  LogIn,
  Megaphone,
  MonitorSmartphone,
  Network,
  ScrollText,
  ShieldCheck,
  SlidersHorizontal,
  UserCog,
  Users,
} from 'lucide-react';
import type { Account, Role, SystemMenu, UserRole } from '../types';

export interface PageMeta {
  path: string;
  name: string;
  group: string;
  eyebrow: string;
  icon: LucideIcon;
  keywords: string;
  /** 目录型菜单（如「日志管理」）下的子页面。 */
  children?: PageMeta[];
}

type NavItemDef = string | { label: string; icon: LucideIcon; children: string[] };

interface NavigationGroupDef {
  label: string;
  items: NavItemDef[];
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

  // 系统管理（RuoYi-Vue3 风格）
  { path: '/system/user', name: '用户管理', group: '系统管理', eyebrow: 'Users', icon: Users, keywords: '用户 账号 成员 用户管理 user' },
  { path: '/system/role', name: '角色管理', group: '系统管理', eyebrow: 'Roles', icon: UserCog, keywords: '角色 权限 菜单权限 数据权限 分配用户 角色管理 role' },
  { path: '/system/menu', name: '菜单管理', group: '系统管理', eyebrow: 'Menus', icon: ListTree, keywords: '菜单 目录 按钮 权限标识 路由 菜单管理 menu' },
  { path: '/system/dept', name: '部门管理', group: '系统管理', eyebrow: 'Departments', icon: Network, keywords: '部门 组织树 负责人 部门管理 dept' },
  { path: '/system/org', name: '组织管理', group: '系统管理', eyebrow: 'Organizations', icon: Building2, keywords: '组织 大区 子公司 集团 组织管理 org' },
  { path: '/system/post', name: '岗位管理', group: '系统管理', eyebrow: 'Posts', icon: Briefcase, keywords: '岗位 编码 排序 岗位管理 post' },
  { path: '/system/dict', name: '字典管理', group: '系统管理', eyebrow: 'Dictionaries', icon: BookOpen, keywords: '字典 字典类型 字典数据 键值 字典管理 dict' },
  { path: '/system/config', name: '参数设置', group: '系统管理', eyebrow: 'Parameters', icon: SlidersHorizontal, keywords: '参数 配置 键值 系统内置 参数设置 config' },
  { path: '/system/notice', name: '通知公告', group: '系统管理', eyebrow: 'Notices', icon: Megaphone, keywords: '通知 公告 发布 通知公告 notice' },
  { path: '/system/log/oper', name: '操作日志', group: '系统管理', eyebrow: 'Operation Logs', icon: ScrollText, keywords: '操作日志 日志 审计 系统模块 操作类型 oper log' },
  { path: '/system/log/login', name: '登录日志', group: '系统管理', eyebrow: 'Login Logs', icon: LogIn, keywords: '登录日志 登录 地点 浏览器 系统 login log' },
  { path: '/system/file', name: '文件管理', group: '系统管理', eyebrow: 'Files', icon: Files, keywords: '文件 上传 下载 附件 文件管理 file' },
  { path: '/system/client', name: '客户端管理', group: '系统管理', eyebrow: 'Clients', icon: MonitorSmartphone, keywords: '客户端 应用 clientId 授权类型 客户端管理 client' },
  { path: '/system/apikey', name: '接口密钥管理', group: '系统管理', eyebrow: 'API Keys', icon: KeyRound, keywords: '接口密钥 AccessKey Secret 密钥 接口密钥管理 apikey key' },
];

// RuoYi 式分组：同一套路径，按角色权限动态裁剪，普通用户组名沿用「我的工作」。
const NAVIGATION: NavigationGroupDef[] = [
  { label: '总览', items: ['/', '/home'] },
  { label: '应用管理', items: ['/apps', '/approvals'] },
  { label: '数据服务', items: ['/apis', '/gateway'] },
  { label: '安全与组织', items: ['/identity', '/audit'] },
  {
    label: '系统管理',
    items: [
      '/system/user',
      '/system/role',
      '/system/menu',
      '/system/dept',
      '/system/org',
      '/system/post',
      '/system/dict',
      '/system/config',
      '/system/notice',
      { label: '日志管理', icon: FileClock, children: ['/system/log/oper', '/system/log/login'] },
      '/system/file',
      '/system/client',
      '/system/apikey',
    ],
  },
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
    const pages: PageMeta[] = [];
    for (const item of group.items) {
      if (typeof item === 'string') {
        if (allowed.has(item)) pages.push(rolePage(PAGE_MAP[item], role, label));
        continue;
      }
      const children = item.children
        .filter((path) => allowed.has(path))
        .map((path) => rolePage(PAGE_MAP[path], role, label));
      if (children.length > 0) {
        pages.push({
          path: `#${item.label}`,
          name: item.label,
          group: label,
          eyebrow: item.label,
          icon: item.icon,
          keywords: item.label,
          children,
        });
      }
    }
    return { label, pages };
  }).filter((group) => group.pages.length > 0);
}

export function pagesFor(role: UserRole, allowedPaths?: string[]): PageMeta[] {
  return navigationFor(role, allowedPaths).flatMap((group) =>
    group.pages.flatMap((page) => (page.children ? page.children : [page])),
  );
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
