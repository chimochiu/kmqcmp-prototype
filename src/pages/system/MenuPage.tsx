import { useMemo, useState } from 'react';
import {
  BadgeCheck,
  Ban,
  Blocks,
  BookOpen,
  Briefcase,
  Building2,
  ChevronDown,
  ChevronRight,
  Database,
  FileClock,
  Files,
  Fingerprint,
  FolderTree,
  KeyRound,
  LayoutDashboard,
  LayoutGrid,
  ListTree,
  LogIn,
  Megaphone,
  MonitorSmartphone,
  MousePointerClick,
  Network,
  Pencil,
  Plus,
  RefreshCw,
  ScrollText,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  UserCog,
  Users,
} from 'lucide-react';
import type { MenuType, SystemMenu } from '../../types';
import { useApp } from '../../context/AppContext';
import { cx } from '../../lib/utils';
import { Badge, Modal } from '../../components/ui';

const TYPE_LABEL: Record<MenuType, string> = { M: '目录', C: '菜单', F: '按钮' };
const TYPE_TONE: Record<MenuType, 'info' | 'success' | 'warning'> = { M: 'info', C: 'success', F: 'warning' };

const ICON_BY_PATH: Record<string, typeof ListTree> = {
  '/': LayoutDashboard,
  '/home': LayoutGrid,
  '/apps': Blocks,
  '/approvals': BadgeCheck,
  '/apis': Database,
  '/gateway': Network,
  '/identity': Fingerprint,
  '/audit': ShieldCheck,
  '/system/user': Users,
  '/system/role': UserCog,
  '/system/menu': ListTree,
  '/system/dept': Network,
  '/system/org': Building2,
  '/system/post': Briefcase,
  '/system/dict': BookOpen,
  '/system/config': SlidersHorizontal,
  '/system/notice': Megaphone,
  '/system/log': FileClock,
  '/system/log/oper': ScrollText,
  '/system/log/login': LogIn,
  '/system/file': Files,
  '/system/client': MonitorSmartphone,
  '/system/apikey': KeyRound,
};

function menuIcon(menu: SystemMenu) {
  if (menu.type === 'M') return FolderTree;
  if (menu.type === 'F') return MousePointerClick;
  return (menu.path && ICON_BY_PATH[menu.path]) || ListTree;
}

interface MenuDraft {
  id: string;
  parentId: string | null;
  name: string;
  type: MenuType;
  orderNum: number;
  path: string;
  component: string;
  perms: string;
  visible: boolean;
  status: 'normal' | 'disabled';
  builtin?: boolean;
}

const emptyDraft = (parentId: string | null = null, type: MenuType = 'C'): MenuDraft => ({
  id: '',
  parentId,
  name: '',
  type,
  orderNum: 0,
  path: '',
  component: '',
  perms: '',
  visible: true,
  status: 'normal',
});

const draftFrom = (menu: SystemMenu): MenuDraft => ({
  id: menu.id,
  parentId: menu.parentId,
  name: menu.name,
  type: menu.type,
  orderNum: menu.orderNum,
  path: menu.path ?? '',
  component: menu.component ?? '',
  perms: menu.perms ?? '',
  visible: menu.visible,
  status: menu.status,
  builtin: menu.builtin,
});

