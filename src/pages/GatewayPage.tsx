import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Check,
  ChevronRight,
  Clock3,
  Copy,
  Database,
  Gauge,
  GlobeLock,
  KeyRound,
  Layers3,
  LockKeyhole,
  Network,
  Play,
  ShieldCheck,
  ShieldAlert,
  TerminalSquare,
  UserCheck,
} from 'lucide-react';
import { MONTH_CHART, WEEK_CHART } from '../data';
import { useApp } from '../context/AppContext';
import { cx, formatCompact, formatNumber } from '../lib/utils';
import { AreaChart } from '../components/Charts';
import { DebugModal } from '../components/DebugModal';
import { Badge, EmptyState } from '../components/ui';

type LogFilter = 'all' | 'success' | 'blocked';

const POLICIES = [
  { icon: GlobeLock, title: '未登记应用默认拒绝', detail: '没有平台颁发的应用身份，请求在入口即被阻断', stat: '已生效' },
  { icon: LockKeyhole, title: '字段级脱敏', detail: '姓名、序列号、联系方式等 12 类敏感字段自动掩码', stat: '12 类规则' },
  { icon: Layers3, title: '四层数据范围交集', detail: '子公司 → 实验室 → 专业组 → 检验项目逐级校验', stat: '强制生效' },
  { icon: Gauge, title: '调用频率控制', detail: '按应用身份独立限流，默认 60 次 / 分钟；超限返回 429', stat: '60 次/分钟' },
  { icon: ShieldAlert, title: '异常行为拦截', detail: '5 分钟内连续 3 次越权调用，临时冻结并触发风险预警', stat: '自动处置' },
];

const FLOW_STEPS = [
  { icon: UserCheck, title: '身份校验', detail: 'OIDC / 服务身份', meta: '已生效' },
  { icon: KeyRound, title: '接口鉴权', detail: '应用 + 接口授权', meta: '已生效' },
  { icon: Layers3, title: '数据范围', detail: '四层范围取交集', meta: '已生效' },
  { icon: LockKeyhole, title: '字段脱敏', detail: '敏感值出站前处理', meta: '已生效' },
  { icon: Gauge, title: '频率控制', detail: '应用级配额限流', meta: '已生效' },
  { icon: ShieldCheck, title: '审计落盘', detail: 'traceId 全链路留痕', meta: '已生效' },
];

function limitTrace(trace: string) {
  return trace.length > 14 ? `${trace.slice(0, 14)}…` : trace;
}

