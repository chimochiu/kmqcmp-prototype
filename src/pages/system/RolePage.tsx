import { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Badge, Modal } from '../../components/ui';
import { SysSwitch } from '../../components/system/SysCrud';
import { cx } from '../../lib/utils';
import type { DataScopeType, Role, SystemMenu, SysStatus } from '../../types';

const DATA_SCOPES: Array<{ value: DataScopeType; label: string; desc: string }> = [
  { value: 'all', label: '全部数据权限', desc: '可查看集团内全部子公司、实验室与检验项目数据。' },
  { value: 'custom', label: '自定数据权限', desc: '按下方勾选的组织范围授权，未勾选的组织数据不可见。' },
  { value: 'dept', label: '本部门数据权限', desc: '仅可查看账号所属部门的数据。' },
  { value: 'deptAndChild', label: '本部门及以下数据权限', desc: '可查看账号所属部门及其下级组织的数据。' },
  { value: 'self', label: '仅本人数据权限', desc: '仅可查看本人创建、上传或申请的数据。' },
];

const SCOPE_LABEL: Record<DataScopeType, string> = {
  all: '全部数据',
  custom: '自定组织',
  dept: '本部门',
  deptAndChild: '本部门及以下',
  self: '仅本人',
};

interface RoleDraft {
  id: string;
  name: string;
  key: string;
  sort: number;
  status: SysStatus;
  remark: string;
  menuIds: string[];
}

const emptyDraft = (sort: number): RoleDraft => ({
  id: '',
  name: '',
  key: '',
  sort,
  status: 'normal',
  remark: '',
  menuIds: ['DIR-OVERVIEW', 'MENU-DASHBOARD', 'MENU-HOME'],
});

