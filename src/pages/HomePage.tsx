import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  Clock3,
  Layers3,
  Play,
  Plus,
  Search,
  Share2,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AppGlyph } from '../components/AppGlyph';
import { EmptyState, Badge } from '../components/ui';
import { cx, formatCompact, formatNumber } from '../lib/utils';

const HIDE_TAGS = new Set(['质控应用', '统一门户接入', '内部提效', '接入中', '已停用']);

export function HomePage() {
  const { state, currentUser, launchApp } = useApp();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('全部');

  const sharedApps = useMemo(
    () =>
      state.apps
        .filter((app) => app.shared && app.status === 'running')
        .sort((a, b) => b.launches - a.launches),
    [state.apps],
  );
  const categories = useMemo(
    () => ['全部', ...Array.from(new Set(sharedApps.flatMap((app) => app.tags).filter((tag) => !HIDE_TAGS.has(tag))))],
    [sharedApps],
  );
  const filteredApps = useMemo(() => {
    const keyword = query.trim().toLocaleLowerCase();
    return sharedApps.filter((app) => {
      const categoryMatch = category === '全部' || app.tags.includes(category);
      const queryMatch =
        !keyword ||
        [app.name, app.description, app.org, app.owner, ...app.tags]
          .join(' ')
          .toLocaleLowerCase()
          .includes(keyword);
      return categoryMatch && queryMatch;
    });
  }, [category, query, sharedApps]);

  const totalLaunches = sharedApps.reduce((sum, app) => sum + app.launches, 0);
  const orgCount = new Set(sharedApps.map((app) => app.org)).size;
  const spotlight = sharedApps[0];

  return (
    <div className="page page-home">
      <section className="hub-hero ry-page-banner">
        <div className="hub-hero-copy">
          <div className="hub-eyebrow"><Sparkles size={14} /> KMQCMP</div>
          <h1>集团质控管理平台</h1>
          <p>所有通过审批并共享的质控应用都在这里。使用集团账号统一登录，按需申请数据，即开即用。</p>
          <div className="hub-search">
            <Search size={18} />
            <input
              type="search"
              aria-label="搜索共享应用"
              placeholder="搜索应用名称、公司或能力"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {query && (
              <button type="button" aria-label="清空搜索" onClick={() => setQuery('')}><X size={15} /></button>
            )}
          </div>
          <div className="hub-hero-stats">
            <div><strong>{sharedApps.length}</strong><span>个共享应用</span></div>
            <div><strong>{orgCount}</strong><span>家子公司共建</span></div>
            <div><strong>{formatCompact(totalLaunches)}</strong><span>累计启动次数</span></div>
          </div>
        </div>

        {spotlight && (
          <button
            type="button"
            className="hub-spotlight"
            onClick={() => navigate(`/apps?app=${spotlight.id}`)}
            aria-label={`查看精选应用 ${spotlight.name}`}
          >
            <span className="hub-spotlight-top">
              <span><Sparkles size={13} /> 热门共享</span>
              <Badge tone="success" dot>已通过审批</Badge>
            </span>
            <span className="hub-spotlight-icon"><AppGlyph app={spotlight} size={52} /></span>
            <strong>{spotlight.name}</strong>
            <span className="hub-spotlight-desc">{spotlight.description}</span>
            <span className="hub-spotlight-from"><Building2 size={14} /> {spotlight.org} · {spotlight.owner}</span>
            <span className="hub-spotlight-foot">
              <span>{formatCompact(spotlight.monthlyCalls)} 次本月调用</span>
              <span>查看详情 <ArrowUpRight size={15} /></span>
            </span>
          </button>
        )}
      </section>

      <section className="hub-section">
        <div className="hub-section-head">
          <div>
            <span className="section-kicker">Shared by KMQCMP</span>
            <h2>共享应用</h2>
            <p>经过发布审批，已向集团所有登录用户开放的质控应用。</p>
          </div>
          <span className="hub-result-count"><Share2 size={15} /> {filteredApps.length} 个应用可用</span>
        </div>
        <div className="hub-categories" aria-label="按能力筛选">
          {categories.map((item) => (
            <button
              type="button"
              key={item}
              className={cx('hub-cat', category === item && 'is-active')}
              aria-pressed={category === item}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>

        {filteredApps.length === 0 ? (
          <div className="hub-empty card">
            <EmptyState
              icon={<Search size={24} />}
              title="没有找到匹配的应用"
              description={sharedApps.length === 0 ? '目前还没有通过审批并共享的应用。' : '换一个关键词或筛选条件试试。'}
              action={
                <button
                  type="button"
                  className="btn btn-soft btn-sm"
                  onClick={() => { setQuery(''); setCategory('全部'); }}
                >
                  清空筛选
                </button>
              }
            />
          </div>
        ) : (
          <div className="hub-grid">
            {filteredApps.map((app) => (
              <article className="hub-app-card" key={app.id}>
                <div className="hub-app-top">
                  <AppGlyph app={app} size={48} />
                  <div className="hub-app-title">
                    <h3>{app.name}</h3>
                    <span><Building2 size={13} /> {app.org}</span>
                  </div>
                  {app.owner === currentUser?.name && <Badge tone="info">我上传的</Badge>}
                </div>
                <p className="hub-app-desc">{app.description}</p>
                <div className="hub-app-tags">
                  {app.tags.filter((tag) => !HIDE_TAGS.has(tag)).map((tag) => <span key={tag}>{tag}</span>)}
                </div>
                <div className="hub-app-owner">
                  <span><Users size={14} /> {app.owner} · {app.ownerTitle}</span>
                  <span>版本 {app.version}</span>
                </div>
                <div className="hub-app-metrics">
                  <div><strong>{formatCompact(app.monthlyCalls)}</strong><span>本月调用</span></div>
                  <div><strong>{formatNumber(app.launches)}</strong><span>累计启动</span></div>
                  <div className="hub-app-time"><Clock3 size={13} /> 更新于 {app.updatedAt}</div>
                </div>
                <div className="hub-app-actions">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => launchApp(app.id)}
                    aria-label={`立即使用 ${app.name}`}
                  >
                    <Play size={14} fill="currentColor" /> 立即使用
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => navigate(`/apps?app=${app.id}`)}
                    aria-label={`查看 ${app.name} 的详情`}
                  >
                    查看详情 <ArrowRight size={14} />
                  </button>
                  <Badge tone="success" dot className="hub-app-shared">已共享</Badge>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="hub-share-cta">
        <div className="hub-share-icon"><Layers3 size={24} /></div>
        <div>
          <span>Share your innovation</span>
          <h2>把好用的质控工具共享给全集团</h2>
          <p>上传质控应用，完成发布审批后即可上架应用广场，让各子公司按需使用。</p>
        </div>
        <button className="btn btn-lime" type="button" onClick={() => navigate('/apps?new=1')}>
          <Plus size={16} /> 上传我的应用
        </button>
      </section>
    </div>
  );
}
