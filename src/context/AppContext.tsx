import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import {
  ACCOUNTS,
  API_MAP,
  APP_SEED,
  APPROVAL_SEED,
  AUDIT_SEED,
  GATEWAY_LOG_SEED,
  ORG_TREE,
  RISK_SEED,
  ROLE_SEED,
  STAFF_SEED,
  SYNC_LOG_SEED,
  SYS_DATA_SEED,
  SYSTEM_MENU_SEED,
} from '../data';
import type {
  Account,
  ApiDef,
  AppMode,
  AppRecord,
  Approval,
  AuditEvent,
  DataScope,
  DataScopeType,
  GatewayLog,
  RiskAlert,
  Role,
  StaffMember,
  SyncLog,
  SysCollection,
  SysData,
  SystemMenu,
} from '../types';

const STORAGE_KEY = 'kmqcmp_demo_v1';
// v5.4: 系统管理扩展为用户/角色/菜单/部门/组织/岗位/字典/参数/公告/日志/文件/客户端/密钥，本地演示态升级到第 6 版。
const STORAGE_VERSION = 6;

interface DemoState {
  apps: AppRecord[];
  approvals: Approval[];
  audit: AuditEvent[];
  gatewayLogs: GatewayLog[];
  riskAlerts: RiskAlert[];
  syncLogs: SyncLog[];
  staff: StaffMember[];
  menus: SystemMenu[];
  roles: Role[];
  sys: SysData;
  lastSync: string;
  todayCalls: number;
  currentAccountId: string | null;
}

const seedState = (): DemoState => ({
  apps: structuredClone(APP_SEED),
  approvals: structuredClone(APPROVAL_SEED),
  audit: structuredClone(AUDIT_SEED),
  gatewayLogs: structuredClone(GATEWAY_LOG_SEED),
  riskAlerts: structuredClone(RISK_SEED),
  syncLogs: structuredClone(SYNC_LOG_SEED),
  staff: structuredClone(STAFF_SEED),
  menus: structuredClone(SYSTEM_MENU_SEED),
  roles: structuredClone(ROLE_SEED),
  sys: structuredClone(SYS_DATA_SEED),
  lastSync: '2026-12-24 09:30:04',
  todayCalls: 16842,
  currentAccountId: null,
});

interface NewAppInput {
  name: string;
  mode: AppMode;
  org: string;
  owner: string;
  ownerTitle: string;
  description: string;
  artifactName?: string;
}

interface NewApprovalInput {
  appId: string;
  apiIds: string[];
  scope: DataScope;
  fields: string[];
  durationMonths: number;
  purpose: string;
  risk: '低' | '中' | '高';
}

export interface DebugInput {
  appId: string;
  apiId: string;
  params: Record<string, string>;
}

export interface DebugResult {
  ok: boolean;
  status: number;
  traceId: string;
  latency: number;
  body: unknown;
  maskedFields: string[];
  filteredFields: string[];
  scope: string;
  message?: string;
  path?: string;
}

interface ToastItem {
  id: number;
  message: string;
  tone: 'success' | 'info' | 'warning';
}

interface AppContextValue {
  state: DemoState;
  currentUser: Account | null;
  toasts: ToastItem[];
  login: (username: string, password: string) => { ok: boolean; message?: string };
  logout: () => void;
  addApp: (input: NewAppInput) => AppRecord;
  launchApp: (id: string) => void;
  publishApp: (id: string) => void;
  submitApproval: (input: NewApprovalInput) => Approval;
  decideApproval: (id: string, decision: 'approved' | 'rejected', comment: string) => void;
  runDebug: (input: DebugInput) => DebugResult;
  resolveRisk: (id: string) => void;
  completeSync: () => void;
  resetDemo: () => void;
  saveMenu: (menu: SystemMenu, isNew: boolean) => MutationResult;
  removeMenu: (id: string) => MutationResult;
  toggleMenuStatus: (id: string) => MutationResult;
  toggleMenuVisible: (id: string) => MutationResult;
  saveRole: (role: Role, isNew: boolean) => MutationResult;
  removeRole: (id: string) => MutationResult;
  setRoleMenus: (roleId: string, menuIds: string[]) => MutationResult;
  setRoleDataScope: (roleId: string, scope: DataScopeType, orgs?: string[]) => MutationResult;
  addRoleMembers: (roleId: string, staffIds: string[]) => MutationResult;
  removeRoleMember: (roleId: string, staffId: string) => MutationResult;
  saveSysRecord: <T extends { id: string }>(collection: SysCollection, record: T, isNew: boolean) => MutationResult;
  removeSysRecords: (collection: SysCollection, ids: string[]) => MutationResult;
  toast: (message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: number) => void;
}

export interface MutationResult {
  ok: boolean;
  message?: string;
  /** 新增记录时返回生成的 id（如新增角色）。 */
  id?: string;
}

const AppContext = createContext<AppContextValue | null>(null);

const clone = <T,>(value: T): T => structuredClone(value);

const nowTime = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

const nowTimeSeconds = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
};

const todayLabel = () => {
  const d = new Date();
  return `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${nowTime()}`;
};

const todayDate = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const makeTraceId = () => `tr_${Math.random().toString(16).slice(2, 10)}`;

