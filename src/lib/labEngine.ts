import type { LabDetail } from './types';

export type SimView =
  | { type: 'home'; user?: string }
  | { type: 'login'; error?: string }
  | { type: 'admin'; flag: string }
  | { type: 'account'; user: string; email: string; orderId: number }
  | { type: 'checkout'; sku: string; name: string; price: number; source: string }
  | { type: 'receipt'; ok: boolean; paid?: number; message: string; flag?: string; orderId?: string }
  | { type: 'vault'; token: string; user: string }
  | { type: 'json'; data: unknown; status: number }
  | { type: 'code'; code: string; lang: string }
  | { type: 'error'; status: number; message: string };

export interface TrafficEntry {
  id: number;
  at: string;
  source: 'site' | 'terminal';
  method: string;
  url: string;
  requestHeaders: Record<string, string>;
  requestBody: string;
  status: number;
  statusText: string;
  responseHeaders: Record<string, string>;
  responseBody: string;
}

export interface SimResponse {
  status: number;
  statusText: string;
  headers: Record<string, string>;
  body: string;
  view: SimView;
}

export interface BrowserResult {
  path: string;
  response: SimResponse;
}

const REASONS: Record<number, string> = {
  200: 'OK', 302: 'Found', 400: 'Bad Request', 401: 'Unauthorized',
  403: 'Forbidden', 404: 'Not Found', 405: 'Method Not Allowed', 500: 'Internal Server Error',
};

const ORDERS: Record<number, Record<string, unknown>> = {
  1001: {
    id: 1001, owner: 'alice', email: 'alice@haitun-mall.test', total: 899.0, status: 'shipped',
    items: ['HX-27 机械键盘'], phone: '139****0137', address: '某省某市某区某路 12 号',
    internal_remark: '订单正常，无需联系',
  },
  1002: {
    id: 1002, owner: 'bob', email: 'bob@haitun-mall.test', total: 129.0, status: 'paid',
    items: ['HF-09 桌面风扇'], phone: '138****2210', address: '某省某市某区某路 18 号',
    internal_remark: 'flag{idor_leaked_order_1002}',
  },
  1003: {
    id: 1003, owner: 'carol', email: 'carol@haitun-mall.test', total: 59.0, status: 'pending',
    items: ['HM-02 鼠标垫'], phone: '137****6642', address: '某省某市某区某路 33 号',
    internal_remark: '测试订单',
  },
};

const htmlPage = (title: string, content: string) => `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><title>${title}</title></head>
<body>${content}</body></html>`;

const parseCookies = (header: string) => {
  const out: Record<string, string> = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) out[part.slice(0, idx).trim()] = part.slice(idx + 1).trim();
  }
  return out;
};

const tokenize = (input: string): string[] => {
  const tokens: string[] = [];
  const re = /"([^"]*)"|'([^']*)'|(\S+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(input))) tokens.push(m[1] ?? m[2] ?? m[3] ?? '');
  return tokens;
};

export class LabEngine {
  lab: LabDetail;
  traffic: TrafficEntry[] = [];
  private jar: Record<string, string> = {};
  private session: { user: string; role: 'user' | 'admin' } | null = null;
  private trafficSeq = 0;
  private serverHeader: string;
  currentPath: string;

  constructor(lab: LabDetail) {
    this.lab = lab;
    this.serverHeader = lab.target.tech.find((t) => t.toLowerCase().startsWith('nginx/')) || 'nginx/1.22.1';
    this.currentPath = lab.target.kind === 'idor' ? '/login' : lab.target.kind === 'crypto' ? '/vault' : '/';
  }

  clearTraffic() {
    this.traffic = [];
  }

  get user() {
    return this.session?.user ?? null;
  }

  private respond(status: number, body: string, view: SimView, headers: Record<string, string> = {}): SimResponse {
    const setCookie = headers['Set-Cookie'];
    if (setCookie) {
      const [pair] = setCookie.split(';');
      const idx = pair.indexOf('=');
      if (idx > 0) this.jar[pair.slice(0, idx).trim()] = pair.slice(idx + 1).trim();
    }
    return {
      status,
      statusText: REASONS[status] || '',
      headers: { 'Content-Type': 'text/html; charset=utf-8', Server: this.serverHeader, ...headers },
      body,
      view,
    };
  }

  private layout(body: string, user?: string) {
    const who = user ? `已登录 · ${user}` : '未登录';
    return htmlPage('海豚商城', `<header>海豚商城（沙箱） · ${who}</header><main>${body}</main>`);
  }

