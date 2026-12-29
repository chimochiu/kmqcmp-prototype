import { useApp } from '../../context/AppContext';
import { SysCrud } from '../../components/system/SysCrud';
import type { SysFile } from '../../types';

const formatSize = (size: number) => {
  if (!Number.isFinite(size) || size <= 0) return '—';
  if (size >= 1024 * 1024) return `${(size / 1024 / 1024).toFixed(2)} MB`;
  if (size >= 1024) return `${(size / 1024).toFixed(0)} KB`;
  return `${size} B`;
};

export function FilePage() {
  const { state, toast, currentUser } = useApp();
  return (
    <SysCrud<SysFile>
      collection="sysFiles"
      title="文件管理"
      eyebrow="Files"
      desc="平台上传文件的登记与清理（演示数据，不解析二进制内容）；新增即登记一条文件记录。"
      rows={state.sys.sysFiles}
      recordLabel={(row) => row.name}
      columns={[
        { key: 'name', label: '文件名称' },
        { key: 'ext', label: '扩展名', mono: true },
        { key: 'size', label: '文件大小', mono: true, render: (row) => formatSize(row.size) },
        { key: 'uploader', label: '上传人' },
        { key: 'dept', label: '所属部门' },
        { key: 'time', label: '上传时间', mono: true },
      ]}
      search={[
        { key: 'name', label: '文件名称', placeholder: '请输入文件名称' },
        { key: 'ext', label: '扩展名', type: 'select', options: [
          { label: 'PDF', value: 'pdf' },
          { label: 'Excel', value: 'xlsx' },
          { label: 'Word', value: 'docx' },
          { label: '图片', value: 'png' },
        ] },
      ]}
      fields={[
        { key: 'name', label: '文件名称', required: true, span: 2 },
        { key: 'ext', label: '扩展名', required: true, placeholder: 'pdf / xlsx / docx / png' },
        { key: 'size', label: '文件大小（字节）', type: 'number', required: true },
        { key: 'uploader', label: '上传人', required: true },
        { key: 'dept', label: '所属部门' },
      ]}
      rowActions={(row) => (
        <button className="sys-link" type="button" onClick={() => toast(`「${row.name}」开始下载（演示）`)}>
          下载
        </button>
      )}
      createRow={() => ({
        id: '',
        name: '',
        ext: 'pdf',
        size: 0,
        uploader: currentUser?.name ?? '管理员',
        dept: currentUser?.org ?? '集团质量管理部',
        time: new Date().toISOString().slice(0, 16).replace('T', ' '),
      })}
    />
  );
}
