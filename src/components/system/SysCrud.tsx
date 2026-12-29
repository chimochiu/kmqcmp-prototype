import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import {
  Download,
  Eye,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Modal } from '../ui';
import { cx } from '../../lib/utils';
import type { SysCollection } from '../../types';

export interface SysColumn<T> {
  key: string;
  label: string;
  width?: number | string;
  mono?: boolean;
  render?: (row: T) => ReactNode;
}

export interface SysField<T> {
  key: string;
  label: string;
  type?: 'text' | 'textarea' | 'select' | 'number';
  options?: Array<{ label: string; value: string }>;
  placeholder?: string;
  required?: boolean;
  span?: 1 | 2;
  hint?: string;
  /** 表单中的附加取值（如按角色名选择）。 */
  transform?: (value: string, row: T) => Partial<T>;
}

export interface SysSearchField<T> {
  key: string;
  label: string;
  type?: 'text' | 'select';
  options?: Array<{ label: string; value: string }>;
  placeholder?: string;
  match?: (row: T, value: string) => boolean;
}

export interface SysCrudProps<T extends { id: string }> {
  collection: SysCollection;
  title: string;
  eyebrow: string;
  desc: string;
  rows: T[];
  columns: Array<SysColumn<T>>;
  fields: Array<SysField<T>>;
  search: Array<SysSearchField<T>>;
  createRow: () => T;
  recordLabel: (row: T) => string;
  readOnly?: boolean;
  rowActions?: (row: T) => ReactNode;
  detailFields?: Array<SysField<T>>;
  toolbarActions?: ReactNode;
  emptyText?: string;
}

export function SysSwitch({
  on,
  onChange,
  disabled,
  label,
}: {
  on: boolean;
  onChange: () => void;
  disabled?: boolean;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      title={label}
      disabled={disabled}
      className={cx('sys-switch', on && 'is-on')}
      onClick={onChange}
    >
      <span />
    </button>
  );
}