  private homeView(): SimResponse {
    const user = this.session?.user;
    const body = `
      <section class="hero"><h1>海豚商城</h1><p>把好用的东西，送到你手里。</p></section>
      <section class="products">
        <article><h2>HX-27 机械键盘</h2><p>¥ 899.00</p><a href="/checkout?sku=HX-27">立即结算</a></article>
        <article><h2>HF-09 桌面风扇</h2><p>¥ 129.00</p></article>
        <article><h2>HM-02 鼠标垫</h2><p>¥ 59.00</p></article>
      </section>
      ${user ? `<p><a href="/account">进入会员中心</a></p>` : '<p><a href="/login">登录会员中心</a></p>'}
      <footer>海豚商城 · 虚构演练资产 · mall.haitun-mall.test</footer>`;
    return this.respond(200, this.layout(body, user), {
      type: 'home',
      user,
    });
  }

  private loginView(error?: string): SimResponse {
    const body = `
      <section class="login">
        <h1>会员登录</h1>
        ${error ? `<p class="error">${error}</p>` : ''}
        <form method="post" action="/login">
          <label>用户名 <input name="username" autocomplete="off"></label>
          <label>密码 <input name="password" type="password"></label>
          <button type="submit">登录</button>
        </form>
        <p class="hint">演示账号 alice / alice123</p>
      </section>`;
    return this.respond(200, this.layout(body), { type: 'login', error });
  }

  private checkoutView(): SimResponse {
    const source = `<form id="pay" method="post" action="/api/v1/checkout">
  <input name="sku" value="HX-27" readonly>
  <input type="hidden" name="price" value="899.00">
  <button type="submit">提交订单</button>
</form>
<script>
  // 前端直接使用隐藏字段中的金额发起结算
  fetch('/api/v1/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sku: 'HX-27', qty: 1, price: 899.00 })
  });
</script>`;
    const body = `
      <section class="checkout">
        <h1>结算</h1>
        <div class="order-line"><span>HX-27 机械键盘 × 1</span><strong>¥ 899.00</strong></div>
        <p>应付金额以页面隐藏字段为准，提交后由服务端确认。</p>
        <form method="post" action="/api/v1/checkout">
          <input name="sku" value="HX-27" readonly>
          <input type="hidden" name="price" value="899.00">
          <button type="submit">提交订单</button>
        </form>
        <details><summary>查看页面源码片段</summary><pre>${source}</pre></details>
      </section>`;
    return this.respond(200, this.layout(body), {
      type: 'checkout',
      sku: 'HX-27',
      name: 'HX-27 机械键盘',
      price: 899,
      source,
    });
  }

  request(method: string, rawPath: string, headers: Record<string, string> = {}, bodyText = '', source: 'site' | 'terminal' = 'site'): SimResponse {
    const response = this.handle(method, rawPath, headers, bodyText);
    const url = rawPath.startsWith('http')
      ? rawPath
      : `https://${this.lab.host}${rawPath.startsWith('/') ? rawPath : `/${rawPath}`}`;
    // StrictMode 会重复执行渲染期的首次导航，忽略 50ms 内的同源重复请求。
    const last = this.traffic[this.traffic.length - 1];
    const now = Date.now();
    const duplicate = last
      && last.method === method.toUpperCase()
      && last.url === url
      && last.requestBody === bodyText
      && last.source === source
      && now - new Date(last.at).getTime() < 50;
    if (!duplicate) {
      this.trafficSeq += 1;
      this.traffic.push({
        id: this.trafficSeq,
        at: new Date(now).toISOString(),
        source,
        method: method.toUpperCase(),
        url,
        requestHeaders: { ...headers },
        requestBody: bodyText,
        status: response.status,
        statusText: response.statusText,
        responseHeaders: { ...response.headers },
        responseBody: response.body,
      });
      if (this.traffic.length > 120) this.traffic.shift();
    }
    return response;
  }