const formatScope = (scope: DataScope) => {
  const company = scope.companies[0] ?? '未限定企业';
  const specialty = scope.specialties[0] ?? '全部专业组';
  return `${company} / ${specialty}`;
};

const maskString = (value: unknown) => {
  const text = String(value ?? '');
  if (!text) return '***';
  if (text.length <= 1) return '*';
  return `${text.slice(0, 1)}${'*'.repeat(Math.min(Math.max(text.length - 1, 2), 6))}`;
};

const filterAuthorizedSample = (api: ApiDef, allowedFields: Set<string>) => {
  const known = new Set(api.fields.map((field) => field.name));
  const removed = new Set<string>();
  const walk = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(walk);
    if (value && typeof value === 'object') {
      const out: Record<string, unknown> = {};
      for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
        if (known.has(key) && !allowedFields.has(key)) {
          removed.add(key);
          continue;
        }
        out[key] = walk(child);
      }
      return out;
    }
    return value;
  };
  return { sample: walk(api.sample), filteredFields: Array.from(removed) };
};

const collectReturnedFields = (api: ApiDef, sample: unknown) => {
  const known = new Set(api.fields.map((field) => field.name));
  const found = new Set<string>();
  const walk = (value: unknown) => {
    if (Array.isArray(value)) { value.forEach(walk); return; }
    if (value && typeof value === 'object') {
      for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
        if (known.has(key)) found.add(key);
        walk(child);
      }
    }
  };
  walk(sample);
  return Array.from(found);
};

export const maskSample = (api: ApiDef, sample: unknown) => {
  const maskedFields: string[] = [];
  const sensitive = new Set(api.fields.filter((field) => field.sensitive).map((field) => field.name));
  const walk = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(walk);
    if (value && typeof value === 'object') {
      const out: Record<string, unknown> = {};
      for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
        if (sensitive.has(key)) {
          maskedFields.push(key);
          out[key] = maskString(child);
        } else {
          out[key] = walk(child);
        }
      }
      return out;
    }
    return value;
  };
  return { sample: walk(sample), maskedFields: Array.from(new Set(maskedFields)) };
};