export function RolePage() {
  const { state, currentUser, saveRole, removeRole, setRoleMenus, setRoleDataScope, saveSysRecord, toast } = useApp();
  const roles = state.roles;
  const menus = state.menus;
  const users = state.sys.sysUsers;
  const orgs = state.sys.sysOrgs;

  const [filters, setFilters] = useState({ name: '', key: '', status: 'all' });
  const [applied, setApplied] = useState({ name: '', key: '', status: 'all' });
  const [selected, setSelected] = useState<string[]>([]);
  const [editor, setEditor] = useState<{ open: boolean; isNew: boolean; draft: RoleDraft } | null>(null);
  const [formError, setFormError] = useState('');
  const [treeCollapsed, setTreeCollapsed] = useState<string[]>([]);
  const [scopeTarget, setScopeTarget] = useState<Role | null>(null);
  const [scopeDraft, setScopeDraft] = useState<DataScopeType>('self');
  const [scopeOrgs, setScopeOrgs] = useState<string[]>([]);
  const [memberTarget, setMemberTarget] = useState<Role | null>(null);
  const [memberSel, setMemberSel] = useState<string[]>([]);
  const [confirmTarget, setConfirmTarget] = useState<Role | null>(null);

  const childrenOf = useMemo(() => {
    const map = new Map<string | null, SystemMenu[]>();
    for (const menu of menus) map.set(menu.parentId, [...(map.get(menu.parentId) ?? []), menu]);
    for (const list of map.values()) list.sort((a, b) => a.orderNum - b.orderNum || a.name.localeCompare(b.name, 'zh-Hans-CN'));
    return map;
  }, [menus]);

  const parentOf = useMemo(() => {
    const map = new Map<string, string | null>();
    for (const menu of menus) map.set(menu.id, menu.parentId ?? null);
    return map;
  }, [menus]);

  const filtered = useMemo(() => roles.filter((role) => {
    const nameOk = !applied.name || role.name.toLowerCase().includes(applied.name.toLowerCase());
    const keyOk = !applied.key || role.key.toLowerCase().includes(applied.key.toLowerCase());
    const statusOk = applied.status === 'all' || role.status === applied.status;
    return nameOk && keyOk && statusOk;
  }), [roles, applied]);

  const treeRows = useMemo(() => {
    const out: Array<{ menu: SystemMenu; depth: number; hasChildren: boolean; expanded: boolean }> = [];
    const walk = (parentId: string | null, depth: number) => {
      for (const menu of childrenOf.get(parentId) ?? []) {
        const kids = childrenOf.get(menu.id) ?? [];
        const expanded = !treeCollapsed.includes(menu.id);
        out.push({ menu, depth, hasChildren: kids.length > 0, expanded });
        if (kids.length > 0 && expanded) walk(menu.id, depth + 1);
      }
    };
    walk(null, 0);
    return out;
  }, [childrenOf, treeCollapsed]);

  const subtreeIds = (id: string): string[] => {
    const out = [id];
    const walk = (parentId: string) => {
      for (const child of childrenOf.get(parentId) ?? []) {
        out.push(child.id);
        walk(child.id);
      }
    };
    walk(id);
    return out;
  };

  const openCreate = () => {
    setFormError('');
    setEditor({ open: true, isNew: true, draft: emptyDraft(roles.length + 1) });
  };
  const openEdit = (role: Role) => {
    setFormError('');
    setEditor({
      open: true,
      isNew: false,
      draft: { id: role.id, name: role.name, key: role.key, sort: role.sort, status: role.status, remark: role.remark ?? '', menuIds: [...role.menuIds] },
    });
  };

  const setDraft = (patch: Partial<RoleDraft>) => {
    setEditor((prev) => (prev ? { ...prev, draft: { ...prev.draft, ...patch } } : prev));
  };

  const toggleMenu = (id: string) => {
    if (!editor) return;
    const set = new Set(editor.draft.menuIds);
    const ids = subtreeIds(id);
    const descendants = ids.filter((item) => item !== id);
    const fullyChecked = set.has(id) && (descendants.length === 0 || descendants.every((item) => set.has(item)));
    if (fullyChecked) {
      // 取消勾选：只移除自身子树，再清理已经没有任何已授权下级的祖先
      ids.forEach((item) => set.delete(item));
      let cursor = parentOf.get(id) ?? null;
      while (cursor) {
        const descendants = subtreeIds(cursor).filter((item) => item !== cursor);
        if (descendants.some((item) => set.has(item))) break;
        set.delete(cursor);
        cursor = parentOf.get(cursor) ?? null;
      }
    } else {
      // 勾选：连带勾选整棵子树，并补齐所有祖先
      ids.forEach((item) => set.add(item));
      let cursor = parentOf.get(id) ?? null;
      while (cursor) {
        set.add(cursor);
        cursor = parentOf.get(cursor) ?? null;
      }
    }
    setDraft({ menuIds: [...set] });
  };

  const submitEditor = () => {
    if (!editor) return;
    const draft = editor.draft;
    if (!draft.name.trim()) { setFormError('请输入角色名称。'); return; }
    if (!draft.key.trim()) { setFormError('请输入权限字符，例如 qc_auditor。'); return; }
    const base: Role = {
      id: draft.id,
      name: draft.name.trim(),
      key: draft.key.trim(),
      sort: draft.sort,
      status: draft.status,
      dataScope: editor.isNew ? 'self' : (roles.find((role) => role.id === draft.id)?.dataScope ?? 'self'),
      dataScopeOrgs: editor.isNew ? undefined : roles.find((role) => role.id === draft.id)?.dataScopeOrgs,
      menuIds: draft.menuIds,
      remark: draft.remark.trim() || undefined,
      createdAt: editor.isNew ? '' : (roles.find((role) => role.id === draft.id)?.createdAt ?? ''),
      accounts: editor.isNew ? [] : (roles.find((role) => role.id === draft.id)?.accounts ?? []),
      members: editor.isNew ? [] : (roles.find((role) => role.id === draft.id)?.members ?? []),
    };
    const result = saveRole(base, editor.isNew);
    if (!result.ok) { setFormError(result.message ?? '保存失败，请检查后重试。'); return; }
    const roleId = editor.isNew ? (result.id ?? '') : draft.id;
    if (roleId && draft.menuIds.length > 0) {
      const menuResult = setRoleMenus(roleId, draft.menuIds);
      if (!menuResult.ok && !editor.isNew) toast(menuResult.message ?? '菜单权限未更新', 'warning');
    }
    toast(editor.isNew ? `角色「${base.name}」已新增` : `角色「${base.name}」已保存`);
    setEditor(null);
  };

  const toggleRoleStatus = (role: Role) => {
    const next: Role = { ...role, status: role.status === 'normal' ? 'disabled' : 'normal' };
    const result = saveRole(next, false);
    if (result.ok) toast(`角色「${role.name}」已${next.status === 'normal' ? '启用' : '停用'}`);
    else toast(result.message ?? '操作失败', 'warning');
  };

  const openScope = (role: Role) => {
    setScopeTarget(role);
    setScopeDraft(role.dataScope);
    setScopeOrgs(role.dataScopeOrgs ?? []);
  };
  const saveScope = () => {
    if (!scopeTarget) return;
    const result = setRoleDataScope(scopeTarget.id, scopeDraft, scopeOrgs);
    toast(result.message ?? (result.ok ? '数据权限已保存' : '保存失败'), result.ok ? 'success' : 'warning');
    if (result.ok) setScopeTarget(null);
  };

  const openMembers = (role: Role) => {
    setMemberTarget(role);
    setMemberSel(users.filter((user) => user.roleId === role.id).map((user) => user.id));
  };
  const saveMembers = () => {
    if (!memberTarget) return;
    const fallback = roles.find((role) => role.key === 'user' && role.id !== memberTarget.id)?.id
      ?? roles.find((role) => role.id !== memberTarget.id)?.id
      ?? '';
    let changed = 0;
    for (const user of users) {
      const shouldIn = memberSel.includes(user.id);
      const isIn = user.roleId === memberTarget.id;
      if (shouldIn && !isIn) {
        saveSysRecord('sysUsers', { ...user, roleId: memberTarget.id }, false);
        changed += 1;
      } else if (!shouldIn && isIn && fallback) {
        saveSysRecord('sysUsers', { ...user, roleId: fallback }, false);
        changed += 1;
      }
    }
    toast(`已保存「${memberTarget.name}」的用户分配（变更 ${changed} 人）`);
    setMemberTarget(null);
  };

  const confirmRemove = () => {
    if (!confirmTarget) return;
    const result = removeRole(confirmTarget.id);
    toast(result.message ?? '', result.ok ? 'success' : 'warning');
    if (result.ok) setSelected((prev) => prev.filter((id) => id !== confirmTarget.id));
    setConfirmTarget(null);
  };

  const memberCount = (roleId: string) => users.filter((user) => user.roleId === roleId).length;

  return (
    <div className="page sys-page">
      <div className="page-head">
        <div>
          <div className="eyebrow">System · Roles</div>
          <h1 className="page-title">角色管理</h1>
          <p className="page-desc">维护角色与权限字符，并为角色配置菜单权限、数据权限与用户分配（对应 RuoYi sys_role / sys_role_menu）。</p>
        </div>
      </div>

      <div className="card sys-search-card">
        <form className="sys-search-form" onSubmit={(event) => { event.preventDefault(); setApplied({ ...filters }); setSelected([]); }}>
          <div className="sys-search-item">
            <label htmlFor="role-q-name">角色名称</label>
            <input id="role-q-name" className="input sys-search-input" placeholder="请输入角色名称" value={filters.name} onChange={(event) => setFilters((prev) => ({ ...prev, name: event.target.value }))} />
          </div>
          <div className="sys-search-item">
            <label htmlFor="role-q-key">权限字符</label>
            <input id="role-q-key" className="input sys-search-input" placeholder="请输入权限字符" value={filters.key} onChange={(event) => setFilters((prev) => ({ ...prev, key: event.target.value }))} />
          </div>
          <div className="sys-search-item">
            <label htmlFor="role-q-status">状态</label>
            <select id="role-q-status" className="select sys-search-input" value={filters.status} onChange={(event) => setFilters((prev) => ({ ...prev, status: event.target.value }))}>
              <option value="all">全部</option>
              <option value="normal">正常</option>
              <option value="disabled">停用</option>
            </select>
          </div>
          <div className="sys-search-actions">
            <button className="btn btn-primary" type="submit">搜索</button>
            <button className="btn btn-ghost" type="button" onClick={() => { setFilters({ name: '', key: '', status: 'all' }); setApplied({ name: '', key: '', status: 'all' }); setSelected([]); }}>重置</button>
          </div>
        </form>
      </div>

      <div className="card sys-table-card">
        <div className="sys-toolbar">
          <div className="sys-toolbar-left">
            <button className="btn btn-primary sys-btn" type="button" onClick={openCreate}><Plus size={14} /> 新增</button>
            <button
              className="btn sys-btn sys-btn-soft"
              type="button"
              disabled={selected.length !== 1 || Boolean(roles.find((role) => role.id === selected[0])?.builtin)}
              onClick={() => { const target = roles.find((role) => role.id === selected[0]); if (target) openEdit(target); }}
            >
              修改
            </button>
            <button
              className="btn sys-btn sys-btn-danger"
              type="button"
              disabled={selected.length === 0}
              onClick={() => { const target = roles.find((role) => role.id === selected[0]); if (target) setConfirmTarget(target); }}
            >
              <Trash2 size={14} /> 删除
            </button>
            <button className="btn btn-ghost sys-btn" type="button" onClick={() => { setApplied({ ...filters }); toast('列表已刷新'); }}>
              <RefreshCw size={14} /> 刷新
            </button>
          </div>
          <div className="sys-toolbar-right">
            <span className="sys-toolbar-note">共 {roles.length} 个角色 · 内置 {roles.filter((role) => role.builtin).length} 个</span>
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table sys-table sys-crud-table">
            <thead>
              <tr>
                <th className="sys-check-col">
                  <input
                    type="checkbox"
                    aria-label="全选角色"
                    checked={filtered.length > 0 && filtered.every((role) => selected.includes(role.id))}
                    onChange={(event) => setSelected(event.target.checked ? filtered.map((role) => role.id) : [])}
                  />
                </th>
                <th>角色名称</th>
                <th>权限字符</th>
                <th>显示顺序</th>
                <th>用户数</th>
                <th>数据范围</th>
                <th>状态</th>
                <th>创建时间</th>
                <th className="sys-actions-col">操作</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr><td colSpan={9}><div className="sys-empty">没有匹配的角色</div></td></tr>
              )}
              {filtered.map((role) => (
                <tr key={role.id} className={cx(role.status === 'disabled' && 'is-disabled')}>
                  <td className="sys-check-col">
                    <input
                      type="checkbox"
                      aria-label={`选择 ${role.name}`}
                      checked={selected.includes(role.id)}
                      onChange={() => setSelected((prev) => (prev.includes(role.id) ? prev.filter((id) => id !== role.id) : [...prev, role.id]))}
                    />
                  </td>
                  <td>
                    <span className="sys-menu-name">
                      <strong>{role.name}</strong>
                      {role.builtin && <Badge tone="outline">内置</Badge>}
                    </span>
                  </td>
                  <td><code className="sys-perms">{role.key}</code></td>
                  <td><span className="sys-order">{role.sort}</span></td>
                  <td><span className="sys-order">{memberCount(role.id)}</span></td>
                  <td><Badge tone={role.dataScope === 'all' ? 'success' : role.dataScope === 'custom' ? 'info' : 'neutral'}>{SCOPE_LABEL[role.dataScope]}</Badge></td>
                  <td>
                    <SysSwitch
                      on={role.status === 'normal'}
                      onChange={() => toggleRoleStatus(role)}
                      disabled={role.builtin}
                      label={`${role.status === 'normal' ? '停用' : '启用'} ${role.name}`}
                    />
                  </td>
                  <td className="sys-mono-cell">{role.createdAt}</td>
                  <td>
                    <div className="sys-row-actions">
                      <button className="sys-link" type="button" disabled={role.builtin} title={role.builtin ? '内置角色不可修改' : undefined} onClick={() => openEdit(role)}>修改</button>
                      <button className="sys-link" type="button" disabled={role.builtin} title={role.builtin ? '内置角色固定为全部数据' : undefined} onClick={() => openScope(role)}>数据权限</button>
                      <button className="sys-link" type="button" onClick={() => openMembers(role)}>分配用户</button>
                      <button className="sys-link danger" type="button" disabled={role.builtin} title={role.builtin ? '内置角色不可删除' : undefined} onClick={() => setConfirmTarget(role)}>删除</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="sys-pagination">
          <span className="sys-pagination-total">共 {filtered.length} 条</span>
          <span className="sys-pagination-note">内置角色受保护；普通用户角色的菜单权限变化会即时作用于侧栏与路由守卫</span>
        </div>
      </div>

      <Modal
        open={Boolean(editor?.open)}
        onClose={() => setEditor(null)}
        title={editor?.isNew ? '新增角色' : `修改角色 · ${editor?.draft.name}`}
        subtitle="角色信息与菜单权限（对应 RuoYi sys_role：角色名称、权限字符、显示顺序、菜单权限）。"
        size="lg"
        footer={(
          <>
            <button className="btn btn-ghost" type="button" onClick={() => setEditor(null)}>取消</button>
            <button className="btn btn-primary" type="button" onClick={submitEditor}>{editor?.isNew ? '确定新增' : '保存修改'}</button>
          </>
        )}
      >
        {editor && (
          <div className="sys-form">
            {formError && <div className="form-error sys-form-error" role="alert"><span>!</span>{formError}</div>}
            <div className="sys-form-grid">
              <div className="field-group">
                <label className="field-label" htmlFor="role-name">角色名称 <span>*</span></label>
                <input id="role-name" className="input" value={editor.draft.name} onChange={(event) => { setDraft({ name: event.target.value }); setFormError(''); }} placeholder="例如：区域质控审核员" />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="role-key">权限字符 <span>*</span></label>
                <input id="role-key" className="input" value={editor.draft.key} onChange={(event) => { setDraft({ key: event.target.value }); setFormError(''); }} placeholder="例如：qc_auditor" />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="role-sort">显示顺序</label>
                <input id="role-sort" className="input" type="number" min={0} value={editor.draft.sort} onChange={(event) => setDraft({ sort: Number(event.target.value) })} />
              </div>
              <div className="field-group">
                <span className="field-label">角色状态</span>
                <div className="segmented sys-type-switch" role="group" aria-label="角色状态">
                  <button type="button" className={editor.draft.status === 'normal' ? 'is-active' : ''} onClick={() => setDraft({ status: 'normal' })}>正常</button>
                  <button type="button" className={editor.draft.status === 'disabled' ? 'is-active' : ''} onClick={() => setDraft({ status: 'disabled' })}>停用</button>
                </div>
              </div>
              <div className="field-group" style={{ gridColumn: '1 / -1' }}>
                <label className="field-label" htmlFor="role-remark">备注</label>
                <textarea id="role-remark" className="textarea" rows={2} value={editor.draft.remark} onChange={(event) => setDraft({ remark: event.target.value })} placeholder="角色职责说明" />
              </div>
            </div>

            <div className="sys-tree-block">
              <div className="perm-tree-toolbar">
                <strong className="sys-tree-title">菜单权限</strong>
                <div className="perm-tree-tools">
                  <button type="button" className="btn btn-ghost sys-btn sys-btn-mini" onClick={() => setDraft({ menuIds: menus.map((menu) => menu.id) })}>全选</button>
                  <button type="button" className="btn btn-ghost sys-btn sys-btn-mini" onClick={() => setDraft({ menuIds: [] })}>全不选</button>
                  <button type="button" className="btn btn-ghost sys-btn sys-btn-mini" onClick={() => setTreeCollapsed(treeCollapsed.length ? [] : menus.filter((menu) => menu.type !== 'F').map((menu) => menu.id))}>
                    {treeCollapsed.length ? '展开全部' : '折叠全部'}
                  </button>
                </div>
              </div>
              <div className="perm-tree" role="tree" aria-label="菜单权限树">
                {treeRows.map(({ menu, depth, hasChildren, expanded }) => {
                  const set = new Set(editor.draft.menuIds);
                  const descendants = subtreeIds(menu.id).filter((id) => id !== menu.id);
                  const checked = set.has(menu.id) && (descendants.length === 0 || descendants.every((id) => set.has(id)));
                  const partial = !checked && (set.has(menu.id) || descendants.some((id) => set.has(id)));
                  return (
                    <div className="perm-tree-row" key={menu.id} role="treeitem" aria-selected={checked} style={{ paddingLeft: 6 + depth * 16 }}>
                      {hasChildren ? (
                        <button
                          type="button"
                          className="sys-tree-toggle"
                          aria-label={`${expanded ? '折叠' : '展开'} ${menu.name}`}
                          onClick={() => setTreeCollapsed((prev) => (prev.includes(menu.id) ? prev.filter((id) => id !== menu.id) : [...prev, menu.id]))}
                        >
                          {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                        </button>
                      ) : (
                        <span className="sys-tree-leaf" aria-hidden="true" />
                      )}
                      <button
                        type="button"
                        className={cx('perm-check', checked && 'is-checked', partial && 'is-partial')}
                        role="checkbox"
                        aria-checked={checked ? true : partial ? 'mixed' : false}
                        aria-label={`${menu.name} 权限`}
                        onClick={() => toggleMenu(menu.id)}
                      >
                        {checked ? <span className="perm-check-dot" /> : partial ? <span className="perm-check-dash" /> : null}
                      </button>
                      <span className={`sys-type sys-type-${menu.type}`}>{menu.type === 'M' ? '目录' : menu.type === 'C' ? '菜单' : '按钮'}</span>
                      <span className="perm-tree-name">{menu.name}</span>
                      {menu.perms && <span className="perm-tree-perms">{menu.perms}</span>}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(scopeTarget)}
        onClose={() => setScopeTarget(null)}
        title={`数据权限 · ${scopeTarget?.name ?? ''}`}
        subtitle="对应 RuoYi 角色数据范围：全部 / 自定 / 本部门 / 本部门及以下 / 仅本人。"
        size="md"
        footer={(
          <>
            <button className="btn btn-ghost" type="button" onClick={() => setScopeTarget(null)}>取消</button>
            <button className="btn btn-primary" type="button" onClick={saveScope}>保存</button>
          </>
        )}
      >
        <div className="perm-scope-list">
          {DATA_SCOPES.map((scope) => (
            <button
              key={scope.value}
              type="button"
              role="radio"
              aria-checked={scopeDraft === scope.value}
              className={cx('perm-scope-option', scopeDraft === scope.value && 'is-active')}
              onClick={() => setScopeDraft(scope.value)}
            >
              <span className="perm-radio">{scopeDraft === scope.value && <span />}</span>
              <span>
                <strong>{scope.label}</strong>
                <small>{scope.desc}</small>
              </span>
            </button>
          ))}
        </div>
        {scopeDraft === 'custom' && (
          <div className="perm-org-picker" style={{ marginTop: 12 }}>
            <div className="perm-org-head">
              <strong>自定组织范围</strong>
              <small>已选 {scopeOrgs.length} 个组织</small>
            </div>
            <div className="perm-org-chips">
              {orgs.filter((org) => org.type !== '集团').map((org) => (
                <button
                  key={org.id}
                  type="button"
                  className={cx('perm-org-chip', scopeOrgs.includes(org.name) && 'is-active')}
                  onClick={() => setScopeOrgs((prev) => (prev.includes(org.name) ? prev.filter((name) => name !== org.name) : [...prev, org.name]))}
                >
                  {org.name}
                  <small>{org.type}</small>
                </button>
              ))}
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(memberTarget)}
        onClose={() => setMemberTarget(null)}
        title={`分配用户 · ${memberTarget?.name ?? ''}`}
        subtitle="勾选的用户将被分配到该角色；取消勾选会移回「普通用户」角色。"
        size="md"
        footer={(
          <>
            <button className="btn btn-ghost" type="button" onClick={() => setMemberTarget(null)}>取消</button>
            <button className="btn btn-primary" type="button" onClick={saveMembers}>确定</button>
          </>
        )}
      >
        <div className="perm-member-picker">
          {users.map((user) => (
            <button
              key={user.id}
              type="button"
              className={cx('perm-pick-row', memberSel.includes(user.id) && 'is-active')}
              aria-pressed={memberSel.includes(user.id)}
              onClick={() => setMemberSel((prev) => (prev.includes(user.id) ? prev.filter((id) => id !== user.id) : [...prev, user.id]))}
            >
              <span className={cx('perm-pick-box', memberSel.includes(user.id) && 'is-checked')} aria-hidden="true">
                {memberSel.includes(user.id) && <Check size={12} strokeWidth={2.6} />}
              </span>
              <span className="perm-member-copy">
                <strong>{user.name} <small>{user.username}</small></strong>
                <small>{user.deptName} · 当前角色：{roles.find((role) => role.id === user.roleId)?.name ?? '—'}</small>
              </span>
            </button>
          ))}
        </div>
      </Modal>

      <Modal
        open={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        title="删除角色"
        size="sm"
        footer={(
          <>
            <button className="btn btn-ghost" type="button" onClick={() => setConfirmTarget(null)}>取消</button>
            <button className="btn sys-btn-danger-solid" type="button" onClick={confirmRemove}>确定删除</button>
          </>
        )}
      >
        <div className="sys-confirm">
          <p>是否确认删除角色「{confirmTarget?.name}」？</p>
          <p>内置角色与仍绑定登录账号的角色不可删除。</p>
        </div>
      </Modal>
    </div>
  );
}
