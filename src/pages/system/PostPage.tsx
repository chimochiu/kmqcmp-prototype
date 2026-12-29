import { useApp } from '../../context/AppContext';
import { SysCrud } from '../../components/system/SysCrud';
import type { SysPost } from '../../types';

export function PostPage() {
  const { state } = useApp();
  return (
    <SysCrud<SysPost>
      collection="sysPosts"
      title="岗位管理"
      eyebrow="Posts"
      desc="维护平台岗位编码与名称，用于用户岗位归属与职责说明（对应 RuoYi sys_post）。"
      rows={state.sys.sysPosts}
      recordLabel={(row) => row.name}
      columns={[
        { key: 'code', label: '岗位编码', mono: true },
        { key: 'name', label: '岗位名称' },
        { key: 'orderNum', label: '岗位排序', mono: true },
        { key: 'remark', label: '备注' },
        { key: 'createdAt', label: '创建时间', mono: true },
      ]}
      search={[
        { key: 'code', label: '岗位编码', placeholder: '请输入岗位编码' },
        { key: 'name', label: '岗位名称', placeholder: '请输入岗位名称' },
        { key: 'status', label: '状态', type: 'select', options: [{ label: '正常', value: 'normal' }, { label: '停用', value: 'disabled' }] },
      ]}
      fields={[
        { key: 'code', label: '岗位编码', required: true, placeholder: '例如 qc_manager' },
        { key: 'name', label: '岗位名称', required: true },
        { key: 'orderNum', label: '岗位排序', type: 'number' },
        { key: 'remark', label: '备注', type: 'textarea', span: 2 },
      ]}
      createRow={() => ({
        id: '',
        code: '',
        name: '',
        orderNum: state.sys.sysPosts.length + 1,
        status: 'normal',
        remark: '',
        createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      })}
    />
  );
}