export function MenuPage() {
  const { state, saveMenu, removeMenu, toggleMenuStatus, toggleMenuVisible, toast } = useApp();
  const menus = state.menus;
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | MenuType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'normal' | 'disabled'>('all');
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const [editorOpen, setEditorOpen] = useState(false);
  const [isNew, setIsNew] = useState(false);
  const [draft, setDraft] = useState<MenuDraft>(emptyDraft());
  const [formError, setFormError] = useState('');
  const [confirmTarget, setConfirmTarget] = useState<SystemMenu | null>(null);

  const childrenOf = useMemo(() => {
    const map = new Map<string | null, SystemMenu[]>();
    for (const menu of menus) {
      const key = menu.parentId;
      map.set(key, [...(map.get(key) ?? []), menu]);
    }
    for (const list of map.values()) list.sort((a, b) => a.orderNum - b.orderNum || a.name.localeCompare(b.name, 'zh-Hans-CN'));
    return map;
  }, [menus]);

  const stats = useMemo(() => ({
    dirs: menus.filter((menu) => menu.type === 'M').length,
    pages: menus.filter((menu) => menu.type === 'C').length,
    buttons: menus.filter((menu) => menu.type === 'F').length,
    disabled: menus.filter((menu) => menu.status === 'disabled').length,
  }), [menus]);

  // 搜索 / 类型筛选时保留命中项及其祖先，形成可读的树形结果。
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtering = Boolean(q) || typeFilter !== 'all' || statusFilter !== 'all';
    const byId = new Map(menus.map((menu) => [menu.id, menu]));
    const visibleIds = new Set<string>();
    if (filtering) {
      const matches = menus.filter((menu) => {
        const typeOk = typeFilter === 'all' || menu.type === typeFilter;
        const statusOk = statusFilter === 'all' || menu.status === statusFilter;
        const queryOk = !q || `${menu.name} ${menu.perms ?? ''} ${menu.path ?? ''} ${menu.component ?? ''}`.toLowerCase().includes(q);
        return typeOk && statusOk && queryOk;
      });
      for (const menu of matches) {
        let cursor: SystemMenu | undefined = menu;
        while (cursor) {
          visibleIds.add(cursor.id);
          cursor = cursor.parentId ? byId.get(cursor.parentId) : undefined;
        }
      }
    }
    const out: Array<{ menu: SystemMenu; depth: number; hasChildren: boolean; expanded: boolean }> = [];
    const walk = (parentId: string | null, depth: number) => {
      for (const menu of childrenOf.get(parentId) ?? []) {
        if (filtering && !visibleIds.has(menu.id)) continue;
        const kids = (childrenOf.get(menu.id) ?? []).filter((kid) => !filtering || visibleIds.has(kid.id));
        const expanded = filtering || !collapsed.includes(menu.id);
        out.push({ menu, depth, hasChildren: kids.length > 0, expanded });
        if (kids.length > 0 && expanded) walk(menu.id, depth + 1);
      }
    };
    walk(null, 0);
    return out;
  }, [menus, childrenOf, query, typeFilter, statusFilter, collapsed]);

  const toggleCollapse = (id: string) => {
    setCollapsed((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  };

  const parentOptions = useMemo(() => {
    const options: Array<{ id: string; label: string }> = [{ id: '', label: '主类目' }];
    const walk = (parentId: string | null, depth: number) => {
      for (const menu of childrenOf.get(parentId) ?? []) {
        if (menu.type === 'F') continue;
        if (draft.type === 'F' && menu.type !== 'C') continue;
        if (draft.type === 'M' && menu.type !== 'M') continue;
        if (menu.id === draft.id) continue;
        options.push({ id: menu.id, label: `${'　'.repeat(depth)}${menu.name}` });
        if (draft.type !== 'M') walk(menu.id, depth + 1);
      }
    };
    walk(null, 0);
    return options;
  }, [childrenOf, draft.type, draft.id]);

  const openCreate = (parentId: string | null = null, type: MenuType = 'C') => {
    setDraft(emptyDraft(parentId, type));
    setIsNew(true);
    setFormError('');
    setEditorOpen(true);
  };

  const openEdit = (menu: SystemMenu) => {
    setDraft(draftFrom(menu));
    setIsNew(false);
    setFormError('');
    setEditorOpen(true);
  };

  const openChild = (menu: SystemMenu) => {
    if (menu.type === 'F') return;
    const childType: MenuType = menu.type === 'M' ? 'C' : 'F';
    const siblings = childrenOf.get(menu.id) ?? [];
    setDraft({ ...emptyDraft(menu.id, childType), orderNum: siblings.length + 1 });
    setIsNew(true);
    setFormError('');
    setEditorOpen(true);
  };

  const submitEditor = () => {
    if (!draft.name.trim()) {
      setFormError('请输入菜单名称。');
      return;
    }
    if (draft.type !== 'F' && !draft.path.trim()) {
      setFormError('目录与菜单需要填写路由地址。');
      return;
    }
    if (draft.type === 'F' && !draft.perms.trim()) {
      setFormError('按钮需要填写权限标识，例如 system:menu:add。');
      return;
    }
    const record: SystemMenu = {
      id: draft.id,
      parentId: draft.parentId,
      name: draft.name.trim(),
      type: draft.type,
      orderNum: draft.orderNum,
      path: draft.type === 'F' ? undefined : draft.path.trim(),
      component: draft.type === 'C' ? draft.component.trim() || undefined : undefined,
      perms: draft.type === 'M' ? undefined : draft.perms.trim() || undefined,
      visible: draft.visible,
      status: draft.status,
      builtin: draft.builtin,
    };
    const result = saveMenu(record, isNew);
    if (!result.ok) {
      setFormError(result.message ?? '保存失败，请检查后重试。');
      return;
    }
    setEditorOpen(false);
    toast(result.message ?? '菜单已保存');
  };

  const handleToggleStatus = (menu: SystemMenu) => {
    const result = toggleMenuStatus(menu.id);
    toast(result.message ?? '', result.ok ? 'success' : 'warning');
  };

  const handleToggleVisible = (menu: SystemMenu) => {
    const result = toggleMenuVisible(menu.id);
    toast(result.message ?? '', result.ok ? 'success' : 'warning');
  };

  const confirmRemove = () => {
    if (!confirmTarget) return;
    const result = removeMenu(confirmTarget.id);
    toast(result.message ?? '', result.ok ? 'success' : 'warning');
    setConfirmTarget(null);
  };

  const resetFilters = () => {
    setQuery('');
    setTypeFilter('all');
    setStatusFilter('all');
  };

  return (
    <div className="page sys-page">
      <div className="page-head">
        <div>
          <div className="eyebrow">System · Menus</div>
          <h1 className="page-title">菜单管理</h1>
          <p className="page-desc">维护平台的目录、菜单与按钮权限标识（对应 RuoYi sys_menu）。菜单的启停、显示与删除会即时同步到角色授权、侧栏导航与路由守卫。</p>
        </div>
      </div>

      <div className="card sys-search-card">
        <form className="sys-search-form" onSubmit={(event) => event.preventDefault()}>
          <div className="sys-search-item">
            <label htmlFor="menu-q-name">菜单名称</label>
            <input
              id="menu-q-name"
              className="input sys-search-input"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="请输入菜单名称 / 权限标识"
            />
          </div>
          <div className="sys-search-item">
            <label htmlFor="menu-q-type">菜单类型</label>
            <select
              id="menu-q-type"
              className="select sys-search-input"
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value as 'all' | MenuType)}
            >
              <option value="all">全部</option>
              <option value="M">目录</option>
              <option value="C">菜单</option>
              <option value="F">按钮</option>
            </select>
          </div>
          <div className="sys-search-item">
            <label htmlFor="menu-q-status">状态</label>
            <select
              id="menu-q-status"
              className="select sys-search-input"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as 'all' | 'normal' | 'disabled')}
            >
              <option value="all">全部</option>
              <option value="normal">正常</option>
              <option value="disabled">停用</option>
            </select>
          </div>
          <div className="sys-search-actions">
            <button className="btn btn-primary" type="submit">搜索</button>
            <button className="btn btn-ghost" type="button" onClick={resetFilters}>重置</button>
          </div>
        </form>
      </div>

      <div className="card sys-table-card">
        <div className="sys-toolbar">
          <div className="sys-toolbar-left">
            <button className="btn btn-primary sys-btn" type="button" onClick={() => openCreate(null, 'C')}>
              <Plus size={14} /> 新增
            </button>
            <button
              className="btn sys-btn sys-btn-soft"
              type="button"
              onClick={() => setCollapsed(collapsed.length > 0 ? [] : menus.filter((menu) => menu.type !== 'F').map((menu) => menu.id))}
            >
              {collapsed.length > 0 ? '展开全部' : '折叠全部'}
            </button>
            <button className="btn btn-ghost sys-btn" type="button" onClick={() => toast('菜单树已刷新')}>
              <RefreshCw size={14} /> 刷新
            </button>
          </div>
          <div className="sys-toolbar-right">
            <span className="sys-toolbar-note">目录 {stats.dirs} · 菜单 {stats.pages} · 按钮 {stats.buttons} · 停用 {stats.disabled}</span>
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table sys-table">
            <thead>
              <tr>
                <th>菜单名称</th>
                <th>类型</th>
                <th>排序</th>
                <th>权限标识</th>
                <th>路由地址 / 组件路径</th>
                <th>显示</th>
                <th>状态</th>
                <th className="sys-actions-col">操作</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr>
                  <td colSpan={8}>
                    <div className="sys-empty">没有匹配的菜单，试试调整搜索词或类型筛选。</div>
                  </td>
                </tr>
              )}
              {rows.map(({ menu, depth, hasChildren, expanded }) => {
                const Icon = menuIcon(menu);
                const disabled = menu.status === 'disabled';
                return (
                  <tr key={menu.id} className={cx(disabled && 'is-disabled')}>
                    <td>
                      <div className="sys-tree-cell" style={{ paddingLeft: depth * 20 }}>
                        {hasChildren ? (
                          <button
                            type="button"
                            className="sys-tree-toggle"
                            onClick={() => toggleCollapse(menu.id)}
                            aria-label={`${expanded ? '折叠' : '展开'} ${menu.name}`}
                            aria-expanded={expanded}
                          >
                            {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                          </button>
                        ) : (
                          <span className="sys-tree-leaf" aria-hidden="true" />
                        )}
                        <span className={`sys-menu-icon type-${menu.type}`}><Icon size={15} /></span>
                        <span className="sys-menu-name">
                          <strong>{menu.name}</strong>
                          {menu.builtin && <Badge tone="outline">内置</Badge>}
                        </span>
                      </div>
                    </td>
                    <td><span className={`sys-type sys-type-${menu.type}`}>{TYPE_LABEL[menu.type]}</span></td>
                    <td><span className="sys-order">{menu.orderNum}</span></td>
                    <td>
                      {menu.perms ? <code className="sys-perms">{menu.perms}</code> : <span className="sys-muted">—</span>}
                    </td>
                    <td>
                      {menu.type === 'F' ? (
                        <span className="sys-muted">—</span>
                      ) : (
                        <div className="sys-route">
                          <code>{menu.path}</code>
                          <small>{menu.component ?? '—'}</small>
                        </div>
                      )}
                    </td>
                    <td>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={menu.visible}
                        aria-label={`${menu.visible ? '隐藏' : '显示'} ${menu.name}`}
                        title={menu.builtin ? '内置菜单不可隐藏' : menu.visible ? '点击隐藏' : '点击显示'}
                        className={cx('sys-switch', menu.visible && 'is-on')}
                        disabled={menu.builtin}
                        onClick={() => handleToggleVisible(menu)}
                      >
                        <span />
                      </button>
                    </td>
                    <td>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={!disabled}
                        aria-label={`${disabled ? '启用' : '停用'} ${menu.name}`}
                        title={menu.builtin ? '内置菜单不可停用' : disabled ? '点击启用' : '点击停用'}
                        className={cx('sys-switch', !disabled && 'is-on')}
                        disabled={menu.builtin}
                        onClick={() => handleToggleStatus(menu)}
                      >
                        <span />
                      </button>
                    </td>
                    <td>
                      <div className="sys-row-actions">
                        <button type="button" className="sys-link" onClick={() => openEdit(menu)}>
                          <Pencil size={13} /> 修改
                        </button>
                        {menu.type !== 'F' && (
                          <button type="button" className="sys-link" onClick={() => openChild(menu)}>
                            <Plus size={13} /> 新增下级
                          </button>
                        )}
                        <button
                          type="button"
                          className="sys-link danger"
                          disabled={menu.builtin}
                          title={menu.builtin ? '内置菜单不可删除' : '删除菜单'}
                          onClick={() => setConfirmTarget(menu)}
                        >
                          <Trash2 size={13} /> 删除
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="sys-pagination">
          <span className="sys-pagination-total">共 {menus.length} 条</span>
          <span className="sys-pagination-note"><ShieldCheck size={13} /> 内置菜单受保护；删除目录或菜单会一并回收下级与角色授权</span>
        </div>
      </div>

      <Modal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={isNew ? '新增菜单' : `修改菜单 · ${draft.name}`}
        subtitle="对应 RuoYi sys_menu：菜单类型、路由、组件与权限标识决定菜单在系统中的作用。"
        size="md"
        footer={(
          <>
            <button className="btn btn-ghost" type="button" onClick={() => setEditorOpen(false)}>取消</button>
            <button className="btn btn-primary" type="button" onClick={submitEditor}>{isNew ? '确定新增' : '保存修改'}</button>
          </>
        )}
      >
        <div className="sys-form">
          {formError && <div className="form-error sys-form-error" role="alert"><span>!</span>{formError}</div>}
          <div className="sys-form-grid">
            <div className="field-group">
              <label className="field-label" htmlFor="menu-type">菜单类型</label>
              <div className="segmented sys-type-switch" role="group" aria-label="菜单类型">
                {(['M', 'C', 'F'] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    className={draft.type === type ? 'is-active' : ''}
                    onClick={() => {
                      const nextParent = type === 'F' && draft.parentId
                        ? (menus.find((menu) => menu.id === draft.parentId)?.type === 'C' ? draft.parentId : null)
                        : draft.parentId;
                      setDraft({ ...draft, type, parentId: nextParent });
                    }}
                  >
                    {TYPE_LABEL[type]}
                  </button>
                ))}
              </div>
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="menu-parent">上级菜单</label>
              <select
                id="menu-parent"
                className="select"
                value={draft.parentId ?? ''}
                onChange={(event) => setDraft({ ...draft, parentId: event.target.value || null })}
              >
                {parentOptions.map((option) => (
                  <option key={option.id || 'root'} value={option.id}>{option.label}</option>
                ))}
              </select>
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="menu-name">菜单名称 <span>*</span></label>
              <input
                id="menu-name"
                className="input"
                value={draft.name}
                onChange={(event) => { setDraft({ ...draft, name: event.target.value }); setFormError(''); }}
                placeholder="例如：菜单管理"
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="menu-order">显示排序</label>
              <input
                id="menu-order"
                className="input"
                type="number"
                min={0}
                value={draft.orderNum}
                onChange={(event) => setDraft({ ...draft, orderNum: Number(event.target.value) })}
              />
            </div>
            {draft.type !== 'F' && (
              <div className="field-group">
                <label className="field-label" htmlFor="menu-path">路由地址 <span>*</span></label>
                <input
                  id="menu-path"
                  className="input"
                  value={draft.path}
                  onChange={(event) => { setDraft({ ...draft, path: event.target.value }); setFormError(''); }}
                  placeholder={draft.type === 'M' ? '例如：system' : '例如：/system/menu'}
                />
              </div>
            )}
            {draft.type === 'C' && (
              <div className="field-group">
                <label className="field-label" htmlFor="menu-component">组件路径</label>
                <input
                  id="menu-component"
                  className="input"
                  value={draft.component}
                  onChange={(event) => setDraft({ ...draft, component: event.target.value })}
                  placeholder="例如：pages/system/MenuManagePage"
                />
              </div>
            )}
            {draft.type !== 'M' && (
              <div className="field-group">
                <label className="field-label" htmlFor="menu-perms">权限标识 {draft.type === 'F' && <span>*</span>}</label>
                <input
                  id="menu-perms"
                  className="input"
                  value={draft.perms}
                  onChange={(event) => { setDraft({ ...draft, perms: event.target.value }); setFormError(''); }}
                  placeholder={draft.type === 'F' ? '例如：system:menu:add' : '例如：system:menu:list'}
                />
              </div>
            )}
          </div>
          <div className="sys-form-row">
            {draft.type !== 'F' && (
              <div className="field-group">
                <span className="field-label">显示状态</span>
                <div className="segmented sys-type-switch" role="group" aria-label="显示状态">
                  <button type="button" className={draft.visible ? 'is-active' : ''} onClick={() => setDraft({ ...draft, visible: true })}>显示</button>
                  <button type="button" className={!draft.visible ? 'is-active' : ''} onClick={() => setDraft({ ...draft, visible: false })}>隐藏</button>
                </div>
              </div>
            )}
            <div className="field-group">
              <span className="field-label">菜单状态</span>
              <div className="segmented sys-type-switch" role="group" aria-label="菜单状态">
                <button type="button" className={draft.status === 'normal' ? 'is-active' : ''} onClick={() => setDraft({ ...draft, status: 'normal' })}>正常</button>
                <button type="button" className={draft.status === 'disabled' ? 'is-active' : ''} onClick={() => setDraft({ ...draft, status: 'disabled' })}>停用</button>
              </div>
            </div>
          </div>
          <p className="field-hint">路由地址需与平台页面路径一致才会生效；停用或隐藏后，侧栏导航、全局搜索与路由守卫会同步收紧。</p>
        </div>
      </Modal>

      <Modal
        open={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        title="删除菜单"
        subtitle="删除后无法恢复，关联角色授权会同步回收。"
        size="sm"
        footer={(
          <>
            <button className="btn btn-ghost" type="button" onClick={() => setConfirmTarget(null)}>取消</button>
            <button className="btn btn-danger" type="button" onClick={confirmRemove}>确认删除</button>
          </>
        )}
      >
        <div className="sys-confirm">
          <p>确定删除「<strong>{confirmTarget?.name}</strong>」吗？</p>
          <p className="sys-muted">该菜单的下级菜单、按钮权限以及所有角色中的对应授权将一并移除。</p>
        </div>
      </Modal>
    </div>
  );
}
