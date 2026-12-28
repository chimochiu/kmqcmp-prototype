import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  Check,
  Clock3,
  Code2,
  Copy,
  ExternalLink,
  FileCode2,
  Fingerprint,
  KeyRound,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { API_MAP } from '../data';
import { appModeLabel, statusInfo } from '../lib/utils';
import { AppGlyph } from './AppGlyph';
import { Badge, Drawer } from './ui';

export function AppDrawer({
  appId,
  onClose,
}: {
  appId: string | null;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const { state, currentUser, launchApp, publishApp, toast } = useApp();
  const [copied, setCopied] = useState(false);
  const app = state.apps.find((item) => item.id === appId);
  if (!app) return null;

  const pending = state.approvals.filter(
    (approval) => approval.appId === app.id && approval.status === 'pending',
  );
  const info = statusInfo[app.status];
  const apiCount = app.apis.length;

  const copyClientId = async () => {
    try {
      await navigator.clipboard.writeText(app.clientId);
      setCopied(true);
      toast('Client ID 已复制');
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      toast('复制失败，请手动选择文本', 'warning');
    }
  };

  const go = (path: string) => {
    onClose();
    navigate(path);
  };

  return (
    <Drawer
      open={Boolean(appId)}
      onClose={onClose}
      width={660}
      title={(
        <div className="drawer-app-title">
          <AppGlyph app={app} size={48} muted={app.status === 'offline'} />
          <div>
            <div className="drawer-title-line">
              <h2>{app.name}</h2>
              <Badge tone={info.tone as 'success' | 'warning' | 'neutral' | 'muted'} dot>{info.label}</Badge>
            </div>
            <p>{app.org} ·质控应用· {app.version}</p>
          </div>
        </div>
      )}
      subtitle={undefined}
      footer={app.status === 'offline' ? (
        <div className="drawer-foot-note"><ShieldCheck size={15} /> 应用已停用，关联授权已回收，历史记录仍可在安全审计中查看。</div>
      ) : (
        <div className="drawer-footer-split">
          <button className="btn btn-ghost" type="button" onClick={() => go(`/apis?app=${app.id}`)}>
            {apiCount === 0 ? '申请数据权限' : '申请更多接口'} <ArrowRight size={15} />
          </button>
          {currentUser?.role === 'admin' ? (
            <button
              className="btn btn-primary"
              type="button"
              disabled={apiCount === 0}
              onClick={() => go(`/gateway?app=${app.id}`)}
            >
              <Code2 size={16} /> 在线调试
            </button>
          ) : (
            <button
              className="btn btn-primary"
              type="button"
              disabled={app.status !== 'running'}
              onClick={() => launchApp(app.id)}
            >
              <ExternalLink size={16} /> {app.status === 'running' ? '启动应用' : '审核通过后可启动'}
            </button>
          )}
        </div>
      )}
    >
      <div className="drawer-summary">
        <p>{app.description}</p>
        <div className="tag-line">
          {app.tags.map((tag) => <span key={tag} className="tag">{tag}</span>)}
        </div>
        <div className="drawer-share-line">
          <Badge tone={app.shared ? 'success' : 'neutral'} dot>{app.shared ? '已共享至应用广场' : '尚未共享'}</Badge>
          <span>{app.shared ? `累计启动 ${app.launches} 次，所有登录用户均可使用` : '通过发布审批后才会在集团应用广场展示'}</span>
          {currentUser?.role === 'admin' && !app.shared && app.status !== 'offline' && (
            <button className="btn btn-lime btn-sm review-share-btn" type="button" onClick={() => publishApp(app.id)}>
              审核通过并共享
            </button>
          )}
        </div>
      </div>

      {pending.length > 0 && (
        <button className="inline-notice amber" type="button" onClick={() => go(`/approvals?id=${pending[0].id}`)}>
          <span className="notice-icon"><Clock3 size={17} /></span>
          <span>
            <strong>{pending.length} 项数据权限申请待审批</strong>
            <small>通过后将自动同步至网关；点击查看申请详情。</small>
          </span>
          <ArrowRight size={16} />
        </button>
      )}

      {app.status === 'offline' && (
        <div className="inline-notice muted-box">
          <span className="notice-icon"><ShieldCheck size={17} /></span>
          <span>
            <strong>应用已停用</strong>
            <small>应用入口已下架，历史授权与访问记录按要求保留。</small>
          </span>
        </div>
      )}

      <section className="drawer-section">
        <div className="drawer-section-head">
          <h3>应用概览</h3>
          <Badge tone="outline">{app.id}</Badge>
        </div>
        <div className="detail-grid">
          <div>
            <span>负责人</span>
            <strong className="with-icon"><UserRound size={15} /> {app.owner} <small>{app.ownerTitle}</small></strong>
          </div>
          <div>
            <span>所属公司</span>
            <strong>{app.org}</strong>
          </div>
          <div>
            <span>接入方式</span>
            <strong>{appModeLabel[app.mode]}</strong>
          </div>
          <div>
            <span>当前版本</span>
            <strong>{app.version}</strong>
          </div>
          <div>
            <span>登记时间</span>
            <strong>{app.createdAt}</strong>
          </div>
          <div>
            <span>最近更新</span>
            <strong>{app.updatedAt}</strong>
          </div>
          <div>
            <span>共享范围</span>
            <strong>{app.shared ? '全集团已登录用户' : '仅本单位可见'}</strong>
          </div>
          <div>
            <span>累计启动</span>
            <strong>{app.launches} 次</strong>
          </div>
          {app.artifactName && (
            <div>
              <span>应用包</span>
              <strong className="with-icon"><FileCode2 size={15} /> {app.artifactName}</strong>
            </div>
          )}
        </div>
      </section>

      <section className="drawer-section">
        <div className="drawer-section-head">
          <h3>接入配置</h3>
          <span className="section-note"><Fingerprint size={14} /> 身份由平台统一发放</span>
        </div>
        <div className="credential-panel">
          <div className="credential-row">
            <span className="credential-icon"><KeyRound size={16} /></span>
            <div>
              <small>Client ID</small>
              <code>{app.clientId}</code>
            </div>
            <button className="copy-btn" type="button" onClick={copyClientId}>
              {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? '已复制' : '复制'}
            </button>
          </div>
          <div className="credential-row">
            <span className="credential-icon"><Fingerprint size={16} /></span>
            <div>
              <small>身份认证</small>
              <code>集团统一单点登录 (SSO)</code>
            </div>
            <Badge tone="success" dot>已启用</Badge>
          </div>
          <div className="credential-row">
            <span className="credential-icon"><ExternalLink size={16} /></span>
            <div>
              <small>接入入口</small>
              <code>portal.kmqcmp.group/apps/{app.id.toLowerCase()}</code>
            </div>
            <Badge tone="outline">统一门户</Badge>
          </div>
        </div>
      </section>

      <section className="drawer-section">
        <div className="drawer-section-head">
          <h3>已授权数据接口</h3>
          <span className="section-count">{apiCount} 个</span>
        </div>
        {apiCount === 0 ? (
          <div className="mini-empty">
            <span><KeyRound size={20} /></span>
            <div>
              <strong>尚未获得接口授权</strong>
              <p>应用登记不会自动获得任何生产数据。请选择需要的接口并提交数据权限申请。</p>
            </div>
            <button className="btn btn-ghost btn-sm" type="button" onClick={() => go(`/apis?app=${app.id}`)}>
              浏览接口
            </button>
          </div>
        ) : (
          <div className="granted-list">
            {app.apis.map((apiId) => {
              const api = API_MAP[apiId];
              if (!api) return null;
              return (
                <button className="granted-item" type="button" key={apiId} onClick={() => go(`/apis?api=${api.id}`)}>
                  <span className={`method-pill method-${api.method.toLowerCase()}`}>{api.method}</span>
                  <span className="granted-copy">
                    <strong>{api.name}</strong>
                    <small>{api.id} · {api.category} · {api.version}</small>
                  </span>
                  <Badge tone={api.sensitivity === '高' ? 'danger' : api.sensitivity === '中' ? 'warning' : 'success'}>
                    {api.sensitivity}敏
                  </Badge>
                  <ArrowRight size={15} />
                </button>
              );
            })}
          </div>
        )}
      </section>

      <section className="drawer-section">
        <div className="drawer-section-head">
          <h3>最近版本</h3>
        </div>
        <div className="version-timeline">
          <div className="version-item is-current">
            <span className="version-dot" />
            <div>
              <strong>{app.version} <Badge tone="success">当前版本</Badge></strong>
              <p>{app.status === 'configuring' ? '已登记，等待接入配置与接口授权。' : '最近一次发布，运行状态与授权策略均已生效。'}</p>
              <small>{app.updatedAt} · {app.owner}</small>
            </div>
          </div>
          {app.version !== 'v0.1.0' && app.version !== 'v0.4.1' && app.version !== 'v0.9.0' && (
            <div className="version-item">
              <span className="version-dot" />
              <div>
                <strong>{app.version.replace(/^v(\d+)\.\d+\.\d+$/, 'v$1.0.0')}</strong>
                <p>完成一次常规迭代，优化接口响应展示与错误提示。</p>
                <small>12-02 · {app.owner}</small>
              </div>
            </div>
          )}
        </div>
      </section>

      <div className="drawer-end-note">
        <BadgeCheck size={15} />
        应用接入、版本变更与访问行为均已纳入安全治理范围。
      </div>
    </Drawer>
  );
}
