import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleUserRound,
  Clock3,
  Database,
  Fingerprint,
  KeyRound,
  Layers3,
  LoaderCircle,
  LockKeyhole,
  Minus,
  RefreshCw,
  Search,
  ShieldCheck,
  UserRound,
  Users,
  Workflow,
} from 'lucide-react';
import type { OrgNode } from '../types';
import { ORG_TREE, ROLE_CAPABILITIES, ROLE_MATRIX, STAFF_SEED, SUBSIDIARIES } from '../data';
import { useApp } from '../context/AppContext';
import { cx, formatNumber, initials } from '../lib/utils';
import { Avatar, Badge, EmptyState, Modal, ProgressBar } from '../components/ui';

const PERMISSION_DIMENSIONS = [
  {
    icon: Layers3,
    title: '功能权限',
    subtitle: '能使用什么',
    desc: '用户可以看到哪些应用入口，在应用内能执行哪些功能操作。',
    examples: ['应用可见范围', '登记 / 发布审批', '身份与审计查看'],
    tone: 'teal',
  },
  {
    icon: Database,
    title: '数据权限',
    subtitle: '能看哪些数据',
    desc: '按子公司、实验室、专业组、检验项目四个维度限定数据范围。',
    examples: ['广州金域', '广州金域中心实验室', '临床生化 · 全部项目'],
    tone: 'blue',
  },
  {
    icon: KeyRound,
    title: '接口权限',
    subtitle: '能调用什么',
    desc: '约束质控应用可以调用哪些接口、获取哪些字段、执行什么操作。',
    examples: ['QC_RESULT_QUERY', '只读 · 9 个字段', '无原始敏感值'],
    tone: 'amber',
  },
] as const;

const LIFECYCLE_RULES = [
  { event: '入职', icon: UserRound, title: '按岗位默认模板授权', detail: '自动继承岗位对应的角色与功能权限，不自动授予生产数据权限。' },
  { event: '调岗', icon: RefreshCw, title: '差异更新，收回不再需要', detail: '进入新组织后，系统对比旧权限并回收不再匹配的授权。' },
  { event: '离职', icon: LockKeyhole, title: '自动停用身份并回收授权', detail: '离职事件到达后，账号、会话、App 授权与数据权限同步失效。' },
];

