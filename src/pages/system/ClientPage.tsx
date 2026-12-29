import { useApp } from '../../context/AppContext';
import { SysCrud } from '../../components/system/SysCrud';
import type { SysClient } from '../../types';

export function ClientPage() {
  const { state } = useApp();
  return (
    <SysCrud<SysClient>
      collection="sysClients"
      title="客户端管理"
      eyebrow="Clients"
      desc="维护接入平台的 OAuth2 客户端与授权类型（对应 RuoYi sys_client）。"
      rows={state.sys.sysClients}
      recordLabel={(row) => row.name}
      columns={[
        { key: 'clientId', label: '客户端 ID', mono: true },
        { key: 'name', label: '客户端名称' },
        { key: 'grantTypes', label: '授权类型' },
        { key: 'remark', label: '备注' },
        { key: 'createdAt', label: '创建时间', mono: true },
      ]}
      search={[
        { key: 'name', label: '客户端名称', placeholder: '请输入客户端名称' },
        { key: 'clientId', label: '客户端 ID', placeholder: '请输入客户端 ID' },
        { key: 'status', label: '状态', type: 'select', options: [{ label: '正常', value: 'normal' }, { label: '停用', value: 'disabled' }] },
      ]}
      fields={[
        { key: 'clientId', label: '客户端 ID', required: true, placeholder: '例如 kmqc-web' },
        { key: 'name', label: '客户端名称', required: true },
        { key: 'grantTypes', label: '授权类型', required: true, placeholder: '例如 授权码 / 刷新令牌' },
        { key: 'remark', label: '备注', type: 'textarea', span: 2 },
      ]}
      createRow={() => ({
        id: '',
        clientId: '',
        name: '',
        grantTypes: '授权码',
        status: 'normal',
        remark: '',
        createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      })}
    />
  );
}