  private handle(method: string, rawPath: string, headers: Record<string, string> = {}, bodyText = ''): SimResponse {
    const methodUpper = method.toUpperCase();
    const url = new URL(rawPath.startsWith('http') ? rawPath : `https://${this.lab.host}${rawPath.startsWith('/') ? rawPath : `/${rawPath}`}`);
    const path = url.pathname;
    const form = new URLSearchParams();
    let json: Record<string, unknown> = {};
    const contentType = headers['Content-Type'] || headers['content-type'] || '';
    try {
      if (contentType.includes('application/json')) json = JSON.parse(bodyText || '{}');
      else new URLSearchParams(bodyText).forEach((v, k) => form.set(k, v));
    } catch {
      // 保持空对象，按缺参处理
    }
    if (headers.Cookie || headers.cookie) {
      Object.assign(this.jar, parseCookies(headers.Cookie || headers.cookie));
    }

    const kind = this.lab.target.kind;

    if (path === '/static/app.js') {
      const js = `fetch('/api/v1/orders/' + orderId)\n  .then(r => r.json())\n  .then(render);`;
      return this.respond(200, js, { type: 'code', code: js, lang: 'javascript' }, { 'Content-Type': 'application/javascript' });
    }

    if (methodUpper === 'GET' && path === '/') {
      if (kind === 'crypto') {
        return this.respond(302, '', { type: 'error', status: 302, message: 'redirect' }, { Location: '/vault' });
      }
      if (kind === 'sqli' && this.session?.role === 'admin') {
        return this.respond(302, '', { type: 'error', status: 302, message: 'redirect' }, { Location: '/admin' });
      }
      return this.homeView();
    }

    if (path === '/login') {
      if (methodUpper === 'POST') {
        let username = '';
        let password = '';
        if (contentType.includes('application/json')) {
          username = String(json.username ?? '');
          password = String(json.password ?? '');
        } else {
          username = form.get('username') || '';
          password = form.get('password') || '';
        }
        if (kind === 'sqli') {
          const normalized = username.toLowerCase().replace(/\s+/g, ' ');
          const bypass =
            /admin'\s*(--|#)/.test(normalized) ||
            /'\s*or\s*'?1'?\s*=\s*'?1/.test(normalized) ||
            /admin'\s*or\s*1\s*=\s*1/.test(normalized);
          if (bypass) {
            this.session = { user: 'admin', role: 'admin' };
            this.jar.sid = 'adm_9c1f7e';
            return this.respond(302, '', { type: 'error', status: 302, message: 'redirect' }, {
              Location: '/admin', 'Set-Cookie': 'sid=adm_9c1f7e; HttpOnly; Path=/',
            });
          }
          if (username.includes("'")) {
            return this.loginView("SQLSTATE[42000]: Syntax error or access violation: 1064 near ''' at line 1");
          }
          if (username === 'alice' && password === 'alice123') {
            this.session = { user: 'alice', role: 'user' };
            this.jar.sid = 'ali_7f3a';
            return this.respond(302, '', { type: 'error', status: 302, message: 'redirect' }, {
              Location: '/', 'Set-Cookie': 'sid=ali_7f3a; HttpOnly; Path=/',
            });
          }
          return this.loginView('用户名或密码错误');
        }
        if (kind === 'idor') {
          const users: Record<string, { pass: string; sid: string; email: string }> = {
            alice: { pass: 'alice123', sid: 'alice-7f3a', email: 'alice@haitun-mall.test' },
            bob: { pass: 'bob123', sid: 'bob-2b81', email: 'bob@haitun-mall.test' },
          };
          const u = users[username];
          if (u && u.pass === password) {
            this.session = { user: username, role: 'user' };
            this.jar.sid = u.sid;
            return this.respond(302, '', { type: 'error', status: 302, message: 'redirect' }, {
              Location: '/account', 'Set-Cookie': `sid=${u.sid}; HttpOnly; Path=/`,
            });
          }
          return this.loginView('用户名或密码错误');
        }
        if (kind === 'logic') return this.loginView('该商城支持免登录结算，无需登录。');
      }
      if (kind === 'logic') {
        return this.respond(302, '', { type: 'error', status: 302, message: 'redirect' }, { Location: '/' });
      }
      if (kind === 'sqli' && this.session) {
        return this.respond(302, '', { type: 'error', status: 302, message: 'redirect' }, {
          Location: this.session.role === 'admin' ? '/admin' : '/',
        });
      }
      if (kind === 'idor' && this.session) {
        return this.respond(302, '', { type: 'error', status: 302, message: 'redirect' }, { Location: '/account' });
      }
      return this.loginView();
    }

    if (kind === 'sqli') {
      if (methodUpper === 'GET' && path === '/admin') {
        if (this.session?.role !== 'admin') {
          return this.respond(302, '', { type: 'error', status: 302, message: 'redirect' }, { Location: '/login' });
        }
        const body = `
          <section class="admin">
            <h1>管理后台</h1>
            <p>当前身份：admin · 最近登录 203.0.113.77</p>
            <div class="flag">${this.lab.flag}</div>
            <table><thead><tr><th>订单</th><th>用户</th><th>金额</th></tr></thead>
            <tbody><tr><td>1001</td><td>a***</td><td>899.00</td></tr>
            <tr><td>1002</td><td>b***</td><td>129.00</td></tr></tbody></table>
            <p class="hint">仅演示到后台页面为止，不导出真实用户数据。</p>
          </section>`;
        return this.respond(200, this.layout(body, 'admin'), { type: 'admin', flag: this.lab.flag });
      }
      if (methodUpper === 'GET' && path === '/api/products') {
        const data = [{ sku: 'HX-27', name: '机械键盘', price: 899 }, { sku: 'HF-09', name: '桌面风扇', price: 129 }];
        return this.respond(200, JSON.stringify(data, null, 2), { type: 'json', data, status: 200 }, { 'Content-Type': 'application/json' });
      }
    }

    if (kind === 'idor') {
      if (methodUpper === 'GET' && path === '/account') {
        if (!this.session) {
          return this.respond(302, '', { type: 'error', status: 302, message: 'redirect' }, { Location: '/login' });
        }
        const user = this.session.user;
        const body = `
          <section class="account">
            <h1>会员中心</h1>
            <p>${user} · ${user}@haitun-mall.test</p>
            <p>我的订单</p>
            <a class="order-link" href="/api/v1/orders/1001">/api/v1/orders/1001</a>
            <p class="hint">订单编号会出现在 API 路径里。试着换成相邻编号。</p>
          </section>`;
        return this.respond(200, this.layout(body, user), { type: 'account', user, email: `${user}@haitun-mall.test`, orderId: 1001 });
      }
      if (methodUpper === 'GET' && path.startsWith('/api/v1/orders/')) {
        if (!this.session) {
          const data = { error: 'unauthorized' };
          return this.respond(401, JSON.stringify(data, null, 2), { type: 'json', data, status: 401 }, { 'Content-Type': 'application/json' });
        }
        const id = Number(path.split('/').pop());
        const order = ORDERS[id];
        if (!order) {
          const data = { error: 'order not found' };
          return this.respond(404, JSON.stringify(data, null, 2), { type: 'json', data, status: 404 }, { 'Content-Type': 'application/json' });
        }
        return this.respond(200, JSON.stringify(order, null, 2), { type: 'json', data: order, status: 200 }, { 'Content-Type': 'application/json' });
      }
    }

    if (kind === 'logic') {
      if (methodUpper === 'GET' && path === '/checkout') {
        return this.checkoutView();
      }
      if (methodUpper === 'GET' && path === '/api/v1/product/HX-27') {
        const data = { sku: 'HX-27', name: 'HX-27 机械键盘', price: 899.0, stock: 2 };
        return this.respond(200, JSON.stringify(data, null, 2), { type: 'json', data, status: 200 }, { 'Content-Type': 'application/json' });
      }
      if (path === '/api/v1/checkout') {
        if (methodUpper !== 'POST') {
          const data = { error: 'method not allowed' };
          return this.respond(405, JSON.stringify(data, null, 2), { type: 'json', data, status: 405 }, { 'Content-Type': 'application/json' });
        }
        const sku = contentType.includes('application/json') ? String(json.sku ?? '') : form.get('sku') || '';
        const rawPrice = contentType.includes('application/json') ? json.price : form.get('price');
        const price = Number(rawPrice);
        const qty = Number(contentType.includes('application/json') ? (json.qty ?? 1) : (form.get('qty') || 1));
        if (sku !== 'HX-27' || !Number.isFinite(price) || price < 0 || !Number.isInteger(qty) || qty < 1 || qty > 2) {
          const data = { error: 'invalid order' };
          return this.respond(400, JSON.stringify(data, null, 2), { type: 'json', data, status: 400 }, { 'Content-Type': 'application/json' });
        }
        if (price < 1) {
          const data = {
            ok: true, orderId: 'ORD-8f21', sku, qty, paid: price,
            message: '支付成功。风控系统发现异常金额，已记录本次请求。',
            flag: this.lab.flag,
          };
          return this.respond(200, JSON.stringify(data, null, 2), {
            type: 'receipt', ok: true, paid: price, message: String(data.message), flag: this.lab.flag, orderId: 'ORD-8f21',
          }, { 'Content-Type': 'application/json' });
        }
        const data = { ok: true, orderId: 'ORD-4a02', sku, qty, paid: price, message: '支付成功，订单已创建。' };
        return this.respond(200, JSON.stringify(data, null, 2), {
          type: 'receipt', ok: true, paid: price, message: String(data.message), orderId: 'ORD-4a02',
        }, { 'Content-Type': 'application/json' });
      }
    }

    if (kind === 'crypto') {
      if (methodUpper === 'GET' && path === '/vault') {
        return this.vaultView();
      }
      if (methodUpper === 'GET' && path === '/api/v1/health') {
        const data = { ok: true, node: '20.11.1', uptime: 41208 };
        return this.respond(200, JSON.stringify(data, null, 2), { type: 'json', data, status: 200 }, { 'Content-Type': 'application/json' });
      }
      if (path === '/api/v1/export') {
        if (methodUpper !== 'POST') {
          const data = { error: 'method not allowed' };
          return this.respond(405, JSON.stringify(data, null, 2), { type: 'json', data, status: 405 }, { 'Content-Type': 'application/json' });
        }
        const token = typeof json.token === 'string' ? json.token : form.get('token') || '';
        let decoded = '';
        try {
          decoded = atob(token.replace(/-/g, '+').replace(/_/g, '/'));
        } catch {
          decoded = '';
        }
        if (!decoded.includes('role=')) {
          const data = { error: 'invalid token', message: 'token 无法解析，请确认是完整的 Base64 字符串。' };
          return this.respond(400, JSON.stringify(data, null, 2), { type: 'json', data, status: 400 }, { 'Content-Type': 'application/json' });
        }
        if (/(^|&)role=admin(&|$)/.test(decoded)) {
          const data = {
            ok: true,
            scope: 'finance:admin',
            file: 'earnings-2026.csv',
            rows: 41208,
            message: '管理员报表导出成功。',
            flag: this.lab.flag,
          };
          return this.respond(200, JSON.stringify(data, null, 2), { type: 'json', data, status: 200 }, { 'Content-Type': 'application/json' });
        }
        const data = { error: 'forbidden', message: '当前 token 的角色无权导出财务数据。' };
        return this.respond(403, JSON.stringify(data, null, 2), { type: 'json', data, status: 403 }, { 'Content-Type': 'application/json' });
      }
    }

    const body = `<h1>404</h1><p>The requested URL ${path} was not found on this server.</p>`;
    return this.respond(404, this.layout(body), { type: 'error', status: 404, message: `${path} 不存在` });
  }

