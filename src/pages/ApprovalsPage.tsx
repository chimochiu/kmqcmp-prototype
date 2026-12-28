import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  FileText,
  FlaskConical,
  Layers3,
  LockKeyhole,
  MessageSquareText,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserRound,
  X,
  XCircle,
} from 'lucide-react';
import type { Approval, ApprovalEvent } from '../types';
import { API_MAP } from '../data';
import { useApp } from '../context/AppContext';
import { formatCompact } from '../lib/utils';
import { AppGlyph } from '../components/AppGlyph';
import { Badge, EmptyState, Modal } from '../components/ui';
import { cx } from '../lib/utils';

type TabKey = 'pending' | 'ledger' | 'all';
const TABS: Array<{ key: TabKey; label: string }> = [
  { key: 'pending', label: '待我审批' },
  { key: 'ledger', label: '授权台账' },
  { key: 'all', label: '全部申请' },
];

const RISK_REASONS = ['字段范围过大', '用途说明不充分', '数据范围超出必要', '请缩短使用期限'];

const riskTone = (risk: Approval['risk']) => risk === '高' ? 'danger' : risk === '中' ? 'warning' : 'success';

function statusTone(status: Approval['status']): 'success' | 'warning' | 'danger' {
  if (status === 'approved') return 'success';
  if (status === 'rejected') return 'danger';
  return 'warning';
}

function statusLabel(status: Approval['status']) {
  if (status === 'approved') return '已通过';
  if (status === 'rejected') return '已驳回';
  return '待审批';
}

function ScopeBlock({ approval }: { approval: Approval }) {
  const { scope } = approval;
  return (
    <div className="scope-block">
      <div className="scope-block-row">
        <span><Building2 size={15} /> 子公司</span>
        <div className="scope-tags">{scope.companies.map((item) => <span className="scope-tag" key={item}>{item}</span>)}</div>
      </div>
      <div className="scope-block-row">
        <span><FlaskConical size={15} /> 实验室</span>
        <div className="scope-tags">{scope.labs.map((item) => <span className="scope-tag" key={item}>{item}</span>)}</div>
      </div>
      <div className="scope-block-row">
        <span><Layers3 size={15} /> 专业组</span>
        <div className="scope-tags">
          {scope.specialties.length > 0
            ? scope.specialties.map((item) => <span className="scope-tag" key={item}>{item}</span>)
            : <span className="scope-tag muted">不限定</span>}
        </div>
      </div>
      <div className="scope-block-row">
        <span><FileText size={15} /> 检验项目</span>
        <div className="scope-tags">
          {scope.projects.length > 0
            ? scope.projects.map((item) => <span className="scope-tag" key={item}>{item}</span>)
            : <span className="scope-tag muted">不限定</span>}
        </div>
      </div>
    </div>
  );
}

function EventIcon({ event }: { event: ApprovalEvent }) {
  if (event.tone === 'green') return <Check size={13} />;
  if (event.tone === 'red') return <X size={13} />;
  if (event.tone === 'amber') return <Clock3 size={13} />;
  return <span className="event-dot" />;
}

