import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  FileCode2,
  KeyRound,
  Layers3,
  Server,
  ShieldCheck,
  UploadCloud,
  X,
} from 'lucide-react';
import type { AppRecord } from '../types';
import { ORG_OPTIONS, STAFF_SEED } from '../data';
import { useApp } from '../context/AppContext';
import { Modal, Badge } from './ui';
import { cx } from '../lib/utils';

const STEPS = ['基础信息', '上传应用包', '确认登记'];

function StepIndicator({ current }: { current: number }) {
  return (
    <div className="wizard-steps" aria-label={`步骤 ${current + 1} / 3`}>
      {STEPS.map((label, index) => (
        <div className={cx('wizard-step', index === current && 'is-current', index < current && 'is-done')} key={label}>
          <span>{index < current ? <Check size={13} /> : String(index + 1).padStart(2, '0')}</span>
          <strong>{label}</strong>
          {index < STEPS.length - 1 && <i aria-hidden="true" />}
        </div>
      ))}
    </div>
  );
}

export function CreateAppModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const { currentUser, addApp, toast } = useApp();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [org, setOrg] = useState('广州金域');
  const [owner, setOwner] = useState('江岚');
  const [ownerTitle, setOwnerTitle] = useState('质控主管');
  const [description, setDescription] = useState('');
  const [fileName, setFileName] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState<AppRecord | null>(null);

  const ownerOptions = useMemo(
    () => STAFF_SEED.filter((person) => person.status !== '已离职'),
    [],
  );
  const orgOptions = ORG_OPTIONS;

  useEffect(() => {
    if (!open) return;
    setStep(0);
    setName('');
    setOrg(currentUser?.org ?? '广州金域');
    setOwner(currentUser?.name ?? '江岚');
    setOwnerTitle(currentUser?.title ?? '质控主管');
    setDescription('');
    setFileName('');
    setAgreed(false);
    setError('');
    setCreated(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, [open, currentUser]);

  const changeOrg = (nextOrg: string) => {
    setOrg(nextOrg);
    const first = ownerOptions.find((person) => person.org === nextOrg);
    if (first) {
      setOwner(first.name);
      setOwnerTitle(first.title);
    }
  };

  const changeOwner = (ownerName: string) => {
    setOwner(ownerName);
    const person = ownerOptions.find((item) => item.name === ownerName);
    if (person) {
      setOwnerTitle(person.title);
      setOrg(person.org);
    }
  };

  const selectPackage = (file?: File) => {
    if (!file) return;
    setFileName(file.name);
    setError('');
  };

  const validateFirst = () => {
    if (name.trim().length < 2) return '请为质控应用填写清晰的名称（至少 2 个字）。';
    if (name.trim().length > 30) return '名称请控制在 30 个字以内，便于在统一门户中展示。';
    if (description.trim().length < 8) return '请用一句话说明业务用途（至少 8 个字），方便审核与共享。';
    return '';
  };

  const next = () => {
    if (step === 0) {
      const message = validateFirst();
      if (message) {
        setError(message);
        return;
      }
    }
    if (step === 1 && !fileName) {
      setError('请先选择要上传的质控应用包，或载入示例应用包。');
      return;
    }
    setError('');
    setStep((value) => Math.min(value + 1, 2));
  };

  const submit = () => {
    if (!agreed) {
      setError('请先确认已阅读并同意应用上传与接入规范。');
      return;
    }
    const record = addApp({
      name,
      mode: 'standalone',
      org,
      owner,
      ownerTitle,
      description,
      artifactName: fileName,
    });
    setCreated(record);
    setStep(3);
    setError('');
    toast('质控应用已登记，接入凭据已生成');
  };

  const copyClientId = async () => {
    if (!created) return;
    try {
      await navigator.clipboard.writeText(created.clientId);
      toast('Client ID 已复制');
    } catch {
      toast('复制失败，请手动选择文本', 'warning');
    }
  };

  const canContinue = step === 0
    ? name.trim().length >= 2 && description.trim().length >= 8
    : step === 1
      ? Boolean(fileName)
      : agreed;

  const footer = step === 3 ? (
    <div className="wizard-footer-split">
      <button className="btn btn-ghost" type="button" onClick={onClose}>完成</button>
      <div className="wizard-footer-right">
        <button
          className="btn btn-ghost"
          type="button"
          onClick={() => { onClose(); navigate(`/apps?app=${created?.id}`); }}
        >
          查看应用详情
        </button>
        <button
          className="btn btn-primary"
          type="button"
          onClick={() => { onClose(); navigate(`/apis?app=${created?.id}`); }}
        >
          去数据接口中心 <ArrowRight size={16} />
        </button>
      </div>
    </div>
  ) : (
    <div className="wizard-footer-split">
      {step > 0 ? (
        <button className="btn btn-quiet" type="button" onClick={() => { setError(''); setStep((value) => value - 1); }}>
          <ArrowLeft size={16} /> 上一步
        </button>
      ) : <span />}
      <div className="wizard-footer-right">
        {step < 2 ? (
          <button className="btn btn-primary" type="button" onClick={next} disabled={!canContinue}>
            下一步 <ArrowRight size={16} />
          </button>
        ) : (
          <button className="btn btn-primary" type="button" onClick={submit} disabled={!agreed}>
            提交登记 <Check size={16} />
          </button>
        )}
      </div>
    </div>
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={step === 3 ? '登记完成' : '上传质控应用'}
      subtitle={step === 3 ? '应用已登记，下一步可以申请所需的数据权限。' : '由业务人员自主开发，统一登记、统一授权、安全共享。'}
      size="lg"
      footer={footer}
    >
      {step < 3 && <StepIndicator current={step} />}

      {step === 0 && (
        <div className="wizard-body">
          <div className="wizard-section-heading">
            <h3>登记应用的基本信息</h3>
            <p>KMQCMP 仅接收由业务人员通过 质控 自主开发的应用程序。</p>
          </div>
          <div className="form-grid two">
            <div className="field-group span-two">
              <label className="field-label" htmlFor="app-name">应用名称 <span>*</span></label>
              <input
                id="app-name"
                className="input"
                value={name}
                maxLength={30}
                onChange={(event) => { setName(event.target.value); setError(''); }}
                placeholder="例如：质控月报自动生成"
                autoFocus
              />
              <span className="field-hint">将展示在集团统一门户，建议使用业务人员容易理解的名字。</span>
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="app-org">所属公司 <span>*</span></label>
              <select id="app-org" className="select" value={org} onChange={(event) => changeOrg(event.target.value)}>
                {orgOptions.map((option) => <option key={option} value={option}>{option}</option>)}
              </select>
              <span className="field-hint">归属关系将用于数据授权范围与使用统计。</span>
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="app-owner">负责人 <span>*</span></label>
              <select id="app-owner" className="select" value={owner} onChange={(event) => changeOwner(event.target.value)}>
                {ownerOptions.map((person) => (
                  <option key={person.id} value={person.name}>{person.name} · {person.title}</option>
                ))}
              </select>
            </div>
            <div className="field-group span-two">
              <label className="field-label" htmlFor="app-desc">业务用途 <span>*</span></label>
              <textarea
                id="app-desc"
                className="textarea"
                value={description}
                maxLength={120}
                rows={3}
                onChange={(event) => { setDescription(event.target.value); setError(''); }}
                placeholder="例如：帮助一线质控人员分析室内质控异常，给出排查建议。"
              />
              <span className="field-hint">{description.trim().length} / 120 · 清晰的用途说明有助于后续授权审批与集团内共享。</span>
            </div>
          </div>
          {error && <div className="form-error"><span>!</span>{error}</div>}
        </div>
      )}

      {step === 1 && (
        <div className="wizard-body">
          <div className="wizard-section-heading">
            <h3>上传质控应用包</h3>
            <p>选择由您自主开发的应用包。平台将记录应用信息并生成标准接入凭据，上传内容仅用于本地原型演示。</p>
          </div>
          <div className={cx('upload-zone', fileName && 'has-file')}>
            <input
              ref={fileInputRef}
              id="app-package"
              type="file"
              className="sr-only"
              accept=".zip,.html,.htm,.js,.ts,.tsx,.json,.md"
              onChange={(event) => { selectPackage(event.target.files?.[0]); event.target.value = ''; }}
            />
            {fileName ? (
              <div className="upload-file">
                <span className="upload-icon"><FileCode2 size={25} /></span>
                <span className="upload-file-copy">
                  <strong>{fileName}</strong>
                  <small>已选择 · 平台将以此应用包发起登记</small>
                </span>
                <button
                  className="icon-btn upload-remove"
                  type="button"
                  onClick={() => { setFileName(''); if (fileInputRef.current) fileInputRef.current.value = ''; }}
                  aria-label="移除已选应用包"
                >
                  <X size={17} />
                </button>
              </div>
            ) : (
              <label htmlFor="app-package" className="upload-zone-main">
                <span className="upload-icon"><UploadCloud size={26} /></span>
                <strong>点击选择本地应用包</strong>
                <small>支持 .zip、.html、.json 等常见格式（演示环境仅记录文件名）</small>
              </label>
            )}
          </div>
          <div className="upload-actions">
            <button
              className="btn btn-soft btn-sm"
              type="button"
              onClick={() => { setFileName('ai-qc-assistant-demo.zip'); setError(''); }}
            >
              <FileCode2 size={15} /> 使用示例应用包
            </button>
            {!fileName && <span className="upload-actions-hint">没有现成文件？可以直接载入示例包体验完整流程。</span>}
          </div>

          <div className="mode-options upload-mode-summary">
            <div className="mode-option is-selected">
              <span className="mode-option-icon"><Server size={22} /></span>
              <span className="mode-option-copy">
                <span className="mode-option-title"><strong>独立部署 · 标准接入</strong><Badge tone="success">质控应用</Badge></span>
                <small>保留原有的部署方式与业务功能，通过统一单点登录、标准接入凭据和 API 网关接入 KMQCMP。</small>
                <span className="mode-points"><span><Check size={13} /> 统一门户入口</span><span><Check size={13} /> 网关鉴权与审计</span></span>
              </span>
              <span className="kind-radio is-checked"><Check size={13} /></span>
            </div>
          </div>
          <div className="info-callout teal">
            <KeyRound size={17} />
            <div>
              <strong>登记完成后，将自动生成 Client ID 与 Client Secret</strong>
              <p>凭据用于换取用户身份与调用授权 API。Secret 只在生成时展示一次，请由负责人妥善保管。</p>
            </div>
          </div>
          {error && <div className="form-error"><span>!</span>{error}</div>}
        </div>
      )}

      {step === 2 && (
        <div className="wizard-body">
          <div className="review-card">
            <div className="review-card-head">
              <div>
                <span className="review-tag">质控应用· 独立部署接入</span>
                <h3>{name}</h3>
                <p>{description}</p>
              </div>
              <span className="review-icon"><Layers3 size={24} /></span>
            </div>
            <div className="review-grid">
              <div><span>所属公司</span><strong>{org}</strong></div>
              <div><span>负责人</span><strong>{owner} · {ownerTitle}</strong></div>
              <div><span>接入方式</span><strong>独立部署 · 标准接入</strong></div>
              <div><span>应用包</span><strong>{fileName}</strong></div>
            </div>
          </div>
          <div className="review-steps">
            <div className="review-step">
              <span><CheckCircle2 size={18} /></span>
              <div><strong>登记后即获得平台身份</strong><p>自动生成应用 ID、Client ID 与 Client Secret，可在应用中心查看接入信息。</p></div>
            </div>
            <div className="review-step">
              <span><KeyRound size={18} /></span>
              <div><strong>数据权限单独申请、单独审批</strong><p>应用登记不等于获得数据。您需要在数据接口中心选择接口与数据范围，提交授权申请。</p></div>
            </div>
            <div className="review-step">
              <span><ShieldCheck size={18} /></span>
              <div><strong>每一次调用均可追溯</strong><p>身份、应用、接口、数据范围与授权来源会在网关和审计中完整留痕。</p></div>
            </div>
          </div>
          <label className="check-line">
            <input type="checkbox" checked={agreed} onChange={(event) => { setAgreed(event.target.checked); setError(''); }} />
            <span>我确认登记信息真实有效，并已阅读同意 <strong>《KMQCMP 应用上传与接入规范》</strong>。发布前将完成必要的数据安全与业务审核。</span>
          </label>
          {error && <div className="form-error"><span>!</span>{error}</div>}
        </div>
      )}

      {step === 3 && created && (
        <div className="created-state">
          <div className="created-badge"><CheckCircle2 size={32} /></div>
          <h3>{created.name} 已成功登记</h3>
          <p>应用当前处于“配置中”。接下来申请数据权限并完成接入配置，即可发布到统一门户。</p>
          <div className="credential-card">
            <div>
              <span>APP ID</span>
              <strong>{created.id}</strong>
            </div>
            <div>
              <span>Client ID</span>
              <div className="copy-line">
                <code>{created.clientId}</code>
                <button type="button" className="copy-btn" onClick={copyClientId} aria-label="复制 Client ID"><Copy size={14} /> 复制</button>
              </div>
            </div>
            {created.artifactName && (
              <div>
                <span>应用包</span>
                <strong>{created.artifactName}</strong>
              </div>
            )}
            <div>
              <span>Client Secret</span>
              <code className="secret-mask">kmqcmp_sec_••••••••••••••••</code>
            </div>
          </div>
          <div className="created-note">
            <ShieldCheck size={16} />
            <span>Client Secret 仅展示一次。正式环境中请在安全位置保存，切勿写入前端代码或代码仓库。</span>
          </div>
          <div className="created-next">
            <span className="created-next-label">建议下一步</span>
            <span>① 申请数据权限</span>
            <span>② 配置单点登录回调</span>
            <span>③ 提交发布审核</span>
          </div>
        </div>
      )}
    </Modal>
  );
}