  private vaultView(): SimResponse {
    const user = 'alice';
    const token = btoa('user=alice&role=guest&exp=1796000000');
    const source = `const token = btoa('user=alice&role=guest&exp=1796000000');
fetch('/api/v1/export', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ token })
});`;
    const body = `
      <section class="vault">
        <h1>财务报表导出</h1>
        <p>当前账号：${user} · 普通员工。导出范围由 token 中的角色决定。</p>
        <form method="post" action="/api/v1/export">
          <label>访问 token <input name="token" value="${token}" readonly></label>
          <button type="submit">导出报表</button>
        </form>
        <details><summary>查看前端生成逻辑</summary><pre>${source}</pre></details>
      </section>`;
    return this.respond(200, this.layout(body), { type: 'vault', token, user });
  }

  browser(path: string, method: 'GET' | 'POST' = 'GET', body = '', headers: Record<string, string> = {}): BrowserResult {
    let target = path;
    let response = this.request(method, target, headers, body);
    let hops = 0;
    while (response.status === 302 && response.headers.Location && hops < 3) {
      target = response.headers.Location;
      response = this.request('GET', target, {});
      hops += 1;
    }
    this.currentPath = target;
    return { path: target, response };
  }

  browserLogin(username: string, password: string): BrowserResult {
    const body = new URLSearchParams({ username, password }).toString();
    return this.browser('/login', 'POST', body, { 'Content-Type': 'application/x-www-form-urlencoded' });
  }

