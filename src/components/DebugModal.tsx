import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  CircleSlash,
  Clock3,
  Copy,
  LoaderCircle,
  LockKeyhole,
  Play,
  RotateCcw,
  ShieldCheck,
  TerminalSquare,
  UserRound,
} from 'lucide-react';
import type { DebugResult } from '../context/AppContext';
import { useApp } from '../context/AppContext';
import { APIS, API_MAP } from '../data';
import { formatCompact, formatPercent } from '../lib/utils';
import { Badge, Modal } from './ui';
import { JsonView } from './JsonView';

function defaultParams(apiId: string) {
  const api = API_MAP[apiId];
  if (!api) return {};
  return Object.fromEntries(api.params.map((param) => [param.name, param.example]));
}

export function DebugModal({
  initialAppId,
  initialApiId,
  onClose,
}: {
  initialAppId?: string | null;
  initialApiId?: string | null;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const { state, runDebug, toast } = useApp();
  const availableApps = useMemo(() => state.apps.filter((app) => app.status !== 'offline'), [state.apps]);
  const initialApp = useMemo(() => {
    return availableApps.find((app) => app.id === initialAppId)
      ?? (initialApiId ? availableApps.find((app) => app.apis.includes(initialApiId)) : undefined)
      ?? availableApps.find((app) => app.status === 'running')
      ?? availableApps[0];
  }, [availableApps, initialApiId, initialAppId]);
  const initialApi = initialApiId && API_MAP[initialApiId]
    ? initialApiId
    : initialApp?.apis[0] ?? APIS[0].id;

  const [appId, setAppId] = useState(initialApp?.id ?? '');
  const [apiId, setApiId] = useState(initialApi);
  const [params, setParams] = useState<Record<string, string>>(() => defaultParams(initialApi));
  const [result, setResult] = useState<DebugResult | null>(null);
  const [loading, setLoading] = useState(false);
  const timerRef = useRef<number | null>(null);

  const app = state.apps.find((item) => item.id === appId);
  const api = API_MAP[apiId];
  const authorized = Boolean(app && api && app.apis.includes(api.id));
  const authorization = state.approvals.find(
    (approval) => approval.appId === appId && approval.status === 'approved' && approval.apiIds.includes(apiId),
  );

  useEffect(() => {
    setParams(defaultParams(apiId));
    setResult(null);
  }, [apiId]);

  useEffect(() => {
    setResult(null);
  }, [appId]);

  useEffect(() => () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
  }, []);

  const changeApi = (nextApiId: string) => {
    setApiId(nextApiId);
    setErrors('');
  };

  const [errors, setErrors] = useState('');

  const resetParams = () => {
    setParams(defaultParams(apiId));
    toast('已恢复示例参数');
  };

  const send = () => {
    if (!app || !api || loading) return;
    setErrors('');
    setLoading(true);
    setResult(null);
    timerRef.current = window.setTimeout(() => {
      const response = runDebug({ appId, apiId, params });
      setResult(response);
      setLoading(false);
      if (response.ok) {
        toast('调用成功，已写入网关日志与安全审计');
      } else {
        toast(response.message ?? '请求被网关拦截', 'warning');
      }
    }, 480);
  };

  const copyTrace = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.traceId);
      toast('traceId 已复制');
    } catch {
      toast('复制失败，请手动选择', 'warning');
    }
  };

  const openAudit = () => {
    if (!result) return;
    onClose();
    navigate(`/audit?q=${result.traceId}`);
  };

  const appApis = app?.apis ?? [];
  const authorizedOptions = APIS.filter((item) => appApis.includes(item.id));
  const otherOptions = APIS.filter((item) => !appApis.includes(item.id));

  return (
    <Modal
      open
      onClose={onClose}
      title="在线调试"
      subtitle="模拟一次经过统一网关的真实授权校验，不访问任何生产数据。"
      size="xl"
      className="debug-modal"
      footer={(
        <div className="debug-footer">
          <span><ShieldCheck size={15} /> 模拟调用会写入网关日志与安全审计，可在安全审计中按 traceId 查看。</span>
          <button className="btn btn-ghost btn-sm" type="button" onClick={onClose}>关闭</button>
        </div>
      )}
    >
      <div className="debug-grid">
        <div className="debug-panel request-panel">
          <div className="debug-panel-head">
            <span className="debug-step-number">01</span>
            <div><h3>请求配置</h3><p>选择调用主体与接口，填入参数</p></div>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="debug-app">调用应用</label>
            <select
              id="debug-app"
              className="select"
              value={appId}
              onChange={(event) => setAppId(event.target.value)}
            >
              {availableApps.map((item) => (
                <option key={item.id} value={item.id}>{item.name} · {item.org}</option>
              ))}
            </select>
          </div>

          {app && (
            <div className="debug-identity">
              <span className="debug-identity-icon">
                <UserRound size={15} />
              </span>
              <div>
                <small>本次调用身份</small>
                <strong>{app.owner} ·质控应用调用</strong>
              </div>
              <Badge tone="info">应用身份</Badge>
            </div>
          )}

          <div className="field-group">
            <label className="field-label" htmlFor="debug-api">数据接口</label>
            <select id="debug-api" className="select" value={apiId} onChange={(event) => changeApi(event.target.value)}>
              {authorizedOptions.length > 0 && (
                <optgroup label="已授权接口">
                  {authorizedOptions.map((item) => (
                    <option key={item.id} value={item.id}>{item.name}</option>
                  ))}
                </optgroup>
              )}
              {otherOptions.length > 0 && (
                <optgroup label="未授权接口（调用将被拦截）">
                  {otherOptions.map((item) => (
                    <option key={item.id} value={item.id}>{item.name}</option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>

          {api && (
            <>
              <div className="debug-api-meta">
                <span className={`method-pill method-${api.method.toLowerCase()}`}>{api.method}</span>
                <code>{api.path}</code>
                <Badge tone={authorized ? 'success' : 'warning'} dot>{authorized ? '已授权' : '未授权'}</Badge>
              </div>
              {!authorized && (
                <div className="debug-warning">
                  <AlertTriangle size={16} />
                  <span>当前主体尚未获得该接口授权。仍然可以发起调用，体验网关的 403 拦截与审计留痕。</span>
                </div>
              )}
              {authorized && (
                <div className="debug-scope">
                  <span><LockKeyhole size={14} /> 授权范围</span>
                  <strong>
                    {authorization
                      ? `${authorization.scope.companies.join('、')} / ${authorization.scope.specialties.join('、') || '全部专业组'}`
                      : `${app?.org ?? '已授权组织'} / 已授权数据范围`}
                  </strong>
                </div>
              )}
            </>
          )}

          {api && (
            <div className="params-block">
              <div className="params-head">
                <strong>请求参数</strong>
                <button type="button" className="text-link small" onClick={resetParams}><RotateCcw size={13} /> 恢复示例值</button>
              </div>
              <div className="params-grid">
                {api.params.map((param) => (
                  <div className={param.in === 'path' ? 'field-group span-two' : 'field-group'} key={param.name}>
                    <label className="field-label" htmlFor={`debug-param-${param.name}`}>
                      <code>{param.name}</code>
                      {param.required && <span>*</span>}
                      <small>{param.in === 'path' ? 'Path' : 'Query'}</small>
                    </label>
                    <input
                      id={`debug-param-${param.name}`}
                      className="input input-small"
                      value={params[param.name] ?? ''}
                      onChange={(event) => {
                        setErrors('');
                        setParams((current) => ({ ...current, [param.name]: event.target.value }));
                      }}
                      placeholder={param.example}
                    />
                    <span className="field-hint">{param.description}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {errors && <div className="form-error"><span>!</span>{errors}</div>}
          <button
            type="button"
            className="btn btn-primary debug-send"
            onClick={send}
            disabled={!app || !api || loading}
          >
            {loading ? <LoaderCircle size={17} className="spin" /> : <Play size={16} fill="currentColor" />}
            {loading ? '网关正在校验…' : '发起模拟调用'}
            {!loading && <span className="button-key">⌘ ↵</span>}
          </button>
          <div className="debug-quick-stats">
            <span><Clock3 size={13} /> P95 {api?.latency ?? '—'} ms</span>
            <span><ShieldCheck size={13} /> 成功率 {api ? formatPercent(api.successRate, 2) : '—'}</span>
            <span><TerminalSquare size={13} /> {api ? formatCompact(api.monthlyCalls) : '—'} 次/月</span>
          </div>
        </div>

        <div className="debug-panel response-panel">
          <div className="debug-panel-head">
            <span className="debug-step-number">02</span>
            <div><h3>网关响应</h3><p>身份 → 授权 → 范围 → 脱敏 → 审计</p></div>
          </div>

          {!result && !loading && (
            <div className="debug-placeholder">
              <span><TerminalSquare size={28} /></span>
              <strong>等待发起调用</strong>
              <p>网关将依次校验调用身份、应用授权、接口授权与数据范围。通过后，自动对敏感字段脱敏并记录审计。</p>
              <div className="placeholder-checks">
                <span><Check size={13} /> 身份校验</span>
                <span><Check size={13} /> 接口鉴权</span>
                <span><Check size={13} /> 数据范围</span>
                <span><Check size={13} /> 字段脱敏</span>
              </div>
            </div>
          )}

          {loading && (
            <div className="debug-loading">
              <span><LoaderCircle size={26} className="spin" /></span>
              <strong>正在通过网关安全校验</strong>
              <div className="loading-line"><i /><i /><i /></div>
              <p>校验身份与授权范围，准备模拟响应…</p>
            </div>
          )}

          {result && (
            <div className="debug-result">
              <div className={result.ok ? 'result-banner success' : 'result-banner blocked'}>
                <span className="result-icon">
                  {result.ok ? <CheckCircle2 size={20} /> : <CircleSlash size={20} />}
                </span>
                <div>
                  <strong>{result.ok ? '200 · 调用成功' : `${result.status} · 请求已拦截`}</strong>
                  <small>{result.ok ? '授权校验、范围过滤与字段脱敏均已通过' : result.message}</small>
                </div>
                <span className="result-latency">{result.latency} ms</span>
              </div>

              <div className="result-traces">
                <div>
                  <span>traceId</span>
                  <div className="trace-copy">
                    <code>{result.traceId}</code>
                    <button type="button" className="copy-btn" onClick={copyTrace}><Copy size={13} /> 复制</button>
                  </div>
                </div>
                {result.ok && (
                  <div>
                    <span>数据范围</span>
                    <strong>{result.scope}</strong>
                  </div>
                )}
              </div>

              {result.ok && (
                <div className="result-mask-row">
                  <ShieldCheck size={14} />
                  <div className="result-field-notes">
                    <span>
                      <strong>字段范围</strong> 已按审批授权字段返回
                      {result.filteredFields.length > 0 && (
                        <>，并过滤 {result.filteredFields.length} 个未授权字段：{result.filteredFields.map((field) => <code key={field}>{field}</code>)}</>
                      )}
                    </span>
                    {result.maskedFields.length > 0 ? (
                      <span><strong>字段脱敏</strong> 已自动脱敏 {result.maskedFields.length} 个字段：{result.maskedFields.map((field) => <code key={field}>{field}</code>)}</span>
                    ) : (
                      <span><strong>字段脱敏</strong> 本次返回不包含需要脱敏的敏感字段。</span>
                    )}
                  </div>
                </div>
              )}

              <div className="json-panel result-json">
                <div className="json-panel-bar">
                  <span className="json-status"><i /> {result.status}</span>
                  <span>application/json</span>
                </div>
                <JsonView value={result.body} />
              </div>

              <div className="result-actions">
                <span><ShieldCheck size={14} /> 已将本次调用写入审计</span>
                <button type="button" className="text-link" onClick={openAudit}>在安全审计中查看 <ArrowRight size={14} /></button>
              </div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
