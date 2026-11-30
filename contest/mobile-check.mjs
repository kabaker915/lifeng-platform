const PORT = Number(process.argv[2] || 9228);
const BASE = process.argv[3] || 'http://localhost:5175';
const OUT = process.argv[4] || 'C:/Users/kabaker/Documents/Qoder/2026-11-29/0e8956db/contest/screenshots/hq';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fs = await import('node:fs');

const targets = await fetch(`http://127.0.0.1:${PORT}/json`).then((r) => r.json());
const page = targets.find((t) => t.type === 'page');
if (!page) throw new Error('no page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
let seq = 0;
const pending = new Map();
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
};
await new Promise((r) => { ws.onopen = r; });
const send = (method, params = {}) => new Promise((res, rej) => {
  const id = ++seq;
  pending.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m)));
  ws.send(JSON.stringify({ id, method, params }));
});
const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.text);
  return r.result?.result?.value;
};
const shot = async (name) => {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${OUT}/${name}`, Buffer.from(r.result.data, 'base64'));
  console.log('saved', name);
};

await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 430, height: 932, deviceScaleFactor: 2, mobile: true });
await send('Emulation.setTouchEmulationEnabled', { enabled: true });
await send('Page.navigate', { url: `${BASE}/` });
await sleep(3200);
await shot('m1-closed.png');

await evaluate(`(() => {
  const btn = [...document.querySelectorAll('dialog button')].find((b) => (b.textContent || '').includes('随便看看'));
  if (btn) btn.click();
})()`);
await sleep(600);
if (await evaluate(`!document.querySelector('.menu-btn')`)) {
  await evaluate(`(() => {
    const el = [...document.querySelectorAll('button, a')].find((n) => (n.textContent || '').includes('继续以游客身份'));
    if (el) el.click();
  })()`);
  await sleep(3200);
  await evaluate(`(() => {
    const btn = [...document.querySelectorAll('dialog button')].find((b) => (b.textContent || '').includes('随便看看'));
    if (btn) btn.click();
  })()`);
  await sleep(500);
}

console.log('menu-btn visible:', await evaluate(`(() => { const b = document.querySelector('.menu-btn'); return b ? getComputedStyle(b).display : 'missing'; })()`));
console.log('z-index:', await evaluate(`(() => { const s = document.querySelector('.sidebar'); const c = document.querySelector('.drawer-scrim'); return { sidebar: s ? getComputedStyle(s).zIndex : null, scrim: c ? getComputedStyle(c).zIndex : 'none' }; })()`));

await evaluate(`document.querySelector('.menu-btn')?.click()`);
await sleep(700);
await shot('m2-open.png');
console.log('after open z:', await evaluate(`(() => { const s = document.querySelector('.sidebar'); const c = document.querySelector('.drawer-scrim'); return { sidebar: s ? getComputedStyle(s).zIndex : null, scrim: c ? getComputedStyle(c).zIndex : 'none', open: s ? s.className : null }; })()`));
console.log('top element over sidebar:', await evaluate(`(() => {
  const rect = document.querySelector('.sidebar')?.getBoundingClientRect();
  if (!rect) return 'no sidebar';
  const el = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height * 0.4);
  return el ? (el.closest('.sidebar') ? 'sidebar' : (el.className || el.tagName)) : 'none';
})()`));

await evaluate(`(() => {
  const link = [...document.querySelectorAll('.sidebar .nav-item')].find((a) => (a.textContent || '').includes('系统课程'));
  if (link) link.click();
})()`);
await sleep(1200);
await shot('m3-nav.png');
console.log('drawer after nav:', await evaluate(`(() => {
  const s = document.querySelector('.sidebar');
  return { open: s ? s.className : null, path: location.pathname };
})()`));

ws.close();
