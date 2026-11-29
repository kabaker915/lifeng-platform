import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Loader2, ShieldCheck } from 'lucide-react';
import { useAuth, useToast } from '../lib/store';
import { SITES_MODE } from '../lib/api';
import { Logo } from '../components/Logo';

const DEMO = { email: 'demo@lifeng.test', password: 'lifeng2026' };

const CAPABILITIES = [
  { title: '系统课程', desc: '四门系统课、二十余节课时，每节配检查点。' },
  { title: '岗位实战', desc: '蓝红双轨、真实业务交付物与可导出的岗位胜任力档案。' },
  { title: '仿真靶场', desc: '浏览器内完成注入、越权、逻辑与编码实验。' },
  { title: '题量训练', desc: '主题题库、错题本与限时模考，随时检验。' },
  { title: '一条龙演练', desc: '从信息收集到合规边界，再到可交付报告。' },
  { title: '挖掘训练', desc: '代码审计挑战，定位漏洞行、利用路径与修复。' },
];

export function Login() {
  const { user, loading, login, register, startGuest } = useAuth();
  const { push } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [nickname, setNickname] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const returnPath = (location.state as { from?: string } | null)?.from || '/';
  const qoderStart = `/__qoder_auth/start?return_path=${encodeURIComponent(returnPath)}`;

  if (!loading && user && !user.isGuest) return <Navigate to="/" replace />;

  const continueAsGuest = async () => {
    setError('');
    setBusy(true);
    try {
      await startGuest();
      navigate(returnPath, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : '游客会话创建失败，请重试');
    } finally {
      setBusy(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') await login(email.trim(), password);
      else await register(nickname.trim(), email.trim(), password);
      push(mode === 'login' ? '已进入工作台' : '训练档案已建立', 'success');
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : '操作失败，请重试');
    } finally {
      setBusy(false);
    }
  };

  const enterDemo = async () => {
    setError('');
    setBusy(true);
    try {
      await login(DEMO.email, DEMO.password);
      push('已进入演示档案', 'success');
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : '演示账号登录失败');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-screen">
      <section className="auth-brand">
        <div className="auth-brand-top">
          <Logo />
          <span className="auth-flag mono">{SITES_MODE ? 'QODER IDENTITY' : 'LOCAL SANDBOX'}</span>
        </div>

        <div className="auth-hero">
          <p className="auth-intro">从零基础到独立作业</p>
          <h1>
            从看懂一个请求，
            <br />
            到独立完成一次
            <span className="nowrap">
              <span className="accent">真实业务</span>。
            </span>
          </h1>
          <p className="auth-lede">
            砺锋把系统课程、岗位实战、仿真靶场、题库和综合演练放进同一个工作台。每次训练都留下可复现的记录，而不是看完就忘的清单。
          </p>

          <ol className="auth-capabilities">
            {CAPABILITIES.map((c, i) => (
              <li key={c.title}>
                <span className="cap-index mono">{String(i + 1).padStart(2, '0')}</span>
                <span className="cap-title">{c.title}</span>
                <span className="cap-desc">{c.desc}</span>
              </li>
            ))}
          </ol>

          <div className="route-signal" aria-hidden="true">
            <div className="route-track">
              {['基础', 'Web 漏洞', '内网身份', '综合作业', '专家化'].map((label) => (
                <div className="route-stop" key={label}>
                  <span className="route-tick" />
                  <span className="route-stop-name">{label}</span>
                </div>
              ))}
            </div>
            <span className="route-caption mono">ROUTE 01 — 05 · 训练闭环</span>
          </div>
        </div>

        <footer className="auth-foot mono">
          {SITES_MODE ? 'QODER 身份 · 虚构资产 · 数据按账号隔离' : '虚构资产 · 浏览器沙箱 · 不连接真实目标'}
        </footer>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          {SITES_MODE ? (
            <>
              <div className="auth-card-head">
                <h2>登录后同步进度</h2>
                <p>不登录也能继续使用；登录后进度按 Qoder 账号保存，并自动合并当前游客记录。</p>
              </div>
              <a className="btn btn-primary btn-block auth-sites-cta" href={qoderStart}>
                <ShieldCheck size={16} />
                使用 Qoder 账号继续
                <ArrowRight size={16} />
              </a>
              <p className="auth-sites-note">
                由 Qoder 完成身份验证，不收集邮箱与密码。若无法登录，可以直接以游客身份使用。
              </p>
              <p className="auth-note">所有演练资产均为虚构域名（.test），仅用于教学。</p>
            </>
          ) : (
            <>
              <div className="auth-tabs" role="tablist" aria-label="账号操作">
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  className={mode === 'login' ? 'is-active' : ''}
                  onClick={() => {
                    setMode('login');
                    setError('');
                  }}
                >
                  登录
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'register'}
                  className={mode === 'register' ? 'is-active' : ''}
                  onClick={() => {
                    setMode('register');
                    setError('');
                  }}
                >
                  注册
                </button>
              </div>

              <div className="auth-card-head">
                <h2>{mode === 'login' ? '登录并保存进度' : '建立账号'}</h2>
                <p>
                  {mode === 'login'
                    ? '不登录也能使用；登录后游客进度会自动合并，并跨设备保存。'
                    : '创建账号后，当前游客进度会自动合并进来。'}
                </p>
              </div>

              <form className="auth-form" onSubmit={submit}>
                {mode === 'register' && (
                  <label className="field">
                    <span className="field-label">昵称</span>
                    <input
                      className="input"
                      value={nickname}
                      onChange={(e) => setNickname(e.target.value)}
                      placeholder="2–20 个字符"
                      autoComplete="nickname"
                      maxLength={20}
                      required
                    />
                  </label>
                )}
                <label className="field">
                  <span className="field-label">邮箱</span>
                  <input
                    className="input"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                    required
                  />
                </label>
                <label className="field">
                  <span className="field-label">
                    密码
                    {mode === 'register' && <span className="field-hint">至少 8 位</span>}
                  </span>
                  <span className="input-wrap">
                    <input
                      className="input"
                      type={showPass ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      minLength={mode === 'register' ? 8 : undefined}
                      required
                    />
                    <button type="button" className="input-eye" onClick={() => setShowPass((v) => !v)} aria-label={showPass ? '隐藏密码' : '显示密码'}>
                      {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </span>
                </label>

                {error && (
                  <p className="form-error" role="alert">
                    {error}
                  </p>
                )}

                <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
                  {busy ? <Loader2 size={16} className="spin" /> : <ArrowRight size={16} />}
                  {mode === 'login' ? '登录' : '创建档案'}
                </button>
              </form>

              {!SITES_MODE && (
                <div className="demo-box">
                  <div className="demo-head">
                    <span className="mono-label">演示档案</span>
                    <span className="demo-meta mono">LV.3 猎手 · 1348 XP</span>
                  </div>
                  <p className="demo-text">
                    已经带着完整训练记录：三个靶场、两个审计挑战、一次完整演练与一份 100 分报告。
                    <br />
                    <span className="mono">demo@lifeng.test / lifeng2026</span>
                    <br />
                    演示档案为固定数据，不合并游客进度。
                  </p>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={enterDemo} disabled={busy}>
                    以演示账号进入
                  </button>
                </div>
              )}

              <p className="auth-note">所有演练资产均为虚构域名（.test），仅用于本地教学。</p>
            </>
          )}

          <div className="auth-guest-zone">
            <span className="auth-guest-divider">或</span>
            <button type="button" className="btn btn-ghost btn-block" onClick={continueAsGuest} disabled={busy}>
              继续以游客身份
            </button>
            <p className="auth-guest-note">游客进度保存在当前浏览器的匿名会话，并自动生成本地快照；可在训练档案导出/导入。</p>
            <Link to="/letter" className="auth-letter-link">
              第一次来？先看看致同学的一封信
              <ArrowRight size={12} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
