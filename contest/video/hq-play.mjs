const PORT = 9226;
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
const scrollTo = (selector) => evaluate(`(() => {
  const n = document.querySelector(${JSON.stringify(selector)});
  if (!n) return false;
  n.scrollIntoView({ behavior: 'smooth', block: 'center' });
  return true;
})()`);
const spaNavigate = (route) => evaluate(`(() => {
  history.pushState({}, '', ${JSON.stringify(route)});
  window.dispatchEvent(new PopStateEvent('popstate'));
  return true;
})()`);

await send('Page.bringToFront');
await sleep(3000);
mark('modal');

await clickText('dialog a', '先读法规与信');
await sleep(4200);
mark('letter');

await clickText('.nav-item', '系统课程');
await sleep(2800);
await clickText('a', '开始学习');
await sleep(3000);
await scrollTo('.checkpoint');
await sleep(2200);
mark('courses');

await spaNavigate('/labs/lab-crypto');
await sleep(2800);
const guestToken = await evaluate('document.querySelector(".sim-token")?.value || ""');
if (guestToken) {
  await setValue('.tool-textarea', guestToken);
  await sleep(400);
  await clickText('.tool-op', 'Base64 解码');
  await sleep(1400);
}
await setValue('.sim-token', 'dXNlcj1hbGljZSZyb2xlPWFkbWluJmV4cD0xNzk2MDAwMDAw');
await sleep(400);
await clickText('button', '导出报表');
await sleep(1600);
await setValue('#flag-input', 'flag{base64_is_not_encryption}');
await sleep(500);
await clickText('button', '验证');
await sleep(2600);
mark('lab');

await spaNavigate('/bank?topic=crypto');
await sleep(3200);
mark('bank');

await clickSelector('.theme-trigger');
await sleep(1000);
await clickText('.theme-card', '赛博');
await sleep(1400);
await clickText('button', '完成');
await sleep(1200);
mark('theme');

await clickText('.nav-item', '训练档案');
await sleep(2200);
await scrollTo('.profile-backup');
await sleep(3400);
mark('backup');

await spaNavigate('/mission');
await sleep(4200);
mark('mission');

await sleep(1600);
mark('done');
ws.close();
