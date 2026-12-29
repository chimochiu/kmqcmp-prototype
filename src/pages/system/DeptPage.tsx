import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Plus, RefreshCw } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Modal } from '../../components/ui';
import { SysSwitch } from '../../components/system/SysCrud';
import { cx } from '../../lib/utils';
import type { SysDept } from '../../types';

interface DeptDraft {
  id: string;
  parentId: string | null;
  name: string;
  orderNum: number;
  leader: string;
  phone: string;
  email: string;
  status: 'normal' | 'disabled';
}

const emptyDraft = (parentId: string | null, orderNum: number): DeptDraft => ({
  id: '',
  parentId,
  name: '',
  orderNum,
  leader: '',
  phone: '',
  email: '',
  status: 'normal',
});

export function DeptPage() {
  const { state, saveSysRecord, removeSysRecords, toast } = useApp();
  const depts = state.sys.sysDepts;
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'normal' | 'disabled'>('all');
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const [editor, setEditor] = useState<{ open: boolean; isNew: boolean; draft: DeptDraft } | null>(null);
  const [formError, setFormError] = useState('');
  const [confirmTarget, setConfirmTarget] = useState<SysDept | null>(null);

  const childrenOf = useMemo(() => {
    const map = new Map<string | null, SysDept[]>();
    for (const dept of depts) map.set(dept.parentId, [...(map.get(dept.parentId) ?? []), dept]);
    for (const list of map.values()) list.sort((a, b) => a.orderNum - b.orderNum || a.name.localeCompare(b.name, 'zh-Hans-CN'));
    return map;
  }, [depts]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtering = Boolean(q) || statusFilter !== 'all';
    const byId = new Map(depts.map((dept) => [dept.id, dept]));
    const visibleIds = new Set<string>();
    if (filtering) {
      const matches = depts.filter((dept) => {
        const queryOk = !q || `${dept.name} ${dept.leader}`.toLowerCase().includes(q);
        const statusOk = statusFilter === 'all' || dept.status === statusFilter;
        return queryOk && statusOk;
      });
      for (const dept of matches) {
        let cursor: SysDept | undefined = dept;
        while (cursor) {
          visibleIds.add(cursor.id);
          cursor = cursor.parentId ? byId.get(cursor.parentId) : undefined;
        }
      }
    }
    const out: Array<{ dept: SysDept; depth: number; hasChildren: boolean; expanded: boolean }> = [];
    const walk = (parentId: string | null, depth: number) => {
      for (const dept of childrenOf.get(parentId) ?? []) {
        if (filtering && !visibleIds.has(dept.id)) continue;
        const kids = (childrenOf.get(dept.id) ?? []).filter((kid) => !filtering || visibleIds.has(kid.id));
        const expanded = filtering || !collapsed.includes(dept.id);
        out.push({ dept, depth, hasChildren: kids.length > 0, expanded });
        if (kids.length > 0 && expanded) walk(dept.id, depth + 1);
      }
    };
    walk(null, 0);
    return out;
  }, [depts, childrenOf, query, statusFilter, collapsed]);

  const openCreate = (parentId: string | null = null) => {
    setFormError('');
    setEditor({ open: true, isNew: true, draft: emptyDraft(parentId, (childrenOf.get(parentId)?.length ?? 0) + 1) });
  };
  const openEdit = (dept: SysDept) => {
    setFormError('');
    setEditor({ open: true, isNew: false, draft: { ...dept } });
  };

  const submitEditor = () => {
    if (!editor) return;
    const draft = editor.draft;
    if (!draft.name.trim()) { setFormError('请输入部门名称。'); return; }
    const record: SysDept = {
      ...draft,
      name: draft.name.trim(),
      orderNum: Number.isFinite(draft.orderNum) ? draft.orderNum : 0,
      createdAt: editor.isNew ? new Date().toISOString().slice(0, 16).replace('T', ' ') : (depts.find((dept) => dept.id === draft.id)?.createdAt ?? ''),
    };
    const result = saveSysRecord('sysDepts', record, editor.isNew);
    if (!result.ok) { setFormError(result.message ?? '保存失败'); return; }
    toast(result.message ?? '保存成功');
    setEditor(null);
  };

  const toggleStatus = (dept: SysDept) => {
    const next: SysDept = { ...dept, status: dept.status === 'normal' ? 'disabled' : 'normal' };
    const result = saveSysRecord('sysDepts', next, false);
    if (result.ok) toast(`部门「${dept.name}」已${next.status === 'normal' ? '启用' : '停用'}`);
    else toast(result.message ?? '操作失败', 'warning');
  };

  const confirmRemove = () => {
    if (!confirmTarget) return;
    if ((childrenOf.get(confirmTarget.id) ?? []).length > 0) {
      toast('存在下级部门，请先删除下级部门', 'warning');
      setConfirmTarget(null);
      return;
    }
    const result = removeSysRecords('sysDepts', [confirmTarget.id]);
    toast(result.message ?? '', result.ok ? 'success' : 'warning');
    setConfirmTarget(null);
  };

  const parentOptions = useMemo(() => {
    const options: Array<{ id: string; label: string }> = [{ id: '', label: '主类目' }];
    const walk = (parentId: string | null, depth: number) => {
      for (const dept of childrenOf.get(parentId) ?? []) {
        if (dept.id === editor?.draft.id) continue;
        options.push({ id: dept.id, label: `${'　'.repeat(depth)}${dept.name}` });
        walk(dept.id, depth + 1);
      }
    };
    walk(null, 0);
    return options;
  }, [childrenOf, editor?.draft.id]);

  return (
    <div className="page sys-page">
      <div className="page-head">
        <div>
          <div className="eyebrow">System · Departments</div>
          <h1 className="page-title">部门管理</h1>
          <p className="page-desc">维护集团与区域部门树、负责人与联系方式（对应 RuoYi sys_dept）。</p>
        </div>
      </div>

      <div className="card sys-search-card">
        <form className="sys-search-form" onSubmit={(event) => event.preventDefault()}>
          <div className="sys-search-item">
            <label htmlFor="dept-q-name">部门名称</label>
            <input id="dept-q-name" className="input sys-search-input" placeholder="请输入部门名称" value={query} onChange={(event) => setQuery(event.target.value)} />
          </div>
          <div className="sys-search-item">
            <label htmlFor="dept-q-status">状态</label>
            <select id="dept-q-status" className="select sys-search-input" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as 'all' | 'normal' | 'disabled')}>
              <option value="all">全部</option>
              <option value="normal">正常</option>
              <option value="disabled">停用</option>
            </select>
          </div>
          <div className="sys-search-actions">
            <button className="btn btn-primary" type="submit">搜索</button>
            <button className="btn btn-ghost" type="button" onClick={() => { setQuery(''); setStatusFilter('all'); }}>重置</button>
          </div>
        </form>
      </div>

      <div className="card sys-table-card">
        <div className="sys-toolbar">
          <div className="sys-toolbar-left">
            <button className="btn btn-primary sys-btn" type="button" onClick={() => openCreate(null)}><Plus size={14} /> 新增</button>
            <button className="btn sys-btn sys-btn-soft" type="button" onClick={() => setCollapsed(collapsed.length ? [] : depts.map((dept) => dept.id))}>
              {collapsed.length ? '展开全部' : '折叠全部'}
            </button>
            <button className="btn btn-ghost sys-btn" type="button" onClick={() => toast('部门树已刷新')}><RefreshCw size={14} /> 刷新</button>
          </div>
          <div className="sys-toolbar-right">
            <span className="sys-toolbar-note">共 {depts.length} 个部门</span>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table sys-table sys-crud-table">
            <thead>
              <tr>
                <th>部门名称</th>
                <th>排序</th>
                <th>负责人</th>
                <th>联系电话</th>
                <th>邮箱</th>
                <th>状态</th>
                <th>创建时间</th>
                <th className="sys-actions-col">操作</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr><td colSpan={8}><div className="sys-empty">没有匹配的部门</div></td></tr>
              )}
              {rows.map(({ dept, depth, hasChildren, expanded }) => (
                <tr key={dept.id} className={cx(dept.status === 'disabled' && 'is-disabled')}>
                  <td>
                    <div className="sys-tree-cell" style={{ paddingLeft: depth * 20 }}>
                      {hasChildren ? (
                        <button
                          type="button"
                          className="sys-tree-toggle"
                          aria-label={`${expanded ? '折叠' : '展开'} ${dept.name}`}
                          aria-expanded={expanded}
                          onClick={() => setCollapsed((prev) => (prev.includes(dept.id) ? prev.filter((id) => id !== dept.id) : [...prev, dept.id]))}
                        >
                          {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                        </button>
                      ) : (
                        <span className="sys-tree-leaf" aria-hidden="true" />
                      )}
                      <span className="sys-menu-name"><strong>{dept.name}</strong></span>
                    </div>
                  </td>
                  <td><span className="sys-order">{dept.orderNum}</span></td>
                  <td>{dept.leader || '—'}</td>
                  <td className="sys-mono-cell">{dept.phone || '—'}</td>
                  <td>{dept.email || '—'}</td>
                  <td>
                    <SysSwitch on={dept.status === 'normal'} onChange={() => toggleStatus(dept)} label={`${dept.status === 'normal' ? '停用' : '启用'} ${dept.name}`} />
                  </td>
                  <td className="sys-mono-cell">{dept.createdAt}</td>
                  <td>
                    <div className="sys-row-actions">
                      <button className="sys-link" type="button" onClick={() => openEdit(dept)}>修改</button>
                      <button className="sys-link" type="button" onClick={() => openCreate(dept.id)}>新增</button>
                      <button className="sys-link danger" type="button" onClick={() => setConfirmTarget(dept)}>删除</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="sys-pagination">
          <span className="sys-pagination-total">共 {rows.length} 条</span>
          <span className="sys-pagination-note">存在下级部门时不可删除；停用部门后不再出现在可选列表中</span>
        </div>
      </div>

      <Modal
        open={Boolean(editor?.open)}
        onClose={() => setEditor(null)}
        title={editor?.isNew ? '新增部门' : `修改部门 · ${editor?.draft.name}`}
        size="md"
        footer={(
          <>
            <button className="btn btn-ghost" type="button" onClick={() => setEditor(null)}>取消</button>
            <button className="btn btn-primary" type="button" onClick={submitEditor}>确定</button>
          </>
        )}
      >
        {editor && (
          <div className="sys-form">
            {formError && <div className="form-error sys-form-error" role="alert"><span>!</span>{formError}</div>}
            <div className="sys-form-grid">
              <div className="field-group">
                <label className="field-label" htmlFor="dept-parent">上级部门</label>
                <select id="dept-parent" className="select" value={editor.draft.parentId ?? ''} onChange={(event) => setEditor({ ...editor, draft: { ...editor.draft, parentId: event.target.value || null } })}>
                  {parentOptions.map((option) => (
                    <option key={option.id || 'root'} value={option.id}>{option.label}</option>
                  ))}
                </select>
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="dept-name">部门名称 <span>*</span></label>
                <input id="dept-name" className="input" value={editor.draft.name} onChange={(event) => { setEditor({ ...editor, draft: { ...editor.draft, name: event.target.value } }); setFormError(''); }} placeholder="例如：质控管理组" />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="dept-order">显示排序</label>
                <input id="dept-order" className="input" type="number" min={0} value={editor.draft.orderNum} onChange={(event) => setEditor({ ...editor, draft: { ...editor.draft, orderNum: Number(event.target.value) } })} />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="dept-leader">负责人</label>
                <input id="dept-leader" className="input" value={editor.draft.leader} onChange={(event) => setEditor({ ...editor, draft: { ...editor.draft, leader: event.target.value } })} />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="dept-phone">联系电话</label>
                <input id="dept-phone" className="input" value={editor.draft.phone} onChange={(event) => setEditor({ ...editor, draft: { ...editor.draft, phone: event.target.value } })} />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="dept-email">邮箱</label>
                <input id="dept-email" className="input" value={editor.draft.email} onChange={(event) => setEditor({ ...editor, draft: { ...editor.draft, email: event.target.value } })} />
              </div>
              <div className="field-group">
                <span className="field-label">状态</span>
                <div className="segmented sys-type-switch" role="group" aria-label="部门状态">
                  <button type="button" className={editor.draft.status === 'normal' ? 'is-active' : ''} onClick={() => setEditor({ ...editor, draft: { ...editor.draft, status: 'normal' } })}>正常</button>
                  <button type="button" className={editor.draft.status === 'disabled' ? 'is-active' : ''} onClick={() => setEditor({ ...editor, draft: { ...editor.draft, status: 'disabled' } })}>停用</button>
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        title="删除部门"
        size="sm"
        footer={(
          <>
            <button className="btn btn-ghost" type="button" onClick={() => setConfirmTarget(null)}>取消</button>
            <button className="btn sys-btn-danger-solid" type="button" onClick={confirmRemove}>确定删除</button>
          </>
        )}
      >
        <div className="sys-confirm">
          <p>是否确认删除部门「{confirmTarget?.name}」？</p>
          <p>删除后无法恢复，相关操作会记入安全审计。</p>
        </div>
      </Modal>
    </div>
  );
}
