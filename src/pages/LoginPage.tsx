import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  LockKeyhole,
  RefreshCw,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { BrandMark } from '../components/Layout';
import { useApp } from '../context/AppContext';
import type { UserRole } from '../types';
import { cx } from '../lib/utils';

const ROLE_COPY: Record<UserRole, { label: string; tab: string; detail: string }> = {
  user: {
    label: '普通用户',
    tab: '普通用户登录',
    detail: '上传质控应用，查看应用使用情况与数据接口申请进度。',
  },
  admin: {
    label: '平台管理员',
    tab: '平台管理员登录',
    detail: '管理应用、审批数据授权、查看网关调用与安全审计。',
  },
};

function createCaptcha() {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  return Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

function ParentBrand() {
  return (
    <div className="kmlas-parent-lockup">
      <img
        src={`${import.meta.env.BASE_URL}kingmed-logo.png`}
        alt="金域医学 KingMed Diagnostics"
        width={800}
        height={375}
        draggable={false}
      />
    </div>
  );
}

export function LoginPage() {
  const { login } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [role, setRole] = useState<UserRole>('user');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [captcha, setCaptcha] = useState('4372');
  const [captchaInput, setCaptchaInput] = useState('');
  const [error, setError] = useState('');
  const [remember, setRemember] = useState(true);

  const from = (location.state as { from?: string } | null)?.from;

  const chooseRole = (next: UserRole) => {
    setRole(next);
    setCaptchaInput('');
    setError('');
  };

  const refreshCaptcha = () => {
    setCaptcha(createCaptcha());
    setCaptchaInput('');
    setError('');
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!username.trim()) {
      setError('请输入登录账号');
      return;
    }
    if (!password) {
      setError('请输入登录密码');
      return;
    }
    if (!captchaInput.trim()) {
      setError('请输入验证码');
      return;
    }
    if (captchaInput.trim().toUpperCase() !== captcha) {
      setError('验证码不正确，请重新输入');
      return;
    }
    const result = login(username.trim(), password, role);
    if (!result.ok) {
      setError(result.message ?? '登录失败，请检查后重试。');
      return;
    }
    navigate(from && from !== '/login' ? from : '/', { replace: true });
  };

  return (
    <div className="login-page kmlas-login-page">
      <div className="kmlas-login-scene" aria-hidden="true">
        <img src={`${import.meta.env.BASE_URL}login-background-art-v2.webp`} alt="" draggable={false} />
      </div>

      <header className="kmlas-login-brand">
        <ParentBrand />
        <div className="kmlas-product-lockup">
          <BrandMark />
          <div>
            <h1>KMQCMP <span>集团质控管理平台</span></h1>
            <p>KingMed Quality Control Management Platform</p>
          </div>
        </div>
      </header>

      <main className="login-panel kmlas-login-card">
        <h2 className="sr-only">登录 KMQCMP</h2>
        <div className="kmlas-card-brand">
          <BrandMark />
          <div>
            <strong>KMQCMP</strong>
            <span>集团质控管理平台</span>
          </div>
        </div>

        <div className="login-role-switch kmlas-login-tabs" role="tablist" aria-label="选择登录身份">
          {(Object.keys(ROLE_COPY) as UserRole[]).map((key) => {
            const item = ROLE_COPY[key];
            const active = role === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls="login-form"
                className={cx('login-role-card kmlas-login-tab', active && 'is-active')}
                onClick={() => chooseRole(key)}
              >
                {item.tab}
              </button>
            );
          })}
        </div>
        <p className="login-role-detail sr-only">{ROLE_COPY[role].detail}</p>

        <form className="login-form kmlas-login-form" id="login-form" onSubmit={handleSubmit} noValidate>
          <div className="field-group">
            <label className="sr-only" htmlFor="login-username">登录账号</label>
            <div className="login-input-wrap">
              <UserRound size={17} aria-hidden="true" />
              <input
                id="login-username"
                name="username"
                value={username}
                onChange={(event) => { setUsername(event.target.value); setError(''); }}
                placeholder="请输入账号"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
              />
            </div>
          </div>

          <div className="field-group">
            <label className="sr-only" htmlFor="login-password">登录密码</label>
            <div className="login-input-wrap">
              <LockKeyhole size={17} aria-hidden="true" />
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => { setPassword(event.target.value); setError(''); }}
                placeholder="请输入密码"
                autoComplete="current-password"
              />
              <button
                type="button"
                className="login-eye"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? '隐藏密码' : '显示密码'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div className="field-group">
            <label className="sr-only" htmlFor="login-captcha">验证码</label>
            <div className="kmlas-captcha-row">
              <div className="login-input-wrap">
                <ShieldCheck size={17} aria-hidden="true" />
                <input
                  id="login-captcha"
                  name="captcha"
                  value={captchaInput}
                  onChange={(event) => { setCaptchaInput(event.target.value); setError(''); }}
                  placeholder="验证码"
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                />
              </div>
              <button
                type="button"
                className="kmlas-captcha-code"
                onClick={refreshCaptcha}
                aria-label={`换一张验证码，当前验证码 ${captcha}`}
                title="点击换一张"
              >
                <span className="login-captcha-code" aria-hidden="true">
                  {captcha.split('').map((char, index) => (
                    <span key={`${char}-${index}`} className={`kmlas-captcha-char kmlas-captcha-char-${index}`}>{char}</span>
                  ))}
                </span>
                <RefreshCw className="kmlas-captcha-refresh" size={11} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="login-form-row">
            <label className="login-remember">
              <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} />
              <span>记住密码</span>
            </label>
          </div>

          {error && <div className="form-error login-error" role="alert"><span>!</span>{error}</div>}

          <button
            className="btn btn-primary login-submit"
            type="submit"
            aria-label={`登录，进入${ROLE_COPY[role].label}工作台`}
          >
            登录
          </button>
        </form>
      </main>

      <footer className="ry-login-footer kmlas-login-footer">
        版权所有© 金域医学2025 保留一切权利。粤ICP备16071034号 广州金域医学检验集团股份有限公司
      </footer>
    </div>
  );
}
