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
  STAFF_SEED,
  SYNC_LOG_SEED,
} from '../data';
import type {
  Account,
  ApiDef,
  AppMode,
  AppRecord,
  Approval,
  AuditEvent,
  DataScope,
  GatewayLog,
  RiskAlert,
  StaffMember,
  SyncLog,
  UserRole,
} from '../types';

const STORAGE_KEY = 'kmqcp_demo_v1';
// v5: RuoYi 式系统外壳 + 金域品牌色卡，沿用演示登录态与业务数据。
const STORAGE_VERSION = 4;

interface DemoState {
  apps: AppRecord[];
  approvals: Approval[];
  audit: AuditEvent[];
  gatewayLogs: GatewayLog[];
  riskAlerts: RiskAlert[];
  syncLogs: SyncLog[];
  staff: StaffMember[];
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
  login: (username: string, password: string, role: UserRole) => { ok: boolean; message?: string };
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
  toast: (message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: number) => void;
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

  const login = useCallback((username: string, password: string, role: UserRole) => {
    if (!username.trim() || !password) return { ok: false, message: '请输入账号和密码。' };
    const account = ACCOUNTS.find((item) => item.role === role);
    if (!account) return { ok: false, message: '当前身份暂不可用，请稍后重试。' };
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
    toast,
    dismissToast,
  }), [state, currentUser, toasts, login, logout, addApp, launchApp, publishApp, submitApproval, decideApproval, runDebug, resolveRisk, completeSync, resetDemo, toast, dismissToast]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used inside AppProvider');
  return context;
}
