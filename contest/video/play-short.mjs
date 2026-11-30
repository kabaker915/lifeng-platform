const PORT = 9226;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const targets = await fetch(`http://127.0.0.1:${PORT}/json`).then((response) => response.json());
const page = targets.find((target) => target.type === 'page');
if (!page) throw new Error('No page target');

const ws = new WebSocket(page.webSocketDebuggerUrl);
let seq = 0;
const pending = new Map();
ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    pending.get(message.id)(message);
    pending.delete(message.id);
  }
};
await new Promise((resolve) => { ws.onopen = resolve; });
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++seq;
  pending.set(id, (message) => (message.error ? reject(new Error(message.error.message)) : resolve(message)));
  ws.send(JSON.stringify({ id, method, params }));
});
const evaluate = async (expression) => {
  const reply = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (reply.result?.exceptionDetails) throw new Error(reply.result.exceptionDetails.text || 'evaluate failed');
  return reply.result?.result?.value;
};
const clickText = async (selector, text) => evaluate(`(() => {
  const nodes = [...document.querySelectorAll(${JSON.stringify(selector)})];
  const target = nodes.find((node) => (node.textContent || '').includes(${JSON.stringify(text)}));
  if (!target) return false;
  target.click();
  return true;
})()`);
const clickSelector = async (selector) => evaluate(`(() => {
  const node = document.querySelector(${JSON.stringify(selector)});
  if (!node) return false;
  node.click();
  return true;
})()`);
const setValue = async (selector, value) => evaluate(`(() => {
  const node = document.querySelector(${JSON.stringify(selector)});
  if (!node) return false;
  const proto = node instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
  setter.call(node, ${JSON.stringify(value)});
  node.dispatchEvent(new Event('input', { bubbles: true }));
  node.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
})()`);
const scrollTo = async (selector) => evaluate(`(() => {
  const node = document.querySelector(${JSON.stringify(selector)});
  if (!node) return false;
  node.scrollIntoView({ behavior: 'smooth', block: 'center' });
  return true;
})()`);
const spaNavigate = async (route) => evaluate(`(() => {
  history.pushState({}, '', ${JSON.stringify(route)});
  window.dispatchEvent(new PopStateEvent('popstate'));
  return true;
})()`);

const started = Date.now();
await send('Page.bringToFront');
await sleep(2400);

// 1. 法规弹窗 -> 法规与信
await clickText('dialog a', '先读法规与信');
await sleep(2400);

// 2. 系统课程 -> 第一课 -> 检查点
await clickText('.nav-item', '系统课程');
await sleep(1500);
await clickText('a', '开始学习');
await sleep(1600);
await scrollTo('.checkpoint');
await sleep(1400);

// 3. 靶场 -> 密码学靶场
await spaNavigate('/labs/lab-crypto');
await sleep(2000);

const guestToken = await evaluate('document.querySelector(".sim-token")?.value || ""');
if (guestToken) {
  await setValue('.tool-textarea', guestToken);
  await sleep(250);
  await clickText('.tool-op', 'Base64 解码');
  await sleep(1100);
}
await setValue('.sim-token', 'dXNlcj1hbGljZSZyb2xlPWFkbWluJmV4cD0xNzk2MDAwMDAw');
await sleep(250);
await clickText('button', '导出报表');
await sleep(1300);
await setValue('#flag-input', 'flag{base64_is_not_encryption}');
await sleep(350);
await clickText('button', '验证');
await sleep(1800);

// 4. 题库与工具
await spaNavigate('/bank?topic=crypto');
await sleep(1800);

// 5. 六套配色 -> 赛博
await clickSelector('.theme-trigger');
await sleep(700);
await clickText('.theme-card', '赛博');
await sleep(1100);
await clickText('button', '完成');
await sleep(700);

// 6. 训练档案 -> 本地档案
await clickText('.nav-item', '训练档案');
await sleep(1500);
await scrollTo('.profile-backup');
await sleep(2000);

// 7. 作战台收尾
await clickText('.nav-item', '作战台');
await sleep(2200);

console.log(`actions finished in ${Math.round((Date.now() - started) / 1000)}s`);
ws.close();
