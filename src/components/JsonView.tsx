import type { ReactNode } from 'react';

const TOKEN_RE = /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g;

export function JsonView({ value }: { value: unknown }) {
  const text = JSON.stringify(value, null, 2) ?? '';
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIndex = 0;
  TOKEN_RE.lastIndex = 0;
  while ((match = TOKEN_RE.exec(text))) {
    if (match.index > lastIndex) nodes.push(text.slice(lastIndex, match.index));
    const tokenKey = `json-${keyIndex++}`;
    if (match[1]) {
      if (match[2]) {
        nodes.push(<span className="json-key" key={tokenKey}>{match[1]}</span>);
        nodes.push(match[2]);
      } else {
        nodes.push(<span className="json-string" key={tokenKey}>{match[1]}</span>);
      }
    } else if (match[3]) {
      nodes.push(<span className="json-bool" key={tokenKey}>{match[3]}</span>);
    } else if (match[4]) {
      nodes.push(<span className="json-number" key={tokenKey}>{match[4]}</span>);
    }
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) nodes.push(text.slice(lastIndex));
  return <pre className="json-view"><code>{nodes}</code></pre>;
}

export const SCOPE_META: Record<'company' | 'lab' | 'specialty' | 'project', { label: string; description: string }> = {
  company: { label: '子公司', description: '限定可访问的子公司范围' },
  lab: { label: '实验室', description: '在子公司内进一步限定实验室' },
  specialty: { label: '专业组', description: '按临床生化、免疫等专业组限定' },
  project: { label: '检验项目', description: '精确到具体检验项目或全部项目' },
};