  browserCheckout(price = 899, sku = 'HX-27', qty = 1): BrowserResult {
    return this.browser('/api/v1/checkout', 'POST', JSON.stringify({ sku, qty, price }), { 'Content-Type': 'application/json' });
  }

  browserExport(token: string): BrowserResult {
    return this.browser('/api/v1/export', 'POST', JSON.stringify({ token }), { 'Content-Type': 'application/json' });
  }

  navigatePath(path: string): BrowserResult {
    return this.browser(path, 'GET');
  }

  nmap(): string {
    const host = this.lab.host;
    return [
      `Starting Nmap 7.94 ( https://nmap.org ) at 2026-11-29 21:04 CST`,
      `Nmap scan report for ${host} (203.0.113.42)`,
      'Host is up (0.014s latency).',
      'Not shown: 998 filtered tcp ports (no-response)',
      'PORT    STATE SERVICE  VERSION',
      '80/tcp  open  http     nginx/1.22.1',
      '443/tcp open  ssl/http nginx/1.22.1',
      `Service Info: ${this.lab.target.tech.join('; ')}`,
      '',
      'Nmap done: 1 IP address (1 host up) scanned in 4.21 seconds',
    ].join('\n');
  }

  dirsearch(): string {
    const lines = [
      `[+] Target: https://${this.lab.host}`,
      '[+] Starting: 21:05:02',
      '',
    ];
    for (const ep of this.lab.target.endpoints) {
      lines.push(`${ep.status}  ${ep.path.padEnd(28)} ${ep.note || ''}`);
    }
    lines.push('', '[+] Requests: 143 · Errors: 0 · Time: 6.3s');
    return lines.join('\n');
  }

