import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Home, Lock, RefreshCw } from 'lucide-react';
import type { LabDetail } from '../lib/types';
import { LabEngine, type BrowserResult, type SimResponse } from '../lib/labEngine';

function ProductTile({ sku, name, price, cta }: { sku: string; name: string; price: string; cta?: () => void }) {
  return (
    <article className="sim-product">
      <div className="sim-product-art" aria-hidden="true">
        <span>{sku}</span>
      </div>
      <div className="sim-product-info">
        <h3>{name}</h3>
        <p>¥ {price}</p>
        {cta ? (
          <button type="button" className="sim-btn" onClick={cta}>
            立即结算
          </button>
        ) : (
          <span className="sim-plain">商家自营</span>
        )}
      </div>
    </article>
  );
}

export function TargetSite({ engine, lab, active }: { engine: LabEngine; lab: LabDetail; active: boolean }) {
  const host = lab.host;
  const initialPath = useRef(engine.currentPath).current;
  const [state, setState] = useState<{ path: string; response: SimResponse; addr: string }>(() => {
    const r = engine.navigatePath(initialPath);
    return { path: r.path, response: r.response, addr: `https://${host}${r.path}` };
  });
  const [addrInput, setAddrInput] = useState(state.addr);
  const [navError, setNavError] = useState('');
  const [username, setUsername] = useState(lab.target.kind === 'idor' ? 'alice' : '');
  const [password, setPassword] = useState('');
  const [tokenDraft, setTokenDraft] = useState('');
  const [copied, setCopied] = useState('');
  const prevActive = useRef(active);

  useEffect(() => {
    const view = state.response.view;
    if (view.type === 'vault') setTokenDraft(view.token);
  }, [state.response]);

  const apply = (r: BrowserResult) => {
    setState({ path: r.path, response: r.response, addr: `https://${host}${r.path}` });
    setAddrInput(`https://${host}${r.path}`);
    setNavError('');
  };

  const navigateTo = (raw: string) => {
    const withScheme = raw.startsWith('http') ? raw : `https://${host}${raw.startsWith('/') ? '' : '/'}${raw}`;
    try {
      const u = new URL(withScheme);
      if (u.hostname !== host) {
        setNavError(`沙箱只允许访问 ${host}`);
        return;
      }
      apply(engine.navigatePath(u.pathname + u.search));
    } catch {
      setNavError('地址格式不正确');
    }
  };

  useEffect(() => {
    const justActivated = active && !prevActive.current;
    prevActive.current = active;
    if (justActivated && ['login', 'home'].includes(state.response.view.type)) {
      apply(engine.navigatePath(state.path));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  const copy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      window.setTimeout(() => setCopied(''), 1600);
    } catch {
      setCopied('');
    }
  };

  const flagBlock = (flag: string) => (
    <div className="sim-flag">
      <span className="sim-flag-label">FLAG</span>
      <code>{flag}</code>
      <button type="button" className="sim-copy" onClick={() => copy(flag, 'flag')}>
        {copied === 'flag' ? <Check size={13} /> : <Copy size={13} />}
        {copied === 'flag' ? '已复制' : '复制'}
      </button>
    </div>
  );

  const renderView = () => {
    const view = state.response.view;
    switch (view.type) {
      case 'home':
        return (
          <div className="sim-page">
            <nav className="sim-nav">
              <span className="sim-brand"><span className="sim-brand-mark">海</span> 海豚商城</span>
              <span className="sim-nav-links">
                首页 · 全部商品 · 会员中心
              </span>
              {view.user ? (
                <span className="sim-user">已登录 {view.user}</span>
              ) : (
                <button type="button" className="sim-link" onClick={() => navigateTo('/login')}>
                  登录
                </button>
              )}
            </nav>
            <section className="sim-hero">
              <p className="sim-hero-eyebrow">HAITUN MALL · SANDBOX</p>
              <h1>把好用的东西，送到你手里。</h1>
              <p>本周精选：HX-27 机械键盘，限量两只。</p>
            </section>
            <section className="sim-products">
              <ProductTile
                sku="HX"
                name="HX-27 机械键盘"
                price="899.00"
                cta={lab.target.kind === 'logic' ? () => navigateTo('/checkout?sku=HX-27') : undefined}
              />
              <ProductTile sku="HF" name="HF-09 桌面风扇" price="129.00" />
              <ProductTile sku="HM" name="HM-02 鼠标垫" price="59.00" />
            </section>
            <footer className="sim-footer">海豚商城 · 虚构演练资产 · 所有数据仅用于教学</footer>
          </div>
        );

      case 'login':
        return (
          <div className="sim-page sim-center">
            <form
              className="sim-card sim-login"
              onSubmit={(e) => {
                e.preventDefault();
                if (lab.target.kind === 'logic') return;
                apply(engine.browserLogin(username, password));
              }}
            >
              <span className="sim-brand"><span className="sim-brand-mark">海</span> 海豚商城</span>
              <h1>会员登录</h1>
              {view.error && <p className="sim-error">{view.error}</p>}
              <label>
                用户名
                <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="off" />
              </label>
              <label>
                密码
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
              </label>
              <button type="submit" className="sim-btn sim-btn-primary">登录</button>
              <p className="sim-hint">
                演示账号 {lab.target.kind === 'idor' ? 'alice / alice123' : 'alice / alice123'}
              </p>
            </form>
          </div>
        );

      case 'admin':
        return (
          <div className="sim-page">
            <nav className="sim-nav">
              <span className="sim-brand"><span className="sim-brand-mark">海</span> 管理后台</span>
              <span className="sim-user">admin · 最近登录 203.0.113.77</span>
            </nav>
            <section className="sim-admin">
              <h1>运营概览</h1>
              <p>订单量 41,208 · 活跃用户 12,031</p>
              {flagBlock(view.flag)}
              <table className="sim-table">
                <thead><tr><th>订单</th><th>用户</th><th>金额</th><th>状态</th></tr></thead>
                <tbody>
                  <tr><td>1001</td><td>a***</td><td>899.00</td><td>已发货</td></tr>
                  <tr><td>1002</td><td>b***</td><td>129.00</td><td>已支付</td></tr>
                  <tr><td>1003</td><td>c***</td><td>59.00</td><td>待支付</td></tr>
                </tbody>
              </table>
              <p className="sim-hint">演示到后台页面为止，不导出任何用户数据。</p>
            </section>
          </div>
        );

      case 'account':
        return (
          <div className="sim-page">
            <nav className="sim-nav">
              <span className="sim-brand"><span className="sim-brand-mark">海</span> 会员中心</span>
              <span className="sim-user">{view.user}</span>
            </nav>
            <section className="sim-account">
              <h1>我的账户</h1>
              <dl>
                <div><dt>用户名</dt><dd>{view.user}</dd></div>
                <div><dt>邮箱</dt><dd>{view.email}</dd></div>
                <div><dt>会员等级</dt><dd>普通会员</dd></div>
              </dl>
              <h2>我的订单</h2>
              <button type="button" className="sim-link block mono" onClick={() => navigateTo(`/api/v1/orders/${view.orderId}`)}>
                /api/v1/orders/{view.orderId}
              </button>
              <p className="sim-hint">订单接口以递增数字作为对象编号。</p>
            </section>
          </div>
        );

      case 'checkout':
        return (
          <div className="sim-page">
            <nav className="sim-nav">
              <span className="sim-brand"><span className="sim-brand-mark">海</span> 结算</span>
            </nav>
            <section className="sim-checkout">
              <h1>确认订单</h1>
              <div className="sim-order-line">
                <span>{view.name} × 1</span>
                <strong>¥ 899.00</strong>
              </div>
              <p className="sim-hint">服务端按订单中的金额扣款。金额字段在页面源码里。</p>
              <details className="sim-source">
                <summary>查看页面源码片段</summary>
                <pre>{view.source}</pre>
              </details>
              <button
                type="button"
                className="sim-btn sim-btn-primary"
                onClick={() => apply(engine.browserCheckout(899))}
              >
                提交订单 · ¥ 899.00
              </button>
            </section>
          </div>
        );

      case 'receipt':
        return (
          <div className="sim-page sim-center">
            <section className="sim-card sim-receipt">
              <span className={`sim-receipt-mark ${view.flag ? 'warn' : ''}`}>{view.flag ? '异常' : '完成'}</span>
              <h1>{view.ok ? '支付成功' : '支付失败'}</h1>
              <p>{view.message}</p>
              {view.paid !== undefined && <p className="sim-receipt-paid">实付 ¥ {view.paid.toFixed(2)} · 订单 {view.orderId}</p>}
              {view.flag && flagBlock(view.flag)}
              {!view.flag && <p className="sim-hint">正常价格支付成功。回到结算页，用终端构造一次金额异常的请求。</p>}
            </section>
          </div>
        );

      case 'vault':
        return (
          <div className="sim-page">
            <nav className="sim-nav">
              <span className="sim-brand"><span className="sim-brand-mark">海</span> 财务中台</span>
              <span className="sim-user">报表导出台</span>
            </nav>
            <section className="sim-checkout">
              <h1>财务报表导出</h1>
              <p className="sim-hint">当前账号 {view.user}（普通员工）。服务端按 token 中的 role 决定导出范围。</p>
              <label className="sim-field">
                <span>访问 token</span>
                <textarea
                  className="sim-token"
                  value={tokenDraft}
                  onChange={(e) => setTokenDraft(e.target.value)}
                  spellCheck={false}
                  rows={3}
                />
              </label>
              <button
                type="button"
                className="sim-btn sim-btn-primary"
                onClick={() => apply(engine.browserExport(tokenDraft))}
              >
                导出报表
              </button>
              <details className="sim-source">
                <summary>查看前端生成逻辑</summary>
                <pre>{`const token = btoa('user=alice&role=guest&exp=1796000000');
fetch('/api/v1/export', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ token })
});`}</pre>
              </details>
              <p className="sim-hint">提示：如果 token 只是编码而不是加密，改一个字段再编回去会怎样？</p>
            </section>
          </div>
        );

      case 'json':
        return (
          <div className="sim-json-wrap">
            <div className="sim-json-head">
              <span className={`sim-json-status ${view.status >= 400 ? 'bad' : ''}`}>{view.status}</span>
              <span className="mono">application/json</span>
            </div>
            <pre className="sim-json">{JSON.stringify(view.data, null, 2)}</pre>
          </div>
        );

      case 'code':
        return (
          <div className="sim-json-wrap">
            <div className="sim-json-head"><span className="sim-json-status">{state.response.status}</span><span className="mono">{view.lang}</span></div>
            <pre className="sim-json">{view.code}</pre>
          </div>
        );

      default:
        return (
          <div className="sim-page sim-center">
            <div className="sim-card sim-errorpage">
              <h1>{'status' in view ? view.status : 404}</h1>
              <p>{'message' in view ? view.message : '页面不存在'}</p>
              <button type="button" className="sim-btn" onClick={() => navigateTo('/')}>
                返回首页
              </button>
            </div>
          </div>
        );
    }
  };

  const status = state.response.status;

  return (
    <div className="browser">
      <form
        className="browser-bar"
        onSubmit={(e) => {
          e.preventDefault();
          navigateTo(addrInput);
        }}
      >
        <div className="browser-dots" aria-hidden="true"><span /><span /><span /></div>
        <button type="button" className="browser-home" onClick={() => navigateTo('/')} aria-label="回到首页">
          <Home size={13} />
        </button>
        <span className="browser-url">
          <Lock size={11} />
          <input
            value={addrInput}
            onChange={(e) => setAddrInput(e.target.value)}
            aria-label="目标站点地址"
            spellCheck={false}
          />
        </span>
        <button type="button" className="browser-home" onClick={() => apply(engine.navigatePath(state.path))} aria-label="刷新页面">
          <RefreshCw size={13} />
        </button>
      </form>
      <div className="browser-statusbar">
        <span className={`browser-status ${status >= 400 ? 'bad' : status >= 300 ? 'mid' : ''}`}>{status}</span>
        <span className="mono">{state.response.headers['Content-Type']?.split(';')[0] || 'text/html'}</span>
        <span className="browser-session">会话 {engine.user ?? 'guest'}</span>
        <span className="mono browser-host">{host}</span>
      </div>
      {navError && <div className="browser-alert">{navError}</div>}
      <div className="browser-body">{renderView()}</div>
    </div>
  );
}
