import { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Check,
  ChevronDown,
  ChevronRight,
  Database,
  KeyRound,
  Layers3,
  LockKeyhole,
  Pencil,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { DataScopeType, Role, StaffMember, SystemMenu } from '../../types';
import { ACCOUNTS, ORG_TREE } from '../../data';
import { useApp } from '../../context/AppContext';
import { countRolePermissions } from '../../lib/nav';
import { cx } from '../../lib/utils';
import { Avatar, Badge, Modal } from '../../components/ui';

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

const TYPE_LABEL: Record<SystemMenu['type'], string> = { M: '目录', C: '菜单', F: '按钮' };

type TabKey = 'menus' | 'data' | 'members';

interface RoleDraft {
  id: string;
  name: string;
  key: string;
  sort: number;
  status: 'normal' | 'disabled';
  remark: string;
}

const emptyRoleDraft = (): RoleDraft => ({
  id: '',
  name: '',
  key: '',
  sort: 0,
  status: 'normal',
  remark: '',
});

function descendantsOf(id: string, menus: SystemMenu[]): string[] {
  const out: string[] = [];
  const walk = (parentId: string) => {
    for (const menu of menus) {
      if (menu.parentId === parentId) {
        out.push(menu.id);
        walk(menu.id);
      }
    }
  };
  walk(id);
  return out;
}

function ancestorsOf(id: string, menus: SystemMenu[]): string[] {
  const byId = new Map(menus.map((menu) => [menu.id, menu]));
  const out: string[] = [];
  let cursor = byId.get(id);
  while (cursor?.parentId) {
    out.push(cursor.parentId);
    cursor = byId.get(cursor.parentId);
  }
  return out;
}

export function PermissionManagePage() {
  const {
    state,
    saveRole,
    removeRole,
    setRoleMenus,
    setRoleDataScope,
    addRoleMembers,
    removeRoleMember,
    toast,
  } = useApp();
  const { menus, roles, staff } = state;
  const [selectedRoleId, setSelectedRoleId] = useState(roles[0]?.id ?? '');
  const [tab, setTab] = useState<TabKey>('menus');
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [linkage, setLinkage] = useState(true);
  const [treeCollapsed, setTreeCollapsed] = useState<string[]>([]);
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [roleDraft, setRoleDraft] = useState<RoleDraft>(emptyRoleDraft());
  const [roleIsNew, setRoleIsNew] = useState(false);
  const [roleError, setRoleError] = useState('');
  const [confirmRole, setConfirmRole] = useState<Role | null>(null);
  const [scopeDraft, setScopeDraft] = useState<DataScopeType>('self');
  const [scopeOrgs, setScopeOrgs] = useState<string[]>([]);
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [memberSelection, setMemberSelection] = useState<string[]>([]);

  const selectedRole = roles.find((role) => role.id === selectedRoleId) ?? roles[0];

  useEffect(() => {
    if (!roles.some((role) => role.id === selectedRoleId)) {
      setSelectedRoleId(roles[0]?.id ?? '');
    }
  }, [roles, selectedRoleId]);

  useEffect(() => {
    if (!selectedRole) return;
    setChecked(new Set(selectedRole.menuIds));
    setScopeDraft(selectedRole.dataScope);
    setScopeOrgs(selectedRole.dataScopeOrgs ?? []);
    setTreeCollapsed([]);
  }, [selectedRole?.id, selectedRole?.menuIds, selectedRole?.dataScope, selectedRole?.dataScopeOrgs]);

  const childrenOf = useMemo(() => {
    const map = new Map<string | null, SystemMenu[]>();
    for (const menu of menus) {
      map.set(menu.parentId, [...(map.get(menu.parentId) ?? []), menu]);
    }
    for (const list of map.values()) list.sort((a, b) => a.orderNum - b.orderNum || a.name.localeCompare(b.name, 'zh-Hans-CN'));
    return map;
  }, [menus]);

  const isChecked = (menu: SystemMenu): boolean => {
    if (!linkage) return checked.has(menu.id);
    if (checked.has(menu.id)) return true;
    const kids = childrenOf.get(menu.id) ?? [];
    return kids.length > 0 && kids.every((kid) => isChecked(kid));
  };

  const isIndeterminate = (menu: SystemMenu): boolean => {
    if (isChecked(menu)) return false;
    const kids = childrenOf.get(menu.id) ?? [];
    return kids.some((kid) => isChecked(kid) || isIndeterminate(kid));
  };

  const toggleNode = (menu: SystemMenu, next: boolean) => {
    const ids = [menu.id, ...descendantsOf(menu.id, menus)];
    setChecked((prev) => {
      const updated = new Set(prev);
      for (const id of ids) {
        if (next) updated.add(id);
        else updated.delete(id);
      }
      return updated;
    });
  };

  const toggleCollapse = (id: string) => {
    setTreeCollapsed((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  };

  const collectCheckedIds = (): string[] => {
    const ids = new Set<string>();
    const walk = (menu: SystemMenu) => {
      if (isChecked(menu)) {
        ids.add(menu.id);
        if (linkage) {
          for (const ancestor of ancestorsOf(menu.id, menus)) ids.add(ancestor);
        }
      }
      for (const kid of childrenOf.get(menu.id) ?? []) walk(kid);
    };
    for (const root of childrenOf.get(null) ?? []) walk(root);
    return Array.from(ids);
  };

  const saveMenus = () => {
    if (!selectedRole) return;
    const result = setRoleMenus(selectedRole.id, collectCheckedIds());
    toast(result.message ?? '', result.ok ? 'success' : 'warning');
  };

  const saveDataScope = () => {
    if (!selectedRole) return;
    const result = setRoleDataScope(selectedRole.id, scopeDraft, scopeOrgs);
    toast(result.message ?? '', result.ok ? 'success' : 'warning');
  };

  const openRoleModal = (role?: Role) => {
    if (role) {
      setRoleDraft({ id: role.id, name: role.name, key: role.key, sort: role.sort, status: role.status, remark: role.remark ?? '' });
      setRoleIsNew(false);
    } else {
      setRoleDraft({ ...emptyRoleDraft(), sort: roles.length + 1 });
      setRoleIsNew(true);
    }
    setRoleError('');
    setRoleModalOpen(true);
  };

  const submitRole = () => {
    if (!roleDraft.name.trim()) {
      setRoleError('请输入角色名称。');
      return;
    }
    if (!roleDraft.key.trim()) {
      setRoleError('请输入权限字符。');
      return;
    }
    const existing = roles.find((role) => role.id === roleDraft.id);
    const record: Role = {
      id: roleDraft.id,
      name: roleDraft.name,
      key: roleDraft.key,
      sort: roleDraft.sort,
      status: roleDraft.status,
      remark: roleDraft.remark,
      dataScope: existing?.dataScope ?? 'self',
      dataScopeOrgs: existing?.dataScopeOrgs,
      menuIds: existing?.menuIds ?? [],
      builtin: existing?.builtin,
      createdAt: existing?.createdAt ?? '',
      accounts: existing?.accounts ?? [],
      members: existing?.members ?? [],
    };
    const result = saveRole(record, roleIsNew);
    if (!result.ok) {
      setRoleError(result.message ?? '保存失败，请检查后重试。');
      return;
    }
    setRoleModalOpen(false);
    toast(result.message ?? '角色已保存');
    if (roleIsNew && result.id) setSelectedRoleId(result.id);
  };

  const submitRemoveRole = () => {
    if (!confirmRole) return;
    const result = removeRole(confirmRole.id);
    toast(result.message ?? '', result.ok ? 'success' : 'warning');
    if (result.ok) setSelectedRoleId(roles.find((role) => role.id !== confirmRole.id)?.id ?? '');
    setConfirmRole(null);
  };

  const openMemberModal = () => {
    setMemberSelection([]);
    setMemberModalOpen(true);
  };

  const submitMembers = () => {
    if (!selectedRole) return;
    if (memberSelection.length === 0) {
      toast('请选择要授权的成员', 'warning');
      return;
    }
    const result = addRoleMembers(selectedRole.id, memberSelection);
    toast(result.message ?? '', result.ok ? 'success' : 'warning');
    if (result.ok) setMemberModalOpen(false);
  };

  const handleRemoveMember = (staffId: string) => {
    if (!selectedRole) return;
    const result = removeRoleMember(selectedRole.id, staffId);
    toast(result.message ?? '', result.ok ? 'success' : 'warning');
  };

  const staffById = useMemo(() => new Map(staff.map((person) => [person.id, person])), [staff]);
  // 内置账号本身也是组织人员，计数时去重，避免同一人重复统计。
  const memberCount = (role: Role) => {
    const accountNames = new Set(ACCOUNTS.filter((account) => role.accounts.includes(account.id)).map((account) => account.name));
    const extra = role.members.filter((id) => {
      const person = staffById.get(id);
      return !person || !accountNames.has(person.name);
    }).length;
    return extra + role.accounts.length;
  };
  const selectedAccountNames = new Set(ACCOUNTS.filter((account) => selectedRole.accounts.includes(account.id)).map((account) => account.name));
  const assignableStaff = staff.filter((person) => !selectedRole.members.includes(person.id) && !selectedAccountNames.has(person.name));

  const renderTree = (parentId: string | null, depth: number) => {
    const nodes = childrenOf.get(parentId) ?? [];
    return nodes.map((menu) => {
      const kids = childrenOf.get(menu.id) ?? [];
      const expanded = !treeCollapsed.includes(menu.id);
      const checkedState = isChecked(menu);
      const partial = isIndeterminate(menu);
      return (
        <div key={menu.id} className="perm-tree-node" role="treeitem" aria-selected={checkedState} aria-expanded={kids.length ? expanded : undefined}>
          <div className="perm-tree-row" style={{ paddingLeft: depth * 20 }}>
            {kids.length > 0 ? (
              <button
                type="button"
                className="sys-tree-toggle"
                onClick={() => toggleCollapse(menu.id)}
                aria-label={`${expanded ? '折叠' : '展开'} ${menu.name}`}
              >
                {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              </button>
            ) : (
              <span className="sys-tree-leaf" aria-hidden="true" />
            )}
            <button
              type="button"
              role="checkbox"
              aria-checked={partial ? 'mixed' : checkedState}
              aria-label={`${checkedState ? '取消' : '勾选'} ${menu.name}`}
              className={cx('perm-check', checkedState && 'is-checked', partial && 'is-partial')}
              onClick={() => toggleNode(menu, !checkedState)}
            >
              {checkedState ? <Check size={12} /> : partial ? <span className="perm-check-dash" /> : null}
            </button>
            <span className="perm-tree-name">{menu.name}</span>
            <span className={`sys-type sys-type-${menu.type}`}>{TYPE_LABEL[menu.type]}</span>
            {menu.type !== 'M' && menu.perms && <code className="perm-tree-perms">{menu.perms}</code>}
            {menu.status === 'disabled' && <Badge tone="muted">已停用</Badge>}
          </div>
          {kids.length > 0 && expanded && <div role="group">{renderTree(menu.id, depth + 1)}</div>}
        </div>
      );
    });
  };

  if (!selectedRole) {
    return (
      <div className="page sys-page">
        <div className="page-head">
          <div>
            <div className="eyebrow">System · Role & Permission</div>
            <h1 className="page-title">权限管理</h1>
            <p className="page-desc">按「角色 → 菜单 / 按钮 / 数据范围 → 成员」维护平台授权。</p>
          </div>
        </div>
        <div className="card sys-card"><div className="sys-empty">暂无角色，请先新增角色。</div></div>
      </div>
    );
  }

  const selectedStats = countRolePermissions(selectedRole, menus);
  const selectedMembers = selectedRole.members
    .map((id) => staffById.get(id))
    .filter((person): person is StaffMember => Boolean(person))
    .filter((person) => !selectedAccountNames.has(person.name));
  const selectedAccounts = ACCOUNTS.filter((account) => selectedRole.accounts.includes(account.id));

  return (
    <div className="page sys-page">
      <div className="page-head">
        <div>
          <div className="eyebrow">System · Role & Permission</div>
          <h1 className="page-title">权限管理</h1>
          <p className="page-desc">沿用 RuoYi 的角色授权模型：先给角色分配菜单、按钮与数据范围，再把成员加入角色。账号登录后按所属角色自动进入对应工作台。</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" type="button" onClick={() => openRoleModal()}>
            <Plus size={16} /> 新增角色
          </button>
        </div>
      </div>

      <div className="sys-kpi-row">
        <div className="sys-kpi"><span className="sys-kpi-icon teal"><ShieldCheck size={18} /></span><div><span>角色</span><strong>{roles.length}</strong><small>含 {roles.filter((role) => role.builtin).length} 个内置角色</small></div></div>
        <div className="sys-kpi"><span className="sys-kpi-icon info"><KeyRound size={18} /></span><div><span>权限点</span><strong>{menus.filter((menu) => menu.type !== 'M').length}</strong><small>菜单 {menus.filter((menu) => menu.type === 'C').length} · 按钮 {menus.filter((menu) => menu.type === 'F').length}</small></div></div>
        <div className="sys-kpi"><span className="sys-kpi-icon amber"><Users size={18} /></span><div><span>已授权成员</span><strong>{roles.reduce((sum, role) => sum + memberCount(role), 0)}</strong><small>含内置账号 {roles.reduce((sum, role) => sum + role.accounts.length, 0)} 个</small></div></div>
        <div className="sys-kpi"><span className="sys-kpi-icon green"><Database size={18} /></span><div><span>数据权限维度</span><strong>{DATA_SCOPES.length}</strong><small>全部 / 自定 / 部门 / 仅本人</small></div></div>
      </div>

      <div className="perm-layout">
        <aside className="card perm-roles" aria-label="角色列表">
          <div className="perm-roles-head">
            <div>
              <span className="section-kicker">Roles</span>
              <h2>角色列表</h2>
            </div>
            <Badge tone="outline">{roles.length}</Badge>
          </div>
          <div className="perm-role-list">
            {roles.map((role) => {
              const stats = countRolePermissions(role, menus);
              const active = role.id === selectedRole.id;
              return (
                <button
                  key={role.id}
                  type="button"
                  className={cx('perm-role-card', active && 'is-active')}
                  onClick={() => setSelectedRoleId(role.id)}
                  aria-pressed={active}
                >
                  <span className="perm-role-card-top">
                    <strong>{role.name}</strong>
                    {role.builtin && <LockKeyhole size={13} aria-label="内置角色" />}
                  </span>
                  <code>{role.key}</code>
                  <span className="perm-role-card-meta">
                    <span>{stats.pages} 菜单 · {stats.buttons} 按钮</span>
                    <span>{memberCount(role)} 人</span>
                  </span>
                  <span className="perm-role-card-foot">
                    <Badge tone={role.status === 'normal' ? 'success' : 'muted'} dot>{role.status === 'normal' ? '正常' : '停用'}</Badge>
                    <small>{SCOPE_LABEL[role.dataScope]}</small>
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        <section className="card perm-detail">
          <div className="perm-detail-head">
            <div className="perm-detail-title">
              <span className="perm-detail-icon"><ShieldCheck size={22} /></span>
              <div>
                <div className="perm-detail-name">
                  <h2>{selectedRole.name}</h2>
                  <code>{selectedRole.key}</code>
                  {selectedRole.builtin && <Badge tone="outline"><LockKeyhole size={11} /> 内置</Badge>}
                  <Badge tone={selectedRole.status === 'normal' ? 'success' : 'muted'} dot>{selectedRole.status === 'normal' ? '正常' : '停用'}</Badge>
                </div>
                <p>{selectedRole.remark ?? '暂无备注。'}</p>
              </div>
            </div>
            <div className="perm-detail-actions">
              <button
                className="btn btn-ghost btn-sm"
                type="button"
                disabled={selectedRole.builtin}
                title={selectedRole.builtin ? '内置角色不可修改' : '编辑角色基础信息'}
                onClick={() => openRoleModal(selectedRole)}
              >
                <Pencil size={14} /> 编辑角色
              </button>
              <button
                className="btn btn-ghost btn-sm perm-danger-btn"
                type="button"
                disabled={selectedRole.builtin}
                title={selectedRole.builtin ? '内置角色不可删除' : '删除角色'}
                onClick={() => setConfirmRole(selectedRole)}
              >
                <Trash2 size={14} /> 删除
              </button>
            </div>
          </div>

          <div className="perm-metrics">
            <div><span>菜单权限</span><strong>{selectedStats.pages}<small> / {menus.filter((menu) => menu.type === 'C').length}</small></strong></div>
            <div><span>按钮权限</span><strong>{selectedStats.buttons}<small> / {menus.filter((menu) => menu.type === 'F').length}</small></strong></div>
            <div><span>数据范围</span><strong className="perm-metric-text">{SCOPE_LABEL[selectedRole.dataScope]}</strong></div>
            <div><span>授权成员</span><strong>{memberCount(selectedRole)}<small> 人</small></strong></div>
          </div>

          <div className="perm-tabs" role="tablist" aria-label="角色授权配置">
            {([
              ['menus', '菜单与按钮权限', Layers3],
              ['data', '数据权限', Database],
              ['members', '成员授权', Users],
            ] as const).map(([key, label, Icon]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                className={cx('perm-tab', tab === key && 'is-active')}
                onClick={() => setTab(key)}
              >
                <Icon size={15} /> {label}
              </button>
            ))}
          </div>

          {tab === 'menus' && (
            <div className="perm-panel">
              {selectedRole.builtin ? (
                <div className="perm-lock-note">
                  <LockKeyhole size={15} />
                  <span>内置超级管理员默认拥有全部菜单与按钮权限，不可调整；如需差异化授权，请新建角色并分配给成员。</span>
                </div>
              ) : (
                <div className="perm-tree-toolbar">
                  <div className="perm-tree-tools">
                    <button className="btn btn-ghost btn-sm" type="button" onClick={() => setTreeCollapsed(treeCollapsed.length ? [] : menus.filter((menu) => menu.type !== 'F').map((menu) => menu.id))}>
                      {treeCollapsed.length ? '展开全部' : '折叠全部'}
                    </button>
                    <button className="btn btn-ghost btn-sm" type="button" onClick={() => setChecked(new Set(menus.map((menu) => menu.id)))}>全选</button>
                    <button className="btn btn-ghost btn-sm" type="button" onClick={() => setChecked(new Set())}>全不选</button>
                    <label className="perm-linkage">
                      <input type="checkbox" checked={linkage} onChange={(event) => setLinkage(event.target.checked)} />
                      <span>父子联动</span>
                    </label>
                  </div>
                  <button className="btn btn-primary btn-sm" type="button" onClick={saveMenus}>
                    <Save size={14} /> 保存权限
                  </button>
                </div>
              )}
              <div className="perm-tree" role="tree" aria-label={`${selectedRole.name} 的菜单与按钮权限`}>
                {renderTree(null, 0)}
              </div>
              {!selectedRole.builtin && (
                <p className="field-hint">勾选菜单决定侧栏导航与路由守卫是否放行；勾选按钮对应页面内的操作级权限标识（如 system:menu:add）。</p>
              )}
            </div>
          )}

          {tab === 'data' && (
            <div className="perm-panel">
              {selectedRole.builtin ? (
                <div className="perm-lock-note">
                  <LockKeyhole size={15} />
                  <span>内置超级管理员默认为「全部数据权限」，不可调整。</span>
                </div>
              ) : (
                <>
                  <div className="perm-scope-list" role="radiogroup" aria-label="数据权限范围">
                    {DATA_SCOPES.map((scope) => (
                      <button
                        key={scope.value}
                        type="button"
                        role="radio"
                        aria-checked={scopeDraft === scope.value}
                        className={cx('perm-scope-option', scopeDraft === scope.value && 'is-active')}
                        onClick={() => setScopeDraft(scope.value)}
                      >
                        <span className="perm-radio" aria-hidden="true">{scopeDraft === scope.value && <span />}</span>
                        <span>
                          <strong>{scope.label}</strong>
                          <small>{scope.desc}</small>
                        </span>
                      </button>
                    ))}
                  </div>
                  {scopeDraft === 'custom' && (
                    <div className="perm-org-picker">
                      <div className="perm-org-head">
                        <strong>自定组织范围</strong>
                        <small>已选 {scopeOrgs.length} / {ORG_TREE.length} 个一级组织</small>
                      </div>
                      <div className="perm-org-chips">
                        {ORG_TREE.map((org) => {
                          const on = scopeOrgs.includes(org.name);
                          return (
                            <button
                              key={org.name}
                              type="button"
                              className={cx('perm-org-chip', on && 'is-active')}
                              aria-pressed={on}
                              onClick={() => setScopeOrgs((current) => (on ? current.filter((name) => name !== org.name) : [...current, org.name]))}
                            >
                              <Building2 size={13} /> {org.name}
                              <small>{org.count}</small>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                  <div className="perm-panel-foot">
                    <button className="btn btn-primary btn-sm" type="button" onClick={saveDataScope}>
                      <Save size={14} /> 保存数据权限
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {tab === 'members' && (
            <div className="perm-panel">
              <div className="perm-tree-toolbar">
                <div className="perm-tree-tools">
                  <span className="perm-member-summary">共 {memberCount(selectedRole)} 名成员（含 {selectedAccounts.length} 个内置账号）</span>
                </div>
                <button
                  className="btn btn-primary btn-sm"
                  type="button"
                  disabled={selectedRole.builtin}
                  title={selectedRole.builtin ? '内置角色的成员不可调整' : '添加成员'}
                  onClick={openMemberModal}
                >
                  <UserPlus size={14} /> 添加成员
                </button>
              </div>
              {selectedAccounts.length > 0 && (
                <div className="perm-member-group">
                  <div className="perm-member-group-head"><LockKeyhole size={13} /> 内置登录账号</div>
                  {selectedAccounts.map((account) => (
                    <div className="perm-member-row" key={account.id}>
                      <Avatar name={account.name} size={34} color="#e0f5f2" />
                      <div className="perm-member-copy">
                        <strong>{account.name} <Badge tone="outline">内置账号</Badge></strong>
                        <small>{account.org} · {account.title} · {account.username}</small>
                      </div>
                      <Badge tone="success" dot>已绑定</Badge>
                    </div>
                  ))}
                </div>
              )}
              <div className="perm-member-group">
                <div className="perm-member-group-head"><Users size={13} /> 授权成员（{selectedMembers.length}）</div>
                {selectedMembers.length === 0 ? (
                  <div className="sys-empty">该角色暂无成员，点击「添加成员」从组织人员中授权。</div>
                ) : (
                  selectedMembers.map((person) => person && (
                    <div className="perm-member-row" key={person.id}>
                      <Avatar name={person.name} size={34} color="#e7f6f3" />
                      <div className="perm-member-copy">
                        <strong>{person.name}</strong>
                        <small>{person.org} · {person.department} · {person.title}</small>
                      </div>
                      <Badge tone={person.status === '在职' ? 'success' : person.status === '调岗中' ? 'warning' : 'muted'}>{person.status}</Badge>
                      <button
                        type="button"
                        className="perm-member-remove"
                        disabled={selectedRole.builtin}
                        aria-label={`移除成员 ${person.name}`}
                        title={selectedRole.builtin ? '内置角色的成员不可调整' : '移除成员'}
                        onClick={() => handleRemoveMember(person.id)}
                      >
                        <X size={15} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </section>
      </div>

      <Modal
        open={roleModalOpen}
        onClose={() => setRoleModalOpen(false)}
        title={roleIsNew ? '新增角色' : `编辑角色 · ${roleDraft.name}`}
        subtitle="角色名称与权限字符用于标识角色；菜单权限在角色详情中单独配置。"
        size="md"
        footer={(
          <>
            <button className="btn btn-ghost" type="button" onClick={() => setRoleModalOpen(false)}>取消</button>
            <button className="btn btn-primary" type="button" onClick={submitRole}>{roleIsNew ? '确定新增' : '保存修改'}</button>
          </>
        )}
      >
        <div className="sys-form">
          {roleError && <div className="form-error sys-form-error" role="alert"><span>!</span>{roleError}</div>}
          <div className="sys-form-grid">
            <div className="field-group">
              <label className="field-label" htmlFor="role-name">角色名称 <span>*</span></label>
              <input
                id="role-name"
                className="input"
                value={roleDraft.name}
                onChange={(event) => { setRoleDraft({ ...roleDraft, name: event.target.value }); setRoleError(''); }}
                placeholder="例如：区域质控审核员"
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="role-key">权限字符 <span>*</span></label>
              <input
                id="role-key"
                className="input"
                value={roleDraft.key}
                onChange={(event) => { setRoleDraft({ ...roleDraft, key: event.target.value }); setRoleError(''); }}
                placeholder="例如：qc_auditor"
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="role-sort">显示顺序</label>
              <input
                id="role-sort"
                className="input"
                type="number"
                min={0}
                value={roleDraft.sort}
                onChange={(event) => setRoleDraft({ ...roleDraft, sort: Number(event.target.value) })}
              />
            </div>
            <div className="field-group">
              <span className="field-label">状态</span>
              <div className="segmented sys-type-switch" role="group" aria-label="角色状态">
                <button type="button" className={roleDraft.status === 'normal' ? 'is-active' : ''} onClick={() => setRoleDraft({ ...roleDraft, status: 'normal' })}>正常</button>
                <button type="button" className={roleDraft.status === 'disabled' ? 'is-active' : ''} onClick={() => setRoleDraft({ ...roleDraft, status: 'disabled' })}>停用</button>
              </div>
            </div>
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="role-remark">备注</label>
            <textarea
              id="role-remark"
              className="textarea"
              rows={3}
              value={roleDraft.remark}
              onChange={(event) => setRoleDraft({ ...roleDraft, remark: event.target.value })}
              placeholder="说明该角色的职责边界与适用人员"
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={memberModalOpen}
        onClose={() => setMemberModalOpen(false)}
        title={`添加成员 · ${selectedRole.name}`}
        subtitle="从组织人员中选择成员；同一成员加入新角色后会自动从原角色移出。"
        size="md"
        footer={(
          <>
            <button className="btn btn-ghost" type="button" onClick={() => setMemberModalOpen(false)}>取消</button>
            <button className="btn btn-primary" type="button" onClick={submitMembers}>确认授权{memberSelection.length > 0 ? `（${memberSelection.length}）` : ''}</button>
          </>
        )}
      >
        <div className="perm-member-picker">
          {assignableStaff.length === 0 ? (
            <div className="sys-empty">所有组织人员均已在该角色中。</div>
          ) : (
            assignableStaff.map((person) => {
              const on = memberSelection.includes(person.id);
              return (
                <button
                  key={person.id}
                  type="button"
                  className={cx('perm-pick-row', on && 'is-active')}
                  aria-pressed={on}
                  onClick={() => setMemberSelection((current) => (on ? current.filter((id) => id !== person.id) : [...current, person.id]))}
                >
                  <span className="perm-radio" aria-hidden="true">{on && <span />}</span>
                  <Avatar name={person.name} size={32} color="#e7f6f3" />
                  <span className="perm-member-copy">
                    <strong>{person.name}</strong>
                    <small>{person.org} · {person.department} · {person.title}</small>
                  </span>
                  <Badge tone={person.status === '在职' ? 'success' : person.status === '调岗中' ? 'warning' : 'muted'}>{person.status}</Badge>
                </button>
              );
            })
          )}
        </div>
      </Modal>

      <Modal
        open={Boolean(confirmRole)}
        onClose={() => setConfirmRole(null)}
        title="删除角色"
        subtitle="删除后该角色的成员授权会同步解除。"
        size="sm"
        footer={(
          <>
            <button className="btn btn-ghost" type="button" onClick={() => setConfirmRole(null)}>取消</button>
            <button className="btn btn-danger" type="button" onClick={submitRemoveRole}>确认删除</button>
          </>
        )}
      >
        <div className="sys-confirm">
          <p>确定删除角色「<strong>{confirmRole?.name}</strong>」吗？</p>
          <p className="sys-muted">权限字符：{confirmRole?.key} · 成员 {confirmRole ? memberCount(confirmRole) : 0} 人。删除后不可恢复。</p>
        </div>
      </Modal>
    </div>
  );
}