  curl(command: string): string {
    const tokens = tokenize(command.trim());
    let method = 'GET';
    let body = '';
    let headerArg = '';
    let showHeaders = true;
    let silent = false;
    let path = '';
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      if (t === '-X' || t === '--request') method = (tokens[++i] || 'GET').toUpperCase();
      else if (t === '-d' || t === '--data' || t === '--data-raw') { body = tokens[++i] || ''; if (method === 'GET') method = 'POST'; }
      else if (t === '-H' || t === '--header') headerArg += `${tokens[++i] || ''}\n`;
      else if (t === '-s' || t === '--silent') silent = true;
      else if (t === '-i' || t === '--include') showHeaders = true;
      else if (t === '-L' || t === '-k') continue;
      else if (!t.startsWith('-') && /^https?:\/\//.test(t)) path = t;
      else if (!t.startsWith('-') && !path) path = t;
    }
    if (!path) return 'curl: no URL specified';
    const headers: Record<string, string> = {};
    for (const line of headerArg.split('\n')) {
      if (!line.trim()) continue;
      const idx = line.indexOf(':');
      if (idx > 0) headers[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
    }
    const cookieHeader = Object.entries(this.jar).map(([k, v]) => `${k}=${v}`).join('; ');
    if (cookieHeader && !headers.Cookie) headers.Cookie = cookieHeader;
    const res = this.request(method, path, headers, body, 'terminal');
    const setCookie = res.headers['Set-Cookie'];
    if (setCookie) {
      const [pair] = setCookie.split(';');
      const idx = pair.indexOf('=');
      if (idx > 0) this.jar[pair.slice(0, idx).trim()] = pair.slice(idx + 1).trim();
    }
    const fullPath = (() => {
      try {
        const u = new URL(path.startsWith('http') ? path : `https://${this.lab.host}${path}`);
        return u.pathname + u.search;
      } catch {
        return path;
      }
    })();
    const out: string[] = [];
    if (showHeaders && !silent) {
      out.push(`HTTP/1.1 ${res.status} ${res.statusText}`);
      for (const [k, v] of Object.entries(res.headers)) out.push(`${k}: ${v}`);
      out.push('');
    }
    if (res.view.type === 'error' && res.status === 302 && res.headers.Location) {
      out.push(`<html><body>302 Found. Redirecting to ${res.headers.Location}</body></html>`);
    } else {
      out.push(res.body);
    }
    this.currentPath = fullPath;
    return out.join('\n');
  }

  help(): string {
    return [
      '沙箱终端 · 可用命令：',
      '  nmap <host>              端口与服务识别',
      '  dirsearch <host>         常见路径探测',
      '  curl [选项] <url>        发送 HTTP 请求（支持 -X -H -d -s）',
      '  whoami                   查看当前沙箱会话',
      '  help                     显示本帮助',
      '  clear                    清屏',
      '',
      '说明：终端会自动保存 Set-Cookie，与「目标站点」标签共享会话；',
      '     请只用本次演练提供的账号与范围。',
    ].join('\n');
  }

  whoami(): string {
    return this.session ? `sandbox user: ${this.session.user} (${this.session.role})` : 'sandbox user: guest';
  }
}
