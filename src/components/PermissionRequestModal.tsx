import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CalendarClock,
  Check,
  FlaskConical,
  Layers3,
  LockKeyhole,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { ApiDef, AppRecord, Approval, DataScope } from '../types';
import {
  LAB_OPTIONS,
  PROJECT_OPTIONS,
  SPECIALTY_OPTIONS,
  SUBSIDIARY_OPTIONS,
} from '../data';
import { useApp } from '../context/AppContext';
import { classForRisk, cx } from '../lib/utils';
import { Badge, Modal } from './ui';

const STEPS = ['使用主体与数据范围', '申请字段', '用途与期限'];
const ALL_PROJECTS = '全部项目';
type Duration = 3 | 6 | 12;

function defaultScope(app: AppRecord | undefined, api: ApiDef): DataScope {
  const company = app && SUBSIDIARY_OPTIONS.includes(app.org) ? app.org : SUBSIDIARY_OPTIONS[0];
  const firstLab = LAB_OPTIONS.find((lab) => lab.company === company)?.name ?? '';
  return {
    companies: [company],
    labs: firstLab ? [firstLab] : [],
    specialties: api.scopes.includes('specialty') ? ['临床生化'] : [],
    projects: api.scopes.includes('project') ? [ALL_PROJECTS] : [],
  };
}

