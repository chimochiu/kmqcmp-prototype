import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Clock3,
  Code2,
  Copy,
  Database,
  FileJson2,
  KeyRound,
  Layers3,
  LockKeyhole,
  ShieldCheck,
  SlidersHorizontal,
  TerminalSquare,
} from 'lucide-react';
import type { ApiDef } from '../types';
import { useApp, maskSample } from '../context/AppContext';
import { maskSample as _maskSample } from '../context/AppContext';
import { formatCompact, formatPercent } from '../lib/utils';
import { Badge, Drawer } from './ui';
import { JsonView, SCOPE_META } from './JsonView';

type TabKey = 'docs' | 'response' | 'scope';

const TABS: Array<{ key: TabKey; label: string }> = [
  { key: 'docs', label: '接口说明' },
  { key: 'response', label: '响应示例' },
  { key: 'scope', label: '数据范围' },
];

export function ApiDrawer({
  api,
  onClose,
  onRequest,
  onDebug,
}: {
  api: ApiDef | null;
  onClose: () => void;
  onRequest: (api: ApiDef) => void;
  onDebug: (api: ApiDef) => void;
}) {
  const { toast } = useApp();
  const [tab, setTab] = useState<TabKey>('docs');
  useEffect(() => setTab('docs'), [api?.id]);
  const masked = useMemo(() => (api ? maskSample(api, api.sample) : null), [api]);

  if (!api || !masked) return null;

  const copyText = async (text: string, message: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast(message);
    } catch {
      toast('复制失败，请手动选择文本', 'warning');
    }
  };

  const copyExample = () => {
    void copyText(JSON.stringify(masked.sample, null, 2), '脱敏响应示例已复制');
  };

  return (
    <Drawer
      open={Boolean(api)}
      onClose={onClose}
      width={690}
      title={(
        <div className="api-drawer-title">
          <span className={`method-pill method-${api.method.toLowerCase()}`}>{api.method}</span>
          <div>
            <h2>{api.name}</h2>
            <p><code>{api.id}</code> · {api.version} · {api.provider}</p>
          </div>
        </div>
      )}
      footer={(
        <div className="drawer-footer-split">
          <button className="btn btn-ghost" type="button" onClick={() => onDebug(api)}>
            <TerminalSquare size={16} /> 在线调试
          </button>
          <button className="btn btn-primary" type="button" onClick={() => onRequest(api)}>
            申请数据权限 <ArrowRight size={16} />
          </button>
        </div>
      )}
    >
      <div className="api-drawer-summary">
        <p>{api.description}</p>
        <div className="tag-line">
          <Badge tone="info">{api.category}</Badge>
          <Badge tone={api.sensitivity === '高' ? 'danger' : api.sensitivity === '中' ? 'warning' : 'success'}>
            {api.sensitivity}敏数据
          </Badge>
          <Badge tone={api.status === 'published' ? 'success' : 'warning'} dot>
            {api.status === 'published' ? '已发布' : '灰度中'}
          </Badge>
          <span className="tag">{api.tag}</span>
        </div>
      </div>

      <div className="api-stat-strip">
        <div><span>本月调用</span><strong>{formatCompact(api.monthlyCalls)}</strong></div>
        <div><span>成功率</span><strong>{formatPercent(api.successRate, 2)}</strong></div>
        <div><span>P95 响应</span><strong>{api.latency} <small>ms</small></strong></div>
        <div><span>最近更新</span><strong>{api.updatedAt}</strong></div>
      </div>

      <div className="drawer-tabs" role="tablist" aria-label="接口详情">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            className={tab === item.key ? 'is-active' : ''}
            onClick={() => setTab(item.key)}
          >
            {item.label}
            {item.key === 'response' && <span className="tab-count">{api.fields.length}</span>}
          </button>
        ))}
      </div>

      {tab === 'docs' && (
        <div className="api-tab-body">
          <section className="api-doc-block">
            <h3><SlidersHorizontal size={17} /> 请求地址</h3>
            <div className="endpoint-box">
              <span className={`method-pill method-${api.method.toLowerCase()}`}>{api.method}</span>
              <code>{api.path}</code>
              <button type="button" className="copy-btn" onClick={() => copyText(`${api.method} ${api.path}`, '接口地址已复制')}>
                <Copy size={14} /> 复制
              </button>
            </div>
            <div className="endpoint-meta">
              <span><Database size={14} /> {api.provider}</span>
              <span><Clock3 size={14} /> 更新于 {api.updatedAt}</span>
              <span><LockKeyhole size={14} /> 需要应用身份 + 数据授权</span>
            </div>
          </section>

          <section className="api-doc-block">
            <div className="doc-block-title">
              <h3><Code2 size={17} /> 请求参数</h3>
              <span>{api.params.length} 个参数</span>
            </div>
            <div className="param-table-wrap">
              <table className="param-table">
                <thead>
                  <tr><th>参数名</th><th>位置</th><th>类型</th><th>必填</th><th>说明</th></tr>
                </thead>
                <tbody>
                  {api.params.map((param) => (
                    <tr key={param.name}>
                      <td><code>{param.name}</code></td>
                      <td><span className="param-location">{param.in === 'query' ? 'Query' : 'Path'}</span></td>
                      <td>{param.type}</td>
                      <td>{param.required ? <span className="required-mark">是</span> : <span className="optional-mark">否</span>}</td>
                      <td>{param.description}<small>示例：{param.example}</small></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="api-doc-block">
            <div className="doc-block-title">
              <h3><Layers3 size={17} /> 返回字段</h3>
              <span>{api.fields.length} 个字段</span>
            </div>
            <div className="field-list">
              {api.fields.map((field) => (
                <div className="field-row" key={field.name}>
                  <div className="field-name">
                    <code>{field.name}</code>
                    <span>{field.type}</span>
                  </div>
                  <div className="field-desc">
                    <strong>{field.label}</strong>
                    <small>{field.description}</small>
                  </div>
                  {field.sensitive && <Badge tone="danger">高敏 · 脱敏</Badge>}
                </div>
              ))}
            </div>
            <div className="field-legend">
              <ShieldCheck size={15} />
              <span>敏感字段仅可在审批通过后返回脱敏值；原始值不落开发环境，也默认不进入大模型上下文。</span>
            </div>
          </section>
        </div>
      )}

      {tab === 'response' && (
        <div className="api-tab-body">
          <div className="response-head">
            <div>
              <h3><FileJson2 size={17} /> 模拟响应示例</h3>
              <p>示例为模拟数据。平台会在网关出站前自动对标注的敏感字段进行脱敏。</p>
            </div>
            <button type="button" className="copy-btn" onClick={copyExample}>
              <Copy size={14} /> 复制 JSON
            </button>
          </div>
          <div className="json-panel">
            <div className="json-panel-bar">
              <span className="json-status"><i /> 200 OK</span>
              <span>application/json</span>
            </div>
            <JsonView value={masked.sample} />
          </div>
          <div className="masked-note">
            <ShieldCheck size={16} />
            <div>
              <strong>已应用字段脱敏（{masked.maskedFields.length}）</strong>
              <p>示例中 {masked.maskedFields.length ? masked.maskedFields.map((field) => <code key={field}>{field}</code>) : '无高敏字段'} 已按规则掩码，避免敏感信息直接暴露。</p>
            </div>
          </div>
          <div className="doc-tip">
            <BookOpen size={16} />
            <span>需要验证实际参数与响应？前往“在线调试”，系统会模拟网关校验、数据范围与脱敏结果。</span>
          </div>
        </div>
      )}

      {tab === 'scope' && (
        <div className="api-tab-body">
          <div className="scope-intro">
            <h3><Layers3 size={17} /> 数据范围控制</h3>
            <p>调用该接口时，网关会按“子公司 → 实验室 → 专业组 → 项目”逐级取交集，仅返回授权范围内的数据。</p>
          </div>
          <div className="scope-cards">
            {(['company', 'lab', 'specialty', 'project'] as const).map((key) => {
              const enabled = api.scopes.includes(key);
              return (
                <div className={enabled ? 'scope-card' : 'scope-card is-disabled'} key={key}>
                  <span className="scope-card-icon">{enabled ? <Check size={15} /> : <LockKeyhole size={15} />}</span>
                  <div>
                    <strong>{SCOPE_META[key].label}</strong>
                    <p>{enabled ? SCOPE_META[key].description : '本接口不支持该维度，只可按更粗粒度授权。'}</p>
                  </div>
                  <Badge tone={enabled ? 'success' : 'neutral'}>{enabled ? '支持' : '不支持'}</Badge>
                </div>
              );
            })}
          </div>
          <div className="scope-rules">
            <div><ShieldCheck size={17} /><span><strong>默认最小范围</strong> 未在审批单中明确的范围不会生效。</span></div>
            <div><KeyRound size={17} /><span><strong>字段也需授权</strong> 选择敏感字段时，审批风险等级会自动提升。</span></div>
            <div><Clock3 size={17} /><span><strong>到期自动回收</strong> 授权到期后，网关策略自动失效，无需人工提醒。</span></div>
          </div>
        </div>
      )}
    </Drawer>
  );
}
