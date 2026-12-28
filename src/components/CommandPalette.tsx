import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowDown, ArrowUp, CornerDownLeft, Database, Search, Sparkles } from 'lucide-react';
import { APIS } from '../data';
import { useApp } from '../context/AppContext';
import { allowedPathsFor, pagesFor, type PageMeta } from '../lib/nav';
import { AppGlyph } from './AppGlyph';
import { cx } from '../lib/utils';

interface PaletteEntry {
  key: string;
  group: '页面' | '应用' | '数据接口';
  title: string;
  subtitle: string;
  to: string;
  page?: PageMeta;
  appId?: string;
  apiId?: string;
}

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const { state, currentUser } = useApp();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 80);
    return () => window.clearTimeout(timer);
  }, [open]);

  const entries = useMemo<PaletteEntry[]>(() => {
    const q = query.trim().toLowerCase();
    const allowedPaths = currentUser ? allowedPathsFor(currentUser, state.roles, state.menus) : [];
    const pageEntries = pagesFor(currentUser?.role ?? 'user', allowedPaths).filter(
      (page) =>
        !q ||
        page.name.toLowerCase().includes(q) ||
        page.eyebrow.toLowerCase().includes(q) ||
        page.keywords.toLowerCase().includes(q),
    ).map<PaletteEntry>((page) => ({
      key: `page-${page.path}`,
      group: '页面',
      title: page.name,
      subtitle: `${page.group} · ${page.eyebrow}`,
      to: page.path,
      page,
    }));
    if (!q) return pageEntries;
    const visibleApps = currentUser?.role === 'admin'
      ? state.apps
      : state.apps.filter((app) => app.owner === currentUser?.name);
    const appEntries = visibleApps
      .filter((app) => `${app.name} ${app.org} ${app.owner} ${app.tags.join(' ')}`.toLowerCase().includes(q))
      .map<PaletteEntry>((app) => ({
        key: `app-${app.id}`,
        group: '应用',
        title: app.name,
        subtitle: `${app.org} ·质控应用`,
        to: `/apps?app=${app.id}`,
        appId: app.id,
      }));
    const apiEntries = APIS
      .filter((api) => `${api.name} ${api.id} ${api.description} ${api.category} ${api.provider}`.toLowerCase().includes(q))
      .map<PaletteEntry>((api) => ({
        key: `api-${api.id}`,
        group: '数据接口',
        title: api.name,
        subtitle: `${api.id} · ${api.category}`,
        to: `/apis?api=${api.id}`,
        apiId: api.id,
      }));
    return [...pageEntries, ...appEntries, ...apiEntries].slice(0, 24);
  }, [query, state.apps, state.roles, state.menus, currentUser]);

  useEffect(() => {
    if (activeIndex >= entries.length) setActiveIndex(0);
  }, [activeIndex, entries.length]);

  if (!open) return null;

  const go = (entry: PaletteEntry | undefined) => {
    if (!entry) return;
    navigate(entry.to);
    onClose();
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((index) => (entries.length ? (index + 1) % entries.length : 0));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((index) => (entries.length ? (index - 1 + entries.length) % entries.length : 0));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      go(entries[activeIndex]);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
    }
  };

  let lastGroup = '';
  return (
    <div className="overlay palette-overlay" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="palette" role="dialog" aria-modal="true" aria-label="全平台搜索" onMouseDown={(event) => event.stopPropagation()}>
        <div className="palette-search">
          <Search size={19} aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={onKeyDown}
            placeholder="搜索页面、应用、数据接口…"
            aria-label="搜索页面、应用、数据接口"
          />
          <kbd>ESC</kbd>
        </div>
        <div className="palette-results">
          {entries.length === 0 ? (
            <div className="palette-empty">
              <Sparkles size={20} />
              <div>没有找到“{query}”</div>
              <span>试试搜索“质控”、“接口”或“审批”</span>
            </div>
          ) : (
            entries.map((entry, index) => {
              const showGroup = entry.group !== lastGroup;
              lastGroup = entry.group;
              return (
                <div key={entry.key}>
                  {showGroup && <div className="palette-group-label">{entry.group}</div>}
                  <button
                    type="button"
                    className={cx('palette-item', index === activeIndex && 'is-active')}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => go(entry)}
                  >
                    <span className="palette-item-icon">
                      {entry.page && <entry.page.icon size={17} />}
                      {entry.appId && (() => {
                        const app = state.apps.find((item) => item.id === entry.appId);
                        return app ? <AppGlyph app={app} size={28} muted={app.status === 'offline'} /> : null;
                      })()}
                      {entry.apiId && <Database size={17} />}
                    </span>
                    <span className="palette-item-text">
                      <strong>{entry.title}</strong>
                      <small>{entry.subtitle}</small>
                    </span>
                    <CornerDownLeft size={15} className="palette-enter" />
                  </button>
                </div>
              );
            })
          )}
        </div>
        <div className="palette-footer">
          <span><kbd><ArrowUp size={11} /> <ArrowDown size={11} /></kbd> 选择</span>
          <span><kbd><CornerDownLeft size={11} /></kbd> 打开</span>
          <span><kbd>⌘ K</kbd> 全局搜索</span>
        </div>
      </div>
    </div>
  );
}