const hydrate = (): DemoState => {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { version: number; state: DemoState };
      if (parsed.version === STORAGE_VERSION && parsed.state?.apps && parsed.state?.approvals) {
        return parsed.state;
      }
    }
  } catch {
    // Demo data is recoverable; fall back to the seed when local storage is unavailable.
  }
  return seedState();
};

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DemoState>(hydrate);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastId = useRef(0);
  const toastTimers = useRef<number[]>([]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ version: STORAGE_VERSION, state }),
      );
    } catch {
      // Storage might be blocked in embedded previews; the in-memory demo still works.
    }
  }, [state]);

  useEffect(() => {
    return () => toastTimers.current.forEach((timer) => window.clearTimeout(timer));
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback((message: string, tone: ToastItem['tone'] = 'success') => {
    const id = ++toastId.current;
    setToasts((current) => [...current.slice(-2), { id, message, tone }]);
    const timer = window.setTimeout(() => {
      setToasts((current) => current.filter((item) => item.id !== id));
    }, 4200);
    toastTimers.current.push(timer);
  }, []);

  const currentUser = useMemo(
    () => ACCOUNTS.find((account) => account.id === state.currentAccountId) ?? null,
    [state.currentAccountId],
  );

  // 不再让用户选择身份：按账号匹配所属账号与角色，自动进入对应工作台。
  const login = useCallback((username: string, password: string) => {
    const name = username.trim().toLowerCase();
    if (!name || !password) return { ok: false, message: '请输入账号和密码。' };
    const account = ACCOUNTS.find((item) => item.username.toLowerCase() === name)
      ?? ACCOUNTS.find((item) => item.role === 'admin' && name.includes(item.username.toLowerCase()))
      ?? ACCOUNTS.find((item) => item.role === 'user');
    if (!account) return { ok: false, message: '当前账号暂不可用，请稍后重试。' };
    setState((current) => ({ ...current, currentAccountId: account.id }));
    return { ok: true };
  }, []);

  const logout = useCallback(() => {
    setState((current) => ({ ...current, currentAccountId: null }));
  }, []);

  const launchApp = useCallback((id: string) => {
    const app = state.apps.find((item) => item.id === id);
    if (!app) return;
    const time = nowTimeSeconds();
    setState((current) => ({
      ...current,
      apps: current.apps.map((item) =>
        item.id === id ? { ...item, launches: item.launches + 1, updatedAt: '刚刚' } : item,
      ),
      audit: [
        {
          id: `AUD-${Date.now()}`,
          time,
          traceId: makeTraceId(),
          actor: currentUser?.name ?? '系统',
          actorType: '用户',
          appId: app.id,
          appName: app.name,
          apiName: '统一门户',
          action: '应用启动',
          scope: `${currentUser?.org ?? app.org} / 统一门户`,
          result: 'success',
          risk: 'normal',
          ip: '10.20.1.26',
          reason: '应用已上线并共享至集团应用广场',
        },
        ...current.audit,
      ],
    }));
    toast(`已通过统一入口打开「${app.name}」`, 'success');
  }, [currentUser, state.apps, toast]);

  const addApp = useCallback((input: NewAppInput) => {
    if (!currentUser) throw new Error('请先登录后再登记应用');
    const maxId = state.apps.reduce((max, app) => {
      const numeric = Number(app.id.replace('APP-', ''));
      return Number.isFinite(numeric) ? Math.max(max, numeric) : max;
    }, 0);
    const palette = ['#00a693', '#007d6c', '#d97a0e', '#008f7e', '#b5670b', '#55736c'];
    const id = `APP-${String(maxId + 1).padStart(3, '0')}`;
    const record: AppRecord = {
      id,
      name: input.name.trim(),
      mode: input.mode,
      status: 'configuring',
      org: input.org,
      owner: input.owner,
      ownerTitle: input.ownerTitle,
      description: input.description.trim(),
      artifactName: input.artifactName?.trim() || undefined,
      apis: [],
      monthlyCalls: 0,
      version: 'v0.1.0',
      updatedAt: '刚刚',
      createdAt: todayDate(),
      color: palette[maxId % palette.length],
      icon: 'report',
      tags: [
        '质控应用',
        input.mode === 'hosted' ? '平台托管' : '独立部署',
        '接入中',
      ],
      clientId: `kmqcmp_app_${Math.random().toString(16).slice(2, 8)}`,
      shared: false,
      launches: 0,
    };
    setState((current) => ({
      ...current,
      apps: [record, ...current.apps],
      audit: [
        {
          id: `AUD-${Date.now()}`,
          time: nowTimeSeconds(),
          traceId: makeTraceId(),
          actor: currentUser.name,
          actorType: '用户',
          appId: id,
          appName: record.name,
          apiName: '应用登记',
          action: '应用登记',
          scope: input.org,
          result: 'success',
          risk: 'normal',
          ip: '10.20.1.26',
          reason: `完成应用登记 · 接入方式：${input.mode === 'hosted' ? '平台托管' : '独立部署'}`,
        },
        ...current.audit,
      ],
    }));
    return record;
  }, [currentUser, state.apps]);

  const publishApp = useCallback((id: string) => {
    if (currentUser?.role !== 'admin') {
      toast('仅平台管理员可以审核并共享应用', 'warning');
      return;
    }
    const app = state.apps.find((item) => item.id === id);
    if (!app || app.shared || app.status === 'offline') return;
    setState((current) => ({
      ...current,
      apps: current.apps.map((item) =>
        item.id === id
          ? {
              ...item,
              status: 'running',
              shared: true,
              updatedAt: '刚刚',
              tags: item.tags.filter((tag) => tag !== '接入中'),
            }
          : item,
      ),
      audit: [
        {
          id: `AUD-${Date.now()}`,
          time: nowTimeSeconds(),
          traceId: makeTraceId(),
          actor: currentUser.name,
          actorType: '用户',
          appId: app.id,
          appName: app.name,
          apiName: '应用审核',
          action: '审核共享',
          scope: `${currentUser.org} / 应用广场`,
          result: 'success',
          risk: 'normal',
          ip: '10.20.1.26',
          reason: '审核通过并共享至集团应用广场',
        },
        ...current.audit,
      ],
    }));
    toast(`「${app.name}」已通过审核并共享至应用广场`, 'success');
  }, [currentUser, state.apps, toast]);

  const submitApproval = useCallback((input: NewApprovalInput) => {
    if (!currentUser) throw new Error('请先登录后再提交申请');
    const maxSequence = state.approvals.reduce((max, approval) => {
      const match = approval.id.match(/^AP-\d{8}-(\d+)$/);
      return match ? Math.max(max, Number(match[1])) : max;
    }, 0);
    const record: Approval = {
      id: `AP-20261224-${String(maxSequence + 1).padStart(3, '0')}`,
      appId: input.appId,
      apiIds: input.apiIds,
      applicant: currentUser.name,
      applicantTitle: currentUser.title,
      org: currentUser.org,
      scope: input.scope,
      fields: input.fields,
      durationMonths: input.durationMonths,
      purpose: input.purpose.trim(),
      submittedAt: '刚刚',
      sla: '1 个工作日内',
      risk: input.risk,
      status: 'pending',
      events: [
        { time: '刚刚', title: `${currentUser.name}提交数据权限申请`, detail: `使用主体：${state.apps.find((app) => app.id === input.appId)?.name ?? '未命名应用'}`, tone: 'neutral' },
        { time: '刚刚', title: '平台自动预检通过', detail: '应用已登记，字段范围与数据范围匹配', tone: 'green' },
        { time: '刚刚', title: '进入集团质控管理员审批', detail: '审批通过后授权将自动同步至统一 API 网关', tone: 'amber' },
      ],
    };
    setState((current) => ({
      ...current,
      approvals: [record, ...current.approvals],
      audit: [
        {
          id: `AUD-${Date.now()}`,
          time: nowTimeSeconds(),
          traceId: makeTraceId(),
          actor: currentUser.name,
          actorType: '用户',
          appId: input.appId,
          appName: state.apps.find((app) => app.id === input.appId)?.name ?? '未命名应用',
          apiId: input.apiIds[0],
          apiName: API_MAP[input.apiIds[0]]?.name ?? '数据接口',
          action: '权限申请',
          scope: formatScope(input.scope),
          result: 'success',
          risk: 'normal',
          ip: '10.20.1.26',
          reason: `提交申请 ${record.id} · 期限 ${input.durationMonths} 个月`,
        },
        ...current.audit,
      ],
    }));
    return record;
  }, [currentUser, state.approvals.length, state.apps]);

  const decideApproval = useCallback((id: string, decision: 'approved' | 'rejected', comment: string) => {
    const target = state.approvals.find((approval) => approval.id === id);
    if (!target) return;
    const app = state.apps.find((item) => item.id === target.appId);
    const time = '刚刚';
    setState((current) => {
      const nextApprovals = current.approvals.map((approval) => {
        if (approval.id !== id) return approval;
        return {
          ...approval,
          status: decision,
          decidedAt: time,
          decider: currentUser?.name ?? '系统',
          comment,
          sla: '已处理',
          events: [
            ...approval.events,
            decision === 'approved'
              ? { time, title: `${currentUser?.name ?? '系统'}通过申请`, detail: comment || '同意按申请范围授权', tone: 'green' as const }
              : { time, title: `${currentUser?.name ?? '系统'}驳回申请`, detail: comment || '申请未通过', tone: 'red' as const },
            ...(decision === 'approved'
              ? [
                  { time, title: '授权已同步至统一 API 网关', detail: `授权期限 ${approval.durationMonths} 个月，到期自动回收`, tone: 'green' as const },
                  { time, title: '数据访问链路已就绪', detail: '下一次接口调用即可命中本次授权', tone: 'neutral' as const },
                ]
              : []),
          ],
        };
      });
      const nextApps = decision === 'approved' && app
        ? current.apps.map((item) =>
            item.id === target.appId
              ? {
                  ...item,
                  apis: Array.from(new Set([...item.apis, ...target.apiIds])),
                  updatedAt: '刚刚',
                }
              : item,
          )
        : current.apps;
      return {
        ...current,
        approvals: nextApprovals,
        apps: nextApps,
        audit: [
          {
            id: `AUD-${Date.now()}`,
            time: nowTimeSeconds(),
            traceId: makeTraceId(),
            actor: currentUser?.name ?? '系统',
            actorType: '用户',
            appId: target.appId,
            appName: app?.name ?? '未命名应用',
            apiId: target.apiIds[0],
            apiName: API_MAP[target.apiIds[0]]?.name ?? '数据接口',
            action: decision === 'approved' ? '权限审批' : '驳回申请',
            scope: formatScope(target.scope),
            result: 'success',
            risk: 'normal',
            ip: '10.20.1.26',
            reason: `${decision === 'approved' ? '通过' : '驳回'} ${target.id}${comment ? ` · ${comment}` : ''}`,
          },
          ...current.audit,
        ],
      };
    });
  }, [currentUser, state.approvals, state.apps]);

  const runDebug = useCallback((input: DebugInput): DebugResult => {
    const app = state.apps.find((item) => item.id === input.appId);
    const api = API_MAP[input.apiId];
    const traceId = makeTraceId();
    const time = nowTimeSeconds();

    const addBlocked = (reason: string, status: number, path?: string): DebugResult => {
      const auditEvent: AuditEvent = {
        id: `AUD-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
        time,
        traceId,
        actor: currentUser?.name ?? '系统',
        actorType: '用户',
        appId: app?.id,
        appName: app?.name ?? '未登记应用',
        apiId: api?.id,
        apiName: api?.name ?? input.apiId,
        action: '接口调用',
        scope: '未通过授权校验',
        result: 'blocked',
        risk: status === 403 ? 'warning' : 'normal',
        ip: '10.20.1.26',
        reason,
      };
      const log: GatewayLog = {
        id: `LOG-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
        time,
        traceId,
        appId: app?.id ?? 'unknown',
        appName: app?.name ?? '未登记应用',
        actor: auditEvent.actor,
        apiId: api?.id ?? input.apiId,
        apiCode: api?.id ?? input.apiId,
        apiName: api?.name ?? input.apiId,
        method: api?.method ?? 'GET',
        path: path ?? api?.path ?? '/',
        status: 'blocked',
        latency: 18,
        scope: '—',
        reason,
      };
      setState((current) => ({
        ...current,
        gatewayLogs: [log, ...current.gatewayLogs],
        audit: [auditEvent, ...current.audit],
      }));
      return {
        ok: false,
        status,
        traceId,
        latency: 18,
        body: { code: status, message: reason, data: null },
        maskedFields: [],
        filteredFields: [],
        scope: '—',
        message: reason,
      };
    };

    if (!app) return addBlocked('应用未在平台登记，网关已阻断请求', 403);
    if (!api) return addBlocked('接口不存在或尚未发布', 404);

    for (const param of api.params) {
      if (param.required && !input.params[param.name]?.trim()) {
        return addBlocked(`缺少必填参数：${param.name}`, 400);
      }
    }

    if (!app.apis.includes(api.id)) {
      return addBlocked('当前应用未获该接口的数据访问授权，请先提交权限申请', 403, api.path);
    }

    let path = api.path;
    for (const param of api.params) {
      if (param.in === 'path') {
        path = path.replace(`{${param.name}}`, encodeURIComponent(input.params[param.name] ?? param.example));
      }
    }

    const authorization = state.approvals.find(
      (approval) => approval.appId === app.id && approval.status === 'approved' && approval.apiIds.includes(api.id),
    );
    const scope = authorization ? formatScope(authorization.scope) : `${app.org} / 已授权数据范围`;
    const allowedFields = new Set(
      authorization
        ? authorization.fields
        : api.fields.filter((field) => !field.sensitive).map((field) => field.name),
    );
    const limited = filterAuthorizedSample(api, allowedFields);
    const { sample, maskedFields } = maskSample(api, limited.sample);
    const latency = Math.max(api.latency + Math.round((Math.random() - 0.5) * 18), 38);
    const actor = currentUser?.name ?? '系统';
    const actorType: AuditEvent['actorType'] = '用户';

    const auditEvent: AuditEvent = {
      id: `AUD-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
      time,
      traceId,
      actor,
      actorType,
      appId: app.id,
      appName: app.name,
      apiId: api.id,
      apiName: api.name,
      action: '接口调试',
      scope,
      result: 'success',
      risk: 'normal',
      ip: '10.20.1.26',
      fields: collectReturnedFields(api, sample),
    };
    const log: GatewayLog = {
      id: `LOG-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
      time,
      traceId,
      appId: app.id,
      appName: app.name,
      actor,
      apiId: api.id,
      apiCode: api.id,
      apiName: api.name,
      method: api.method,
      path,
      status: 'success',
      latency,
      scope,
    };

    setState((current) => ({
      ...current,
      todayCalls: current.todayCalls + 1,
      apps: current.apps.map((item) =>
        item.id === app.id ? { ...item, monthlyCalls: item.monthlyCalls + 1, updatedAt: '刚刚' } : item,
      ),
      gatewayLogs: [log, ...current.gatewayLogs],
      audit: [auditEvent, ...current.audit],
    }));

    return {
      ok: true,
      status: 200,
      traceId,
      latency,
      body: sample,
      maskedFields,
      filteredFields: limited.filteredFields,
      scope,
      path,
    };
  }, [currentUser, state.apps, state.approvals]);

  const resolveRisk = useCallback((id: string) => {
    setState((current) => ({
      ...current,
      riskAlerts: current.riskAlerts.map((alert) =>
        alert.id === id ? { ...alert, status: 'resolved' } : alert,
      ),
    }));
  }, []);

  const completeSync = useCallback(() => {
    const time = nowTimeSeconds();
    setState((current) => ({
      ...current,
      lastSync: `2026-12-24 ${time}`,
      syncLogs: [
        {
          id: `SYNC-${Date.now()}`,
          time,
          type: '手动同步',
          title: '手动同步已完成',
          detail: `已同步 ${ORG_TREE.length} 个一级组织、${ORG_TREE.reduce((sum, org) => sum + org.count, 0).toLocaleString('en-US')} 名在职人员，无待处理冲突`,
          status: 'success',
        },
        ...current.syncLogs,
      ],
    }));
  }, []);


  const SYS_MODULE_LABEL: Record<SysCollection, string> = {
    sysUsers: '用户管理',
    sysDepts: '部门管理',
    sysOrgs: '组织管理',
    sysPosts: '岗位管理',
    sysDictTypes: '字典管理',
    sysDictData: '字典管理',
    sysConfigs: '参数设置',
    sysNotices: '通知公告',
    sysOperLogs: '操作日志',
    sysLoginLogs: '登录日志',
    sysFiles: '文件管理',
    sysClients: '客户端管理',
    sysApiKeys: '接口密钥管理',
  };

  const saveSysRecord = useCallback(<T extends { id: string }>(collection: SysCollection, record: T, isNew: boolean): MutationResult => {
    const list = state.sys[collection] as unknown as Array<{ id: string }>;
    const actor = currentUser?.name ?? '系统';
    const label = SYS_MODULE_LABEL[collection];
    if (isNew) {
      const id = record.id || `${collection.replace('sys', 'SYS-').toUpperCase()}-${Date.now().toString(36).toUpperCase()}`;
      const next = { ...record, id } as { id: string };
      setState((current) => ({
        ...current,
        sys: { ...current.sys, [collection]: [...(current.sys[collection] as unknown as Array<{ id: string }>), next] } as SysData,
        audit: [systemAudit('新增', label, `新增「${label}」记录（${id}）`, actor), ...current.audit],
      }));
      return { ok: true, message: '新增成功', id };
    }
    if (!list.some((item) => item.id === record.id)) return { ok: false, message: '记录不存在或已被删除。' };
    setState((current) => ({
      ...current,
      sys: {
        ...current.sys,
        [collection]: (current.sys[collection] as unknown as Array<{ id: string }>).map((item) => (item.id === record.id ? record : item)),
      } as SysData,
      audit: [systemAudit('修改', label, `修改「${label}」记录（${record.id}）`, actor), ...current.audit],
    }));
    return { ok: true, message: '修改成功' };
  }, [state.sys, currentUser]);

  const removeSysRecords = useCallback((collection: SysCollection, ids: string[]): MutationResult => {
    if (ids.length === 0) return { ok: false, message: '请先选择要删除的记录。' };
    const list = state.sys[collection] as unknown as Array<{ id: string; builtin?: boolean; name?: string; title?: string; username?: string }>;
    const label = SYS_MODULE_LABEL[collection];
    if (collection === 'sysConfigs' && list.some((item) => ids.includes(item.id) && item.builtin)) {
      return { ok: false, message: '系统内置参数不可删除。' };
    }
    if (collection === 'sysUsers' && ids.includes('U-001')) {
      return { ok: false, message: '内置超级管理员账号不可删除。' };
    }
    const idSet = new Set(ids);
    const actor = currentUser?.name ?? '系统';
    const nextList = list.filter((item) => !idSet.has(item.id));
    const removed = list.length - nextList.length;
    setState((current) => ({
      ...current,
      sys: { ...current.sys, [collection]: nextList } as SysData,
      audit: [systemAudit('删除', label, `删除「${label}」记录 ${removed} 条`, actor), ...current.audit],
    }));
    return { ok: true, message: `已删除 ${removed} 条记录` };
  }, [state.sys, currentUser]);

  const systemAudit = (
    action: string,
    apiName: string,
    reason: string,
    actor: string,
  ): AuditEvent => ({
    id: `AUD-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
    time: nowTimeSeconds(),
    traceId: makeTraceId(),
    actor,
    actorType: '用户',
    appName: '系统管理',
    apiName,
    action,
    scope: '集团质量管理部 / 系统管理',
    result: 'success',
    risk: 'normal',
    ip: '10.20.1.26',
    reason,
  });

  const saveMenu = useCallback((menu: SystemMenu, isNew: boolean): MutationResult => {
    const name = menu.name.trim();
    const path = menu.path?.trim() ?? '';
    const perms = menu.perms?.trim() ?? '';
    if (!name) return { ok: false, message: '请输入菜单名称。' };
    if (menu.type !== 'F' && !path) return { ok: false, message: '目录与菜单需要填写路由地址。' };
    if (menu.type === 'F' && !perms) return { ok: false, message: '按钮需要填写权限标识。' };
    if (menu.parentId && !state.menus.some((item) => item.id === menu.parentId)) {
      return { ok: false, message: '上级菜单不存在，请重新选择。' };
    }
    if (menu.parentId === menu.id) return { ok: false, message: '上级菜单不能选择自身。' };
    const siblings = state.menus.filter((item) => item.parentId === menu.parentId && item.id !== menu.id);
    if (siblings.some((item) => item.name === name)) return { ok: false, message: '同级下已存在同名菜单。' };
    if (perms && state.menus.some((item) => item.id !== menu.id && item.perms === perms)) {
      return { ok: false, message: `权限标识 ${perms} 已被其他菜单使用。` };
    }
    const actor = currentUser?.name ?? '系统';
    const record: SystemMenu = {
      ...menu,
      name,
      path: menu.type === 'F' ? undefined : path,
      component: menu.type === 'C' ? menu.component?.trim() || undefined : undefined,
      perms: menu.type === 'M' ? undefined : perms || undefined,
      orderNum: Number.isFinite(menu.orderNum) ? Math.max(0, Math.round(menu.orderNum)) : 0,
    };
    if (isNew) {
      const id = `MENU-${Date.now().toString(36).toUpperCase()}`;
      record.id = id;
      setState((current) => ({
        ...current,
        menus: [...current.menus, record],
        roles: current.roles.map((role) => (
          role.builtin ? { ...role, menuIds: [...role.menuIds, id] } : role
        )),
        audit: [
          systemAudit('菜单新增', '菜单管理', `新增${record.type === 'M' ? '目录' : record.type === 'C' ? '菜单' : '按钮'}「${name}」`, actor),
          ...current.audit,
        ],
      }));
      return { ok: true, message: `菜单「${name}」已新增` };
    }
    setState((current) => ({
      ...current,
      menus: current.menus.map((item) => (item.id === record.id ? record : item)),
      audit: [
        systemAudit('菜单修改', '菜单管理', `修改「${name}」的菜单配置与权限标识`, actor),
        ...current.audit,
      ],
    }));
    return { ok: true, message: `菜单「${name}」已保存` };
  }, [state.menus, currentUser]);

  const removeMenu = useCallback((id: string): MutationResult => {
    const target = state.menus.find((item) => item.id === id);
    if (!target) return { ok: false, message: '菜单不存在或已被删除。' };
    if (target.builtin) return { ok: false, message: '内置菜单不可删除。' };
    const ids = new Set<string>([id]);
    let grew = true;
    while (grew) {
      grew = false;
      for (const item of state.menus) {
        if (item.parentId && ids.has(item.parentId) && !ids.has(item.id)) {
          ids.add(item.id);
          grew = true;
        }
      }
    }
    const removedCount = ids.size;
    const actor = currentUser?.name ?? '系统';
    setState((current) => ({
      ...current,
      menus: current.menus.filter((item) => !ids.has(item.id)),
      roles: current.roles.map((role) => ({
        ...role,
        menuIds: role.menuIds.filter((menuId) => !ids.has(menuId)),
      })),
      audit: [
        systemAudit('菜单删除', '菜单管理', `删除「${target.name}」及其下级共 ${removedCount} 项，并同步回收角色授权`, actor),
        ...current.audit,
      ],
    }));
    return { ok: true, message: `已删除「${target.name}」${removedCount > 1 ? `及 ${removedCount - 1} 项下级` : ''}` };
  }, [state.menus, currentUser]);

  const toggleMenuStatus = useCallback((id: string): MutationResult => {
    const target = state.menus.find((item) => item.id === id);
    if (!target) return { ok: false, message: '菜单不存在或已被删除。' };
    if (target.builtin) return { ok: false, message: '内置菜单不可停用。' };
    const next = target.status === 'normal' ? 'disabled' : 'normal';
    const actor = currentUser?.name ?? '系统';
    setState((current) => ({
      ...current,
      menus: current.menus.map((item) => (item.id === id ? { ...item, status: next } : item)),
      audit: [
        systemAudit('菜单状态', '菜单管理', `${next === 'normal' ? '启用' : '停用'}「${target.name}」`, actor),
        ...current.audit,
      ],
    }));
    return { ok: true, message: `「${target.name}」已${next === 'normal' ? '启用' : '停用'}` };
  }, [state.menus, currentUser]);

  const toggleMenuVisible = useCallback((id: string): MutationResult => {
    const target = state.menus.find((item) => item.id === id);
    if (!target) return { ok: false, message: '菜单不存在或已被删除。' };
    if (target.builtin) return { ok: false, message: '内置菜单不可隐藏。' };
    const next = !target.visible;
    const actor = currentUser?.name ?? '系统';
    setState((current) => ({
      ...current,
      menus: current.menus.map((item) => (item.id === id ? { ...item, visible: next } : item)),
      audit: [
        systemAudit('菜单显示', '菜单管理', `${next ? '显示' : '隐藏'}「${target.name}」`, actor),
        ...current.audit,
      ],
    }));
    return { ok: true, message: `「${target.name}」已${next ? '显示' : '隐藏'}` };
  }, [state.menus, currentUser]);

  const saveRole = useCallback((role: Role, isNew: boolean): MutationResult => {
    const name = role.name.trim();
    const key = role.key.trim();
    if (!name) return { ok: false, message: '请输入角色名称。' };
    if (!key) return { ok: false, message: '请输入权限字符。' };
    if (!/^[a-z][a-z0-9_]*$/.test(key)) return { ok: false, message: '权限字符需以小写字母开头，仅包含小写字母、数字与下划线。' };
    if (state.roles.some((item) => item.id !== role.id && item.key === key)) {
      return { ok: false, message: `权限字符 ${key} 已被其他角色使用。` };
    }
    const existing = state.roles.find((item) => item.id === role.id);
    if (!isNew && existing?.builtin) return { ok: false, message: '内置角色不可修改。' };
    const actor = currentUser?.name ?? '系统';
    const record: Role = {
      ...role,
      name,
      key,
      sort: Number.isFinite(role.sort) ? Math.max(0, Math.round(role.sort)) : 0,
      remark: role.remark?.trim() || undefined,
    };
    if (isNew) {
      const id = `ROLE-${Date.now().toString(36).toUpperCase()}`;
      const now = new Date();
      record.id = id;
      record.createdAt = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${nowTimeSeconds().slice(0, 5)}`;
      record.accounts = [];
      record.members = [];
      record.builtin = false;
      record.menuIds = ['DIR-OVERVIEW', 'MENU-DASHBOARD', 'MENU-HOME'];
      setState((current) => ({
        ...current,
        roles: [...current.roles, record],
        audit: [
          systemAudit('角色新增', '角色管理', `新增角色「${name}」（${key}）`, actor),
          ...current.audit,
        ],
      }));
      return { ok: true, message: `角色「${name}」已新增`, id };
    }
    setState((current) => ({
      ...current,
      roles: current.roles.map((item) => (item.id === record.id ? { ...item, ...record, accounts: item.accounts, members: item.members, builtin: item.builtin, menuIds: item.menuIds } : item)),
      audit: [
        systemAudit('角色修改', '角色管理', `修改角色「${name}」的基础信息`, actor),
        ...current.audit,
      ],
    }));
    return { ok: true, message: `角色「${name}」已保存` };
  }, [state.roles, currentUser]);

  const removeRole = useCallback((id: string): MutationResult => {
    const target = state.roles.find((item) => item.id === id);
    if (!target) return { ok: false, message: '角色不存在或已被删除。' };
    if (target.builtin) return { ok: false, message: '内置角色不可删除。' };
    if (target.accounts.length > 0) return { ok: false, message: '该角色仍绑定登录账号，无法删除。' };
    const actor = currentUser?.name ?? '系统';
    setState((current) => ({
      ...current,
      roles: current.roles.filter((item) => item.id !== id),
      audit: [
        systemAudit('角色删除', '角色管理', `删除角色「${target.name}」（${target.key}），成员授权同步解除`, actor),
        ...current.audit,
      ],
    }));
    return { ok: true, message: `角色「${target.name}」已删除` };
  }, [state.roles, currentUser]);

  const setRoleMenus = useCallback((roleId: string, menuIds: string[]): MutationResult => {
    const target = state.roles.find((item) => item.id === roleId);
    if (!target) return { ok: false, message: '角色不存在或已被删除。' };
    if (target.builtin) return { ok: false, message: '内置超级管理员默认拥有全部权限，无需调整。' };
    const valid = new Set(state.menus.map((item) => item.id));
    const next = Array.from(new Set(menuIds.filter((id) => valid.has(id))));
    const actor = currentUser?.name ?? '系统';
    setState((current) => ({
      ...current,
      roles: current.roles.map((role) => (role.id === roleId ? { ...role, menuIds: next } : role)),
      audit: [
        systemAudit('角色授权', '权限管理', `调整「${target.name}」的菜单与按钮权限，共 ${next.length} 项`, actor),
        ...current.audit,
      ],
    }));
    return { ok: true, message: `「${target.name}」权限已保存` };
  }, [state.roles, state.menus, currentUser]);

  const setRoleDataScope = useCallback((roleId: string, scope: DataScopeType, orgs?: string[]): MutationResult => {
    const target = state.roles.find((item) => item.id === roleId);
    if (!target) return { ok: false, message: '角色不存在或已被删除。' };
    if (target.builtin) return { ok: false, message: '内置超级管理员默认为全部数据权限。' };
    if (scope === 'custom' && (!orgs || orgs.length === 0)) {
      return { ok: false, message: '自定数据权限至少需要勾选一个组织。' };
    }
    const actor = currentUser?.name ?? '系统';
    setState((current) => ({
      ...current,
      roles: current.roles.map((role) => (role.id === roleId
        ? { ...role, dataScope: scope, dataScopeOrgs: scope === 'custom' ? orgs : undefined }
        : role)),
      audit: [
        systemAudit('数据权限', '权限管理', `调整「${target.name}」的数据权限范围`, actor),
        ...current.audit,
      ],
    }));
    return { ok: true, message: `「${target.name}」数据权限已保存` };
  }, [state.roles, currentUser]);

  const addRoleMembers = useCallback((roleId: string, staffIds: string[]): MutationResult => {
    const target = state.roles.find((item) => item.id === roleId);
    if (!target) return { ok: false, message: '角色不存在或已被删除。' };
    if (target.builtin) return { ok: false, message: '内置角色的成员不可调整。' };
    const valid = new Set(state.staff.map((person) => person.id));
    const next = staffIds.filter((id) => valid.has(id));
    if (next.length === 0) return { ok: false, message: '请选择要授权的成员。' };
    const actor = currentUser?.name ?? '系统';
    setState((current) => ({
      ...current,
      roles: current.roles.map((role) => {
        if (role.id === roleId) return { ...role, members: Array.from(new Set([...role.members, ...next])) };
        return { ...role, members: role.members.filter((id) => !next.includes(id)) };
      }),
      audit: [
        systemAudit('成员授权', '权限管理', `向「${target.name}」新增 ${next.length} 名成员`, actor),
        ...current.audit,
      ],
    }));
    return { ok: true, message: `已向「${target.name}」授权 ${next.length} 名成员` };
  }, [state.roles, state.staff, currentUser]);

  const removeRoleMember = useCallback((roleId: string, staffId: string): MutationResult => {
    const target = state.roles.find((item) => item.id === roleId);
    if (!target) return { ok: false, message: '角色不存在或已被删除。' };
    if (target.builtin) return { ok: false, message: '内置角色的成员不可调整。' };
    const person = state.staff.find((item) => item.id === staffId);
    const actor = currentUser?.name ?? '系统';
    setState((current) => ({
      ...current,
      roles: current.roles.map((role) => (role.id === roleId ? { ...role, members: role.members.filter((id) => id !== staffId) } : role)),
      audit: [
        systemAudit('成员授权', '权限管理', `从「${target.name}」移除成员 ${person?.name ?? staffId}`, actor),
        ...current.audit,
      ],
    }));
    return { ok: true, message: `已移除成员 ${person?.name ?? staffId}` };
  }, [state.roles, state.staff, currentUser]);

  const resetDemo = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setState(seedState());
  }, []);

  const value = useMemo<AppContextValue>(() => ({
    state,
    currentUser,
    toasts,
    login,
    logout,
    addApp,
    launchApp,
    publishApp,
    submitApproval,
    decideApproval,
    runDebug,
    resolveRisk,
    completeSync,
    resetDemo,
    saveMenu,
    removeMenu,
    toggleMenuStatus,
    toggleMenuVisible,
    saveRole,
    removeRole,
    setRoleMenus,
    setRoleDataScope,
    addRoleMembers,
    removeRoleMember,
    saveSysRecord,
    removeSysRecords,
    toast,
    dismissToast,
  }), [state, currentUser, toasts, login, logout, addApp, launchApp, publishApp, submitApproval, decideApproval, runDebug, resolveRisk, completeSync, resetDemo, saveMenu, removeMenu, toggleMenuStatus, toggleMenuVisible, saveRole, removeRole, setRoleMenus, setRoleDataScope, addRoleMembers, removeRoleMember, saveSysRecord, removeSysRecords, toast, dismissToast]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used inside AppProvider');
  return context;
}
