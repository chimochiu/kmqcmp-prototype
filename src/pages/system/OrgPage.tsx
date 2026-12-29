import { useApp } from '../../context/AppContext';
import { SysCrud } from '../../components/system/SysCrud';
import { Badge } from '../../components/ui';
import type { SysOrg } from '../../types';

const ORG_TONES: Record<SysOrg['type'], 'info' | 'purple' | 'success'> = {
  集团: 'purple',
  大区: 'info',
  子公司: 'success',
};

export function OrgPage() {
  const { state } = useApp();
  const orgs = state.sys.sysOrgs;
  const orgOptions = orgs.map((org) => ({ label: `${org.name}（${org.type}）`, value: org.id }));
  const orgName = (id: string | null) => orgs.find((org) => org.id === id)?.name ?? '—';

  return (
    <SysCrud<SysOrg>
      collection="sysOrgs"
      title="组织管理"
      eyebrow="Organizations"
      desc="维护集团、大区与子公司三级组织主数据，作为数据权限与授权范围的取值来源。"
      rows={orgs}
      recordLabel={(row) => row.name}
      columns={[
        { key: 'name', label: '组织名称' },
        { key: 'type', label: '类型', render: (row) => <Badge tone={ORG_TONES[row.type]}>{row.type}</Badge> },
        { key: 'code', label: '组织编码', mono: true },
        { key: 'parentId', label: '上级组织', render: (row) => orgName(row.parentId) },
        { key: 'leader', label: '负责人' },
        { key: 'orderNum', label: '排序', mono: true },
        { key: 'createdAt', label: '创建时间', mono: true },
      ]}
      search={[
        { key: 'name', label: '组织名称', placeholder: '请输入组织名称' },
        { key: 'type', label: '类型', type: 'select', options: [{ label: '集团', value: '集团' }, { label: '大区', value: '大区' }, { label: '子公司', value: '子公司' }] },
        { key: 'status', label: '状态', type: 'select', options: [{ label: '正常', value: 'normal' }, { label: '停用', value: 'disabled' }] },
      ]}
      fields={[
        { key: 'name', label: '组织名称', required: true },
        { key: 'type', label: '类型', type: 'select', required: true, options: [{ label: '集团', value: '集团' }, { label: '大区', value: '大区' }, { label: '子公司', value: '子公司' }] },
        { key: 'code', label: '组织编码', required: true, placeholder: '例如 KM-GZ' },
        { key: 'parentId', label: '上级组织', type: 'select', options: orgOptions },
        { key: 'leader', label: '负责人' },
        { key: 'orderNum', label: '显示排序', type: 'number' },
      ]}
      createRow={() => ({
        id: '',
        parentId: orgs[0]?.id ?? null,
        name: '',
        type: '子公司',
        code: '',
        orderNum: orgs.length + 1,
        leader: '',
        status: 'normal',
        createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      })}
    />
  );
}