export function GatewayPage() {
  const navigate = useNavigate();
  const { state, toast } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const [range, setRange] = useState<'7d' | '30d'>('7d');
  const [logFilter, setLogFilter] = useState<LogFilter>('all');
  const [debugOpen, setDebugOpen] = useState(Boolean(searchParams.get('app')));
  const [debugAppId, setDebugAppId] = useState<string | null>(searchParams.get('app'));

  useEffect(() => {
    const appParam = searchParams.get('app');
    if (appParam && !debugOpen) {
      setDebugAppId(appParam);
      setDebugOpen(true);
    }
  }, [debugOpen, searchParams]);

  const closeDebug = () => {
    setDebugOpen(false);
    const next = new URLSearchParams(searchParams);
    next.delete('app');
    setSearchParams(next, { replace: true });
  };

  const chartData = range === '7d' ? WEEK_CHART : MONTH_CHART;
  const chartTotal = chartData.reduce((sum, point) => sum + point.value, 0);
  const blocked = 37;
  const logs = state.gatewayLogs.filter((log) => {
    if (logFilter === 'all') return true;
    if (logFilter === 'success') return log.status === 'success';
    return log.status !== 'success';
  });

  const stats = [
    { label: '今日调用', value: formatNumber(state.todayCalls), note: '较昨日 +12.4%', icon: Activity, tone: 'teal' },
    { label: '调用成功率', value: '99.4%', note: '目标 ≥ 99.0%', icon: ShieldCheck, tone: 'green' },
    { label: 'P95 响应', value: '168 ms', note: '较昨日 -11 ms', icon: Clock3, tone: 'blue' },
    { label: '异常拦截', value: String(blocked), note: '未登记 / 越权 / 超限', icon: ShieldAlert, tone: 'amber' },
  ] as const;

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <div className="eyebrow">Unified Gateway</div>
          <h1 className="page-title">统一 API 网关</h1>
          <p className="page-desc">生产数据的唯一安全出口。每一次请求都要经过身份、授权、范围、脱敏与频率校验，并留下完整的访问记录。</p>
        </div>
        <div className="page-actions">
          <span className="gateway-health"><i /> 网关运行正常 · 99.97% 可用性</span>
          <button className="btn btn-primary" type="button" onClick={() => { setDebugAppId(null); setDebugOpen(true); }}>
            <TerminalSquare size={16} /> 在线调试
          </button>
        </div>
      </div>

      <div className="gateway-kpi-row">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div className="gateway-kpi" key={stat.label}>
              <span className={`gateway-kpi-icon ${stat.tone}`}><Icon size={18} /></span>
              <div>
                <span>{stat.label}</span>
                <strong>{stat.value}</strong>
                <small>{stat.note}</small>
              </div>
            </div>
          );
        })}
      </div>

      <div className="card gateway-flow-card">
        <div className="gateway-flow-head">
          <div>
            <span className="section-kicker">Request pipeline</span>
            <h2>请求安全流水线</h2>
            <p>默认拒绝，逐层校验；任一层不通过，请求即被拦截，不产生数据返回。</p>
          </div>
          <Badge tone="success" dot>6 层防护已生效</Badge>
        </div>
        <div className="gateway-flow">
          {FLOW_STEPS.map((step, index) => {
            const Icon = step.icon;
            return (
              <div className="gateway-flow-step" key={step.title}>
                <div className="gateway-flow-step-head">
                  <span className="flow-step-icon"><Icon size={18} /></span>
                  <span className="flow-step-num">0{index + 1}</span>
                </div>
                <strong>{step.title}</strong>
                <small>{step.detail}</small>
                <span className="flow-step-status"><Check size={11} /> {step.meta}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="gateway-main-grid">
        <div className="card gateway-chart-card">
          <div className="card-head-row">
            <div>
              <span className="section-kicker">Traffic monitor</span>
              <h2>调用趋势</h2>
              <p>{range === '7d' ? '近 7 天' : '近 30 天'}成功调用量 · 按日汇总</p>
            </div>
            <div className="segmented" aria-label="选择统计周期">
              <button type="button" className={range === '7d' ? 'is-active' : ''} onClick={() => setRange('7d')}>近 7 天</button>
              <button type="button" className={range === '30d' ? 'is-active' : ''} onClick={() => setRange('30d')}>近 30 天</button>
            </div>
          </div>
          <div className="chart-summary">
            <div><span>周期调用</span><strong>{formatCompact(chartTotal)}</strong></div>
            <div><span>异常拦截</span><strong className="summary-danger">{blocked} <small>次</small></strong></div>
            <Badge tone="success">较上一周期 +8.6%</Badge>
          </div>
          <AreaChart data={chartData} height={232} ariaLabel="网关调用量趋势" />
        </div>

        <div className="card policy-card">
          <div className="card-head-row compact-head">
            <div>
              <span className="section-kicker">Active guardrails</span>
              <h2>生效中的安全策略</h2>
            </div>
            <Badge tone="outline">{POLICIES.length} 项</Badge>
          </div>
          <div className="policy-list">
            {POLICIES.map((policy) => {
              const Icon = policy.icon;
              return (
                <div className="policy-item" key={policy.title}>
                  <span className="policy-icon"><Icon size={17} /></span>
                  <div>
                    <strong>{policy.title}</strong>
                    <p>{policy.detail}</p>
                  </div>
                  <span className="policy-status"><i /> {policy.stat}</span>
                </div>
              );
            })}
          </div>
          <div className="policy-foot">
            <ShieldCheck size={14} /> 策略由平台统一维护，应用负责人无需重复实现
          </div>
        </div>
      </div>

      <div className="card gateway-log-card">
        <div className="card-head-row log-head">
          <div>
            <span className="section-kicker">Call log</span>
            <h2>最近调用日志</h2>
            <p>每一次经网关的数据访问都会留下 traceId，可在安全审计中查看完整上下文。</p>
          </div>
          <div className="log-tools">
            <div className="segmented small" aria-label="按调用结果筛选">
              <button type="button" className={logFilter === 'all' ? 'is-active' : ''} onClick={() => setLogFilter('all')}>全部</button>
              <button type="button" className={logFilter === 'success' ? 'is-active' : ''} onClick={() => setLogFilter('success')}>成功</button>
              <button type="button" className={logFilter === 'blocked' ? 'is-active' : ''} onClick={() => setLogFilter('blocked')}>已拦截</button>
            </div>
            <button className="btn btn-ghost btn-sm" type="button" onClick={() => navigate('/audit')}>
              安全审计 <ArrowRight size={14} />
            </button>
          </div>
        </div>
        {logs.length === 0 ? (
          <EmptyState icon={<Database size={22} />} title="当前筛选下暂无调用日志" description="可以切换筛选条件，或在在线调试中发起一次模拟调用。" />
        ) : (
          <div className="table-wrap">
            <table className="data-table gateway-table">
              <thead>
                <tr>
                  <th>时间</th>
                  <th>调用主体</th>
                  <th>接口</th>
                  <th>数据范围</th>
                  <th>结果</th>
                  <th>耗时</th>
                  <th>traceId</th>
                  <th aria-label="查看" />
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr
                    key={log.id}
                    className="clickable-row"
                    tabIndex={0}
                    onClick={() => navigate(`/audit?q=${log.traceId}`)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') navigate(`/audit?q=${log.traceId}`);
                    }}
                  >
                    <td><span className="log-time">{log.time}</span></td>
                    <td>
                      <div className="log-actor"><strong>{log.actor}</strong><small>{log.appName}</small></div>
                    </td>
                    <td>
                      <div className="log-api"><code>{log.apiCode}</code><small>{log.apiName}</small></div>
                    </td>
                    <td>
                      <span className="log-scope">{log.scope}</span>
                      {log.reason && <small className="log-reason">{log.reason}</small>}
                    </td>
                    <td>
                      <Badge tone={log.status === 'success' ? 'success' : log.status === 'limited' ? 'warning' : 'danger'} dot>
                        {log.status === 'success' ? '成功' : log.status === 'limited' ? '限流' : '已拦截'}
                      </Badge>
                    </td>
                    <td><span className="log-latency">{log.latency} ms</span></td>
                    <td>
                      <button
                        type="button"
                        className="trace-button"
                        onClick={(event) => {
                          event.stopPropagation();
                          void navigator.clipboard?.writeText(log.traceId).then(() => toast('traceId 已复制')).catch(() => toast('复制失败', 'warning'));
                        }}
                        title="复制 traceId"
                      >
                        <code>{limitTrace(log.traceId)}</code> <Copy size={12} />
                      </button>
                    </td>
                    <td><ChevronRight size={16} className="row-arrow" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="table-foot">
          <span>展示 {logs.length} 条 · 按时间倒序</span>
          <span className="table-foot-note"><Network size={13} /> 网关统一入口：api.kmqcmp.group</span>
        </div>
      </div>

      {debugOpen && (
        <DebugModal
          initialAppId={debugAppId}
          onClose={closeDebug}
        />
      )}
    </div>
  );
}
