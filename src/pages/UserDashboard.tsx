import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Database,
  FileText,
  Layers3,
  Plus,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { API_MAP } from '../data';
import { useApp } from '../context/AppContext';
import { approvalStatusInfo, formatCompact, formatNumber, statusInfo } from '../lib/utils';
import { Sparkline } from '../components/Charts';
import { AppGlyph } from '../components/AppGlyph';
import { EmptyState, Badge } from '../components/ui';

export function UserDashboard() {
  const { state, currentUser } = useApp();
  const navigate = useNavigate();
  if (!currentUser) return null;

  const myApps = state.apps.filter((app) => app.owner === currentUser.name);
  const myApprovals = state.approvals
    .filter((approval) => approval.applicant === currentUser.name)
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  const pendingCount = myApprovals.filter((approval) => approval.status === 'pending').length;
  const approvedCount = myApprovals.filter((approval) => approval.status === 'approved').length;
  const totalCalls = myApps.reduce((sum, app) => sum + app.monthlyCalls, 0);
  const totalLaunches = myApps.reduce((sum, app) => sum + app.launches, 0);
  const runningCount = myApps.filter((app) => app.status === 'running').length;
  const sharedCount = myApps.filter((app) => app.shared).length;
  const apiIds = Array.from(new Set(myApps.flatMap((app) => app.apis)));
  const apiCategories = new Set(apiIds.map((id) => API_MAP[id]?.category).filter(Boolean)).size;
  const hour = new Date().getHours();
  const greeting = hour < 6 ? '夜深了' : hour < 11 ? '上午好' : hour < 14 ? '中午好' : hour < 18 ? '下午好' : '晚上好';
  const callsValue = totalCalls >= 10000 ? (totalCalls / 10000).toFixed(1) : formatNumber(totalCalls);
  const callsUnit = totalCalls >= 10000 ? '万次' : '次';

  const kpis = [
    {
      label: '我上传的应用',
      value: String(myApps.length),
      unit: '个',
      note: `${runningCount} 个运行中 · ${sharedCount} 个已共享`,
      icon: Layers3,
      tone: 'teal',
      spark: [2, 3, 3, 4, 4, 4, 5, Math.max(myApps.length, 1)],
      onClick: () => navigate('/apps'),
    },
    {
      label: '我的应用本月调用',
      value: callsValue,
      unit: callsUnit,
      note: `累计启动 ${formatNumber(totalLaunches)} 次`,
      icon: BadgeCheck,
      tone: 'amber',
      spark: [12, 16, 15, 20, 24, 22, 27, 30],
      onClick: () => navigate('/apps'),
    },
    {
      label: '我的数据申请',
      value: String(myApprovals.length),
      unit: '项',
      note: `${pendingCount} 项审批中 · ${approvedCount} 项已通过`,
      icon: FileText,
      tone: 'blue',
      spark: [1, 1, 2, 2, 3, 3, 4, Math.max(myApprovals.length, 1)],
      onClick: () => navigate('/approvals'),
    },
    {
      label: '已获授权的 API',
      value: String(apiIds.length),
      unit: '个',
      note: `覆盖 ${apiCategories} 类质控数据`,
      icon: Database,
      tone: 'lime',
      spark: [2, 3, 3, 4, 4, 5, 5, Math.max(apiIds.length, 1)],
      onClick: () => navigate('/apis'),
    },
  ] as const;

  return (
    <div className="page page-dashboard user-dashboard">
      <section className="user-hero ry-page-banner">
        <div className="user-hero-copy">
          <div className="hero-kicker">
            <span className="signal-dot" />
            我的工作台
            <span className="hero-date">个人工作空间</span>
          </div>
          <h1>{currentUser.name}，{greeting}</h1>
          <p>这是你的个人质控工作台。查看已上传的质控应用、应用使用情况，以及数据接口申请进展。</p>
          <div className="user-hero-tags">
            <span><ShieldCheck size={14} /> {currentUser.org}</span>
            <span>普通用户</span>
            <span>账号 {currentUser.username}</span>
          </div>
        </div>
        <div className="user-hero-actions">
          <button className="btn btn-lime" type="button" onClick={() => navigate('/apps?new=1')}>
            <Plus size={17} /> 上传质控应用
          </button>
          <button className="user-hero-link" type="button" onClick={() => navigate('/home')}>
            去应用广场 <ArrowRight size={16} />
          </button>
        </div>
      </section>

      <section className="kpi-grid" aria-label="我的应用概览">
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

      <section className="user-dashboard-grid">
        <div className="card user-app-usage-card">
          <div className="card-head-row compact-head">
            <div>
              <span className="section-kicker">My applications</span>
              <h2>我的应用使用情况</h2>
              <p>按本月调用量查看你上传的应用</p>
            </div>
            <button className="text-link" type="button" onClick={() => navigate('/apps')}>
              管理我的应用 <ArrowRight size={15} />
            </button>
          </div>
          {myApps.length === 0 ? (
            <EmptyState
              icon={<Layers3 size={22} />}
              title="还没有上传应用"
              description="上传你的第一个质控应用，申请数据权限后即可开始使用。"
              action={<button className="btn btn-primary btn-sm" type="button" onClick={() => navigate('/apps?new=1')}>上传应用</button>}
            />
          ) : (
            <div className="user-app-list">
              {[...myApps].sort((a, b) => b.monthlyCalls - a.monthlyCalls).map((app) => (
                <button
                  type="button"
                  className="user-app-row"
                  key={app.id}
                  onClick={() => navigate(`/apps?app=${app.id}`)}
                >
                  <AppGlyph app={app} size={42} muted={app.status === 'offline'} />
                  <span className="user-app-main">
                    <span className="user-app-title">
                      <strong>{app.name}</strong>
                      <Badge tone={statusInfo[app.status].tone as 'success' | 'warning' | 'neutral' | 'muted'} dot>
                        {statusInfo[app.status].label}
                      </Badge>
                      {app.shared && <Badge tone="success">已共享</Badge>}
                    </span>
                    <small>{app.id} · {app.version} · 已授权 {app.apis.length} 个接口 · 更新于 {app.updatedAt}</small>
                  </span>
                  <span className="user-app-metric">
                    <strong>{app.monthlyCalls >= 10000 ? formatCompact(app.monthlyCalls) : formatNumber(app.monthlyCalls)}</strong>
                    <small>本月调用</small>
                  </span>
                  <span className="user-app-metric">
                    <strong>{formatNumber(app.launches)}</strong>
                    <small>累计启动</small>
                  </span>
                  <ArrowRight size={16} className="user-app-arrow" />
                </button>
              ))}
            </div>
          )}
          <div className="user-app-foot">
            <span><ShieldCheck size={14} /> 共 {myApps.length} 个应用，本月合计 {formatNumber(totalCalls)} 次调用</span>
            <button className="text-link" type="button" onClick={() => navigate('/home')}>去应用广场看看 <ArrowRight size={14} /></button>
          </div>
        </div>

        <div className="card user-requests-card">
          <div className="card-head-row compact-head">
            <div>
              <span className="section-kicker">My requests</span>
              <h2>我的 API 申请</h2>
            </div>
            <button className="text-link" type="button" onClick={() => navigate('/approvals')}>
              查看全部 <ArrowRight size={15} />
            </button>
          </div>
          {myApprovals.length === 0 ? (
            <EmptyState
              icon={<Database size={22} />}
              title="暂无数据申请"
              description="在数据接口中心选择所需接口并提交权限申请。"
              action={<button className="btn btn-primary btn-sm" type="button" onClick={() => navigate('/apis')}>浏览数据接口</button>}
            />
          ) : (
            <div className="user-request-list">
              {myApprovals.slice(0, 4).map((approval) => {
                const app = state.apps.find((item) => item.id === approval.appId);
                const names = approval.apiIds.map((id) => API_MAP[id]?.name ?? id);
                const info = approvalStatusInfo[approval.status];
                return (
                  <button
                    type="button"
                    className="user-request-row"
                    key={approval.id}
                    onClick={() => navigate(`/approvals?id=${approval.id}`)}
                  >
                    <span className={`user-request-dot status-${approval.status}`} />
                    <span className="user-request-main">
                      <span className="user-request-title">
                        <strong>{names.slice(0, 2).join(' / ')}{names.length > 2 ? ` 等 ${names.length} 个接口` : ''}</strong>
                        <Badge tone={info.tone as 'warning' | 'success' | 'danger'}>{info.label}</Badge>
                      </span>
                      <small>{app?.name ?? approval.appId} · {approval.scope.labs[0] ?? approval.scope.companies[0] ?? '未指定范围'} · {approval.durationMonths} 个月</small>
                      <em>{approval.id} · 提交于 {approval.submittedAt}</em>
                    </span>
                    <ArrowRight size={15} className="user-request-arrow" />
                  </button>
                );
              })}
            </div>
          )}
          <button className="user-requests-add" type="button" onClick={() => navigate('/apis')}>
            <Plus size={15} /> 申请新的数据接口
          </button>
        </div>
      </section>

      <section className="user-dashboard-lower">
        <div className="card user-api-access-card">
          <div className="card-head-row compact-head">
            <div>
              <span className="section-kicker">Authorized APIs</span>
              <h2>已获授权的接口</h2>
              <p>来自已通过审批的数据权限，可在你的应用中调用</p>
            </div>
            <Badge tone="success" dot>{apiIds.length} 个接口可用</Badge>
          </div>
          {apiIds.length === 0 ? (
            <div className="user-api-empty">
              <span><Database size={19} /></span>
              <p>还没有已获授权的数据接口。提交申请并审批通过后，接口会出现在这里。</p>
              <button className="btn btn-ghost btn-sm" type="button" onClick={() => navigate('/apis')}>去申请</button>
            </div>
          ) : (
            <div className="user-api-grid">
              {apiIds.map((id) => {
                const api = API_MAP[id];
                if (!api) return null;
                return (
                  <button className="user-api-tile" type="button" key={id} onClick={() => navigate(`/apis?api=${id}`)}>
                    <span className="user-api-tile-icon"><Database size={17} /></span>
                    <span>
                      <strong>{api.name}</strong>
                      <small>{api.category} · {api.method} {api.path}</small>
                    </span>
                    <ArrowRight size={15} />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="user-share-banner">
          <div className="user-share-icon"><Sparkles size={20} /></div>
          <div>
            <span>集团应用广场</span>
            <strong>看看其他子公司分享了什么</strong>
            <p>所有通过发布审批的质控应用已向集团登录用户开放。</p>
          </div>
          <button className="btn btn-ghost" type="button" onClick={() => navigate('/home')}>
            逛应用广场 <ArrowRight size={15} />
          </button>
        </div>
      </section>
    </div>
  );
}
