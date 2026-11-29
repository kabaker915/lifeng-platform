import fs from 'node:fs';
import path from 'node:path';

const PORT = 9224;
const BASE = 'http://localhost:5175';
const OUT = 'C:/Users/kabaker/Documents/Qoder/2026-11-29/0e8956db/contest/video/frames';
const FPS = 10;
const MAX_MS = 52000;

fs.mkdirSync(OUT, { recursive: true });
for (const file of fs.readdirSync(OUT)) fs.unlinkSync(path.join(OUT, file));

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
  pending.set(id, (message) => {
    if (message.error) reject(new Error(message.error.message));
    else resolve(message);
  });
  ws.send(JSON.stringify({ id, method, params }));
});

const evaluate = async (expression) => {
  const reply = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (reply.result?.exceptionDetails) throw new Error(reply.result.exceptionDetails.text || 'evaluate failed');
  return reply.result?.result?.value;
};

const navigate = async (route, wait = 2400) => {
  await send('Page.navigate', { url: route.startsWith('http') ? route : `${BASE}${route}` });
  await sleep(wait);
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

await send('Page.enable');
await send('Runtime.enable');

await navigate('/', 3500);
if (!(await evaluate('!!document.querySelector("dialog[open]")'))) {
  await evaluate('localStorage.clear()');
  await send('Page.reload', { ignoreCache: true });
  await sleep(4000);
}

let capturing = true;
let frame = 0;
const startedAt = Date.now();

const capture = (async () => {
  while (capturing && Date.now() - startedAt < MAX_MS) {
    const frameStart = Date.now();
    try {
      const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 88 });
      fs.writeFileSync(path.join(OUT, `frame-${String(frame).padStart(4, '0')}.jpg`), Buffer.from(shot.result.data, 'base64'));
      frame += 1;
    } catch (error) {
      console.error('capture failed', error.message);
    }
    const delay = 1000 / FPS - (Date.now() - frameStart);
    if (delay > 0) await sleep(delay);
  }
})();

await sleep(2600);

// 1. 法规弹窗 -> 读法规与信
await clickText('dialog a', '先读法规与信');
await sleep(4200);

// 2. 系统课程
await navigate('/courses', 2400);
await sleep(1600);
await clickText('a', '开始学习');
await sleep(2400);
await scrollTo('.checkpoint');
await sleep(2200);

// 3. 密码学靶场：解码 -> 篡改 -> 导出 -> Flag
await navigate('/labs/lab-crypto', 2600);
await sleep(1200);
const guestToken = await evaluate('document.querySelector(".sim-token")?.value || ""');
if (guestToken) {
  await setValue('.tool-textarea', guestToken);
  await sleep(400);
  await clickText('.tool-op', 'Base64 解码');
  await sleep(2200);
}
await setValue('.sim-token', 'dXNlcj1hbGljZSZyb2xlPWFkbWluJmV4cD0xNzk2MDAwMDAw');
await sleep(400);
await clickText('button', '导出报表');
await sleep(2200);
await setValue('#flag-input', 'flag{base64_is_not_encryption}');
await sleep(500);
await clickText('button', '验证');
await sleep(2600);

// 4. 题库与工具侧栏
await navigate('/bank?topic=crypto', 2400);
await sleep(2200);

// 5. 六套配色：切到赛博
await clickSelector('.theme-trigger');
await sleep(900);
await clickText('.theme-card', '赛博');
await sleep(1800);
await clickText('button', '完成');
await sleep(900);

// 6. 本地档案
await navigate('/profile', 2400);
await sleep(1200);
await scrollTo('.profile-backup');
await sleep(2800);

// 7. 回到作战台收尾
await navigate('/', 2400);
await sleep(2400);

capturing = false;
await capture;
ws.close();
console.log(`recorded ${frame} frames in ${Math.round((Date.now() - startedAt) / 1000)}s`);