export function PermissionRequestModal({
  api,
  initialAppId,
  onClose,
  onSubmitted,
}: {
  api: ApiDef;
  initialAppId?: string | null;
  onClose: () => void;
  onSubmitted: (approval: Approval) => void;
}) {
  const { state, currentUser, submitApproval, toast } = useApp();
  const availableApps = useMemo(
    () => state.apps.filter(
      (app) => app.status !== 'offline' && (currentUser?.role === 'admin' || app.owner === currentUser?.name),
    ),
    [state.apps, currentUser],
  );
  const initialApp = useMemo(
    () => availableApps.find((app) => app.id === initialAppId)
      ?? availableApps.find((app) => app.status === 'running')
      ?? availableApps[0],
    [availableApps, initialAppId],
  );
  const [step, setStep] = useState(0);
  const [selectedAppId, setSelectedAppId] = useState(initialApp?.id ?? '');
  const [scope, setScope] = useState<DataScope>(() => defaultScope(initialApp, api));
  const [fields, setFields] = useState<string[]>(() => api.fields.filter((field) => !field.sensitive).map((field) => field.name));
  const [durationMonths, setDurationMonths] = useState<Duration>(6);
  const [purpose, setPurpose] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState('');

  const selectedApp = availableApps.find((app) => app.id === selectedAppId);
  const baseFields = api.fields.filter((field) => !field.sensitive);
  const sensitiveFields = api.fields.filter((field) => field.sensitive);
  const availableLabs = LAB_OPTIONS.filter((lab) => scope.companies.includes(lab.company));
  const allBaseSelected = baseFields.length > 0 && baseFields.every((field) => fields.includes(field.name));
  const selectedSensitive = sensitiveFields.filter((field) => fields.includes(field.name));
  const risk: Approval['risk'] = selectedSensitive.length > 0
    ? '高'
    : (api.sensitivity === '中' || api.sensitivity === '高' || durationMonths === 12 ? '中' : '低');

  const setScopePart = <K extends keyof DataScope>(key: K, value: DataScope[K]) => {
    setError('');
    setScope((current) => ({ ...current, [key]: value }));
  };

  const changeApp = (nextId: string) => {
    setSelectedAppId(nextId);
    const nextApp = availableApps.find((app) => app.id === nextId);
    setScope(defaultScope(nextApp, api));
    setError('');
  };

  const toggleCompany = (company: string) => {
    const companies = scope.companies.includes(company)
      ? scope.companies.filter((item) => item !== company)
      : [...scope.companies, company];
    const allowedLabs = LAB_OPTIONS.filter((lab) => companies.includes(lab.company)).map((lab) => lab.name);
    const labs = scope.labs.filter((lab) => allowedLabs.includes(lab));
    setScope((current) => ({ ...current, companies, labs }));
    setError('');
  };

  const toggleLab = (lab: string) => {
    setScopePart('labs', scope.labs.includes(lab) ? scope.labs.filter((item) => item !== lab) : [...scope.labs, lab]);
  };

  const toggleSpecialty = (specialty: string) => {
    setScopePart('specialties', scope.specialties.includes(specialty)
      ? scope.specialties.filter((item) => item !== specialty)
      : [...scope.specialties, specialty]);
  };

  const toggleProject = (project: string) => {
    if (project === ALL_PROJECTS) {
      setScopePart('projects', scope.projects.includes(ALL_PROJECTS) ? [] : [ALL_PROJECTS]);
      return;
    }
    const withoutAll = scope.projects.filter((item) => item !== ALL_PROJECTS);
    setScopePart('projects', withoutAll.includes(project)
      ? withoutAll.filter((item) => item !== project)
      : [...withoutAll, project]);
  };

  const toggleField = (name: string) => {
    setFields((current) => current.includes(name) ? current.filter((item) => item !== name) : [...current, name]);
    setError('');
  };

  const toggleAllBase = () => {
    if (allBaseSelected) {
      setFields((current) => current.filter((name) => !baseFields.some((field) => field.name === name)));
    } else {
      setFields((current) => Array.from(new Set([...current, ...baseFields.map((field) => field.name)])));
    }
  };

  const next = () => {
    if (step === 0) {
      if (!selectedApp) {
        setError('请选择使用该接口的质控应用。');
        return;
      }
      if (scope.companies.length === 0) {
        setError('请至少选择一家子公司。');
        return;
      }
      if (api.scopes.includes('lab') && scope.labs.length === 0) {
        setError('请至少选择一个实验室。');
        return;
      }
      if (api.scopes.includes('specialty') && scope.specialties.length === 0) {
        setError('请至少选择一个专业组。');
        return;
      }
      if (api.scopes.includes('project') && scope.projects.length === 0) {
        setError('请选择“全部项目”或至少一个具体检验项目。');
        return;
      }
    }
    if (step === 1 && fields.length === 0) {
      setError('请至少选择一个需要返回的字段。');
      return;
    }
    setError('');
    setStep((value) => value + 1);
  };

  const submit = () => {
    if (purpose.trim().length < 15) {
      setError('请说明具体使用场景和必要性（至少 15 个字）。');
      return;
    }
    if (!agreed) {
      setError('请确认申请信息真实，并同意按获批范围使用数据。');
      return;
    }
    if (!selectedApp) return;
    const approval = submitApproval({
      appId: selectedApp.id,
      apiIds: [api.id],
      scope,
      fields: api.fields.filter((field) => fields.includes(field.name)).map((field) => field.name),
      durationMonths,
      purpose,
      risk,
    });
    toast('数据权限申请已提交，已进入审批队列');
    onSubmitted(approval);
  };

  const footer = (
    <div className="wizard-footer-split">
      {step > 0 ? (
        <button className="btn btn-quiet" type="button" onClick={() => { setError(''); setStep((value) => value - 1); }}>
          <ArrowLeft size={16} /> 上一步
        </button>
      ) : <span />}
      <div className="wizard-footer-right">
        {step < 2 ? (
          <button className="btn btn-primary" type="button" onClick={next}>
            下一步 <ArrowRight size={16} />
          </button>
        ) : (
          <button className="btn btn-primary" type="button" onClick={submit}>
            提交申请 <Send size={15} />
          </button>
        )}
      </div>
    </div>
  );

  return (
    <Modal
      open
      onClose={onClose}
      title="申请数据权限"
      subtitle={`${api.name} · ${api.id} · ${api.version}`}
      size="lg"
      footer={footer}
    >
      <div className="request-api-banner">
        <span className={`method-pill method-${api.method.toLowerCase()}`}>{api.method}</span>
        <div>
          <strong>{api.name}</strong>
          <small>{api.description}</small>
        </div>
        <Badge tone={api.sensitivity === '高' ? 'danger' : api.sensitivity === '中' ? 'warning' : 'success'}>
          {api.sensitivity}敏数据
        </Badge>
      </div>

      <div className="request-steps" aria-label={`申请步骤 ${step + 1} / 3`}>
        {STEPS.map((label, index) => (
          <div className={cx('request-step', index === step && 'is-current', index < step && 'is-done')} key={label}>
            <span>{index < step ? <Check size={12} /> : index + 1}</span>
            <strong>{label}</strong>
            {index < STEPS.length - 1 && <i />}
          </div>
        ))}
      </div>

      {step === 0 && (
        <div className="request-body">
          <section className="request-section">
            <div className="request-section-head">
              <h3><Sparkles size={17} /> 使用主体</h3>
              <span>哪一个应用将调用此接口？</span>
            </div>
            <select
              className="select request-app-select"
              value={selectedAppId}
              onChange={(event) => changeApp(event.target.value)}
              aria-label="选择申请数据权限的质控应用"
            >
              {availableApps.map((app) => (
                <option key={app.id} value={app.id}>{app.name} · {app.org}</option>
              ))}
            </select>
            {availableApps.length === 0 && (
              <div className="scope-empty">你还没有已登记的质控应用，请先在「我的应用」上传应用。</div>
            )}
            {selectedApp && (
              <div className="selected-app-card">
                <div>
                  <strong>{selectedApp.name}</strong>
                  <small>质控应用· 负责人 {selectedApp.owner} · {selectedApp.org}</small>
                </div>
                <Badge tone="info">质控应用</Badge>
              </div>
            )}
            {selectedApp && (
              <div className="info-callout teal">
                <ShieldCheck size={17} />
                <div>
                  <strong>以当前登录用户身份发起申请</strong>
                  <p>审批通过后，该应用仅可在本申请的子公司、实验室、字段和期限内调用此接口；所有访问均写入安全审计。</p>
                </div>
              </div>
            )}
          </section>

          <section className="request-section">
            <div className="request-section-head">
              <h3><Layers3 size={17} /> 数据范围</h3>
              <span>平台只开放你本次勾选的最小必要范围</span>
            </div>

            <div className="scope-select-group">
              <div className="scope-select-label">
                <Building2 size={15} /> 子公司范围 <span>*</span>
                <small>已选 {scope.companies.length} / {SUBSIDIARY_OPTIONS.length} 家</small>
              </div>
              <div className="chip-checks chip-checks-scroll">
                {SUBSIDIARY_OPTIONS.map((company) => (
                  <label className={cx('chip-check', scope.companies.includes(company) && 'is-checked')} key={company}>
                    <input type="checkbox" checked={scope.companies.includes(company)} onChange={() => toggleCompany(company)} />
                    <span className="check-box">{scope.companies.includes(company) && <Check size={12} />}</span>
                    {company}
                  </label>
                ))}
              </div>
            </div>

            {api.scopes.includes('lab') && (
              <div className="scope-select-group">
                <div className="scope-select-label"><FlaskConical size={15} /> 实验室 <span>*</span></div>
                {availableLabs.length === 0 ? (
                  <div className="scope-empty">请先选择子公司，再选择其下属实验室。</div>
                ) : (
                  <div className="chip-checks">
                    {availableLabs.map((lab) => (
                      <label className={cx('chip-check', scope.labs.includes(lab.name) && 'is-checked')} key={lab.name}>
                        <input type="checkbox" checked={scope.labs.includes(lab.name)} onChange={() => toggleLab(lab.name)} />
                        <span className="check-box">{scope.labs.includes(lab.name) && <Check size={12} />}</span>
                        {lab.name}
                      </label>
                    ))}
                  </div>
                )}
              </div>
            )}

            {api.scopes.includes('specialty') && (
              <div className="scope-select-group">
                <div className="scope-select-label"><Layers3 size={15} /> 专业组 <span>*</span></div>
                <div className="chip-checks">
                  {SPECIALTY_OPTIONS.map((specialty) => (
                    <label className={cx('chip-check', scope.specialties.includes(specialty) && 'is-checked')} key={specialty}>
                      <input type="checkbox" checked={scope.specialties.includes(specialty)} onChange={() => toggleSpecialty(specialty)} />
                      <span className="check-box">{scope.specialties.includes(specialty) && <Check size={12} />}</span>
                      {specialty}
                    </label>
                  ))}
                </div>
              </div>
            )}

            {api.scopes.includes('project') && (
              <div className="scope-select-group">
                <div className="scope-select-label"><Layers3 size={15} /> 检验项目 <span>*</span></div>
                <div className="chip-checks">
                  <label className={cx('chip-check', scope.projects.includes(ALL_PROJECTS) && 'is-checked')} key={ALL_PROJECTS}>
                    <input type="checkbox" checked={scope.projects.includes(ALL_PROJECTS)} onChange={() => toggleProject(ALL_PROJECTS)} />
                    <span className="check-box">{scope.projects.includes(ALL_PROJECTS) && <Check size={12} />}</span>
                    {ALL_PROJECTS}
                  </label>
                  {PROJECT_OPTIONS.map((project) => (
                    <label className={cx('chip-check', scope.projects.includes(project) && 'is-checked')} key={project}>
                      <input type="checkbox" checked={scope.projects.includes(project)} onChange={() => toggleProject(project)} />
                      <span className="check-box">{scope.projects.includes(project) && <Check size={12} />}</span>
                      {project}
                    </label>
                  ))}
                </div>
              </div>
            )}

            <div className="scope-summary">
              <span><Building2 size={14} /> {scope.companies.length} 个企业</span>
              <span><FlaskConical size={14} /> {scope.labs.length} 个实验室</span>
              {api.scopes.includes('specialty') && <span><Layers3 size={14} /> {scope.specialties.length} 个专业组</span>}
              {api.scopes.includes('project') && <span><Layers3 size={14} /> {scope.projects.includes(ALL_PROJECTS) ? '全部项目' : `${scope.projects.length} 个项目`}</span>}
            </div>
          </section>
          {error && <div className="form-error"><span>!</span>{error}</div>}
        </div>
      )}

      {step === 1 && (
        <div className="request-body">
          <div className="field-step-head">
            <div>
              <h3>选择返回字段</h3>
              <p>遵循最小必要原则。基础字段默认全选，敏感字段需逐项确认并说明用途。</p>
            </div>
            <span className="field-count">已选 {fields.length} / {api.fields.length}</span>
          </div>

          <div className="field-group-card">
            <div className="field-group-head">
              <label className="check-line compact">
                <input type="checkbox" checked={allBaseSelected} onChange={toggleAllBase} />
                <span><strong>基础字段</strong> <small>{baseFields.length} 个</small></span>
              </label>
              <Badge tone="success">默认提供</Badge>
            </div>
            <div className="field-check-list">
              {baseFields.map((field) => (
                <label className={cx('field-check-row', fields.includes(field.name) && 'is-checked')} key={field.name}>
                  <input type="checkbox" checked={fields.includes(field.name)} onChange={() => toggleField(field.name)} />
                  <span className="check-box">{fields.includes(field.name) && <Check size={12} />}</span>
                  <span className="field-check-copy">
                    <span><code>{field.name}</code><em>{field.label}</em><small>{field.type}</small></span>
                    <small>{field.description}</small>
                  </span>
                </label>
              ))}
            </div>
          </div>

          {sensitiveFields.length > 0 && (
            <div className="field-group-card sensitive-group">
              <div className="field-group-head">
                <div className="field-group-title">
                  <span className="sensitive-icon"><LockKeyhole size={16} /></span>
                  <div><strong>敏感字段</strong><small>{sensitiveFields.length} 个 · 需额外说明必要性</small></div>
                </div>
                <Badge tone="danger">默认脱敏</Badge>
              </div>
              <div className="field-check-list">
                {sensitiveFields.map((field) => (
                  <label className={cx('field-check-row', fields.includes(field.name) && 'is-checked')} key={field.name}>
                    <input type="checkbox" checked={fields.includes(field.name)} onChange={() => toggleField(field.name)} />
                    <span className="check-box">{fields.includes(field.name) && <Check size={12} />}</span>
                    <span className="field-check-copy">
                      <span><code>{field.name}</code><em>{field.label}</em><small>{field.type}</small></span>
                      <small>{field.description}</small>
                    </span>
                    <Badge tone="danger">脱敏返回</Badge>
                  </label>
                ))}
              </div>
              <div className="mask-note">
                <ShieldAlert size={16} />
                <p>选择敏感字段后，审批风险等级将自动提升；响应中的原始值不会展示，平台将按脱敏规则处理。</p>
              </div>
            </div>
          )}
          {error && <div className="form-error"><span>!</span>{error}</div>}
        </div>
      )}

      {step === 2 && (
        <div className="request-body">
          <section className="request-section">
            <div className="request-section-head">
              <h3><CalendarClock size={17} /> 使用期限</h3>
              <span>到期后授权将自动失效并回收</span>
            </div>
            <div className="duration-options">
              {([3, 6, 12] as Duration[]).map((month) => (
                <button
                  type="button"
                  key={month}
                  className={cx('duration-option', durationMonths === month && 'is-selected')}
                  onClick={() => setDurationMonths(month)}
                >
                  <strong>{month} <small>个月</small></strong>
                  <span>{month === 3 ? '短期试点' : month === 6 ? '常用期限' : '长期使用 · 需重点说明'}</span>
                  <span className="kind-radio">{durationMonths === month && <Check size={13} />}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="request-section">
            <div className="request-section-head">
              <h3><Send size={17} /> 用途说明</h3>
              <span>需要让审批人理解“为什么必须用这些数据”</span>
            </div>
            <textarea
              className="textarea"
              rows={4}
              value={purpose}
              onChange={(event) => { setPurpose(event.target.value); setError(''); }}
              placeholder="请描述具体业务场景、数据如何使用，以及为什么需要本次申请的范围与字段。"
              aria-label="用途说明"
            />
            <div className="purpose-hint">
              <span>{purpose.trim().length} / 300</span>
              <span>示例：在室内质控异常归因时补充仪器校准信息，辅助质控人员判断是否为仪器因素。</span>
            </div>
          </section>

          <div className="request-review">
            <div className="request-review-main">
              <h3>申请摘要</h3>
              <div className="request-review-grid">
                <div><span>使用主体</span><strong>{selectedApp?.name}</strong></div>
                <div><span>数据接口</span><strong>{api.name}</strong></div>
                <div><span>数据范围</span><strong>{scope.companies.join('、')} · {scope.labs.join('、')}</strong></div>
                <div><span>申请字段</span><strong>{fields.length} 个{selectedSensitive.length > 0 ? `（含 ${selectedSensitive.length} 个敏感字段）` : ''}</strong></div>
                <div><span>使用期限</span><strong>{durationMonths} 个月</strong></div>
                <div><span>调用方式</span><strong>质控应用· 独立应用身份</strong></div>
              </div>
            </div>
            <div className={cx('risk-preview', `risk-${classForRisk(risk)}`)}>
              <span>预计风险等级</span>
              <strong>{risk}</strong>
              <small>{risk === '高' ? '包含敏感字段，将重点审核' : risk === '中' ? '需补充场景说明，按标准流程审核' : '范围清晰，可按标准流程审批'}</small>
            </div>
          </div>

          <label className="check-line">
            <input type="checkbox" checked={agreed} onChange={(event) => { setAgreed(event.target.checked); setError(''); }} />
            <span>我确认以上信息真实有效，并承诺仅按获批的用途、范围和期限使用数据；不擅自留存、转发或用于模型训练。</span>
          </label>
          <div className="info-callout teal">
            <ShieldCheck size={17} />
            <div>
              <strong>提交后进入集团质控管理员审批</strong>
              <p>审批通过后授权将立即同步至统一 API 网关；到期自动回收，所有访问均可在安全审计中追溯。</p>
            </div>
          </div>
          {error && <div className="form-error"><span>!</span>{error}</div>}
        </div>
      )}
    </Modal>
  );
}
