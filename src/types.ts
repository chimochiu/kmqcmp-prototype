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

/* ---------------- 系统管理（RuoYi-Vue3 风格） ---------------- */

export type SysStatus = 'normal' | 'disabled';

/** 用户管理（sys_user）。 */
export interface SysUser {
  id: string;
  username: string;
  name: string;
  deptId: string;
  deptName: string;
  phone: string;
  email: string;
  sex: '男' | '女' | '未知';
  roleId: string;
  status: SysStatus;
  remark?: string;
  createdAt: string;
  lastLogin: string;
}

/** 部门管理（sys_dept，树形）。 */
export interface SysDept {
  id: string;
  parentId: string | null;
  name: string;
  orderNum: number;
  leader: string;
  phone: string;
  email: string;
  status: SysStatus;
  createdAt: string;
}

/** 组织管理（集团 / 大区 / 子公司）。 */
export interface SysOrg {
  id: string;
  parentId: string | null;
  name: string;
  type: '集团' | '大区' | '子公司';
  code: string;
  orderNum: number;
  leader: string;
  status: SysStatus;
  createdAt: string;
}

/** 岗位管理（sys_post）。 */
export interface SysPost {
  id: string;
  code: string;
  name: string;
  orderNum: number;
  status: SysStatus;
  remark?: string;
  createdAt: string;
}

/** 字典类型（sys_dict_type）。 */
export interface SysDictType {
  id: string;
  name: string;
  type: string;
  status: SysStatus;
  remark?: string;
  createdAt: string;
}

/** 字典数据（sys_dict_data）。 */
export interface SysDictData {
  id: string;
  dictType: string;
  label: string;
  value: string;
  orderNum: number;
  tag: 'success' | 'info' | 'warning' | 'danger' | 'default';
  status: SysStatus;
  remark?: string;
}

/** 参数设置（sys_config）。 */
export interface SysConfig {
  id: string;
  name: string;
  key: string;
  value: string;
  builtin: boolean;
  remark?: string;
  createdAt: string;
}

/** 通知公告（sys_notice）。 */
export interface SysNotice {
  id: string;
  title: string;
  type: '通知' | '公告';
  status: SysStatus;
  content: string;
  publisher: string;
  createdAt: string;
}

/** 操作日志（sys_oper_log）。 */
export interface SysOperLog {
  id: string;
  module: string;
  action: string;
  method: string;
  operator: string;
  dept: string;
  ip: string;
  location: string;
  status: 'success' | 'fail';
  costMs: number;
  time: string;
}

/** 登录日志（sys_logininfor）。 */
export interface SysLoginLog {
  id: string;
  username: string;
  ip: string;
  location: string;
  browser: string;
  os: string;
  status: 'success' | 'fail';
  message: string;
  time: string;
}

/** 文件管理。 */
export interface SysFile {
  id: string;
  name: string;
  ext: string;
  size: number;
  uploader: string;
  dept: string;
  time: string;
}

/** 客户端管理（sys_client）。 */
export interface SysClient {
  id: string;
  clientId: string;
  name: string;
  grantTypes: string;
  status: SysStatus;
  remark?: string;
  createdAt: string;
}

/** 接口密钥管理（API Key）。 */
export interface SysApiKey {
  id: string;
  name: string;
  accessKey: string;
  secret: string;
  owner: string;
  status: SysStatus;
  expireAt: string;
  createdAt: string;
  lastUsed: string;
}

/** 系统管理各子模块的数据集合。 */
export interface SysData {
  sysUsers: SysUser[];
  sysDepts: SysDept[];
  sysOrgs: SysOrg[];
  sysPosts: SysPost[];
  sysDictTypes: SysDictType[];
  sysDictData: SysDictData[];
  sysConfigs: SysConfig[];
  sysNotices: SysNotice[];
  sysOperLogs: SysOperLog[];
  sysLoginLogs: SysLoginLog[];
  sysFiles: SysFile[];
  sysClients: SysClient[];
  sysApiKeys: SysApiKey[];
}

export type SysCollection = keyof SysData;
