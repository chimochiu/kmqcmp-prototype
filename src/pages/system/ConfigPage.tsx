import { useApp } from '../../context/AppContext';
import { SysCrud } from '../../components/system/SysCrud';
import { Badge } from '../../components/ui';
import type { SysConfig } from '../../types';

export function ConfigPage() {
  const { state } = useApp();
  return (
    <SysCrud<SysConfig>
      collection="sysConfigs"
      title="参数设置"
      eyebrow="Parameters"
      desc="维护平台运行参数（键值对）；系统内置参数不可删除，修改会记入安全审计（对应 RuoYi sys_config）。"
      rows={state.sys.sysConfigs}
      recordLabel={(row) => row.name}
      columns={[
        { key: 'name', label: '参数名称' },
        { key: 'key', label: '参数键名', mono: true },
        { key: 'value', label: '参数键值', mono: true },
        { key: 'builtin', label: '系统内置', render: (row) => (row.builtin ? <Badge tone="warning">是</Badge> : <Badge tone="neutral">否</Badge>) },
        { key: 'remark', label: '备注' },
        { key: 'createdAt', label: '创建时间', mono: true },
      ]}
      search={[
        { key: 'name', label: '参数名称', placeholder: '请输入参数名称' },
        { key: 'key', label: '参数键名', placeholder: '请输入参数键名' },
      ]}
      fields={[
        { key: 'name', label: '参数名称', required: true },
        { key: 'key', label: '参数键名', required: true, placeholder: '例如 sys.login.maxRetryCount' },
        { key: 'value', label: '参数键值', required: true },
        { key: 'remark', label: '备注', type: 'textarea', span: 2 },
      ]}
      createRow={() => ({
        id: '',
        name: '',
        key: '',
        value: '',
        builtin: false,
        remark: '',
        createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      })}
    />
  );
}