const toCsvCell = (value: unknown) => {
  const text = String(value ?? '');
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export function SysCrud<T extends { id: string }>({
  collection,
  title,
  eyebrow,
  desc,
  rows,
  columns,
  fields,
  search,
  createRow,
  recordLabel,
  readOnly = false,
  rowActions,
  detailFields,
  toolbarActions,
  emptyText = '暂无数据',
}: SysCrudProps<T>) {
  const { saveSysRecord, removeSysRecords, toast } = useApp();
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [applied, setApplied] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [searchOpen, setSearchOpen] = useState(true);
  const [editor, setEditor] = useState<{ open: boolean; isNew: boolean; draft: T } | null>(null);
  const [formError, setFormError] = useState('');
  const [confirmIds, setConfirmIds] = useState<string[] | null>(null);
  const [viewRow, setViewRow] = useState<T | null>(null);

  const filtered = useMemo(() => rows.filter((row) => search.every((field) => {
    const value = (applied[field.key] ?? '').trim();
    if (!value) return true;
    if (field.match) return field.match(row, value);
    const cell = String((row as unknown as Record<string, unknown>)[field.key] ?? '');
    return cell.toLowerCase().includes(value.toLowerCase());
  })), [rows, applied, search]);

  const total = filtered.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(page, pageCount);
  const pageRows = filtered.slice((current - 1) * pageSize, current * pageSize);
  const pageIds = pageRows.map((row) => row.id);
  const allPageSelected = pageIds.length > 0 && pageIds.every((id) => selected.includes(id));
  const statusOf = (row: T): string | undefined => (row as unknown as { status?: string }).status;
  const hasStatus = rows.some((row) => {
    const status = statusOf(row);
    return status === 'normal' || status === 'disabled';
  });

  const toggleAll = () => {
    setSelected((prev) => (allPageSelected ? prev.filter((id) => !pageIds.includes(id)) : [...new Set([...prev, ...pageIds])]));
  };
  const toggleOne = (id: string) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const applySearch = () => {
    setApplied({ ...filters });
    setPage(1);
    setSelected([]);
  };
  const resetSearch = () => {
    setFilters({});
    setApplied({});
    setPage(1);
    setSelected([]);
  };

  const openCreate = () => {
    setFormError('');
    setEditor({ open: true, isNew: true, draft: createRow() });
  };
  const openEdit = (row: T) => {
    setFormError('');
    setEditor({ open: true, isNew: false, draft: { ...row } });
  };

  const submitEditor = () => {
    if (!editor) return;
    const draft = editor.draft;
    for (const field of fields) {
      if (!field.required) continue;
      const value = String((draft as unknown as Record<string, unknown>)[field.key] ?? '').trim();
      if (!value) {
        setFormError(`请填写「${field.label}」。`);
        return;
      }
    }
    const result = saveSysRecord(collection, draft, editor.isNew);
    if (!result.ok) {
      setFormError(result.message ?? '保存失败，请检查后重试。');
      return;
    }
    toast(result.message ?? '保存成功');
    setEditor(null);
    setFormError('');
    if (editor.isNew) {
      setSelected([]);
      setPage(1);
    }
  };

  const confirmRemove = () => {
    if (!confirmIds) return;
    const result = removeSysRecords(collection, confirmIds);
    toast(result.message ?? (result.ok ? '删除成功' : '删除失败'), result.ok ? 'success' : 'warning');
    if (result.ok) {
      setSelected((prev) => prev.filter((id) => !confirmIds.includes(id)));
      setConfirmIds(null);
    }
  };

  const toggleStatus = (row: T) => {
    const nextStatus = statusOf(row) === 'normal' ? 'disabled' : 'normal';
    const next = { ...row, status: nextStatus } as T;
    const result = saveSysRecord(collection, next, false);
    if (result.ok) toast(`${recordLabel(row)}：${nextStatus === 'normal' ? '已启用' : '已停用'}`);
    else toast(result.message ?? '操作失败', 'warning');
  };

  const exportCsv = () => {
    const header = columns.map((column) => column.label).join(',');
    const lines = filtered.map((row) => columns.map((column) => {
      const raw = (row as unknown as Record<string, unknown>)[column.key];
      return toCsvCell(raw);
    }).join(','));
    const blob = new Blob([`\ufeff${[header, ...lines].join('\n')}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${title}-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast(`已导出 ${filtered.length} 条「${title}」记录`);
  };

  const setField = (key: string, value: string) => {
    setEditor((prev) => {
      if (!prev) return prev;
      const field = fields.find((item) => item.key === key);
      const extra = field?.transform ? field.transform(value, prev.draft) : {};
      return {
        ...prev,
        draft: { ...prev.draft, [key]: value, ...extra } as T,
      };
    });
  };

  return (
    <div className="page sys-page">
      <div className="page-head">
        <div>
          <div className="eyebrow">System · {eyebrow}</div>
          <h1 className="page-title">{title}</h1>
          <p className="page-desc">{desc}</p>
        </div>
      </div>

      {search.length > 0 && searchOpen && (
        <div className="card sys-search-card">
          <form
            className="sys-search-form"
            onSubmit={(event) => {
              event.preventDefault();
              applySearch();
            }}
          >
            {search.map((field) => (
              <div className="sys-search-item" key={field.key}>
                <label htmlFor={`sys-q-${field.key}`}>{field.label}</label>
                {field.type === 'select' ? (
                  <select
                    id={`sys-q-${field.key}`}
                    className="select sys-search-input"
                    value={filters[field.key] ?? ''}
                    onChange={(event) => setFilters((prev) => ({ ...prev, [field.key]: event.target.value }))}
                  >
                    <option value="">全部</option>
                    {field.options?.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    id={`sys-q-${field.key}`}
                    className="input sys-search-input"
                    placeholder={field.placeholder ?? `请输入${field.label}`}
                    value={filters[field.key] ?? ''}
                    onChange={(event) => setFilters((prev) => ({ ...prev, [field.key]: event.target.value }))}
                  />
                )}
              </div>
            ))}
            <div className="sys-search-actions">
              <button className="btn btn-primary" type="submit">
                <Search size={14} /> 搜索
              </button>
              <button className="btn btn-ghost" type="button" onClick={resetSearch}>
                <RotateCcw size={14} /> 重置
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card sys-table-card">
        <div className="sys-toolbar">
          <div className="sys-toolbar-left">
            {!readOnly && (
              <>
                <button className="btn btn-primary sys-btn" type="button" onClick={openCreate}>
                  <Plus size={14} /> 新增
                </button>
                <button
                  className="btn sys-btn sys-btn-soft"
                  type="button"
                  disabled={selected.length !== 1}
                  onClick={() => {
                    const target = rows.find((row) => row.id === selected[0]);
                    if (target) openEdit(target);
                  }}
                >
                  <Pencil size={14} /> 修改
                </button>
                <button
                  className="btn sys-btn sys-btn-danger"
                  type="button"
                  disabled={selected.length === 0}
                  onClick={() => setConfirmIds([...selected])}
                >
                  <Trash2 size={14} /> 删除
                </button>
              </>
            )}
            {toolbarActions}
            <button className="btn btn-ghost sys-btn" type="button" onClick={exportCsv}>
              <Download size={14} /> 导出
            </button>
          </div>
          <div className="sys-toolbar-right">
            <button
              className="btn btn-ghost sys-btn"
              type="button"
              aria-pressed={searchOpen}
              onClick={() => setSearchOpen((open) => !open)}
            >
              <Search size={14} /> {searchOpen ? '隐藏搜索' : '显示搜索'}
            </button>
            <button
              className="btn btn-ghost sys-btn"
              type="button"
              onClick={() => {
                setSelected([]);
                setApplied({ ...filters });
                toast('列表已刷新');
              }}
            >
              <RefreshCw size={14} /> 刷新
            </button>
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table sys-table sys-crud-table">
            <thead>
              <tr>
                {!readOnly && (
                  <th className="sys-check-col">
                    <input
                      type="checkbox"
                      aria-label="全选当前页"
                      checked={allPageSelected}
                      onChange={toggleAll}
                    />
                  </th>
                )}
                {columns.map((column) => (
                  <th key={column.key} style={column.width ? { width: column.width } : undefined}>{column.label}</th>
                ))}
                {hasStatus && <th>状态</th>}
                {(rowActions || !readOnly || detailFields) && <th className="sys-actions-col">操作</th>}
              </tr>
            </thead>
            <tbody>
              {pageRows.length === 0 && (
                <tr>
                  <td colSpan={columns.length + 3}>
                    <div className="sys-empty">{emptyText}</div>
                  </td>
                </tr>
              )}
              {pageRows.map((row) => (
                <tr key={row.id} className={cx(statusOf(row) === 'disabled' && 'is-disabled')}>
                  {!readOnly && (
                    <td className="sys-check-col">
                      <input
                        type="checkbox"
                        aria-label={`选择 ${recordLabel(row)}`}
                        checked={selected.includes(row.id)}
                        onChange={() => toggleOne(row.id)}
                      />
                    </td>
                  )}
                  {columns.map((column) => (
                    <td key={column.key} className={cx(column.mono && 'sys-mono-cell')}>
                      {column.render ? column.render(row) : String((row as unknown as Record<string, unknown>)[column.key] ?? '—')}
                    </td>
                  ))}
                  {hasStatus && (
                    <td>
                      <SysSwitch
                        on={statusOf(row) === 'normal'}
                        onChange={() => toggleStatus(row)}
                        label={`${statusOf(row) === 'normal' ? '停用' : '启用'} ${recordLabel(row)}`}
                      />
                    </td>
                  )}
                  {(rowActions || !readOnly || detailFields) && (
                    <td>
                      <div className="sys-row-actions">
                        {detailFields && (
                          <button className="sys-link" type="button" onClick={() => setViewRow(row)}>
                            <Eye size={13} /> 查看
                          </button>
                        )}
                        {!readOnly && (
                          <>
                            <button className="sys-link" type="button" onClick={() => openEdit(row)}>
                              修改
                            </button>
                            <button
                              className="sys-link danger"
                              type="button"
                              onClick={() => setConfirmIds([row.id])}
                            >
                              删除
                            </button>
                          </>
                        )}
                        {rowActions?.(row)}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="sys-pagination">
          <span className="sys-pagination-total">共 {total} 条</span>
          <select
            className="select sys-page-size"
            aria-label="每页条数"
            value={pageSize}
            onChange={(event) => {
              setPageSize(Number(event.target.value));
              setPage(1);
            }}
          >
            {[10, 20, 50].map((size) => (
              <option key={size} value={size}>{size} 条/页</option>
            ))}
          </select>
          <div className="sys-pager">
            <button type="button" className="sys-pager-btn" disabled={current <= 1} onClick={() => setPage(current - 1)}>
              上一页
            </button>
            <span className="sys-pager-info">{current} / {pageCount}</span>
            <button type="button" className="sys-pager-btn" disabled={current >= pageCount} onClick={() => setPage(current + 1)}>
              下一页
            </button>
          </div>
        </div>
      </div>

      <Modal
        open={Boolean(editor?.open)}
        onClose={() => setEditor(null)}
        title={editor?.isNew ? `新增${title}` : `修改${title}`}
        size="md"
        footer={(
          <>
            <button className="btn btn-ghost" type="button" onClick={() => setEditor(null)}>取消</button>
            <button className="btn btn-primary" type="button" onClick={submitEditor}>确定</button>
          </>
        )}
      >
        <div className="sys-form">
          {formError && <div className="form-error sys-form-error" role="alert"><span>!</span>{formError}</div>}
          <div className="sys-form-grid">
            {fields.map((field) => {
              const value = String((editor?.draft as unknown as Record<string, unknown>)?.[field.key] ?? '');
              return (
                <div className="field-group" key={field.key} style={field.span === 2 ? { gridColumn: '1 / -1' } : undefined}>
                  <label className="field-label" htmlFor={`sys-f-${field.key}`}>
                    {field.label} {field.required && <span>*</span>}
                  </label>
                  {field.type === 'textarea' ? (
                    <textarea
                      id={`sys-f-${field.key}`}
                      className="textarea"
                      rows={3}
                      placeholder={field.placeholder ?? `请输入${field.label}`}
                      value={value}
                      onChange={(event) => setField(field.key, event.target.value)}
                    />
                  ) : field.type === 'select' ? (
                    <select
                      id={`sys-f-${field.key}`}
                      className="select"
                      value={value}
                      onChange={(event) => setField(field.key, event.target.value)}
                    >
                      <option value="">请选择</option>
                      {field.options?.map((option) => (
                        <option key={option.value} value={option.value}>{option.label}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      id={`sys-f-${field.key}`}
                      className="input"
                      type={field.type === 'number' ? 'number' : 'text'}
                      placeholder={field.placeholder ?? `请输入${field.label}`}
                      value={value}
                      onChange={(event) => setField(field.key, event.target.value)}
                    />
                  )}
                  {field.hint && <small className="sys-field-hint">{field.hint}</small>}
                </div>
              );
            })}
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(viewRow)}
        onClose={() => setViewRow(null)}
        title={`查看${title}`}
        size="md"
        footer={<button className="btn btn-primary" type="button" onClick={() => setViewRow(null)}>关闭</button>}
      >
        {viewRow && detailFields && (
          <dl className="sys-detail-grid">
            {detailFields.map((field) => (
              <div key={field.key} className={field.span === 2 ? 'is-wide' : undefined}>
                <dt>{field.label}</dt>
                <dd>{String((viewRow as unknown as Record<string, unknown>)[field.key] ?? '—') || '—'}</dd>
              </div>
            ))}
          </dl>
        )}
      </Modal>

      <Modal
        open={Boolean(confirmIds)}
        onClose={() => setConfirmIds(null)}
        title="确认删除"
        size="sm"
        footer={(
          <>
            <button className="btn btn-ghost" type="button" onClick={() => setConfirmIds(null)}>取消</button>
            <button className="btn sys-btn-danger-solid" type="button" onClick={confirmRemove}>确定删除</button>
          </>
        )}
      >
        <div className="sys-confirm">
          <p>是否确认删除选中的 {confirmIds?.length ?? 0} 条「{title}」记录？</p>
          <p>删除后数据不可恢复，相关操作会记入安全审计。</p>
        </div>
      </Modal>
    </div>
  );
}
