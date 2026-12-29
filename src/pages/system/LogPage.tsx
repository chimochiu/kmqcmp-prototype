import { useApp } from '../../context/AppContext';
import { SysCrud } from '../../components/system/SysCrud';
import type { SysLoginLog, SysOperLog } from '../../types';

export function OperLogPage() {
  const { state } = useApp();
  return (
    <SysCrud<SysOperLog>
      collection="sysOperLogs"
      title="操作日志"
      eyebrow="Operation Logs"
      desc="记录平台后台的新增、修改、删除与关键业务操作；日志只读，可按模块、操作人、状态检索（对应 RuoYi sys_oper_log）。"
      rows={state.sys.sysOperLogs}
      recordLabel={(row) => `${row.module} · ${row.action}`}
      readOnly
      columns={[
        { key: 'module', label: '系统模块' },
        { key: 'action', label: '操作类型' },
        { key: 'method', label: '请求方法', mono: true },
        { key: 'operator', label: '操作人员' },
        { key: 'dept', label: '所属部门' },
        { key: 'ip', label: '操作地址', mono: true },
        { key: 'location', label: '地点' },
        { key: 'status', label: '状态', render: (row) => (
          <span className={`sys-pill ${row.status === 'success' ? 'is-ok' : 'is-fail'}`}>{row.status === 'success' ? '成功' : '失败'}</span>
        ) },
        { key: 'costMs', label: '耗时(ms)', mono: true },
        { key: 'time', label: '操作时间', mono: true },
      ]}
      search={[
        { key: 'module', label: '系统模块', placeholder: '请输入系统模块' },
        { key: 'operator', label: '操作人员', placeholder: '请输入操作人员' },
        { key: 'status', label: '状态', type: 'select', options: [{ label: '成功', value: 'success' }, { label: '失败', value: 'fail' }] },
      ]}
      fields={[]}
      detailFields={[
        { key: 'module', label: '系统模块' },
        { key: 'action', label: '操作类型' },
        { key: 'method', label: '请求方法' },
        { key: 'operator', label: '操作人员' },
        { key: 'dept', label: '所属部门' },
        { key: 'ip', label: '操作地址' },
        { key: 'location', label: '地点' },
        { key: 'status', label: '状态' },
        { key: 'costMs', label: '耗时(ms)' },
        { key: 'time', label: '操作时间' },
      ]}
      createRow={() => ({
        id: '',
        module: '',
        action: '',
        method: '',
        operator: '',
        dept: '',
        ip: '',
        location: '',
        status: 'success',
        costMs: 0,
        time: '',
      })}
    />
  );
}

export function LoginLogPage() {
  const { state } = useApp();
  return (
    <SysCrud<SysLoginLog>
      collection="sysLoginLogs"
      title="登录日志"
      eyebrow="Login Logs"
      desc="记录平台账号登录成功与失败明细，便于排查异常登录（对应 RuoYi sys_logininfor）。"
      rows={state.sys.sysLoginLogs}
      recordLabel={(row) => `${row.username} · ${row.time}`}
      readOnly
      columns={[
        { key: 'username', label: '用户名称', mono: true },
        { key: 'ip', label: '登录地址', mono: true },
        { key: 'location', label: '登录地点' },
        { key: 'browser', label: '浏览器' },
        { key: 'os', label: '操作系统' },
        { key: 'status', label: '状态', render: (row) => (
          <span className={`sys-pill ${row.status === 'success' ? 'is-ok' : 'is-fail'}`}>{row.status === 'success' ? '成功' : '失败'}</span>
        ) },
        { key: 'message', label: '提示信息' },
        { key: 'time', label: '登录时间', mono: true },
      ]}
      search={[
        { key: 'username', label: '用户名称', placeholder: '请输入用户名称' },
        { key: 'status', label: '状态', type: 'select', options: [{ label: '成功', value: 'success' }, { label: '失败', value: 'fail' }] },
      ]}
      fields={[]}
      detailFields={[
        { key: 'username', label: '用户名称' },
        { key: 'ip', label: '登录地址' },
        { key: 'location', label: '登录地点' },
        { key: 'browser', label: '浏览器' },
        { key: 'os', label: '操作系统' },
        { key: 'status', label: '状态' },
        { key: 'message', label: '提示信息' },
        { key: 'time', label: '登录时间' },
      ]}
      createRow={() => ({
        id: '',
        username: '',
        ip: '',
        location: '',
        browser: '',
        os: '',
        status: 'success',
        message: '',
        time: '',
      })}
    />
  );
}
