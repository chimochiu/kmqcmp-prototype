import { useApp } from '../../context/AppContext';
import { SysCrud } from '../../components/system/SysCrud';
import type { SysUser } from '../../types';

export function UserPage() {
  const { state, toast } = useApp();
  const depts = state.sys.sysDepts;
  const roles = state.roles;
  const deptOptions = depts.map((dept) => ({ label: dept.name, value: dept.id }));
  const roleOptions = roles.map((role) => ({ label: role.name, value: role.id }));
  const roleName = (id: string) => roles.find((role) => role.id === id)?.name ?? '—';
  const deptName = (id: string) => depts.find((dept) => dept.id === id)?.name ?? '';

  return (
    <SysCrud<SysUser>
      collection="sysUsers"
      title="用户管理"
      eyebrow="Users"
      desc="维护平台登录用户、所属部门与角色分配；停用账号将无法登录（对应 RuoYi sys_user）。"
      rows={state.sys.sysUsers}
      recordLabel={(row) => row.name || row.username}
      columns={[
        { key: 'username', label: '用户名称', mono: true },
        { key: 'name', label: '姓名' },
        { key: 'deptName', label: '部门' },
        { key: 'phone', label: '手机', mono: true },
        { key: 'roleId', label: '角色', render: (row) => roleName(row.roleId) },
        { key: 'createdAt', label: '创建时间', mono: true },
      ]}
      search={[
        { key: 'username', label: '用户名称', placeholder: '请输入用户名称' },
        { key: 'phone', label: '手机', placeholder: '请输入手机号' },
        { key: 'status', label: '状态', type: 'select', options: [{ label: '正常', value: 'normal' }, { label: '停用', value: 'disabled' }] },
      ]}
      fields={[
        { key: 'username', label: '用户名称', required: true, placeholder: '登录账号，例如 linzhixia' },
        { key: 'name', label: '姓名', required: true },
        {
          key: 'deptId',
          label: '部门',
          type: 'select',
          required: true,
          options: deptOptions,
          transform: (value) => ({ deptName: deptName(value) }) as Partial<SysUser>,
        },
        { key: 'phone', label: '手机', required: true },
        { key: 'email', label: '邮箱' },
        { key: 'sex', label: '性别', type: 'select', options: [{ label: '男', value: '男' }, { label: '女', value: '女' }, { label: '未知', value: '未知' }] },
        { key: 'roleId', label: '角色', type: 'select', required: true, options: roleOptions },
        { key: 'remark', label: '备注', type: 'textarea', span: 2 },
      ]}
      detailFields={[
        { key: 'username', label: '用户名称' },
        { key: 'name', label: '姓名' },
        { key: 'deptName', label: '部门' },
        { key: 'roleId', label: '角色', type: 'text' },
        { key: 'phone', label: '手机' },
        { key: 'email', label: '邮箱' },
        { key: 'lastLogin', label: '最后登录' },
        { key: 'createdAt', label: '创建时间' },
        { key: 'remark', label: '备注', span: 2 },
      ]}
      rowActions={(row) => (
        <button
          className="sys-link"
          type="button"
          onClick={() => toast(`已重置「${row.name}」的登录密码为初始密码`)}
        >
          重置密码
        </button>
      )}
      createRow={() => ({
        id: '',
        username: '',
        name: '',
        deptId: depts[0]?.id ?? '',
        deptName: depts[0]?.name ?? '',
        phone: '',
        email: '',
        sex: '未知',
        roleId: roles.find((role) => role.key === 'user')?.id ?? roles[0]?.id ?? '',
        status: 'normal',
        remark: '',
        createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
        lastLogin: '—',
      })}
    />
  );
}
