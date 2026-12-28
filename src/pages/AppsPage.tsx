import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  LayoutGrid,
  Plus,
  Search,
  Share2,
  ShieldCheck,
} from 'lucide-react';
import type { AppStatus } from '../types';
import { useApp } from '../context/AppContext';
import { cx, formatNumber, statusInfo } from '../lib/utils';
import { AppGlyph } from '../components/AppGlyph';
import { AppDrawer } from '../components/AppDrawer';
import { CreateAppModal } from '../components/CreateAppModal';
import { Badge, EmptyState, Modal } from '../components/ui';

type ShareFilter = 'all' | 'shared' | 'private';
type StatusFilter = 'all' | AppStatus;

export function AppsPage() {
  const { state, currentUser } = useApp();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [shareFilter, setShareFilter] = useState<ShareFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [query, setQuery] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const isUser = currentUser?.role === 'user';

  const appId = searchParams.get('app');
  const openedFromCreate = searchParams.get('new') === '1';

  useEffect(() => {
    if (!openedFromCreate) return;
    setCreateOpen(true);
    const next = new URLSearchParams(searchParams);
    next.delete('new');
    setSearchParams(next, { replace: true });
  }, [openedFromCreate, searchParams, setSearchParams]);

  const closeDrawer = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('app');
    setSearchParams(next, { replace: true });
  };

  const openApp = (id: string) => {
    const next = new URLSearchParams(searchParams);
    next.set('app', id);
    setSearchParams(next);
  };

  const scopedApps = useMemo(
    () => (isUser ? state.apps.filter((app) => app.owner === currentUser?.name) : state.apps),
    [currentUser?.name, isUser, state.apps],
  );

  const counts = useMemo(() => ({
    shared: scopedApps.filter((app) => app.shared).length,
    private: scopedApps.filter((app) => !app.shared).length,
  }), [scopedApps]);

  const scopedStatusCounts = useMemo(() => ({
    running: scopedApps.filter((app) => app.status === 'running').length,
    reviewing: scopedApps.filter((app) => app.status === 'reviewing').length,
    configuring: scopedApps.filter((app) => app.status === 'configuring').length,
  }), [scopedApps]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scopedApps.filter((app) => {
      const matchesShare =
        shareFilter === 'all' || (shareFilter === 'shared' ? app.shared : !app.shared);
      const matchesStatus = statusFilter === 'all' || app.status === statusFilter;
      const matchesQuery = !q || `${app.name} ${app.org} ${app.owner} ${app.id} ${app.tags.join(' ')}`.toLowerCase().includes(q);
      return matchesShare && matchesStatus && matchesQuery;
    });
  }, [query, scopedApps, shareFilter, statusFilter]);

  const clearFilters = () => {
    setShareFilter('all');
    setStatusFilter('all');
    setQuery('');
  };

  const tabs: Array<{ key: ShareFilter; label: string; count: number }> = [
    { key: 'all', label: '全部', count: scopedApps.length },
    { key: 'shared', label: '已共享', count: counts.shared },
    { key: 'private', label: '未共享', count: counts.private },
  ];

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <div className="eyebrow">{isUser ? 'My Applications' : 'Application Center'}</div>
          <h1 className="page-title">{isUser ? '我的应用' : '应用管理'}</h1>
          <p className="page-desc">
            {isUser
              ? '上传并管理自己的质控应用，查看数据授权进度和集团共享情况。'
              : '统一查看集团质控应用的上传、审批、共享与使用情况。'}
          </p>
        </div>
        <div className="page-actions">
          <button className="btn btn-ghost" type="button" onClick={() => setGuideOpen(true)}>
            <BookOpen size={16} /> 接入说明
          </button>
          <button className="btn btn-primary" type="button" onClick={() => setCreateOpen(true)}>
            <Plus size={17} /> 上传应用
          </button>
        </div>
      </div>

      <div className="app-status-strip">
        <div className="app-status-strip-copy">
          <span className="strip-icon"><ShieldCheck size={17} /></span>
          <p><strong>上传不等于获得数据。</strong>质控应用完成登记后，仍需在数据接口中心申请数据权限，经审批后才可调用生产数据。</p>
        </div>
        <div className="app-status-strip-stats">
          <span><i className="dot-running" /> 运行中 {scopedStatusCounts.running}</span>
          <span><i className="dot-reviewing" /> 审核中 {scopedStatusCounts.reviewing}</span>
          <span><i className="dot-configuring" /> 配置中 {scopedStatusCounts.configuring}</span>
        </div>
      </div>

      <div className="card apps-card">
        <div className="table-toolbar">
          <div className="filter-tabs" role="tablist" aria-label="按共享状态筛选">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={shareFilter === tab.key}
                className={cx('filter-tab', shareFilter === tab.key && 'is-active')}
                onClick={() => setShareFilter(tab.key)}
              >
                {tab.label}
                <span>{tab.count}</span>
              </button>
            ))}
          </div>
          <div className="toolbar-right">
            <div className="search-field">
              <Search size={16} />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="搜索名称、负责人、公司…"
                aria-label="搜索质控应用"
              />
            </div>
            <select
              className="select select-compact"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
              aria-label="按运行状态筛选"
            >
              <option value="all">全部状态</option>
              <option value="running">运行中</option>
              <option value="reviewing">审核中</option>
              <option value="configuring">配置中</option>
              <option value="offline">已停用</option>
            </select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={<Search size={22} />}
            title={scopedApps.length === 0 ? '还没有上传应用' : '没有找到匹配的应用'}
            description={scopedApps.length === 0
              ? '点击右上角「上传应用」，上传你自己的质控应用。'
              : '换个关键词，或清除筛选条件后再试。'}
            action={scopedApps.length === 0
              ? <button className="btn btn-primary btn-sm" type="button" onClick={() => setCreateOpen(true)}>上传应用</button>
              : <button className="btn btn-ghost btn-sm" type="button" onClick={clearFilters}>清除筛选</button>}
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table apps-table">
              <thead>
                <tr>
                  <th>质控应用</th>
                  <th>所属公司</th>
                  <th>负责人</th>
                  <th>状态</th>
                  <th>共享</th>
                  <th>已授权</th>
                  <th>本月调用</th>
                  <th>最近更新</th>
                  <th aria-label="操作" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((app) => (
                  <tr
                    key={app.id}
                    className="clickable-row"
                    tabIndex={0}
                    onClick={() => openApp(app.id)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        openApp(app.id);
                      }
                    }}
                  >
                    <td>
                      <div className="app-cell">
                        <AppGlyph app={app} size={42} muted={app.status === 'offline'} />
                        <div className="app-cell-copy">
                          <strong>{app.name}</strong>
                          <small>{app.description}</small>
                        </div>
                      </div>
                    </td>
                    <td className="org-cell">{app.org}</td>
                    <td>{app.owner}</td>
                    <td>
                      <Badge tone={statusInfo[app.status].tone as 'success' | 'warning' | 'neutral' | 'muted'} dot>
                        {statusInfo[app.status].label}
                      </Badge>
                    </td>
                    <td>
                      <span className={cx('share-state', app.shared && 'is-shared')}>
                        {app.shared ? <Share2 size={13} /> : null}
                        {app.shared ? '已共享' : '未共享'}
                      </span>
                    </td>
                    <td>
                      <span className={cx('api-count', app.apis.length === 0 && 'is-zero')}>
                        {app.apis.length === 0 ? '—' : `${app.apis.length} 个`}
                      </span>
                    </td>
                    <td>
                      <span className="calls-cell">{app.monthlyCalls === 0 ? '—' : formatNumber(app.monthlyCalls)}</span>
                    </td>
                    <td>
                      <span className="updated-cell">{app.updatedAt}</span>
                    </td>
                    <td><ChevronRight size={17} className="row-arrow" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="table-foot">
          <span>共 {filtered.length} 条记录</span>
          <span className="table-foot-note">平台仅接收质控应用；数据授权按应用单独申请、单独审批</span>
        </div>
      </div>

      <div className="apps-bottom-grid">
        <button className="mini-feature-card" type="button" onClick={() => setGuideOpen(true)}>
          <span className="mini-feature-icon"><BookOpen size={18} /></span>
          <span><strong>第一次上传？</strong><small>3 分钟了解上传、授权与共享的完整流程</small></span>
          <ArrowRight size={16} />
        </button>
        <button className="mini-feature-card" type="button" onClick={() => navigate('/home')}>
          <span className="mini-feature-icon teal"><LayoutGrid size={18} /></span>
          <span><strong>应用广场</strong><small>浏览已经审批并共享给全集团使用的质控应用</small></span>
          <ArrowRight size={16} />
        </button>
      </div>

      <CreateAppModal open={createOpen} onClose={() => setCreateOpen(false)} />
      <AppDrawer appId={appId} onClose={closeDrawer} />

      <Modal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        title="应用接入说明"
        subtitle="从上传到安全使用，只需要四步"
        size="md"
      >
        <div className="guide-steps">
          <div className="guide-step">
            <span>01</span>
            <div><strong>上传质控应用</strong><p>填写应用名称、所属公司、负责人与业务用途，并选择您自行开发的应用包。</p></div>
          </div>
          <div className="guide-step">
            <span>02</span>
            <div><strong>申请数据权限</strong><p>在数据接口中心选择接口、数据范围、字段与使用期限，说明使用目的并提交审批。</p></div>
          </div>
          <div className="guide-step">
            <span>03</span>
            <div><strong>完成接入配置</strong><p>使用平台发放的 Client ID / Client Secret 完成单点登录接入，通过统一 API 网关调用已授权接口。</p></div>
          </div>
          <div className="guide-step">
            <span>04</span>
            <div><strong>审批通过并共享</strong><p>经审核发布后，应用将出现在集团应用广场，所有登录用户可按权限使用，运行过程持续受监控与审计约束。</p></div>
          </div>
        </div>
        <div className="guide-note">
          <Check size={16} />
          <p>应用上传不会自动获得任何生产数据。请坚持最小范围授权，所有接口调用均会在统一网关留痕。</p>
        </div>
        <div className="help-actions">
          <button className="btn btn-primary" type="button" onClick={() => { setGuideOpen(false); setCreateOpen(true); }}>开始上传</button>
        </div>
      </Modal>
    </div>
  );
}
