import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Copy,
  Download,
  FileSearch,
  Globe2,
  KeyRound,
  Layers3,
  LockKeyhole,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  UserRound,
  X,
  XCircle,
} from 'lucide-react';
import type { AuditEvent, RiskLevel } from '../types';
import { useApp } from '../context/AppContext';
import { cx, downloadCsv, formatNumber, riskForAi } from '../lib/utils';
import { Badge, Drawer, EmptyState } from '../components/ui';

type ResultFilter = 'all' | 'success' | 'blocked';
type RiskFilter = 'all' | RiskLevel;

const RESULT_LABEL: Record<ResultFilter, string> = { all: '全部结果', success: '成功', blocked: '已拦截' };
const RISK_LABEL: Record<RiskFilter, string> = { all: '全部风险', normal: '正常', warning: '关注', critical: '高危' };

function riskToneFromLevel(level: RiskLevel): 'success' | 'warning' | 'danger' {
  if (level === 'critical') return 'danger';
  if (level === 'warning') return 'warning';
  return 'success';
}

function AuditDetail({ event, onClose }: { event: AuditEvent | null; onClose: () => void }) {
  const { state, toast } = useApp();
  if (!event) return null;
  const associatedRisk = state.riskAlerts.find((risk) => risk.traceId === event.traceId);
  const passed = event.result === 'success';
  const isUnregistered = event.reason?.includes('未登记');
  const isScopeBlocked = event.reason?.includes('数据范围');
  const steps = [
    { title: '身份认证', detail: `${event.actorType} · ${event.actor}`, state: 'done', icon: UserRound },
    { title: '应用与接口鉴权', detail: isUnregistered ? '应用未登记' : passed ? '应用与接口授权校验通过' : event.reason ?? '鉴权未通过', state: isUnregistered || !passed ? 'failed' : 'done', icon: KeyRound },
    { title: '数据范围与字段脱敏', detail: isScopeBlocked ? '数据范围校验不通过，未返回数据' : passed ? '范围校验通过，敏感字段已脱敏' : '未执行', state: isScopeBlocked || !passed ? 'failed' : 'done', icon: Layers3 },
    { title: '审计落盘', detail: `已记录 traceId ${event.traceId}`, state: 'done', icon: ShieldCheck },
  ];

  const copyTrace = async () => {
    try {
      await navigator.clipboard.writeText(event.traceId);
      toast('traceId 已复制');
    } catch {
      toast('复制失败，请手动选择', 'warning');
    }
  };

  return (
    <Drawer
      open
      onClose={onClose}
      width={630}
      title={(
        <div className="audit-drawer-title">
          <span className={cx('audit-drawer-icon', passed ? 'success' : 'blocked')}>
            {passed ? <CheckCircle2 size={23} /> : <ShieldX size={23} />}
          </span>
          <div><h2>访问详情</h2><p><code>{event.traceId}</code></p></div>
        </div>
      )}
      footer={(
        <div className="audit-drawer-footer">
          <span><LockKeyhole size={14} /> 审计日志不可篡改 · 保留 180 天</span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={copyTrace}><Copy size={14} /> 复制 traceId</button>
        </div>
      )}
    >
      <div className={cx('audit-result-banner', passed ? 'success' : 'blocked')}>
        <span>{passed ? <CheckCircle2 size={19} /> : <ShieldX size={19} />}</span>
        <div>
          <strong>{passed ? '访问已完成，全程可追溯' : '请求已被网关拦截，未返回数据'}</strong>
          <p>{passed ? '身份、应用、接口、数据范围与字段访问均已纳入留痕。' : event.reason ?? '请求未通过安全校验。'}</p>
        </div>
        <Badge tone={passed ? 'success' : 'danger'}>{passed ? '成功' : '已拦截'}</Badge>
      </div>

      <div className="audit-detail-meta">
        <div><span>发生时间</span><strong>2026-12-24 {event.time}</strong></div>
        <div><span>来源 IP</span><strong><Globe2 size={13} /> {event.ip}</strong></div>
        <div><span>访问主体</span><strong>{event.actor} <small>{event.actorType}</small></strong></div>
        <div><span>风险标记</span><Badge tone={riskToneFromLevel(event.risk)}>{riskForAi(event.risk)}</Badge></div>
      </div>

      <section className="audit-section">
        <div className="audit-section-head"><h3>安全校验链路</h3><span>{passed ? '全部通过' : '已阻断'}</span></div>
        <div className="audit-chain">
          {steps.map((step, index) => {
            const Icon = step.icon;
            return (
              <div className={cx('audit-chain-step', step.state === 'failed' && 'is-failed')} key={step.title}>
                <span className="audit-chain-marker">{step.state === 'failed' ? <X size={13} /> : <Check size={13} />}</span>
                <span className="audit-chain-icon"><Icon size={16} /></span>
                <div><strong>{step.title}</strong><small>{step.detail}</small></div>
                {index < steps.length - 1 && <i />}
              </div>
            );
          })}
        </div>
      </section>

      <section className="audit-section">
        <div className="audit-section-head"><h3>访问上下文</h3></div>
        <div className="audit-context-grid">
          <div><span>应用</span><strong>{event.appName}</strong></div>
          <div><span>接口</span><strong>{event.apiName}</strong></div>
          <div><span>操作</span><strong>{event.action}</strong></div>
          <div><span>数据范围</span><strong>{event.scope}</strong></div>
        </div>
        {!passed && (
          <div className="audit-reason-box"><ShieldAlert size={17} /><div><strong>拦截原因</strong><p>{event.reason}</p></div></div>
        )}
      </section>

      <section className="audit-section">
        <div className="audit-section-head"><h3>字段与脱敏</h3><span>{passed ? `${event.fields?.length ?? 0} 个返回字段` : '未返回数据'}</span></div>
        {passed ? (
          <div className="audit-fields">
            {event.fields && event.fields.length > 0 ? event.fields.map((field) => <code key={field}>{field}</code>) : <span className="audit-no-field">本次调用未返回敏感字段</span>}
          </div>
        ) : (
          <div className="audit-no-data">请求在安全校验阶段被阻断，没有数据离开网关。</div>
        )}
        <div className="audit-mask-note"><LockKeyhole size={14} /> 敏感字段在网关出站前脱敏，原始值不写入审计日志。</div>
      </section>

      {associatedRisk && (
        <section className="audit-section">
          <div className="audit-section-head"><h3>关联风险</h3></div>
          <div className="related-risk">
            <span className={cx('related-risk-icon', associatedRisk.level === '高' ? 'high' : 'medium')}><AlertTriangle size={18} /></span>
            <div><strong>{associatedRisk.title}</strong><p>{associatedRisk.suggestion}</p></div>
            <Badge tone={associatedRisk.status === 'open' ? 'warning' : 'success'}>{associatedRisk.status === 'open' ? '待处置' : '已处置'}</Badge>
          </div>
        </section>
      )}

      <div className="audit-immutable-note">
        <FileSearch size={15} /> 本条记录由网关自动生成，内容不可修改。若需核查原始请求，请凭 traceId 联系平台管理员。
      </div>
    </Drawer>
  );
}

