import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { SysCrud, SysSwitch } from '../../components/system/SysCrud';
import { Modal } from '../../components/ui';
import { cx } from '../../lib/utils';
import type { SysDictData, SysDictType } from '../../types';

const TAG_OPTIONS: Array<{ label: string; value: SysDictData['tag'] }> = [
  { label: '默认', value: 'default' },
  { label: '成功', value: 'success' },
  { label: '提示', value: 'info' },
  { label: '警告', value: 'warning' },
  { label: '危险', value: 'danger' },
];

interface DataDraft {
  id: string;
  dictType: string;
  label: string;
  value: string;
  orderNum: number;
  tag: SysDictData['tag'];
  status: 'normal' | 'disabled';
  remark: string;
}

export function DictPage() {
  const { state, saveSysRecord, removeSysRecords, toast } = useApp();
  const types = state.sys.sysDictTypes;
  const allData = state.sys.sysDictData;
  const [activeType, setActiveType] = useState<SysDictType | null>(null);
  const [editor, setEditor] = useState<{ open: boolean; isNew: boolean; draft: DataDraft } | null>(null);
  const [formError, setFormError] = useState('');
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const dataOf = (type: string) => allData
    .filter((item) => item.dictType === type)
    .sort((a, b) => a.orderNum - b.orderNum || a.label.localeCompare(b.label, 'zh-Hans-CN'));

  const openCreateData = () => {
    if (!activeType) return;
    setFormError('');
    setEditor({
      open: true,
      isNew: true,
      draft: { id: '', dictType: activeType.type, label: '', value: '', orderNum: dataOf(activeType.type).length + 1, tag: 'default', status: 'normal', remark: '' },
    });
  };
  const openEditData = (row: SysDictData) => {
    setFormError('');
    setEditor({ open: true, isNew: false, draft: { ...row, remark: row.remark ?? '' } });
  };
  const submitData = () => {
    if (!editor) return;
    const draft = editor.draft;
    if (!draft.label.trim()) { setFormError('请输入字典标签。'); return; }
    if (!draft.value.trim()) { setFormError('请输入字典键值。'); return; }
    const record: SysDictData = {
      ...draft,
      label: draft.label.trim(),
      value: draft.value.trim(),
      remark: draft.remark.trim() || undefined,
    };
    const result = saveSysRecord('sysDictData', record, editor.isNew);
    if (!result.ok) { setFormError(result.message ?? '保存失败'); return; }
    toast(result.message ?? '保存成功');
    setEditor(null);
  };
  const toggleDataStatus = (row: SysDictData) => {
    const next: SysDictData = { ...row, status: row.status === 'normal' ? 'disabled' : 'normal' };
    const result = saveSysRecord('sysDictData', next, false);
    if (result.ok) toast(`字典项「${row.label}」已${next.status === 'normal' ? '启用' : '停用'}`);
  };
  const removeData = () => {
    if (!confirmId) return;
    const result = removeSysRecords('sysDictData', [confirmId]);
    toast(result.message ?? '', result.ok ? 'success' : 'warning');
    setConfirmId(null);
  };

  return (
    <>
      <SysCrud<SysDictType>
        collection="sysDictTypes"
        title="字典管理"
        eyebrow="Dictionaries"
        desc="维护平台下拉选项与状态枚举的字典类型及字典数据（对应 RuoYi sys_dict_type / sys_dict_data）。"
        rows={types}
        recordLabel={(row) => row.name}
        columns={[
          { key: 'name', label: '字典名称' },
          { key: 'type', label: '字典类型', mono: true },
          { key: 'remark', label: '备注' },
          { key: 'createdAt', label: '创建时间', mono: true },
        ]}
        search={[
          { key: 'name', label: '字典名称', placeholder: '请输入字典名称' },
          { key: 'type', label: '字典类型', placeholder: '请输入字典类型' },
          { key: 'status', label: '状态', type: 'select', options: [{ label: '正常', value: 'normal' }, { label: '停用', value: 'disabled' }] },
        ]}
        fields={[
          { key: 'name', label: '字典名称', required: true },
          { key: 'type', label: '字典类型', required: true, placeholder: '例如 app_status' },
          { key: 'remark', label: '备注', type: 'textarea', span: 2 },
        ]}
        rowActions={(row) => (
          <button className="sys-link" type="button" onClick={() => setActiveType(row)}>
            字典数据
          </button>
        )}
        createRow={() => ({
          id: '',
          name: '',
          type: '',
          status: 'normal',
          remark: '',
          createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
        })}
      />

      <Modal
        open={Boolean(activeType)}
        onClose={() => { setActiveType(null); setEditor(null); }}
        title={`字典数据 · ${activeType?.name ?? ''}`}
        subtitle={`字典类型：${activeType?.type ?? ''}，共 ${activeType ? dataOf(activeType.type).length : 0} 个字典项。`}
        size="lg"
        footer={(
          <>
            <button className="btn btn-ghost" type="button" onClick={() => { setActiveType(null); setEditor(null); }}>关闭</button>
            <button className="btn btn-primary" type="button" onClick={openCreateData}><Plus size={14} /> 新增字典数据</button>
          </>
        )}
      >
        {activeType && (
          <div className="sys-dict-panel">
            {editor?.open && (
              <div className="sys-dict-form">
                {formError && <div className="form-error sys-form-error" role="alert"><span>!</span>{formError}</div>}
                <div className="sys-form-grid">
                  <div className="field-group">
                    <label className="field-label" htmlFor="dict-label">字典标签 <span>*</span></label>
                    <input id="dict-label" className="input" value={editor.draft.label} onChange={(event) => { setEditor({ ...editor, draft: { ...editor.draft, label: event.target.value } }); setFormError(''); }} placeholder="例如：运行中" />
                  </div>
                  <div className="field-group">
                    <label className="field-label" htmlFor="dict-value">字典键值 <span>*</span></label>
                    <input id="dict-value" className="input" value={editor.draft.value} onChange={(event) => { setEditor({ ...editor, draft: { ...editor.draft, value: event.target.value } }); setFormError(''); }} placeholder="例如：running" />
                  </div>
                  <div className="field-group">
                    <label className="field-label" htmlFor="dict-order">显示排序</label>
                    <input id="dict-order" className="input" type="number" min={0} value={editor.draft.orderNum} onChange={(event) => setEditor({ ...editor, draft: { ...editor.draft, orderNum: Number(event.target.value) } })} />
                  </div>
                  <div className="field-group">
                    <label className="field-label" htmlFor="dict-tag">回显样式</label>
                    <select id="dict-tag" className="select" value={editor.draft.tag} onChange={(event) => setEditor({ ...editor, draft: { ...editor.draft, tag: event.target.value as SysDictData['tag'] } })}>
                      {TAG_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                    </select>
                  </div>
                </div>
                <div className="sys-dict-form-actions">
                  <button className="btn btn-ghost sys-btn" type="button" onClick={() => setEditor(null)}>取消</button>
                  <button className="btn btn-primary sys-btn" type="button" onClick={submitData}>{editor.isNew ? '确定新增' : '保存修改'}</button>
                </div>
              </div>
            )}
            <table className="data-table sys-table sys-dict-table">
              <thead>
                <tr>
                  <th>字典标签</th>
                  <th>字典键值</th>
                  <th>排序</th>
                  <th>回显样式</th>
                  <th>状态</th>
                  <th className="sys-actions-col">操作</th>
                </tr>
              </thead>
              <tbody>
                {dataOf(activeType.type).length === 0 && (
                  <tr><td colSpan={6}><div className="sys-empty">该字典类型下暂无字典数据</div></td></tr>
                )}
                {dataOf(activeType.type).map((row) => (
                  <tr key={row.id} className={cx(row.status === 'disabled' && 'is-disabled')}>
                    <td>{row.label}</td>
                    <td className="sys-mono-cell">{row.value}</td>
                    <td><span className="sys-order">{row.orderNum}</span></td>
                    <td><span className={`sys-pill is-${row.tag}`}>{TAG_OPTIONS.find((option) => option.value === row.tag)?.label ?? row.tag}</span></td>
                    <td><SysSwitch on={row.status === 'normal'} onChange={() => toggleDataStatus(row)} label={`${row.status === 'normal' ? '停用' : '启用'} ${row.label}`} /></td>
                    <td>
                      <div className="sys-row-actions">
                        <button className="sys-link" type="button" onClick={() => openEditData(row)}>修改</button>
                        <button className="sys-link danger" type="button" onClick={() => setConfirmId(row.id)}><Trash2 size={13} /> 删除</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(confirmId)}
        onClose={() => setConfirmId(null)}
        title="删除字典数据"
        size="sm"
        footer={(
          <>
            <button className="btn btn-ghost" type="button" onClick={() => setConfirmId(null)}>取消</button>
            <button className="btn sys-btn-danger-solid" type="button" onClick={removeData}>确定删除</button>
          </>
        )}
      >
        <div className="sys-confirm">
          <p>是否确认删除该字典数据？</p>
          <p>删除后使用该字典的下拉选项将不再包含此项。</p>
        </div>
      </Modal>
    </>
  );
}
