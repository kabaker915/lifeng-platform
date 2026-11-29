import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import bcrypt from 'bcryptjs';
import { questions } from './content/questions.js';
import { notes } from './content/notes.js';
import { labs } from './content/labs.js';
import { hunts } from './content/hunts.js';

const DATA_DIR = path.resolve('.data');
fs.mkdirSync(DATA_DIR, { recursive: true });

export const db = new DatabaseSync(path.join(DATA_DIR, 'lifeng.db'));
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nickname TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    pass_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id),
    kind TEXT NOT NULL,
    ref TEXT NOT NULL,
    xp INTEGER NOT NULL DEFAULT 0,
    meta TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL,
    UNIQUE (user_id, kind, ref)
  );

  CREATE TABLE IF NOT EXISTS progress (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id),
    item_type TEXT NOT NULL,
    item_id TEXT NOT NULL,
    score INTEGER,
    data TEXT NOT NULL DEFAULT '{}',
    updated_at TEXT NOT NULL,
    UNIQUE (user_id, item_type, item_id)
  );

  CREATE TABLE IF NOT EXISTS attempts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id),
    question_id TEXT NOT NULL,
    choice INTEGER NOT NULL,
    correct INTEGER NOT NULL,
    exam_id TEXT,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_attempts_user ON attempts(user_id, created_at);

  CREATE TABLE IF NOT EXISTS exams (
    id TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    question_ids TEXT NOT NULL,
    answers TEXT,
    started_at TEXT NOT NULL,
    submitted_at TEXT,
    score INTEGER,
    total INTEGER
  );

  CREATE TABLE IF NOT EXISTS mission_state (
    user_id INTEGER PRIMARY KEY REFERENCES users(id),
    data TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS reports (
    user_id INTEGER PRIMARY KEY REFERENCES users(id),
    draft TEXT NOT NULL,
    score INTEGER,
    feedback TEXT,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS career_profiles (
    user_id INTEGER PRIMARY KEY REFERENCES users(id),
    role TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS case_progress (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id),
    case_id TEXT NOT NULL,
    score INTEGER NOT NULL,
    delivered INTEGER NOT NULL,
    data TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    UNIQUE (user_id, case_id)
  );
`);

export const nowISO = () => new Date().toISOString();

const userColumns = db.prepare('PRAGMA table_info(users)').all();
if (!userColumns.some((column) => column.name === 'is_guest')) {
  db.exec('ALTER TABLE users ADD COLUMN is_guest INTEGER NOT NULL DEFAULT 0');
}
if (!userColumns.some((column) => column.name === 'guest_token')) {
  db.exec('ALTER TABLE users ADD COLUMN guest_token TEXT');
}
db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_users_guest_token ON users(guest_token) WHERE guest_token IS NOT NULL');

export function localDay(iso) {
  const d = new Date(iso);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function daysAgoISO(days, hour = 20) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, 15, 0, 0);
  return d.toISOString();
}

export function getUserByEmail(email) {
  return db.prepare('SELECT * FROM users WHERE email = ?').get(email);
}

export function getUserByGuestToken(token) {
  if (!token) return null;
  return db.prepare('SELECT * FROM users WHERE guest_token = ? AND is_guest = 1').get(token);
}

export function createGuestUser() {
  const token = crypto.randomBytes(24).toString('hex');
  const email = `guest-${token}@guest.local`;
  const createdAt = nowISO();
  const info = db
    .prepare('INSERT INTO users (nickname, email, pass_hash, created_at, is_guest, guest_token) VALUES (?, ?, ?, ?, 1, ?)')
    .run('游客', email, bcrypt.hashSync(crypto.randomBytes(16).toString('hex'), 8), createdAt, token);
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(Number(info.lastInsertRowid));
  return { user, token };
}

export function publicUser(user) {
  return {
    id: user.id,
    nickname: user.nickname,
    email: user.email,
    createdAt: user.created_at,
    isGuest: !!user.is_guest,
  };
}

export function addEvent(userId, kind, ref, xp, meta = {}, createdAt = nowISO()) {
  const stmt = db.prepare(
    'INSERT OR IGNORE INTO events (user_id, kind, ref, xp, meta, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  );
  const res = stmt.run(userId, kind, ref, xp, JSON.stringify(meta), createdAt);
  return res.changes > 0;
}

export function getCareerRole(userId) {
  const row = db.prepare('SELECT role FROM career_profiles WHERE user_id = ?').get(userId);
  return row?.role || null;
}

export function saveCareerRole(userId, role) {
  db.prepare(
    `INSERT INTO career_profiles (user_id, role, updated_at) VALUES (?, ?, ?)
     ON CONFLICT (user_id) DO UPDATE SET role = excluded.role, updated_at = excluded.updated_at`
  ).run(userId, role, nowISO());
}

export function getCaseProgress(userId) {
  const rows = db.prepare('SELECT case_id, score, delivered, data, updated_at FROM case_progress WHERE user_id = ?').all(userId);
  const map = new Map();
  for (const row of rows) {
    map.set(row.case_id, {
      caseId: row.case_id,
      score: row.score,
      delivered: !!row.delivered,
      data: JSON.parse(row.data || '{}'),
      updatedAt: row.updated_at,
    });
  }
  return map;
}

export function saveCaseProgress(userId, caseId, score, delivered, data) {
  const existing = db.prepare('SELECT score FROM case_progress WHERE user_id = ? AND case_id = ?').get(userId, caseId);
  if (!existing) {
    db.prepare(
      'INSERT INTO case_progress (user_id, case_id, score, delivered, data, updated_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(userId, caseId, score, delivered ? 1 : 0, JSON.stringify(data), nowISO());
  } else if (score > existing.score) {
    db.prepare(
      'UPDATE case_progress SET score = ?, delivered = ?, data = ?, updated_at = ? WHERE user_id = ? AND case_id = ?'
    ).run(score, delivered ? 1 : 0, JSON.stringify(data), nowISO(), userId, caseId);
  }
  const best = db.prepare('SELECT score, delivered FROM case_progress WHERE user_id = ? AND case_id = ?').get(userId, caseId);
  return { bestScore: best?.score ?? score, delivered: !!best?.delivered };
}

export function mergeGuestData(guestId, realId) {
  if (!guestId || !realId || guestId === realId) return false;
  db.exec('BEGIN');
  try {
    const findEvent = db.prepare('SELECT id FROM events WHERE user_id = ? AND kind = ? AND ref = ?');
    for (const row of db.prepare('SELECT id, kind, ref FROM events WHERE user_id = ?').all(guestId)) {
      if (findEvent.get(realId, row.kind, row.ref)) {
        db.prepare('DELETE FROM events WHERE id = ?').run(row.id);
      } else {
        db.prepare('UPDATE events SET user_id = ? WHERE id = ?').run(realId, row.id);
      }
    }

    const findProgress = db.prepare('SELECT id, score FROM progress WHERE user_id = ? AND item_type = ? AND item_id = ?');
    for (const row of db.prepare('SELECT id, item_type, item_id, score, data, updated_at FROM progress WHERE user_id = ?').all(guestId)) {
      const existing = findProgress.get(realId, row.item_type, row.item_id);
      if (!existing) {
        db.prepare('UPDATE progress SET user_id = ? WHERE id = ?').run(realId, row.id);
      } else {
        if ((row.score ?? -1) > (existing.score ?? -1)) {
          db.prepare('UPDATE progress SET score = ?, data = ?, updated_at = ? WHERE id = ?')
            .run(row.score, row.data, row.updated_at, existing.id);
        }
        db.prepare('DELETE FROM progress WHERE id = ?').run(row.id);
      }
    }

    db.prepare('UPDATE attempts SET user_id = ? WHERE user_id = ?').run(realId, guestId);
    db.prepare('UPDATE exams SET user_id = ? WHERE user_id = ?').run(realId, guestId);

    const guestMission = db.prepare('SELECT data FROM mission_state WHERE user_id = ?').get(guestId);
    if (guestMission) {
      const realMission = db.prepare('SELECT data FROM mission_state WHERE user_id = ?').get(realId);
      if (!realMission) {
        db.prepare('UPDATE mission_state SET user_id = ? WHERE user_id = ?').run(realId, guestId);
      } else {
        const guestState = JSON.parse(guestMission.data || '{}');
        const realState = JSON.parse(realMission.data || '{}');
        const phases = { ...(guestState.phases || {}), ...(realState.phases || {}) };
        for (const [key, value] of Object.entries(guestState.phases || {})) if (value) phases[key] = true;
        const evidenceIds = [...new Set([...(guestState.evidenceIds || []), ...(realState.evidenceIds || [])])];
        const tasks = { ...(guestState.tasks || {}), ...(realState.tasks || {}) };
        const hasDraft = (draft) => !!draft && Object.values(draft).some((value) => String(value || '').trim() !== '');
        const reportDraft = hasDraft(realState.reportDraft)
          ? realState.reportDraft
          : (guestState.reportDraft || realState.reportDraft || {});
        const merged = { ...realState, ...guestState, phases, evidenceIds, tasks, reportDraft };
        db.prepare('UPDATE mission_state SET data = ?, updated_at = ? WHERE user_id = ?')
          .run(JSON.stringify(merged), nowISO(), realId);
        db.prepare('DELETE FROM mission_state WHERE user_id = ?').run(guestId);
      }
    }

    const guestReport = db.prepare('SELECT draft, score, feedback FROM reports WHERE user_id = ?').get(guestId);
    if (guestReport) {
      const realReport = db.prepare('SELECT draft, score, feedback FROM reports WHERE user_id = ?').get(realId);
      if (!realReport) {
        db.prepare('UPDATE reports SET user_id = ? WHERE user_id = ?').run(realId, guestId);
      } else {
        if ((guestReport.score ?? -1) > (realReport.score ?? -1)) {
          db.prepare('UPDATE reports SET draft = ?, score = ?, feedback = ?, updated_at = ? WHERE user_id = ?')
            .run(guestReport.draft, guestReport.score, guestReport.feedback, nowISO(), realId);
        }
        db.prepare('DELETE FROM reports WHERE user_id = ?').run(guestId);
      }
    }

    const guestCareer = db.prepare('SELECT role FROM career_profiles WHERE user_id = ?').get(guestId);
    if (guestCareer) {
      const realCareer = db.prepare('SELECT role FROM career_profiles WHERE user_id = ?').get(realId);
      if (!realCareer) {
        db.prepare('UPDATE career_profiles SET user_id = ?, updated_at = ? WHERE user_id = ?')
          .run(realId, nowISO(), guestId);
      } else {
        db.prepare('DELETE FROM career_profiles WHERE user_id = ?').run(guestId);
      }
    }

    const findCase = db.prepare('SELECT id, score FROM case_progress WHERE user_id = ? AND case_id = ?');
    for (const row of db.prepare('SELECT id, case_id, score, delivered, data, updated_at FROM case_progress WHERE user_id = ?').all(guestId)) {
      const existing = findCase.get(realId, row.case_id);
      if (!existing) {
        db.prepare('UPDATE case_progress SET user_id = ? WHERE id = ?').run(realId, row.id);
      } else {
        if ((row.score ?? -1) > (existing.score ?? -1)) {
          db.prepare('UPDATE case_progress SET score = ?, delivered = ?, data = ?, updated_at = ? WHERE id = ?')
            .run(row.score, row.delivered, row.data, row.updated_at, existing.id);
        }
        db.prepare('DELETE FROM case_progress WHERE id = ?').run(row.id);
      }
    }

    db.prepare('DELETE FROM progress WHERE user_id = ?').run(guestId);
    db.prepare('DELETE FROM career_profiles WHERE user_id = ?').run(guestId);
    db.prepare('DELETE FROM case_progress WHERE user_id = ?').run(guestId);
    db.prepare('DELETE FROM users WHERE id = ? AND is_guest = 1').run(guestId);
    db.exec('COMMIT');
    return true;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export function upsertProgress(userId, itemType, itemId, score = null, data = {}) {
  db.prepare(
    `INSERT INTO progress (user_id, item_type, item_id, score, data, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT (user_id, item_type, item_id)
     DO UPDATE SET score = excluded.score, data = excluded.data, updated_at = excluded.updated_at`
  ).run(userId, itemType, itemId, score, JSON.stringify(data), nowISO());
}

export function getProgressMap(userId) {
  const rows = db.prepare('SELECT item_type, item_id, score, data, updated_at FROM progress WHERE user_id = ?').all(userId);
  const map = new Map();
  for (const r of rows) {
    map.set(`${r.item_type}:${r.item_id}`, {
      type: r.item_type,
      id: r.item_id,
      score: r.score,
      data: JSON.parse(r.data || '{}'),
      updatedAt: r.updated_at,
    });
  }
  return map;
}

export function getAttemptState(userId) {
  const rows = db.prepare('SELECT question_id, choice, correct, created_at FROM attempts WHERE user_id = ? ORDER BY id ASC').all(userId);
  const last = new Map();
  const wrongEver = new Set();
  const correctSet = new Set();
  for (const r of rows) {
    last.set(r.question_id, { choice: r.choice, correct: !!r.correct });
    if (r.correct) correctSet.add(r.question_id);
    else if (!correctSet.has(r.question_id)) wrongEver.add(r.question_id);
  }
  const wrongIds = [...wrongEver].filter((id) => !correctSet.has(id));
  return { last, correctSet, wrongIds, totalAttempts: rows.length };
}

export function getMissionState(userId) {
  const row = db.prepare('SELECT data FROM mission_state WHERE user_id = ?').get(userId);
  if (!row) return { tasks: {}, phases: {}, evidenceIds: [], reportDraft: {} };
  const parsed = JSON.parse(row.data);
  return { tasks: {}, phases: {}, evidenceIds: [], reportDraft: {}, ...parsed };
}

export function saveMissionState(userId, state) {
  db.prepare(
    `INSERT INTO mission_state (user_id, data, updated_at) VALUES (?, ?, ?)
     ON CONFLICT (user_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`
  ).run(userId, JSON.stringify(state), nowISO());
}

// ---------- demo account ----------
export function seedDemo() {
  const email = 'demo@lifeng.test';
  const existing = getUserByEmail(email);
  if (existing) return;

  const hash = bcrypt.hashSync('lifeng2026', 10);
  const res = db
    .prepare('INSERT INTO users (nickname, email, pass_hash, created_at) VALUES (?, ?, ?, ?)')
    .run('林一舟', email, hash, daysAgoISO(20, 9));
  const uid = Number(res.lastInsertRowid);

  const P = (days) => daysAgoISO(days);

  // notes
  const noteSeed = [
    ['n-http', 14], ['n-linux', 14], ['n-recon', 12], ['n-sqli', 8], ['n-authz', 6], ['n-upload', 5],
  ];
  for (const [id, d] of noteSeed) {
    const note = notes.find((n) => n.id === id);
    upsertProgress(uid, 'note', id, null, { checkpoint: note.checkpoint.answer });
    addEvent(uid, 'note', id, note.xp, { label: `完成笔记《${note.title}》` }, P(d));
  }

  // labs
  const labSeed = [
    ['lab-sqli', 8], ['lab-idor', 4], ['lab-logic', 5],
  ];
  for (const [id, d] of labSeed) {
    const lab = labs.find((l) => l.id === id);
    upsertProgress(uid, 'lab', id, 100, { flagSubmitted: true });
    addEvent(uid, 'lab', id, lab.xp, { label: `通关靶场《${lab.name}》` }, P(d));
  }

  // hunts
  const huntSeed = [
    ['h-sqli-line', 6], ['h-cmdi', 2],
  ];
  for (const [id, d] of huntSeed) {
    const hunt = hunts.find((h) => h.id === id);
    upsertProgress(uid, 'hunt', id, 100, { best: 100 });
    addEvent(uid, 'hunt', id, hunt.xp, { label: `通过猎场《${hunt.title}》` }, P(d));
  }

  // question attempts + xp events
  const demoQuestionIds = [
    'q-basics-01', 'q-basics-02', 'q-basics-03', 'q-basics-04', 'q-basics-05', 'q-basics-06', 'q-basics-07', 'q-basics-08',
    'q-web-01', 'q-web-02', 'q-web-03', 'q-web-04', 'q-web-05', 'q-web-06', 'q-web-07', 'q-web-08', 'q-web-09', 'q-web-10',
    'q-code-01', 'q-code-02', 'q-code-03',
    'q-intranet-01', 'q-intranet-03', 'q-intranet-04',
    'q-ops-01', 'q-ops-02', 'q-ops-04',
    'q-cloud-01', 'q-cloud-02',
    'q-compliance-01', 'q-compliance-02', 'q-compliance-04',
  ];
  const dayCycle = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];
  demoQuestionIds.forEach((qid, qi) => {
    const q = questions.find((x) => x.id === qid);
    const when = daysAgoISO(dayCycle[qi % dayCycle.length], 18 + (qi % 5));
    db.prepare(
      'INSERT INTO attempts (user_id, question_id, choice, correct, created_at) VALUES (?, ?, ?, 1, ?)'
    ).run(uid, qid, q.answer, when);
    addEvent(uid, 'question', qid, 6, { label: `答对 1 题 · ${q.stem.slice(0, 18)}…` }, when);
  });
  // a few wrong attempts for the wrong book
  const wrongSeed = [
    ['q-web-12', 2], ['q-intranet-06', 3], ['q-ops-03', 0], ['q-web-12', 1],
  ];
  for (const [qid, choice] of wrongSeed) {
    db.prepare(
      'INSERT INTO attempts (user_id, question_id, choice, correct, created_at) VALUES (?, ?, ?, 0, ?)'
    ).run(uid, qid, choice, daysAgoISO(2, 21));
  }

  // exam history
  const examIds = [
    'q-basics-02', 'q-basics-07', 'q-web-02', 'q-web-05', 'q-web-09',
    'q-web-11', 'q-code-02', 'q-code-04', 'q-intranet-02', 'q-intranet-05',
    'q-ops-02', 'q-ops-05', 'q-cloud-04', 'q-cloud-05', 'q-compliance-03',
    'q-compliance-04', 'q-web-08', 'q-intranet-01', 'q-ops-03', 'q-basics-06',
  ];
  const examQ = examIds.map((id) => questions.find((q) => q.id === id));
  const answers = {};
  let score = 0;
  examQ.forEach((q, idx) => {
    if (idx % 5 === 2) {
      answers[q.id] = (q.answer + 1) % 4;
    } else {
      answers[q.id] = q.answer;
      score++;
    }
  });
  const examId = 'exam-demo-001';
  db.prepare(
    'INSERT INTO exams (id, user_id, question_ids, answers, started_at, submitted_at, score, total) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(
    examId,
    uid,
    JSON.stringify(examQ.map((q) => q.id)),
    JSON.stringify(answers),
    daysAgoISO(3, 20),
    daysAgoISO(3, 20),
    score,
    examQ.length
  );
  addEvent(uid, 'exam', examId, Math.round((score / examQ.length) * 80), { label: `模拟考试 ${Math.round((score / examQ.length) * 100)} 分` }, daysAgoISO(3, 20));

  // mission: five investigation phases + deliverable report
  const demoMission = {
    tasks: {
      'p1-t1': { chosen: ['mall', 'shop'], correct: true },
      'p1-t2': { chosen: ['orders'], correct: true },
      'p1-t3': { chosen: ['record'], correct: true },
      'p2-t1': { chosen: ['orders'], correct: true },
      'p2-t2': { chosen: ['one'], correct: true },
      'p2-t3': { chosen: ['req', 'time', 'conclusion'], correct: true },
      'p3-t1': { chosen: ['idor'], correct: true },
      'p3-t2': { chosen: ['minimal'], correct: true },
      'p3-t3': { chosen: ['owner'], correct: true },
      'p4-t1': { chosen: ['report'], correct: true },
      'p4-t2': { chosen: ['no'], correct: true },
      'p4-t3': { chosen: ['mask'], correct: true },
      'p5-t1': { chosen: ['high'], correct: true },
      'p5-t2': { chosen: ['data', 'ease', 'scale'], correct: true },
      'p5-t3': { chosen: ['server'], correct: true },
    },
    phases: { p1: true, p2: true, p3: true, p4: true, p5: true },
    evidenceIds: ['e1', 'e2', 'e3', 'e4', 'e5'],
    reportDraft: {},
  };
  saveMissionState(uid, demoMission);
  addEvent(uid, 'mission', 'p1', 50, { label: '演练阶段 1 · 信息收集' }, P(1));
  addEvent(uid, 'mission', 'p2', 50, { label: '演练阶段 2 · 攻击面测绘' }, P(1));
  addEvent(uid, 'mission', 'p3', 50, { label: '演练阶段 3 · 漏洞验证' }, P(0));
  addEvent(uid, 'mission', 'p4', 50, { label: '演练阶段 4 · 合规边界' }, P(0));
  addEvent(uid, 'mission', 'p5', 50, { label: '演练阶段 5 · 影响评估' }, P(0));

  const draft = {
    summary: '2026 年 11 月 20 日至 22 日，受海豚商城委托，对 mall.haitun-mall.test 与 shop.haitun-mall.test 两个域名完成黑盒授权评估。发现订单详情接口存在水平越权，任意注册用户可读取他人手机号与收货地址，影响约 12 万用户。',
    riskLevel: '高危',
    impact: '任意注册用户无需额外权限即可读取他人订单中的手机号、收货地址与商品信息，涉及约 120,000 名注册用户与每月 41,000 条订单，可能导致个人信息泄露与精准诈骗风险。',
    remediation: '在订单查询服务端绑定会话用户：WHERE id = ? AND user_id = ?，校验对象归属并统一返回 404 避免枚举；增加对象级访问审计与告警；对导出、批量查询接口做同样校验。',
    retest: '修复后以 alice 会话请求订单 1002 应返回 404，无法读取任何 bob 字段。',
    author: '林一舟',
  };
  const feedback = [
    { key: 'base', label: '证据链完整', got: 40, max: 40, note: '五个调查阶段全部完成' },
    { key: 'summary', label: '摘要', got: 15, max: 15, note: '覆盖范围、漏洞与影响' },
    { key: 'risk', label: '风险评级', got: 10, max: 10, note: '与 PII 泄露、低门槛利用相符' },
    { key: 'impact', label: '业务影响', got: 10, max: 10, note: '写清了数据范围与用户规模' },
    { key: 'remediation', label: '修复建议', got: 15, max: 15, note: '给出了服务端归属校验与可执行动作' },
    { key: 'retest', label: '复测标准', got: 10, max: 10, note: '给出了修复后的预期行为' },
  ];
  db.prepare('INSERT INTO reports (user_id, draft, score, feedback, updated_at) VALUES (?, ?, ?, ?, ?)')
    .run(uid, JSON.stringify(draft), 100, JSON.stringify(feedback), nowISO());
  addEvent(uid, 'report', 'm-src', 200, { label: '提交演练报告 100 分' }, P(0));
}