export function AuditPage() {
  const { state, resolveRisk, toast } = useApp();
  const [searchParams] = useSearchParams();
  const qParam = searchParams.get('q') ?? '';
  const initialMatch = useMemo(() => state.audit.find((event) => event.traceId === qParam), [qParam, state.audit]);
  const [query, setQuery] = useState(qParam);
  const [resultFilter, setResultFilter] = useState<ResultFilter>('all');
  const [riskFilter, setRiskFilter] = useState<RiskFilter>('all');
  const [selectedId, setSelectedId] = useState<string | null>(initialMatch?.id ?? null);
  const [lastQ, setLastQ] = useState(qParam);

  useEffect(() => {
    if (qParam && qParam !== lastQ) {
      setLastQ(qParam);
      setQuery(qParam);
      const match = state.audit.find((event) => event.traceId === qParam);
      if (match) setSelectedId(match.id);
    }
  }, [lastQ, qParam, state.audit]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.audit.filter((event) => {
      const matchQuery = !q || `${event.time} ${event.traceId} ${event.actor} ${event.appName} ${event.apiName} ${event.action} ${event.scope} ${event.ip} ${event.reason ?? ''}`.toLowerCase().includes(q);
      const matchResult = resultFilter === 'all' || event.result === resultFilter;
      const matchRisk = riskFilter === 'all' || event.risk === riskFilter;
      return matchQuery && matchResult && matchRisk;
    });
  }, [query, resultFilter, riskFilter, state.audit]);

  const openAlerts = state.riskAlerts.filter((alert) => alert.status === 'open');
  const selectedEvent = state.audit.find((event) => event.id === selectedId) ?? null;

  const exportCsv = () => {
    if (filtered.length === 0) {
      toast('当前筛选下没有可导出的审计记录', 'warning');
      return;
    }
    const rows = [
      ['发生时间', 'traceId', '访问主体', '身份类型', '应用', '接口', '操作', '数据范围', '结果', '风险', '来源 IP', '说明'],
      ...filtered.map((event) => [
        `2026-12-24 ${event.time}`,
        event.traceId,
        event.actor,
        event.actorType,
        event.appName,
        event.apiName,
        event.action,
        event.scope,
        event.result === 'success' ? '成功' : '已拦截',
        riskForAi(event.risk),
        event.ip,
        event.reason ?? '',
      ]),
    ];
    downloadCsv('KMQCMP-安全审计-20261224.csv', rows);
    toast(`已导出 ${filtered.length} 条审计记录`);
  };

  const markResolved = (id: string) => {
    resolveRisk(id);
    toast('已标记处置，风险闭环记录已保留');
  };

  const openAlertTrace = (traceId: string) => {
    const event = state.audit.find((item) => item.traceId === traceId);
    if (event) setSelectedId(event.id);
  };

  const hasFilters = Boolean(query || resultFilter !== 'all' || riskFilter !== 'all');
  const clearFilters = () => { setQuery(''); setResultFilter('all'); setRiskFilter('all'); };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <div className="eyebrow">Security Audit</div>
          <h1 className="page-title">安全审计</h1>
          <p className="page-desc">每一次数据访问，都能回答：谁、通过哪个应用、调用了什么接口、访问了哪些范围、结果如何。安全治理不靠事后追责，而靠实时可见。</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-ghost" type="button" onClick={exportCsv}>
            <Download size={16} /> 导出当前记录
          </button>
        </div>
      </div>

      <div className="audit-kpi-row">
        <div className="audit-kpi">
          <span className="audit-kpi-icon teal"><ShieldCheck size={19} /></span>
          <div><span>今日访问记录</span><strong>{formatNumber(state.todayCalls)}</strong><small>全部经统一网关</small></div>
          <span className="audit-kpi-badge">100% 留痕</span>
        </div>
        <div className="audit-kpi">
          <span className="audit-kpi-icon green"><UserRound size={19} /></span>
          <div><span>可追溯主体</span><strong>{new Set([...state.audit.map((event) => event.actor), ...state.apps.map((app) => app.clientId), ...state.staff.map((person) => person.id)]).size}</strong><small>用户与服务身份</small></div>
          <span className="audit-kpi-badge">身份映射</span>
        </div>
        <div className="audit-kpi">
          <span className="audit-kpi-icon amber"><ShieldAlert size={19} /></span>
          <div><span>近 7 天异常拦截</span><strong>37</strong><small>未登记 / 越权 / 超限</small></div>
          <span className="audit-kpi-badge amber">自动阻断</span>
        </div>
        <div className="audit-kpi">
          <span className="audit-kpi-icon red"><AlertTriangle size={19} /></span>
          <div><span>待处置风险预警</span><strong>{openAlerts.length}</strong><small>需人工确认闭环</small></div>
          <span className="audit-kpi-badge red">关注</span>
        </div>
      </div>

      <div className="audit-layout">
        <div className="card audit-main-card">
          <div className="audit-toolbar">
            <div className="search-field audit-search">
              <Search size={17} />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="搜索 traceId、人员、应用、接口、IP…"
                aria-label="搜索安全审计记录"
              />
              {query && <button className="input-clear" type="button" onClick={() => setQuery('')} aria-label="清除搜索"><X size={15} /></button>}
            </div>
            <select className="select select-compact" value={resultFilter} onChange={(event) => setResultFilter(event.target.value as ResultFilter)} aria-label="按结果筛选">
              {Object.entries(RESULT_LABEL).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
            </select>
            <select className="select select-compact" value={riskFilter} onChange={(event) => setRiskFilter(event.target.value as RiskFilter)} aria-label="按风险等级筛选">
              {Object.entries(RISK_LABEL).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
            </select>
            {hasFilters && <button className="text-link small" type="button" onClick={clearFilters}>清除筛选</button>}
          </div>
          <div className="audit-results-line">
            <strong>{filtered.length}</strong> 条记录
            {query && <span>· 关键词 “{query.length > 28 ? `${query.slice(0, 28)}…` : query}”</span>}
            <span className="audit-sort">按时间倒序</span>
          </div>

          {filtered.length === 0 ? (
            <EmptyState icon={<Search size={23} />} title="没有找到匹配的审计记录" description="请确认 traceId 是否完整，或清除搜索条件后再试。" action={<button className="btn btn-ghost btn-sm" type="button" onClick={clearFilters}>清除筛选</button>} />
          ) : (
            <div className="table-wrap">
              <table className="data-table audit-table">
                <thead>
                  <tr><th>时间</th><th>访问主体</th><th>应用</th><th>接口 / 操作</th><th>数据范围</th><th>结果</th><th>风险</th><th>traceId</th><th /></tr>
                </thead>
                <tbody>
                  {filtered.map((event) => (
                    <tr
                      key={event.id}
                      className={cx('clickable-row', event.risk === 'critical' && 'row-critical')}
                      tabIndex={0}
                      onClick={() => setSelectedId(event.id)}
                      onKeyDown={(keyboardEvent) => { if (keyboardEvent.key === 'Enter') setSelectedId(event.id); }}
                    >
                      <td><span className="audit-time">{event.time}</span></td>
                      <td>
                        <div className="audit-actor"><strong>{event.actor}</strong><small>{event.actorType} · {event.ip}</small></div>
                      </td>
                      <td><span className="audit-app">{event.appName}</span></td>
                      <td><div className="audit-api"><strong>{event.apiName}</strong><small>{event.action}</small></div></td>
                      <td><span className="audit-scope">{event.scope}</span></td>
                      <td><Badge tone={event.result === 'success' ? 'success' : 'danger'} dot>{event.result === 'success' ? '成功' : '已拦截'}</Badge></td>
                      <td><Badge tone={riskToneFromLevel(event.risk)}>{riskForAi(event.risk)}</Badge></td>
                      <td><code className="audit-trace">{event.traceId}</code></td>
                      <td><ChevronRight size={16} className="row-arrow" /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="table-foot">
            <span>共 {filtered.length} 条 · 全部为脱敏后的审计元数据</span>
            <span className="table-foot-note"><ShieldCheck size={13} /> 日志防篡改 · 在线留存 180 天</span>
          </div>
        </div>

        <aside className="audit-side">
          <div className="card risk-panel">
            <div className="risk-panel-head">
              <div><span className="section-kicker">Risk queue</span><h2>风险预警</h2></div>
              <Badge tone={openAlerts.length ? 'danger' : 'success'} dot>{openAlerts.length} 项待处置</Badge>
            </div>
            <p className="risk-panel-desc">平台自动识别异常访问，网关先行阻断，再进入人工确认与闭环。</p>
            <div className="risk-list">
              {state.riskAlerts.map((risk) => {
                const resolved = risk.status === 'resolved';
                return (
                  <div className={cx('risk-item', resolved && 'is-resolved')} key={risk.id}>
                    <div className="risk-item-top">
                      <span className={cx('risk-badge', risk.level === '高' ? 'high' : risk.level === '中' ? 'medium' : 'low')}>{risk.level}风险</span>
                      <time>{risk.time}</time>
                      <Badge tone={resolved ? 'success' : 'warning'}>{resolved ? '已处置' : '待处置'}</Badge>
                    </div>
                    <button type="button" className="risk-title-btn" onClick={() => openAlertTrace(risk.traceId)}>
                      <strong>{risk.title}</strong><ArrowRight size={14} />
                    </button>
                    <p>{risk.description}</p>
                    <div className="risk-suggestion"><strong>处置建议</strong>{risk.suggestion}</div>
                    <div className="risk-item-foot">
                      <button type="button" className="trace-link" onClick={() => openAlertTrace(risk.traceId)}><code>{risk.traceId}</code> <ArrowRight size={12} /></button>
                      {!resolved ? (
                        <button type="button" className="btn btn-ghost btn-xs" onClick={() => markResolved(risk.id)}><Check size={13} /> 标记已处置</button>
                      ) : (
                        <span className="risk-closed"><CheckCircle2 size={13} /> 已闭环</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="risk-panel-foot"><ShieldCheck size={14} /> 所有处置动作也写入审计，不能删除原始记录</div>
          </div>

          <div className="audit-retention-card">
            <span className="retention-icon"><FileSearch size={20} /></span>
            <div>
              <strong>完整的访问上下文</strong>
              <p>一条审计记录串起人员、服务身份、应用、接口、授权范围、字段与网关策略结果，可按 traceId 直达。</p>
            </div>
            <div className="retention-tags"><span>用户身份</span><span>服务身份</span><span>应用</span><span>接口</span><span>字段</span></div>
          </div>
        </aside>
      </div>

      <AuditDetail event={selectedEvent} onClose={() => setSelectedId(null)} />
    </div>
  );
}