export function IdentityPage() {
  const { state, completeSync, toast } = useApp();
  const [syncing, setSyncing] = useState(false);
  const [expanded, setExpanded] = useState<string[]>([]);
  const [orgQuery, setOrgQuery] = useState('');
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [staffQuery, setStaffQuery] = useState('');
  const [ssoOpen, setSsoOpen] = useState(false);
  const syncTimer = useRef<number | null>(null);
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => () => {
    if (syncTimer.current) window.clearTimeout(syncTimer.current);
  }, []);

  const totalStaff = ORG_TREE.reduce((sum, org) => sum + org.count, 0);
  const activeStaff = state.staff.filter((person) => person.status === '在职').length;

  const filteredOrgs = useMemo<OrgNode[]>(() => {
    const q = orgQuery.trim().toLowerCase();
    if (!q) return ORG_TREE;
    return ORG_TREE.flatMap((org) => {
      if (org.name.toLowerCase().includes(q)) return [org];
      const children = org.children?.filter((child) => child.name.toLowerCase().includes(q));
      return children?.length ? [{ ...org, children }] : [];
    });
  }, [orgQuery]);

  const runSync = () => {
    if (syncing) return;
    setSyncing(true);
    syncTimer.current = window.setTimeout(() => {
      completeSync();
      setSyncing(false);
      toast('组织与人员同步完成，权限联动已更新');
    }, 1300);
  };

  const toggleOrg = (name: string) => {
    setExpanded((current) => current.includes(name) ? current.filter((item) => item !== name) : [...current, name]);
  };

  const filteredStaff = useMemo(() => {
    const q = staffQuery.trim().toLowerCase();
    return state.staff.filter((person) => {
      const nodeMatch = !selectedNode || person.org === selectedNode || person.department === selectedNode;
      const queryMatch = !q || `${person.name} ${person.org} ${person.department} ${person.role}`.toLowerCase().includes(q);
      return nodeMatch && queryMatch;
    });
  }, [selectedNode, staffQuery, state.staff]);

  const scrollToLogs = () => logRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <div className="eyebrow">Identity & Access</div>
          <h1 className="page-title">身份与权限</h1>
          <p className="page-desc">以集团统一身份为起点，把组织人员变化自动映射为权限变化。用户是谁、来自哪里、能访问什么，全集团口径一致。</p>
        </div>
        <div className="page-actions">
          <span className="gateway-health"><i /> 身份底座运行正常</span>
        </div>
      </div>

      <div className="identity-overview">
        <div className="identity-stats-card">
          <div className="identity-stats-title">
            <span>组织与人员底座</span>
            <small>来自北森人事系统 · 最近同步 {state.lastSync}</small>
          </div>
          <div className="identity-stats-grid">
            <div><span className="stat-accent teal"><Building2 size={17} /></span><strong>{SUBSIDIARIES.length}</strong><small>家成员公司</small></div>
            <div><span className="stat-accent blue"><Workflow size={17} /></span><strong>{ORG_TREE.length}</strong><small>纳管组织</small></div>
            <div><span className="stat-accent amber"><Users size={17} /></span><strong>{formatNumber(totalStaff)}</strong><small>在职人员</small></div>
            <div><span className="stat-accent purple"><ShieldCheck size={17} /></span><strong>5</strong><small>今日权限联动</small></div>
          </div>
        </div>
        <div className="identity-sync-card">
          <div className="sync-ring-wrap">
            <div className="sync-ring"><Check size={25} /></div>
          </div>
          <div>
            <strong>北森 AnyConnect 连接正常</strong>
            <p>组织人员同步与单点登录集成已启用，最近一次校验通过。</p>
          </div>
          <button className="btn btn-primary btn-sm" type="button" onClick={runSync} disabled={syncing}>
            {syncing ? <LoaderCircle size={15} className="spin" /> : <RefreshCw size={15} />}
            {syncing ? '同步中…' : '立即同步'}
          </button>
        </div>
      </div>

      <div className="identity-connections">
        <div className="card connection-card">
          <div className="connection-head">
            <div className="connection-brand beisen">北</div>
            <div>
              <div className="connection-title"><h2>北森 AnyConnect</h2><Badge tone="success" dot>已连接</Badge></div>
              <p>组织与人员主数据同步</p>
            </div>
            <button className="text-link" type="button" onClick={scrollToLogs}>同步记录 <ArrowRight size={14} /></button>
          </div>
          <div className="connection-detail-grid">
            <div><span>同步范围</span><strong>组织 · 部门 · 岗位 · 人员</strong></div>
            <div><span>同步策略</span><strong>每 15 分钟增量 / 每日全量校验</strong></div>
            <div><span>最近成功</span><strong>{state.lastSync}</strong></div>
            <div><span>同步结果</span><strong className="text-green">{formatNumber(totalStaff)} 人一致，0 个冲突</strong></div>
          </div>
          <div className="connection-tags">
            <span><Check size={13} /> 入职 / 调岗 / 离职事件联动</span>
            <span><Check size={13} /> 岗位与角色映射</span>
            <span><Check size={13} /> 离职自动回收权限</span>
          </div>
          <div className="connection-bar">
            <span>组织数据完整度</span>
            <ProgressBar value={100} tone="teal" />
            <strong>100%</strong>
          </div>
        </div>

        <div className="card connection-card">
          <div className="connection-head">
            <div className="connection-brand sso"><Fingerprint size={23} /></div>
            <div>
              <div className="connection-title"><h2>集团统一单点登录</h2><Badge tone="success" dot>已启用</Badge></div>
              <p>OIDC · 授权码模式 + PKCE</p>
            </div>
            <button className="text-link" type="button" onClick={() => setSsoOpen(true)}>查看配置 <ArrowRight size={14} /></button>
          </div>
          <div className="sso-metrics">
            <div><span>登录成功率</span><strong>99.98<small>%</small></strong></div>
            <div><span>今日登录</span><strong>2,418<small>次</small></strong></div>
            <div><span>平均认证耗时</span><strong>184<small>ms</small></strong></div>
          </div>
          <div className="sso-flow-mini">
            <span className="sso-node"><UserRound size={15} /> 用户</span>
            <ChevronRight size={14} />
            <span className="sso-node"><Fingerprint size={15} /> 集团 SSO</span>
            <ChevronRight size={14} />
            <span className="sso-node"><BadgeCheck size={15} /> KMQCMP 会话</span>
          </div>
          <div className="connection-bar">
            <span>统一认证覆盖率</span>
            <ProgressBar value={100} tone="teal" />
            <strong>100%</strong>
          </div>
        </div>
      </div>

      <div className="identity-directory-grid">
        <div className="card org-tree-card">
          <div className="card-head-row compact-head">
            <div>
              <span className="section-kicker">Organization</span>
              <h2>组织架构</h2>
              <p>点击组织或部门，右侧查看对应人员</p>
            </div>
            <Badge tone="outline">{ORG_TREE.length} 个一级组织</Badge>
          </div>
          <div className="search-field org-search-field">
            <Search size={15} />
            <input
              value={orgQuery}
              onChange={(event) => setOrgQuery(event.target.value)}
              placeholder="搜索子公司或部门"
              aria-label="搜索组织"
            />
            <span className="org-search-count">{filteredOrgs.length} / {ORG_TREE.length}</span>
          </div>
          <div className="org-tree">
            {filteredOrgs.length === 0 && (
              <div className="org-empty">未找到匹配的组织，请尝试其他关键字。</div>
            )}
            {filteredOrgs.map((org) => {
              const hasChildren = (org.children?.length ?? 0) > 0;
              const isExpanded = orgQuery.trim().length > 0 || expanded.includes(org.name);
              const isSelected = selectedNode === org.name;
              return (
                <div className="org-node" key={org.name}>
                  <div className={cx('org-row', isSelected && 'is-selected')}>
                    {hasChildren ? (
                      <button
                        type="button"
                        className="org-toggle"
                        onClick={() => toggleOrg(org.name)}
                        aria-label={`${isExpanded ? '收起' : '展开'}${org.name}`}
                        aria-expanded={isExpanded}
                      >
                        <ChevronRight size={15} className={isExpanded ? 'is-expanded' : ''} />
                      </button>
                    ) : (
                      <span className="org-toggle org-toggle-spacer" aria-hidden="true" />
                    )}
                    <button
                      type="button"
                      className="org-name-btn"
                      onClick={() => setSelectedNode(isSelected ? null : org.name)}
                    >
                      <span className="org-icon"><Building2 size={15} /></span>
                      <span>
                        <strong>{org.name}</strong>
                        <small>{hasChildren ? `${org.children?.length ?? 0} 个下属组织` : '成员公司'}</small>
                      </span>
                    </button>
                    <span className="org-count">{formatNumber(org.count)}</span>
                  </div>
                  {isExpanded && org.children && (
                    <div className="org-children">
                      {org.children.map((child) => (
                        <button
                          type="button"
                          key={child.name}
                          className={cx('org-child-row', selectedNode === child.name && 'is-selected')}
                          onClick={() => setSelectedNode(selectedNode === child.name ? null : child.name)}
                        >
                          <span className="org-branch" />
                          <span>{child.name}</span>
                          <small>{child.count}</small>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <div className="tree-foot">
            <span><CheckCircle2 size={14} /> 已同步北森组织架构</span>
            <span>最近同步于 {state.lastSync.split(' ')[1]}</span>
          </div>
        </div>

        <div className="card staff-card">
          <div className="card-head-row compact-head">
            <div>
              <span className="section-kicker">People directory</span>
              <h2>人员目录 <span className="staff-scope">{selectedNode ?? '全部组织'}</span></h2>
              <p>组织、岗位与角色信息同步自北森；此列表为演示数据。</p>
            </div>
            {selectedNode && (
              <button className="text-link small" type="button" onClick={() => setSelectedNode(null)}>查看全部</button>
            )}
          </div>
          <div className="staff-toolbar">
            <div className="search-field">
              <Search size={15} />
              <input
                value={staffQuery}
                onChange={(event) => setStaffQuery(event.target.value)}
                placeholder="搜索姓名、部门或角色"
                aria-label="搜索人员"
              />
            </div>
            <span className="staff-count">{filteredStaff.length} 人</span>
          </div>
          {filteredStaff.length === 0 ? (
            <EmptyState icon={<Users size={21} />} title="当前范围内暂无演示人员" description="换一个组织或清除搜索条件再试。" />
          ) : (
            <div className="table-wrap staff-table-wrap">
              <table className="data-table staff-table">
                <thead>
                  <tr><th>人员</th><th>组织 / 部门</th><th>角色</th><th>状态</th><th>最近同步</th></tr>
                </thead>
                <tbody>
                  {filteredStaff.map((person, index) => (
                    <tr key={person.id}>
                      <td>
                        <div className="staff-person">
                          <Avatar name={person.name} size={32} color={['#dff5f2', '#e6f8f5', '#fef0dc', '#d2f1ec'][index % 4]} />
                          <div><strong>{person.name}</strong><small>{person.id}</small></div>
                        </div>
                      </td>
                      <td><strong className="staff-org">{person.org}</strong><small>{person.department}</small></td>
                      <td><span className="staff-role">{person.role}</span></td>
                      <td>
                        <Badge tone={person.status === '在职' ? 'success' : person.status === '调岗中' ? 'warning' : 'muted'} dot>
                          {person.status}
                        </Badge>
                      </td>
                      <td><span className="staff-sync"><Clock3 size={13} /> {person.lastSync}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="staff-foot">
            <LockKeyhole size={14} /> 人员调岗或离职后，关联应用授权与接口权限将自动更新
          </div>
        </div>
      </div>

      <div className="card permission-card">
        <div className="card-head-row permission-head">
          <div>
            <span className="section-kicker">Unified permission model</span>
            <h2>统一权限模型</h2>
            <p>三个维度共同决定一次访问是否成立。功能权限管“入口”，数据权限管“范围”，接口权限管“能力”。</p>
          </div>
          <Badge tone="outline">平台统一维护</Badge>
        </div>
        <div className="permission-dimensions">
          {PERMISSION_DIMENSIONS.map((dimension) => {
            const Icon = dimension.icon;
            return (
              <div className={`permission-dimension dimension-${dimension.tone}`} key={dimension.title}>
                <div className="dimension-head">
                  <span className="dimension-icon"><Icon size={19} /></span>
                  <div><strong>{dimension.title}</strong><small>{dimension.subtitle}</small></div>
                </div>
                <p>{dimension.desc}</p>
                <div className="dimension-examples">
                  {dimension.examples.map((example) => <span key={example}><Check size={12} /> {example}</span>)}
                </div>
              </div>
            );
          })}
        </div>

        <div className="role-matrix-wrap">
          <div className="role-matrix-title">
            <div><strong>角色与能力</strong><small>功能权限的默认配置，可按组织进一步收窄</small></div>
            <span>当前演示身份：平台管理员</span>
          </div>
          <div className="table-wrap">
            <table className="data-table role-matrix">
              <thead>
                <tr>
                  <th>角色</th>
                  {ROLE_CAPABILITIES.map((cap) => <th key={cap}>{cap}</th>)}
                </tr>
              </thead>
              <tbody>
                {ROLE_MATRIX.map((row) => (
                  <tr key={row.role} className={row.role === '平台管理员' ? 'is-current-role' : ''}>
                    <td><strong>{row.role}</strong><small>{row.desc}</small></td>
                    {row.capabilities.map((allowed, index) => (
                      <td key={ROLE_CAPABILITIES[index]}>
                        {allowed ? <span className="cap-yes"><Check size={14} /></span> : <span className="cap-no"><Minus size={14} /></span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lifecycle-rule-row">
          <div className="lifecycle-rule-label"><Workflow size={17} /><span><strong>入转调离联动</strong><small>组织事件驱动权限变化</small></span></div>
          {LIFECYCLE_RULES.map((rule) => {
            const Icon = rule.icon;
            return (
              <div className="lifecycle-item" key={rule.event}>
                <span className="lifecycle-event">{rule.event}</span>
                <div><strong>{rule.title}</strong><p>{rule.detail}</p></div>
                <Icon size={17} />
              </div>
            );
          })}
        </div>
      </div>

      <div className="card sync-log-card" ref={logRef}>
        <div className="card-head-row compact-head">
          <div>
            <span className="section-kicker">Sync log</span>
            <h2>最近同步记录</h2>
            <p>北森 AnyConnect 与统一身份认证的最近操作轨迹。</p>
          </div>
          <button className="btn btn-ghost btn-sm" type="button" onClick={runSync} disabled={syncing}>
            {syncing ? <LoaderCircle size={14} className="spin" /> : <RefreshCw size={14} />} {syncing ? '正在同步' : '手动同步'}
          </button>
        </div>
        <div className="sync-log-list">
          {state.syncLogs.map((log) => (
            <div className="sync-log-row" key={log.id}>
              <span className={cx('sync-log-dot', log.status === 'warning' && 'warning')}>{log.status === 'warning' ? '!' : <Check size={12} />}</span>
              <div className="sync-log-main">
                <strong>{log.title}</strong>
                <p>{log.detail}</p>
              </div>
              <span className="sync-log-type">{log.type}</span>
              <time>{log.time}</time>
            </div>
          ))}
        </div>
      </div>

      <Modal open={ssoOpen} onClose={() => setSsoOpen(false)} title="集团统一单点登录配置" subtitle="该配置由集团信息中心统一维护，应用侧仅需使用标准 OIDC 接入。" size="md">
        <div className="sso-config">
          <div className="sso-config-status"><span><CheckCircle2 size={18} /></span><div><strong>SSO 集成已启用</strong><p>最近一次健康检查：2026-12-24 09:30，响应 184 ms</p></div><Badge tone="success" dot>正常</Badge></div>
          <div className="config-grid">
            <div><span>协议</span><strong>OpenID Connect · Authorization Code + PKCE</strong></div>
            <div><span>签发方</span><code>https://sso.kmqcmp.group/oidc</code></div>
            <div><span>统一登录入口</span><code>https://sso.kmqcmp.group/login</code></div>
            <div><span>回调地址</span><code>https://portal.kmqcmp.group/sso/callback</code></div>
            <div><span>用户唯一标识</span><strong>北森员工 ID（sub）</strong></div>
            <div><span>会话有效期</span><strong>8 小时 · 支持单点登出</strong></div>
          </div>
          <div className="info-callout teal"><ShieldCheck size={17} /><div><strong>一次登录，访问全部已授权应用</strong><p>北森组织身份作为唯一主数据来源；登录成功后，平台依据人员角色和数据范围动态展示应用与数据。</p></div></div>
        </div>
        <div className="help-actions"><button className="btn btn-primary" type="button" onClick={() => setSsoOpen(false)}>知道了</button></div>
      </Modal>
    </div>
  );
}
