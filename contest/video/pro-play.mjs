const PORT = 9227;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const t0 = Date.now();
const mark = (label) => console.log(`${((Date.now() - t0) / 1000).toFixed(1)}s ${label}`);

const targets = await fetch(`http://127.0.0.1:${PORT}/json`).then((r) => r.json());
const page = targets.find((t) => t.type === 'page');
if (!page) throw new Error('No page target');

const ws = new WebSocket(page.webSocketDebuggerUrl);
let seq = 0;
const pending = new Map();
ws.onmessage = (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg);
    pending.delete(msg.id);
  }
};
await new Promise((resolve) => { ws.onopen = resolve; });
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++seq;
  pending.set(id, (m) => (m.error ? reject(new Error(m.error.message)) : resolve(m)));
  ws.send(JSON.stringify({ id, method, params }));
});
const evaluate = async (expression) => {
  const reply = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (reply.result?.exceptionDetails) throw new Error(reply.result.exceptionDetails.text || 'evaluate failed');
  return reply.result?.result?.value;
};
const clickText = (selector, text) => evaluate(`(() => {
  const nodes = [...document.querySelectorAll(${JSON.stringify(selector)})];
  const target = nodes.find((n) => (n.textContent || '').includes(${JSON.stringify(text)}));
  if (!target) return false;
  target.click();
  return true;
})()`);
const clickSelector = (selector) => evaluate(`(() => {
  const n = document.querySelector(${JSON.stringify(selector)});
  if (!n) return false;
  n.click();
  return true;
})()`);
const setValue = (selector, value) => evaluate(`(() => {
  const n = document.querySelector(${JSON.stringify(selector)});
  if (!n) return false;
  const proto = n instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(n, ${JSON.stringify(value)});
  n.dispatchEvent(new Event('input', { bubbles: true }));
  n.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
})()`);
const slowScroll = (selector, ms = 1200) => evaluate(`new Promise((resolve) => {
  const n = document.querySelector(${JSON.stringify(selector)});
  if (!n) return resolve(false);
  const rect = n.getBoundingClientRect();
  const target = window.scrollY + rect.top - window.innerHeight / 2 + rect.height / 2;
  const start = window.scrollY;
  const begin = performance.now();
  const step = (t) => {
    const k = Math.min(1, (t - begin) / ${ms});
    const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    window.scrollTo(0, start + (target - start) * e);
    if (k < 1) requestAnimationFrame(step); else resolve(true);
  };
  requestAnimationFrame(step);
})`);
const spaNavigate = (route) => evaluate(`(() => {
  history.pushState({}, '', ${JSON.stringify(route)});
  window.dispatchEvent(new PopStateEvent('popstate'));
  return true;
})()`);
const slowScrollText = (text, ms = 1400) => evaluate(`new Promise((resolve) => {
  const nodes = [...document.querySelectorAll('h2, h3, section, div')];
  const target = nodes.find((n) => (n.textContent || '').trim().startsWith(${JSON.stringify(text)}));
  if (!target) return resolve(false);
  const rect = target.getBoundingClientRect();
  const y = window.scrollY + rect.top - window.innerHeight * 0.22;
  const start = window.scrollY;
  const begin = performance.now();
  const step = (t) => {
    const k = Math.min(1, (t - begin) / ${ms});
    const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    window.scrollTo(0, start + (y - start) * e);
    if (k < 1) requestAnimationFrame(step); else resolve(true);
  };
  requestAnimationFrame(step);
})`);

await send('Page.bringToFront');
await sleep(2200);
mark('view:modal');

await sleep(3000);
await clickText('dialog a', '先读法规与信');
await sleep(1000);
mark('view:letter');
await sleep(1400);
await slowScrollText('二、第一步不是工具，是法规', 1500);
await sleep(3200);

await clickText('.nav-item', '系统课程');
await sleep(2200);
mark('view:courses');
await sleep(2200);
await clickText('a', '开始学习');
await sleep(2400);
mark('view:lesson');
await slowScroll('.checkpoint', 1300);
await sleep(2200);

await spaNavigate('/labs/lab-crypto');
await sleep(2400);
mark('view:lab');
const guestToken = await evaluate('document.querySelector(".sim-token")?.value || ""');
if (guestToken) {
  await setValue('.tool-textarea', guestToken);
  await sleep(500);
  await clickText('.tool-op', 'Base64 解码');
  await sleep(1400);
}
await setValue('.sim-token', 'dXNlcj1hbGljZSZyb2xlPWFkbWluJmV4cD0xNzk2MDAwMDAw');
await sleep(600);
await clickText('button', '导出报表');
await sleep(1800);
await setValue('#flag-input', 'flag{base64_is_not_encryption}');
await sleep(700);
await clickText('button', '验证');
await sleep(3200);
mark('view:lab-flag');

await spaNavigate('/bank?topic=crypto');
await sleep(2400);
mark('view:bank');
await sleep(5600);

await clickSelector('.theme-trigger');
await sleep(1000);
await clickText('.theme-card', '赛博');
await sleep(1400);
await clickText('button', '完成');
await sleep(900);
mark('view:theme');

await clickText('.nav-item', '训练档案');
await sleep(2200);
await slowScroll('.profile-backup', 1300);
await sleep(3400);
mark('view:backup');

await spaNavigate('/mission');
await sleep(4800);
mark('view:mission');
await sleep(4000);

await spaNavigate('/career');
await sleep(2600);
mark('view:career');
await sleep(5200);

await clickText('.nav-item', '作战台');
await sleep(2800);
mark('view:dashboard');
await sleep(6500);

await sleep(800);
mark('done');
ws.close();
