import type { LucideIcon } from 'lucide-react';
import {
  BadgeCheck,
  Blocks,
  Database,
  Fingerprint,
  LayoutDashboard,
  LayoutGrid,
  Network,
  ShieldCheck,
} from 'lucide-react';
import type { UserRole } from '../types';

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
  { path: '/apis', name: '数据接口中心', group: '数据服务', eyebrow: 'Data API Hub', icon: Database, keywords: '接口 数据 目录 API 文档 调试 数据接口中心' },
  { path: '/approvals', name: '授权审批', group: '应用管理', eyebrow: 'Access Governance', icon: BadgeCheck, keywords: '审批 授权 申请 权限 数据范围' },
  { path: '/gateway', name: '统一 API 网关', group: '数据服务', eyebrow: 'Unified Gateway', icon: Network, keywords: '网关 API 调用 调试 中转 限流' },
  { path: '/identity', name: '身份与权限', group: '安全与组织', eyebrow: 'Identity & Access', icon: Fingerprint, keywords: '北森 单点登录 SSO 组织 人员 身份 权限' },
  { path: '/audit', name: '安全审计', group: '安全与组织', eyebrow: 'Security Audit', icon: ShieldCheck, keywords: '审计 安全 日志 追溯 预警 风险' },
];

const ADMIN_NAVIGATION: NavigationGroup[] = [
  { label: '总览', paths: ['/', '/home'] },
  { label: '应用管理', paths: ['/apps', '/approvals'] },
  { label: '数据服务', paths: ['/apis', '/gateway'] },
  { label: '安全与组织', paths: ['/identity', '/audit'] },
];

const USER_NAVIGATION: NavigationGroup[] = [
  { label: '总览', paths: ['/', '/home'] },
  { label: '我的工作', paths: ['/apps', '/approvals'] },
  { label: '数据服务', paths: ['/apis'] },
];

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

export function pagesFor(role: UserRole): PageMeta[] {
  const navigation = role === 'admin' ? ADMIN_NAVIGATION : USER_NAVIGATION;
  return navigation.flatMap((group) =>
    group.paths.map((path) => rolePage(PAGE_MAP[path], role, group.label)),
  );
}

export function navigationFor(role: UserRole): Array<{ label: string; pages: PageMeta[] }> {
  const navigation = role === 'admin' ? ADMIN_NAVIGATION : USER_NAVIGATION;
  return navigation.map((group) => ({
    label: group.label,
    pages: group.paths.map((path) => rolePage(PAGE_MAP[path], role, group.label)),
  }));
}

export function pageFor(path: string, role: UserRole): PageMeta {
  return pagesFor(role).find((page) => page.path === path) ?? pagesFor(role)[0] ?? PAGES[0];
}
