import fs from 'node:fs';
import path from 'node:path';

const PORT = 9224;
const OUT = 'C:/Users/kabaker/Documents/Qoder/2026-11-29/0e8956db/contest/video/frames-profile';
fs.mkdirSync(OUT, { recursive: true });
for (const file of fs.readdirSync(OUT)) fs.unlinkSync(path.join(OUT, file));

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const targets = await fetch(`http://127.0.0.1:${PORT}/json`).then((response) => response.json());
const page = targets.find((target) => target.type === 'page');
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

await send('Page.enable');
await send('Runtime.enable');
await send('Page.navigate', { url: 'http://localhost:5175/profile' });
await sleep(2800);
await send('Runtime.evaluate', {
  expression: `(() => { const node = document.querySelector('.profile-backup'); if (node) node.scrollIntoView({ behavior: 'smooth', block: 'center' }); return !!node; })()`,
  returnByValue: true,
});

let frame = 0;
const startedAt = Date.now();
while (Date.now() - startedAt < 5000) {
  const frameStart = Date.now();
  try {
    const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 88 });
    fs.writeFileSync(path.join(OUT, `frame-${String(frame).padStart(4, '0')}.jpg`), Buffer.from(shot.result.data, 'base64'));
    frame += 1;
  } catch (error) {
    console.error('capture failed', error.message);
  }
  const delay = 100 - (Date.now() - frameStart);
  if (delay > 0) await sleep(delay);
}
ws.close();
console.log(`profile clip: ${frame} frames`);
