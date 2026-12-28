import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Database,
  FlaskConical,
  Search,
  Server,
  TerminalSquare,
  X,
} from 'lucide-react';
import type { ApiDef, Approval } from '../types';
import { APIS, API_MAP } from '../data';
import { useApp } from '../context/AppContext';
import { cx, formatCompact, formatNumber } from '../lib/utils';
import { AppGlyph } from '../components/AppGlyph';
import { ApiDrawer } from '../components/ApiDrawer';
import { PermissionRequestModal } from '../components/PermissionRequestModal';
import { DebugModal } from '../components/DebugModal';
import { Badge, EmptyState } from '../components/ui';

export function ApisPage() {
  const { state } = useApp();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('全部');
  const [requestApi, setRequestApi] = useState<ApiDef | null>(null);
  const [debugApiId, setDebugApiId] = useState<string | null>(null);
  const [debugOpen, setDebugOpen] = useState(false);

  const apiParam = searchParams.get('api');
  const appParam = searchParams.get('app');
  const selectedApi = apiParam ? API_MAP[apiParam] ?? null : null;
  const originApp = appParam ? state.apps.find((app) => app.id === appParam) ?? null : null;

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    APIS.forEach((api) => counts.set(api.category, (counts.get(api.category) ?? 0) + 1));
    return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
  }, []);
  const totalCalls = useMemo(() => APIS.reduce((sum, api) => sum + api.monthlyCalls, 0), []);
  const providers = useMemo(() => new Set(APIS.map((api) => api.provider)).size, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return APIS.filter((api) => {
      const matchesCategory = category === '全部' || api.category === category;
      const matchesQuery = !q || `${api.name} ${api.id} ${api.description} ${api.category} ${api.provider} ${api.tag}`.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    }).sort((a, b) => b.monthlyCalls - a.monthlyCalls);
  }, [category, query]);

  const openApi = (api: ApiDef) => {
    const next = new URLSearchParams(searchParams);
    next.set('api', api.id);
    setSearchParams(next);
  };

  const closeDrawer = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('api');
    setSearchParams(next, { replace: true });
  };

  const clearAppContext = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('app');
    setSearchParams(next, { replace: true });
  };

  const openDebug = (apiId?: string) => {
    setDebugApiId(apiId ?? null);
    setDebugOpen(true);
  };

  const onSubmitted = (approval: Approval) => {
    setRequestApi(null);
    navigate(`/approvals?id=${approval.id}`);
  };

  const totalApps = state.apps.length;

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <div className="eyebrow">Data API Hub</div>
          <h1 className="page-title">数据接口中心</h1>
          <p className="page-desc">把分散的生产系统数据汇聚成标准、可发现、可申请、可审计的数据服务。使用者只看得到获批范围内的数据。</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-ghost" type="button" onClick={() => openDebug()}>
            <TerminalSquare size={16} /> 在线调试
          </button>
        </div>
      </div>

      <div className="api-overview-strip">
        <div className="api-overview-lead">
          <span className="strip-icon"><Database size={18} /></span>
          <div>
            <strong>一次申请，统一调用</strong>
            <p>接口统一托管在 API 网关，身份校验、接口鉴权、数据范围、字段脱敏与调用统计均由平台完成。</p>
          </div>
        </div>
        <div className="api-overview-stats">
          <div><strong>{APIS.length}</strong><span>开放接口</span></div>
          <div><strong>{categories.length}</strong><span>数据类别</span></div>
          <div><strong>{providers}</strong><span>来源系统</span></div>
          <div><strong>{formatCompact(totalCalls)}</strong><span>本月调用</span></div>
        </div>
      </div>

      {originApp && (
        <div className="context-banner">
          <AppGlyph app={originApp} size={36} muted={originApp.status === 'offline'} />
          <div>
            <span>正在为以下应用选择接口</span>
            <strong>{originApp.name}</strong>
          </div>
          <span className="context-banner-divider" />
          <p>浏览接口文档后点击“申请数据权限”，系统会自动带入该应用。也可以先在线调试验证权限。</p>
          <button className="context-close" type="button" onClick={clearAppContext} aria-label="取消为当前应用选择接口">
            <X size={17} />
          </button>
        </div>
      )}

      <div className="api-toolbar">
        <div className="search-field api-search">
          <Search size={17} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索接口名称、编码、来源系统或业务场景…"
            aria-label="搜索数据接口"
          />
          {query && (
            <button className="input-clear" type="button" onClick={() => setQuery('')} aria-label="清除搜索">
              <X size={15} />
            </button>
          )}
        </div>
        <select className="select select-compact" aria-label="按接口类别筛选" value={category} onChange={(event) => setCategory(event.target.value)}>
          <option value="全部">全部类别</option>
          {categories.map((item) => <option key={item.name} value={item.name}>{item.name}</option>)}
        </select>
      </div>

      <div className="category-tabs" role="tablist" aria-label="接口类别">
        <button
          type="button"
          role="tab"
          aria-selected={category === '全部'}
          className={cx('category-tab', category === '全部' && 'is-active')}
          onClick={() => setCategory('全部')}
        >
          全部 <span>{APIS.length}</span>
        </button>
        {categories.map((item) => (
          <button
            key={item.name}
            type="button"
            role="tab"
            aria-selected={category === item.name}
            className={cx('category-tab', category === item.name && 'is-active')}
            onClick={() => setCategory(item.name)}
          >
            {item.name} <span>{item.count}</span>
          </button>
        ))}
      </div>

      <div className="api-results-head">
        <div>
          <strong>{query || category !== '全部' ? '筛选结果' : '全部接口'}</strong>
          <span>共 {filtered.length} 个 · 已授权应用可直接在网关调用</span>
        </div>
        <span className="api-results-note"><CheckCircle2 size={14} /> {totalApps} 个质控应用已登记</span>
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<Search size={23} />}
            title="没有找到匹配的数据接口"
            description="试试更短的关键词，或切换到“全部”类别。也可以联系平台管理员反馈接口需求。"
            action={<button className="btn btn-ghost btn-sm" type="button" onClick={() => { setQuery(''); setCategory('全部'); }}>清除筛选</button>}
          />
        </div>
      ) : (
        <div className="api-grid">
          {filtered.map((api) => (
            <article className="api-card" key={api.id}>
              <div className="api-card-top">
                <span className={`method-pill method-${api.method.toLowerCase()}`}>{api.method}</span>
                <code className="api-code">{api.id}</code>
                <span className="api-card-top-right">
                  <Badge tone={api.status === 'published' ? 'success' : 'warning'} dot>
                    {api.status === 'published' ? '已发布' : '灰度中'}
                  </Badge>
                </span>
              </div>
              <button type="button" className="api-card-title" onClick={() => openApi(api)}>
                <span>{api.name}</span>
                <ArrowUpRight size={17} />
              </button>
              <p className="api-card-desc">{api.description}</p>
              <div className="api-card-tags">
                <Badge tone="info">{api.category}</Badge>
                <Badge tone={api.sensitivity === '高' ? 'danger' : api.sensitivity === '中' ? 'warning' : 'success'}>
                  {api.sensitivity}敏数据
                </Badge>
                <span className="api-tag-text">{api.tag}</span>
              </div>
              <div className="api-card-meta">
                <span><Server size={14} /> {api.provider}</span>
                <span>{api.version}</span>
                <span>更新于 {api.updatedAt}</span>
              </div>
              <div className="api-card-foot">
                <div className="api-card-stats">
                  <span><strong>{formatCompact(api.monthlyCalls)}</strong> 次/月</span>
                  <span><strong>{api.latency}</strong> ms</span>
                  <span><strong>{api.fields.length}</strong> 字段</span>
                </div>
                <div className="api-card-actions">
                  <button type="button" className="text-link small" onClick={() => openApi(api)}>
                    查看文档 <ArrowRight size={14} />
                  </button>
                  <button type="button" className="btn btn-soft btn-sm" onClick={() => openDebug(api.id)}>
                    <TerminalSquare size={14} /> 调试
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <div className="api-footnote">
        <ShieldCheckIcon />
        <p>所有接口调用都需要先完成<strong>接口授权 + 数据范围授权</strong>。授权申请经审批通过后自动同步至统一 API 网关，到期自动回收。</p>
      </div>

      <ApiDrawer
        api={selectedApi}
        onClose={closeDrawer}
        onRequest={(api) => setRequestApi(api)}
        onDebug={(api) => openDebug(api.id)}
      />

      {requestApi && (
        <PermissionRequestModal
          api={requestApi}
          initialAppId={appParam}
          onClose={() => setRequestApi(null)}
          onSubmitted={onSubmitted}
        />
      )}

      {debugOpen && (
        <DebugModal
          initialApiId={debugApiId}
          initialAppId={appParam}
          onClose={() => setDebugOpen(false)}
        />
      )}
    </div>
  );
}

function ShieldCheckIcon() {
  return (
    <span className="api-footnote-icon" aria-hidden="true">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    </span>
  );
}
