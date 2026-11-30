import fs from 'node:fs';

const sessions = [
  { key: 'A', path: 'C:/Users/kabaker/.qoder-cn/projects/C--Users-kabaker-Documents-Qoder-2026-11-29-26dc585b/26dc585b-5238-4149-b808-98d518a296e9.jsonl' },
  { key: 'B', path: 'C:/Users/kabaker/.qoder-cn/projects/C--Users-kabaker-Documents-Qoder-2026-11-29-0e8956db/0e8956db-4093-4568-8f1c-a79c97882b6a.jsonl' },
];

const clean = (text) => {
  let t = String(text || '');
  t = t.replace(/<system-reminder>[\s\S]*?<\/system-reminder>/g, '');
  t = t.replace(/<user-prompt-submit-hook>[\s\S]*?<\/user-prompt-submit-hook>/g, '');
  t = t.replace(/<command-name>[\s\S]*?<\/command-name>/g, '');
  return t.replace(/\r/g, '').replace(/[ \t]+\n/g, '\n').trim();
};

const firstSentences = (text, limit = 110) => {
  const t = clean(text).replace(/\n+/g, ' ');
  if (!t) return '';
  const cut = t.match(/^.{0,limit}?[。！？!?]/);
  const out = (cut ? cut[0] : t.slice(0, limit)) + (t.length > limit ? '…' : '');
  return out;
};

const rounds = [];
for (const { key, path } of sessions) {
  const lines = fs.readFileSync(path, 'utf8').split('\n').filter(Boolean);
  let current = null;
  for (const line of lines) {
    let entry;
    try { entry = JSON.parse(line); } catch { continue; }
    const role = entry.type;
    let rawContent = entry.message?.content;
    if (role === 'attachment') rawContent = entry.attachment?.prompt;
    const blocks = typeof rawContent === 'string'
      ? [{ type: 'text', text: rawContent }]
      : Array.isArray(rawContent) ? rawContent : [];
    if (role === 'user' || role === 'attachment') {
      if (blocks.some((b) => b.type === 'tool_result')) continue;
      const text = clean(blocks.filter((b) => b.type === 'text').map((b) => b.text || '').join('\n'));
      if (!text) continue;
      if (text.startsWith('[SYSTEM NOTIFICATION')) continue;
      if (text.startsWith('This session is being continued')) continue;
      if (text.startsWith('[Request interrupted')) continue;
      if (text.startsWith('Base directory for this skill')) continue;
      if (entry.isSidechain) continue;
      if (current && current.prompt === text) continue;
      current = { session: key, ts: entry.timestamp || '', prompt: text, replies: [] };
      rounds.push(current);
    } else if (role === 'assistant' && current && !entry.isSidechain) {
      const text = clean(blocks.filter((b) => b.type === 'text').map((b) => b.text || '').join('\n'));
      if (text) current.replies.push(text);
    }
  }
}

const result = rounds.map((r) => ({
  session: r.session,
  time: r.ts ? new Date(r.ts).toISOString().replace('T', ' ').slice(0, 16) + ' UTC' : '',
  prompt: r.prompt,
  reply: r.replies.length ? firstSentences(r.replies[r.replies.length - 1]) : '',
}));

fs.writeFileSync('C:/Users/kabaker/Documents/Qoder/2026-11-29/0e8956db/contest/dialogue-raw.json', JSON.stringify(result, null, 2));
console.log('rounds:', result.length);
for (const [i, r] of result.entries()) {
  console.log(`[${i}] ${r.session} ${r.time} | ${r.prompt.replace(/\n+/g, ' ').slice(0, 60)}`);
}