function ApprovalDetail({
  approval,
  onApprove,
  onReject,
}: {
  approval: Approval;
  onApprove: () => void;
  onReject: () => void;
}) {
  const navigate = useNavigate();
  const { state, currentUser } = useApp();
  const app = state.apps.find((item) => item.id === approval.appId);
  const apis = approval.apiIds.map((id) => API_MAP[id]).filter(Boolean);
  const sensitiveNames = new Set<string>();
  apis.forEach((api) => api.fields.filter((field) => field.sensitive).forEach((field) => sensitiveNames.add(field.name)));
  const selectedSensitive = approval.fields.filter((field) => sensitiveNames.has(field));
  const isPending = approval.status === 'pending';
  const isApproved = approval.status === 'approved';
  const isRejected = approval.status === 'rejected';
  const current = isPending ? 2 : isRejected ? 2 : 3;

  const progressSteps = [
    { label: '提交申请', detail: approval.submittedAt },
    { label: '平台预检', detail: '自动通过' },
    { label: isRejected ? '审批驳回' : '权限审批', detail: isPending ? '进行中' : approval.decidedAt ?? '已处理' },
    { label: '授权生效', detail: isPending ? '待审批后同步' : isRejected ? '未授权' : '已同步至网关' },
  ];

  return (
    <div className="approval-detail">
      <div className="approval-detail-head">
        <div className="approval-app-head">
          {app && <AppGlyph app={app} size={46} muted={app.status === 'offline'} />}
          <div>
            <div className="approval-title-line">
              <h2>{app?.name ?? '未命名应用'}</h2>
              <Badge tone={statusTone(approval.status)} dot>{statusLabel(approval.status)}</Badge>
              <Badge tone={riskTone(approval.risk)}>{approval.risk}风险</Badge>
            </div>
            <p><code>{approval.id}</code> · {app?.org ?? approval.org}</p>
          </div>
        </div>
        <button
          className="text-link approval-app-link"
          type="button"
          onClick={() => app && navigate(`/apps?app=${app.id}`)}
        >
          查看应用 <ArrowRight size={14} />
        </button>
      </div>

      <div className="approval-progress">
        {progressSteps.map((step, index) => {
          const done = index < current;
          const isCurrent = index === current && (isPending || isRejected);
          return (
            <div
              className={cx(
                'progress-step',
                done && 'is-done',
                isCurrent && 'is-current',
                isRejected && index === 2 && 'is-rejected',
              )}
              key={step.label}
            >
              <span className="progress-step-marker">
                {isRejected && index === 2 ? <X size={13} /> : done ? <Check size={13} /> : index + 1}
              </span>
              <div>
                <strong>{step.label}</strong>
                <small>{step.detail}</small>
              </div>
              {index < progressSteps.length - 1 && <i />}
            </div>
          );
        })}
      </div>

      {isRejected && (
        <div className="decision-banner rejected">
          <span><XCircle size={20} /></span>
          <div>
            <strong>申请已被驳回</strong>
            <p>{approval.comment || '申请未通过，请按审批意见调整后重新提交。'}</p>
          </div>
        </div>
      )}

      {isApproved && (
        <div className="decision-banner approved">
          <span><CheckCircle2 size={20} /></span>
          <div>
            <strong>授权已生效并同步至统一 API 网关</strong>
            <p>授权期限 {approval.durationMonths} 个月 · 数据访问范围以本申请为准 · 到期自动回收</p>
          </div>
        </div>
      )}

      <div className="approval-meta-row">
        <div><span><UserRound size={14} /> 申请人</span><strong>{approval.applicant} <small>{approval.applicantTitle}</small></strong></div>
        <div><span><Building2 size={14} /> 所属公司</span><strong>{approval.org}</strong></div>
        <div><span><Clock3 size={14} /> 提交时间</span><strong>{approval.submittedAt}</strong></div>
        <div><span><CalendarClock size={14} /> 处理时限</span><strong className={isPending ? 'sla-strong' : ''}>{approval.sla}</strong></div>
      </div>

      <div className="approval-section">
        <div className="approval-section-head">
          <h3><Sparkles size={17} /> 使用主体</h3>
        </div>
        <div className="subject-card">
          {app && <AppGlyph app={app} size={38} muted={app.status === 'offline'} />}
          <div>
            <strong>{app?.name}</strong>
            <small>质控应用· 负责人 {app?.owner} · {app?.org}</small>
          </div>
          <Badge tone="info">应用调用</Badge>
        </div>
      </div>

      <div className="approval-section">
        <div className="approval-section-head">
          <h3><Layers3 size={17} /> 数据范围</h3>
          <span>申请范围</span>
        </div>
        <ScopeBlock approval={approval} />
      </div>

      <div className="approval-section">
        <div className="approval-section-head">
          <h3><ShieldAlert size={17} /> 申请接口与字段</h3>
          <span>{apis.length} 个接口 · {approval.fields.length} 个字段</span>
        </div>
        <div className="requested-apis">
          {apis.map((api) => (
            <button
              className="requested-api"
              type="button"
              key={api.id}
              onClick={() => navigate(`/apis?api=${api.id}`)}
            >
              <span className={`method-pill method-${api.method.toLowerCase()}`}>{api.method}</span>
              <span><strong>{api.name}</strong><small>{api.id} · {api.version}</small></span>
              <Badge tone={api.sensitivity === '高' ? 'danger' : api.sensitivity === '中' ? 'warning' : 'success'}>{api.sensitivity}敏</Badge>
            </button>
          ))}
        </div>
        <div className="requested-fields">
          <div className="field-summary-line">
            <strong>申请字段</strong>
            <span>{approval.fields.length} 个{selectedSensitive.length > 0 ? ` · 含敏感字段 ${selectedSensitive.length} 个` : ' · 均为基础字段'}</span>
          </div>
          <div className="field-chip-list">
            {approval.fields.map((field) => (
              <code className={cx('field-chip', sensitiveNames.has(field) && 'is-sensitive')} key={field}>
                {sensitiveNames.has(field) && <LockKeyhole size={11} />}{field}
              </code>
            ))}
          </div>
        </div>
        {selectedSensitive.length > 0 && (
          <div className="mask-note warning">
            <ShieldCheck size={16} />
            <p>包含姓名、序列号等敏感字段。审批通过后仅返回脱敏值，原始值不通过网关出站。</p>
          </div>
        )}
      </div>

      <div className="approval-section">
        <div className="approval-section-head">
          <h3><MessageSquareText size={17} /> 用途说明</h3>
        </div>
        <div className="purpose-quote">
          <p>{approval.purpose}</p>
          <div><span>申请期限</span><strong>{approval.durationMonths} 个月</strong><span>风险等级</span><Badge tone={riskTone(approval.risk)}>{approval.risk}风险</Badge></div>
        </div>
      </div>

      <div className="approval-section">
        <div className="approval-section-head">
          <h3><Clock3 size={17} /> 处理记录</h3>
        </div>
        <div className="approval-timeline">
          {approval.events.map((event, index) => (
            <div className={cx('timeline-event', event.tone && `tone-${event.tone}`)} key={`${event.time}-${event.title}-${index}`}>
              <span className="timeline-marker"><EventIcon event={event} /></span>
              <div>
                <strong>{event.title}</strong>
                {event.detail && <p>{event.detail}</p>}
                <small>{event.time}</small>
              </div>
            </div>
          ))}
        </div>
      </div>

      {isPending && currentUser?.role === 'admin' && (
        <div className="approval-action-bar">
          <div className="approval-action-note"><ShieldCheck size={16} /> 审批通过后，网关授权立即生效并全程留痕。</div>
          <div className="approval-action-buttons">
            <button className="btn btn-ghost danger-text" type="button" onClick={onReject}>
              <X size={16} /> 驳回
            </button>
            <button className="btn btn-primary" type="button" onClick={onApprove}>
              <Check size={16} /> 通过申请
            </button>
          </div>
        </div>
      )}
      {isPending && currentUser?.role !== 'admin' && (
        <div className="approval-action-bar">
          <div className="approval-action-note">
            <Clock3 size={16} /> 申请正在审批中，集团质控管理员处理后结果会在这里更新。
          </div>
        </div>
      )}

      {!isPending && (
        <div className="approval-decision-summary">
          <span className={isApproved ? 'decision-icon green' : 'decision-icon red'}>
            {isApproved ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
          </span>
          <div>
            <strong>{approval.decider ?? '审批人'} · {statusLabel(approval.status)}</strong>
            <p>{approval.comment || '未填写审批意见。'}</p>
            <small>{approval.decidedAt}</small>
          </div>
        </div>
      )}
    </div>
  );
}

export function ApprovalsPage() {
  const { state, currentUser, decideApproval, toast } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const idParam = searchParams.get('id');
  const isAdmin = currentUser?.role === 'admin';
  const scopedApprovals = useMemo(
    () => isAdmin
      ? state.approvals
      : state.approvals.filter((approval) => approval.applicant === currentUser?.name),
    [isAdmin, state.approvals, currentUser?.name],
  );
  const tabs: Array<{ key: TabKey; label: string }> = isAdmin
    ? TABS
    : [
      { key: 'pending', label: '审批中' },
      { key: 'ledger', label: '已通过' },
      { key: 'all', label: '全部申请' },
    ];
  const initialApproval = idParam ? scopedApprovals.find((approval) => approval.id === idParam) : undefined;
  const pendingInitial = scopedApprovals.find((approval) => approval.status === 'pending');
  const [tab, setTab] = useState<TabKey>(() => {
    if (!initialApproval) return 'pending';
    return initialApproval.status === 'pending' ? 'pending' : initialApproval.status === 'approved' ? 'ledger' : 'all';
  });
  const [selectedId, setSelectedId] = useState<string | null>(initialApproval?.id ?? pendingInitial?.id ?? null);
  const [decisionMode, setDecisionMode] = useState<'approve' | 'reject' | null>(null);
  const [comment, setComment] = useState('');
  const [formError, setFormError] = useState('');
  const lastParamRef = useRef(idParam);

  useEffect(() => {
    if (!idParam || idParam === lastParamRef.current) return;
    lastParamRef.current = idParam;
    const found = scopedApprovals.find((approval) => approval.id === idParam);
    if (found) {
      setSelectedId(found.id);
      setTab(found.status === 'pending' ? 'pending' : found.status === 'approved' ? 'ledger' : 'all');
    }
  }, [idParam, scopedApprovals]);

  const tabList = useMemo(() => {
    const documents = tab === 'pending'
      ? scopedApprovals.filter((approval) => approval.status === 'pending')
      : tab === 'ledger'
        ? scopedApprovals.filter((approval) => approval.status === 'approved')
        : scopedApprovals;
    return [...documents].sort((a, b) => {
      const left = a.decidedAt?.replace('刚刚', '9999') ?? a.submittedAt;
      const right = b.decidedAt?.replace('刚刚', '9999') ?? b.submittedAt;
      return right.localeCompare(left);
    });
  }, [scopedApprovals, tab]);

  useEffect(() => {
    if (tabList.length === 0) {
      setSelectedId(null);
      return;
    }
    if (!selectedId || !tabList.some((approval) => approval.id === selectedId)) {
      setSelectedId(tabList[0].id);
    }
  }, [selectedId, tabList]);

  const selected = scopedApprovals.find((approval) => approval.id === selectedId) ?? null;
  const counts = {
    pending: scopedApprovals.filter((approval) => approval.status === 'pending').length,
    ledger: scopedApprovals.filter((approval) => approval.status === 'approved').length,
    all: scopedApprovals.length,
  };
  const approvedPercent = counts.all > 0 ? Math.round((counts.ledger / counts.all) * 100) : 0;

  const openDecision = (mode: 'approve' | 'reject') => {
    if (!isAdmin) return;
    setDecisionMode(mode);
    setComment('');
    setFormError('');
  };

  const submitDecision = () => {
    if (!isAdmin || !selected || !decisionMode) return;
    if (decisionMode === 'reject' && comment.trim().length < 4) {
      setFormError('请填写驳回原因，便于申请人调整后重新提交。');
      return;
    }
    decideApproval(selected.id, decisionMode === 'approve' ? 'approved' : 'rejected', comment.trim());
    toast(decisionMode === 'approve' ? '审批通过，授权已同步至统一 API 网关' : '已驳回申请，审批意见已记录');
    setDecisionMode(null);
    setComment('');
    setFormError('');
    setTab(decisionMode === 'approve' ? 'ledger' : 'all');
  };

  const selectedApp = selected ? state.apps.find((app) => app.id === selected.appId) : null;
  const selectedApis = selected ? selected.apiIds.map((id) => API_MAP[id]).filter(Boolean) : [];

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <div className="eyebrow">{isAdmin ? 'Access Governance' : 'My Requests'}</div>
          <h1 className="page-title">{isAdmin ? '授权审批' : '我的申请'}</h1>
          <p className="page-desc">
            {isAdmin
              ? '把“谁能用、能用哪些数据、用到什么程度”写进每一次授权。审批通过即同步网关，到期自动回收。'
              : '查看你提交的数据接口申请、审批进展与已生效的授权范围。'}
          </p>
        </div>
        <div className="page-actions">
          <div className="approval-head-stat">
            <span className="pulse-dot" />
            <div><strong>{counts.pending}</strong><small>{isAdmin ? '项待处理' : '项审批中'}</small></div>
          </div>
        </div>
      </div>

      <div className="approval-kpi-strip">
        <div className="approval-kpi">
          <span className="approval-kpi-icon amber"><Clock3 size={18} /></span>
          <div><strong>{counts.pending}</strong><span>{isAdmin ? '待我审批' : '审批中'}</span></div>
          <small>{isAdmin ? '平均处理 3.2 小时' : '等待管理员处理'}</small>
        </div>
        <div className="approval-kpi">
          <span className="approval-kpi-icon green"><ShieldCheck size={18} /></span>
          <div><strong>{counts.ledger}</strong><span>{isAdmin ? '生效授权' : '已通过申请'}</span></div>
          <small>
            {isAdmin
              ? `本月新增 ${scopedApprovals.filter((a) => a.status === 'approved' && a.decidedAt?.includes('2026-12')).length} 项`
              : '通过后即可在应用中调用'}
          </small>
        </div>
        <div className="approval-kpi">
          <span className="approval-kpi-icon blue"><FileText size={18} /></span>
          <div><strong>{counts.all}</strong><span>全部申请</span></div>
          <small>{isAdmin ? '近 30 天' : '仅显示我的申请'}</small>
        </div>
        <div className="approval-kpi">
          <span className="approval-kpi-icon purple"><ShieldAlert size={18} /></span>
          <div>
            <strong>{isAdmin ? 100 : approvedPercent}<small>%</small></strong>
            <span>{isAdmin ? '审批留痕率' : '申请通过率'}</span>
          </div>
          <small>{isAdmin ? '审批意见、范围、期限可追溯' : '审批结果全程可追溯'}</small>
        </div>
      </div>

      <div className="approvals-layout">
        <div className="card approval-list-card">
          <div className="approval-tabs" role="tablist" aria-label="审批视图">
            {tabs.map((item) => (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={tab === item.key}
                className={cx('approval-tab', tab === item.key && 'is-active')}
                onClick={() => setTab(item.key)}
              >
                {item.label} <span>{counts[item.key]}</span>
              </button>
            ))}
          </div>

          {tabList.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 size={23} />}
              title={tab === 'pending' ? (isAdmin ? '待审批队列已清空' : '暂无审批中的申请') : '这里还没有记录'}
              description={tab === 'pending'
                ? (isAdmin ? '新的数据权限申请会第一时间出现在这里。' : '你提交的数据权限申请会显示在这里。')
                : '审批记录与生效授权会在这里持续沉淀。'}
            />
          ) : (
            <div className="approval-list">
              {tabList.map((approval) => {
                const app = state.apps.find((item) => item.id === approval.appId);
                const apis = approval.apiIds.map((id) => API_MAP[id]?.name ?? id);
                return (
                  <button
                    key={approval.id}
                    type="button"
                    className={cx('approval-list-item', selectedId === approval.id && 'is-selected')}
                    onClick={() => setSelectedId(approval.id)}
                  >
                    {app && <AppGlyph app={app} size={38} muted={app.status === 'offline'} />}
                    <span className="approval-list-copy">
                      <span className="approval-list-title">
                        <strong>{app?.name ?? approval.appId}</strong>
                        <Badge tone={statusTone(approval.status)}>{statusLabel(approval.status)}</Badge>
                      </span>
                      <small>{approval.applicant} · {approval.org}</small>
                      <em>{apis.join(' / ')}</em>
                      <span className="approval-list-meta">
                        <span><Clock3 size={12} /> {approval.submittedAt}</span>
                        <span>{approval.durationMonths} 个月</span>
                      </span>
                    </span>
                    <span className="approval-list-side">
                      <Badge tone={riskTone(approval.risk)}>{approval.risk}风险</Badge>
                      <ChevronRight size={17} />
                    </span>
                  </button>
                );
              })}
            </div>
          )}
          <div className="approval-list-foot">
            <ShieldCheck size={14} /> 页面展示已脱敏的业务信息，完整访问记录见安全审计
          </div>
        </div>

        <div className="card approval-detail-card">
          {selected ? (
            <ApprovalDetail
              approval={selected}
              onApprove={() => openDecision('approve')}
              onReject={() => openDecision('reject')}
            />
          ) : (
            <EmptyState
              icon={<CheckCircle2 size={24} />}
              title="选择一条申请查看详情"
              description="左侧待审批列表会展示申请对象、数据范围与风险信息。"
            />
          )}
        </div>
      </div>

      <div className="approval-bottom-note">
        <div>
          <ShieldCheck size={18} />
          <span>
            <strong>{isAdmin ? '审批即授权，授权即约束' : '数据按需开放，使用全程留痕'}</strong>{' '}
            {isAdmin
              ? '通过后，接口权限、数据范围、字段脱敏与期限会同时写入网关策略。'
              : '已通过的申请会在授权范围内生效，到期自动回收。'}
          </span>
        </div>
        <button
          className="text-link"
          type="button"
          onClick={() => navigate(isAdmin ? '/audit' : '/apis')}
        >
          {isAdmin ? '查看安全审计' : '浏览数据接口'} <ArrowRight size={14} />
        </button>
      </div>

      <Modal
        open={decisionMode !== null}
        onClose={() => { setDecisionMode(null); setFormError(''); }}
        title={decisionMode === 'approve' ? '确认通过数据授权' : '驳回数据权限申请'}
        subtitle={decisionMode === 'approve' ? '请确认本次授权范围与期限，通过后将立即生效。' : '请说明原因，帮助申请人调整后重新提交。'}
        size="md"
        footer={(
          <div className="decision-modal-footer">
            <button className="btn btn-ghost" type="button" onClick={() => { setDecisionMode(null); setFormError(''); }}>取消</button>
            <button
              className={cx('btn', decisionMode === 'approve' ? 'btn-primary' : 'btn-danger')}
              type="button"
              onClick={submitDecision}
            >
              {decisionMode === 'approve' ? <><Check size={16} /> 确认通过</> : <><X size={16} /> 确认驳回</>}
            </button>
          </div>
        )}
      >
        {selected && (
          <>
            <div className="decision-summary">
              <div className="decision-summary-head">
                {selectedApp && <AppGlyph app={selectedApp} size={40} muted={selectedApp.status === 'offline'} />}
                <div><strong>{selectedApp?.name}</strong><small>{selected.applicant} · {selected.org} · {selected.id}</small></div>
                <Badge tone={riskTone(selected.risk)}>{selected.risk}风险</Badge>
              </div>
              <div className="decision-summary-grid">
                <div><span>申请接口</span><strong>{selectedApis.map((api) => api.name).join('、')}</strong></div>
                <div><span>数据范围</span><strong>{selected.scope.companies.join('、')} · {selected.scope.labs.join('、')}</strong></div>
                <div><span>使用期限</span><strong>{selected.durationMonths} 个月</strong></div>
                <div><span>申请字段</span><strong>{selected.fields.length} 个字段</strong></div>
              </div>
            </div>
            {decisionMode === 'approve' ? (
              <div className="info-callout teal">
                <ShieldCheck size={17} />
                <div>
                  <strong>授权将自动写入统一 API 网关</strong>
                  <p>范围外的调用会被拦截，敏感字段按平台策略脱敏，到期后自动回收。此次审批会写入安全审计。</p>
                </div>
              </div>
            ) : (
              <div className="reject-reasons">
                <div className="field-label">常用驳回原因</div>
                <div className="chip-checks">
                  {RISK_REASONS.map((reason) => (
                    <button
                      type="button"
                      className={cx('reason-chip', comment === reason && 'is-selected')}
                      key={reason}
                      onClick={() => { setComment(reason); setFormError(''); }}
                    >
                      {reason}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="form-group">
              <label className="field-label" htmlFor="decision-comment">
                {decisionMode === 'approve' ? '审批意见（选填）' : '驳回原因'} {decisionMode === 'reject' && <span>*</span>}
              </label>
              <textarea
                id="decision-comment"
                className="textarea"
                rows={3}
                value={comment}
                maxLength={200}
                onChange={(event) => { setComment(event.target.value); setFormError(''); }}
                placeholder={decisionMode === 'approve' ? '例如：数据范围与用途清晰，同意按申请开通。' : '请填写具体的修改建议…'}
              />
              <div className="field-hint">{comment.trim().length} / 200</div>
            </div>
            {formError && <div className="form-error"><span>!</span>{formError}</div>}
          </>
        )}
      </Modal>
    </div>
  );
}
