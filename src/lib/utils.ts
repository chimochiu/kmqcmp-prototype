import type { AppRecord, AppStatus, Approval } from '../types';

export const cx = (...parts: Array<string | false | null | undefined>) =>
  parts.filter(Boolean).join(' ');

export const formatNumber = (value: number) => new Intl.NumberFormat('zh-CN').format(value);

export const formatCompact = (value: number) => {
  if (value >= 10000) {
    const digits = value >= 100000 ? 1 : 2;
    return `${(value / 10000).toFixed(digits).replace(/\.0+$/, '')} 万`;
  }
  return formatNumber(value);
};

export const formatPercent = (value: number, digits = 1) => `${value.toFixed(digits)}%`;

export const statusInfo: Record<AppStatus, { label: string; tone: string }> = {
  running: { label: '运行中', tone: 'success' },
  reviewing: { label: '审核中', tone: 'warning' },
  configuring: { label: '配置中', tone: 'neutral' },
  offline: { label: '已停用', tone: 'muted' },
};

export const appModeLabel: Record<AppRecord['mode'], string> = {
  hosted: '平台托管',
  standalone: '独立部署',
};

export const approvalStatusInfo: Record<Approval['status'], { label: string; tone: string }> = {
  pending: { label: '待审批', tone: 'warning' },
  approved: { label: '已通过', tone: 'success' },
  rejected: { label: '已驳回', tone: 'danger' },
};

export const initials = (name: string) => name.trim().slice(0, 1) || '?';

export const pluralApis = (count: number) => `${count} 个接口`;

export function classForRisk(risk: '低' | '中' | '高') {
  if (risk === '高') return 'danger';
  if (risk === '中') return 'warning';
  return 'success';
}

export function riskForAi(risk: 'normal' | 'warning' | 'critical') {
  if (risk === 'critical') return '高危';
  if (risk === 'warning') return '关注';
  return '正常';
}

export function nowLabel() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function downloadCsv(filename: string, rows: string[][]) {
  const escape = (cell: string) => `"${cell.replaceAll('"', '""')}"`;
  const csv = '\uFEFF' + rows.map((row) => row.map(escape).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
