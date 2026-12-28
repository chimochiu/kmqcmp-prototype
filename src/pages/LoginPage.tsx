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
import { cx } from '../lib/utils';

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
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [captcha, setCaptcha] = useState('4372');
  const [captchaInput, setCaptchaInput] = useState('');
  const [error, setError] = useState('');
  const [remember, setRemember] = useState(true);

  const from = (location.state as { from?: string } | null)?.from;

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
    const result = login(username.trim(), password);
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

        <p className="kmlas-role-note">
          <ShieldCheck size={13} aria-hidden="true" />
          按账号权限自动进入对应工作台
        </p>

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
