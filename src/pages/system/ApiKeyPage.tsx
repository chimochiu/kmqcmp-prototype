import { useApp } from '../../context/AppContext';
import { SysCrud } from '../../components/system/SysCrud';
import type { SysApiKey } from '../../types';

const randomHex = (length: number) => Array.from({ length }, () => '0123456789ABCDEF'[Math.floor(Math.random() * 16)]).join('');

export function ApiKeyPage() {
  const { state, currentUser } = useApp();
  return (
    <SysCrud<SysApiKey>
      collection="sysApiKeys"
      title="接口密钥管理"
      eyebrow="API Keys"
      desc="管理调用统一 API 网关的 AccessKey / Secret；停用后密钥立即失效，新增密钥会自动生成 AccessKey。"
      rows={state.sys.sysApiKeys}
      recordLabel={(row) => row.name}
      columns={[
        { key: 'name', label: '密钥名称' },
        { key: 'accessKey', label: 'AccessKey', mono: true },
        { key: 'owner', label: '负责人' },
        { key: 'expireAt', label: '到期时间', mono: true },
        { key: 'lastUsed', label: '最近使用', mono: true },
        { key: 'createdAt', label: '创建时间', mono: true },
      ]}
      search={[
        { key: 'name', label: '密钥名称', placeholder: '请输入密钥名称' },
        { key: 'accessKey', label: 'AccessKey', placeholder: '请输入 AccessKey' },
        { key: 'status', label: '状态', type: 'select', options: [{ label: '正常', value: 'normal' }, { label: '停用', value: 'disabled' }] },
      ]}
      fields={[
        { key: 'name', label: '密钥名称', required: true, span: 2 },
        { key: 'owner', label: '负责人', required: true },
        { key: 'expireAt', label: '到期时间', required: true, placeholder: 'YYYY-MM-DD' },
        { key: 'accessKey', label: 'AccessKey', span: 2, placeholder: '留空自动生成' },
        { key: 'secret', label: 'Secret', span: 2, placeholder: '留空自动生成' },
      ]}
      detailFields={[
        { key: 'name', label: '密钥名称' },
        { key: 'accessKey', label: 'AccessKey' },
        { key: 'secret', label: 'Secret' },
        { key: 'owner', label: '负责人' },
        { key: 'expireAt', label: '到期时间' },
        { key: 'lastUsed', label: '最近使用' },
        { key: 'createdAt', label: '创建时间' },
      ]}
      createRow={() => ({
        id: '',
        name: '',
        accessKey: `AKID${randomHex(12)}`,
        secret: `sk_live_****-****-${randomHex(4).toLowerCase()}`,
        owner: currentUser?.name ?? '管理员',
        status: 'normal',
        expireAt: '2027-12-31',
        createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
        lastUsed: '—',
      })}
    />
  );
}
