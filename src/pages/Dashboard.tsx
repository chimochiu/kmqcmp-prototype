import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Blocks,
  Check,
  ChevronRight,
  Clock3,
  Database,
  KeyRound,
  LayoutGrid,
  Network,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { APIS, MONTH_CHART, ORG_TREE, SUBSIDIARIES, WEEK_CHART } from '../data';
import { useApp } from '../context/AppContext';
import { formatCompact, formatNumber, statusInfo } from '../lib/utils';
import { AreaChart, Sparkline } from '../components/Charts';
import { AppGlyph } from '../components/AppGlyph';
import { Avatar, Badge, ProgressBar } from '../components/ui';

export function Dashboard() {
  const navigate = useNavigate();
  const { state, currentUser } = useApp();
  const [range, setRange] = useState<'7d' | '30d'>('7d');
  const todayLabel = new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
  }).format(new Date());
  const apps = state.apps;
  const pending = state.approvals
    .filter((approval) => approval.status === 'pending')
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  const runningApps = apps.filter((app) => app.status === 'running').length;
  const sharedApps = apps.filter((app) => app.shared).length;
  const totalCalls = apps.reduce((sum, app) => sum + app.monthlyCalls, 0);
  const chartData = range === '7d' ? WEEK_CHART : MONTH_CHART;
  const chartTotal = chartData.reduce((sum, point) => sum + point.value, 0);
  const chartBlocked = chartData.reduce((sum, point) => sum + (point.blocked ?? 0), 0);

  const activeApps = useMemo(
    () => [...apps].sort((a, b) => b.monthlyCalls - a.monthlyCalls).slice(0, 4),
    [apps],
  );
  const maxCalls = activeApps[0]?.monthlyCalls ?? 1;
  const openRisks = state.riskAlerts.filter((alert) => alert.status === 'open');
  const callsBig = (totalCalls / 10000).toFixed(1);
  const weekBarValues = [121000, 126000, 128000, 132000, 138000, 142000, totalCalls];
  const apiCategories = new Set(APIS.map((api) => api.category)).size;
  const totalStaff = ORG_TREE.reduce((sum, org) => sum + org.count, 0);

  const kpis = [
    {
      label: '已上传质控应用',
      value: String(apps.length),
      unit: '个',
      note: `${runningApps} 个运行中 · ${sharedApps} 个已共享`,
      icon: Blocks,
      tone: 'teal',
      spark: [4, 5, 5, 5, 6, 7, 8, 8],
      onClick: () => navigate('/apps'),
    },
    {
      label: '开放数据接口',
      value: String(APIS.length),
      unit: '个',
      note: `覆盖 ${apiCategories} 类数据 · 按需申请`,
      icon: Database,
      tone: 'blue',
      spark: [6, 7, 7, 8, 9, 10, 11, 12],
      onClick: () => navigate('/apis'),
    },
    {
      label: '当月网关调用',
      value: callsBig,
      unit: '万次',
      note: '较上月 +18.6% · 可用性 99.97%',
      icon: Network,
      tone: 'amber',
      spark: weekBarValues,
      onClick: () => navigate('/gateway'),
    },
    {
      label: '待我审批',
      value: String(pending.length),
      unit: '项',
      note: pending.length ? '2 项今日到期 · 请及时处理' : '全部申请已处理',
      icon: BadgeCheck,
      tone: 'lime',
      spark: [5, 4, 4, 3, 4, 3, 3, pending.length],
      onClick: () => navigate('/approvals'),
    },
  ] as const;

  return (
    <div className="page page-dashboard">
      <section className="hero-panel hero-panel-compact ry-page-banner">
        <div className="hero-copy">
          <div className="hero-kicker">
            <span className="signal-dot" />
            集团质控管理平台
            <span className="hero-date">{todayLabel}</span>
          </div>
          <h1>运行总览</h1>
          <p className="hero-desc">
            统一身份、统一权限、统一数据服务与统一治理，实时掌握应用接入、接口调用与授权审批运行情况。
          </p>
          <div className="hero-actions">
            <button className="btn btn-lime" type="button" onClick={() => navigate('/apps?new=1')}>
              登记新应用 <ArrowUpRight size={16} />
            </button>
            <button className="btn btn-hero-ghost" type="button" onClick={() => navigate('/apis')}>
              浏览数据接口 <ArrowRight size={15} />
            </button>
          </div>
        </div>
        <div className="ry-banner-meta">
          <span><ShieldCheck size={14} /> 平台管理员{currentUser ? ` · ${currentUser.name}` : ''}</span>
          <span><KeyRound size={14} /> 最小范围授权</span>
          <span><Activity size={14} /> 全链路可追溯</span>
          <small>统计日期 {todayLabel}</small>
        </div>
      </section>

      <section className="kpi-grid" aria-label="平台运行概览">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button className="kpi-card" type="button" key={kpi.label} onClick={kpi.onClick}>
              <div className="kpi-top">
                <span className={`kpi-icon kpi-icon-${kpi.tone}`}><Icon size={19} /></span>
                <ArrowUpRight size={16} className="kpi-arrow" />
              </div>
              <div className="kpi-value-row">
                <span className="kpi-value">{kpi.value}</span>
                <span className="kpi-unit">{kpi.unit}</span>
              </div>
              <div className="kpi-label">{kpi.label}</div>
              <div className="kpi-bottom">
                <span className="kpi-note">{kpi.note}</span>
                <Sparkline
                  values={[...kpi.spark]}
                  color={kpi.tone === 'blue' ? '#007d6c' : kpi.tone === 'amber' ? '#b5670b' : '#00a693'}
                />
              </div>
            </button>
          );
        })}
      </section>

      <section className="dashboard-mid">
        <div className="card chart-card">
          <div className="card-head-row">
            <div>
              <span className="section-kicker">Gateway traffic</span>
              <h2>网关调用趋势</h2>
              <p>{range === '7d' ? '近 7 天成功调用量' : '近 30 天成功调用量'} · 数据按日汇总</p>
            </div>
            <div className="segmented" aria-label="选择统计周期">
              <button type="button" className={range === '7d' ? 'is-active' : ''} onClick={() => setRange('7d')}>近 7 天</button>
              <button type="button" className={range === '30d' ? 'is-active' : ''} onClick={() => setRange('30d')}>近 30 天</button>
            </div>
          </div>
          <div className="chart-summary">
            <div>
              <span>周期调用</span>
              <strong>{formatCompact(chartTotal)}</strong>
            </div>
            <div>
              <span>异常拦截</span>
              <strong className="summary-danger">{chartBlocked} <small>次</small></strong>
            </div>
            <Badge tone="success" dot>网关运行正常</Badge>
          </div>
          <AreaChart data={chartData} height={246} ariaLabel="网关成功调用量趋势" />
        </div>

        <div className="card todo-card">
          <div className="card-head-row compact-head">
            <div>
              <span className="section-kicker">Awaiting you</span>
              <h2>待我审批</h2>
            </div>
            <button className="text-link" type="button" onClick={() => navigate('/approvals')}>
              全部待办 <ArrowRight size={15} />
            </button>
          </div>
          <div className="todo-list">
            {pending.length === 0 ? (
              <div className="todo-empty">
                <span><Check size={19} /></span>
                <strong>审批队列已清空</strong>
                <p>新的数据权限申请会自动出现在这里。</p>
              </div>
            ) : pending.slice(0, 3).map((approval) => {
              const app = apps.find((item) => item.id === approval.appId);
              const apiNames = approval.apiIds.map((id) => APIS.find((api) => api.id === id)?.name ?? id);
              return (
                <button
                  type="button"
                  className="todo-item"
                  key={approval.id}
                  onClick={() => navigate(`/approvals?id=${approval.id}`)}
                >
                  {app && <AppGlyph app={app} size={38} />}
                  <span className="todo-copy">
                    <span className="todo-title-line">
                      <strong>{app?.name ?? approval.appId}</strong>
                      <Badge tone={approval.risk === '高' ? 'danger' : approval.risk === '中' ? 'warning' : 'success'}>
                        {approval.risk}风险
                      </Badge>
                    </span>
                    <small>{approval.applicant} · {approval.org}</small>
                    <em>{apiNames.join(' / ')}</em>
                  </span>
                  <span className="todo-side">
                    <span className="todo-sla"><Clock3 size={12} /> {approval.sla}</span>
                    <ChevronRight size={17} />
                  </span>
                </button>
              );
            })}
          </div>
          <div className="todo-footer">
            <ShieldCheck size={15} />
            <span>审批通过后，网关策略秒级生效并自动留痕</span>
          </div>
        </div>
      </section>

      <section className="dashboard-lower">
        <div className="card active-apps-card">
          <div className="card-head-row compact-head">
            <div>
              <span className="section-kicker">Most used</span>
              <h2>活跃应用排行</h2>
              <p>按近 30 日调用量排序</p>
            </div>
            <button className="text-link" type="button" onClick={() => navigate('/apps')}>
              应用中心 <ArrowRight size={15} />
            </button>
          </div>
          <div className="rank-list">
            {activeApps.map((app, index) => (
              <button
                key={app.id}
                type="button"
                className="rank-row"
                onClick={() => navigate(`/apps?app=${app.id}`)}
              >
                <span className="rank-number">{String(index + 1).padStart(2, '0')}</span>
                <AppGlyph app={app} size={36} />
                <span className="rank-main">
                  <span className="rank-title-line">
                    <strong>{app.name}</strong>
                    <Badge tone={statusInfo[app.status].tone as 'success' | 'warning' | 'neutral' | 'muted'}>{statusInfo[app.status].label}</Badge>
                  </span>
                  <small>{app.org} ·质控应用· {app.apis.length} 个接口</small>
                  <span className="rank-bar">
                    <ProgressBar value={(app.monthlyCalls / maxCalls) * 100} tone={index === 0 ? 'teal' : 'ink'} />
                  </span>
                </span>
                <span className="rank-calls">
                  <strong>{app.monthlyCalls >= 10000 ? `${(app.monthlyCalls / 10000).toFixed(1)}万` : formatNumber(app.monthlyCalls)}</strong>
                  <small>次调用</small>
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="dashboard-side-stack">
          <div className="card identity-brief">
            <div className="card-head-row compact-head">
              <div>
                <span className="section-kicker">Identity fabric</span>
                <h2>身份底座</h2>
              </div>
              <Badge tone="success" dot>连接正常</Badge>
            </div>
            <div className="brief-row">
              <span className="brief-icon"><UserCheck size={18} /></span>
              <div>
                <strong>北森 AnyConnect</strong>
                <small>组织与人员每 15 分钟自动同步</small>
              </div>
              <span className="brief-check"><Check size={14} /></span>
            </div>
            <div className="brief-row">
              <span className="brief-icon blue"><KeyRound size={18} /></span>
              <div>
                <strong>集团统一单点登录</strong>
                <small>SSO 登录成功率 99.98%</small>
              </div>
              <span className="brief-check"><Check size={14} /></span>
            </div>
            <div className="brief-footer">
              <span>在职 {formatNumber(totalStaff)} 人 · {SUBSIDIARIES.length} 家子公司</span>
              <button className="text-link" type="button" onClick={() => navigate('/identity')}>
                查看详情 <ArrowRight size={14} />
              </button>
            </div>
          </div>

          <div className="risk-brief">
            <div className="risk-brief-head">
              <div>
                <span className="section-kicker light">Risk watch</span>
                <h2>需要关注</h2>
              </div>
              <span className="risk-count">{openRisks.length}</span>
            </div>
            {openRisks.slice(0, 2).map((risk) => (
              <button
                type="button"
                className="risk-brief-item"
                key={risk.id}
                onClick={() => navigate('/audit')}
              >
                <span className={`risk-level risk-${risk.level === '高' ? 'high' : 'medium'}`}>{risk.level}</span>
                <span>
                  <strong>{risk.title}</strong>
                  <small>{risk.time} · 已自动拦截，待确认处置</small>
                </span>
                <ChevronRight size={15} />
              </button>
            ))}
            <div className="risk-brief-footer">
              <ShieldCheck size={14} /> 当前无高危数据泄露事件
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}
