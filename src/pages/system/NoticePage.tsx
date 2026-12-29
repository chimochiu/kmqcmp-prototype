import { useApp } from '../../context/AppContext';
import { SysCrud } from '../../components/system/SysCrud';
import { Badge } from '../../components/ui';
import type { SysNotice } from '../../types';

export function NoticePage() {
  const { state, currentUser } = useApp();
  return (
    <SysCrud<SysNotice>
      collection="sysNotices"
      title="通知公告"
      eyebrow="Notices"
      desc="发布平台通知与公告，停用后不再对用户展示（对应 RuoYi sys_notice）。"
      rows={state.sys.sysNotices}
      recordLabel={(row) => row.title}
      columns={[
        { key: 'title', label: '公告标题' },
        { key: 'type', label: '公告类型', render: (row) => <Badge tone={row.type === '公告' ? 'warning' : 'info'}>{row.type}</Badge> },
        { key: 'publisher', label: '发布人' },
        { key: 'createdAt', label: '创建时间', mono: true },
      ]}
      search={[
        { key: 'title', label: '公告标题', placeholder: '请输入公告标题' },
        { key: 'type', label: '公告类型', type: 'select', options: [{ label: '通知', value: '通知' }, { label: '公告', value: '公告' }] },
        { key: 'status', label: '状态', type: 'select', options: [{ label: '正常', value: 'normal' }, { label: '关闭', value: 'disabled' }] },
      ]}
      fields={[
        { key: 'title', label: '公告标题', required: true, span: 2 },
        { key: 'type', label: '公告类型', type: 'select', required: true, options: [{ label: '通知', value: '通知' }, { label: '公告', value: '公告' }] },
        { key: 'publisher', label: '发布人', required: true },
        { key: 'content', label: '公告内容', type: 'textarea', required: true, span: 2 },
      ]}
      detailFields={[
        { key: 'title', label: '公告标题', span: 2 },
        { key: 'type', label: '公告类型' },
        { key: 'publisher', label: '发布人' },
        { key: 'createdAt', label: '创建时间' },
        { key: 'status', label: '状态' },
        { key: 'content', label: '公告内容', span: 2 },
      ]}
      createRow={() => ({
        id: '',
        title: '',
        type: '通知',
        status: 'normal',
        content: '',
        publisher: currentUser?.name ?? '管理员',
        createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      })}
    />
  );
}
