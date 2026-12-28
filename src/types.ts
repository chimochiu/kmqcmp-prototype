export type AppMode = 'hosted' | 'standalone';
export type AppStatus = 'running' | 'reviewing' | 'configuring' | 'offline';
export type UserRole = 'admin' | 'user';

export interface Account {
  id: string;
  username: string;
  name: string;
  title: string;
  org: string;
  role: UserRole;
  initials: string;
}

export interface AppRecord {
  id: string;
  name: string;
  mode: AppMode;
  status: AppStatus;
  org: string;
  owner: string;
  ownerTitle: string;
  description: string;
  /** 上传到平台的质控应用包文件名（演示数据可为空）。 */
  artifactName?: string;
  apis: string[];
  monthlyCalls: number;
  version: string;
  updatedAt: string;
  createdAt: string;
  color: string;
  icon: string;
  tags: string[];
  clientId: string;
  /** 是否已通过发布审批并共享到集团应用广场。 */
  shared: boolean;
  /** 通过统一入口启动应用的累计次数。 */
  launches: number;
}

export interface ApiParam {
  name: string;
  in: 'query' | 'path';
  type: string;
  required: boolean;
  description: string;
  example: string;
}

export interface ApiField {
  name: string;
  type: string;
  label: string;
  description: string;
  sensitive?: boolean;
}

export interface ApiDef {
  id: string;
  name: string;
  description: string;
  category: string;
  provider: string;
  method: 'GET' | 'POST';
  path: string;
  version: string;
  status: 'published' | 'beta';
  sensitivity: '低' | '中' | '高';
  latency: number;
  successRate: number;
  monthlyCalls: number;
  updatedAt: string;
  scopes: Array<'company' | 'lab' | 'specialty' | 'project'>;
  params: ApiParam[];
  fields: ApiField[];
  sample: Record<string, unknown>;
  owner: string;
  tag: string;
}

export interface DataScope {
  companies: string[];
  labs: string[];
  specialties: string[];
  projects: string[];
}

export interface ApprovalEvent {
  time: string;
  title: string;
  detail?: string;
  tone?: 'neutral' | 'green' | 'amber' | 'red';
}

export interface Approval {
  id: string;
  appId: string;
  apiIds: string[];
  applicant: string;
  applicantTitle: string;
  org: string;
  scope: DataScope;
  fields: string[];
  durationMonths: number;
  purpose: string;
  submittedAt: string;
  sla: string;
  risk: '低' | '中' | '高';
  status: 'pending' | 'approved' | 'rejected';
  decidedAt?: string;
  decider?: string;
  comment?: string;
  events: ApprovalEvent[];
}

export interface GatewayLog {
  id: string;
  time: string;
  traceId: string;
  appId: string;
  appName: string;
  actor: string;
  apiId: string;
  apiCode: string;
  apiName: string;
  method: string;
  path: string;
  status: 'success' | 'blocked' | 'limited';
  latency: number;
  scope: string;
  reason?: string;
}

export type AuditResult = 'success' | 'blocked';
export type RiskLevel = 'normal' | 'warning' | 'critical';

export interface AuditEvent {
  id: string;
  time: string;
  traceId: string;
  actor: string;
  actorType: '用户' | '系统';
  appId?: string;
  appName: string;
  apiId?: string;
  apiName: string;
  action: string;
  scope: string;
  result: AuditResult;
  risk: RiskLevel;
  ip: string;
  reason?: string;
  fields?: string[];
}

export interface RiskAlert {
  id: string;
  title: string;
  description: string;
  time: string;
  level: '高' | '中' | '低';
  status: 'open' | 'resolved';
  traceId: string;
  suggestion: string;
}

export interface SyncLog {
  id: string;
  time: string;
  type: '自动同步' | '手动同步';
  title: string;
  detail: string;
  status: 'success' | 'warning';
}

export interface StaffMember {
  id: string;
  name: string;
  org: string;
  department: string;
  title: string;
  role: string;
  status: '在职' | '调岗中' | '已离职';
  lastSync: string;
}

export interface OrgNode {
  name: string;
  count: number;
  children?: Array<{ name: string; count: number }>;
}

export type MenuType = 'M' | 'C' | 'F';
export type MenuStatus = 'normal' | 'disabled';

/** 系统管理 · 菜单（目录 M / 菜单 C / 按钮 F），对应 RuoYi 的 sys_menu。 */
export interface SystemMenu {
  id: string;
  parentId: string | null;
  name: string;
  type: MenuType;
  orderNum: number;
  path?: string;
  component?: string;
  perms?: string;
  visible: boolean;
  status: MenuStatus;
  /** 内置菜单（系统管理核心入口）不可停用、隐藏或删除。 */
  builtin?: boolean;
}

export type DataScopeType = 'all' | 'custom' | 'dept' | 'deptAndChild' | 'self';

/** 系统管理 · 角色（RBAC），对应 RuoYi 的 sys_role。 */
export interface Role {
  id: string;
  name: string;
  /** 权限字符，例如 admin / qc_manager。 */
  key: string;
  sort: number;
  status: 'normal' | 'disabled';
  dataScope: DataScopeType;
  /** 自定数据权限时勾选的一级组织名称。 */
  dataScopeOrgs?: string[];
  menuIds: string[];
  remark?: string;
  builtin?: boolean;
  createdAt: string;
  /** 内置登录账号 id（acc-admin / acc-user）。 */
  accounts: string[];
  /** 已授权成员（STAFF_SEED 人员 id）。 */
  members: string[];
}
