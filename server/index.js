import express from 'express';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  db, getUserByEmail, getUserByGuestToken, createGuestUser, mergeGuestData,
  publicUser, addEvent, upsertProgress, getProgressMap,
  getAttemptState, getMissionState, saveMissionState, nowISO, seedDemo,
  getCareerRole, saveCareerRole, getCaseProgress, saveCaseProgress,
} from './db.js';
import { computeStats, buildRoadmap } from './stats.js';
import { notes } from './content/notes.js';
import { labs } from './content/labs.js';
import { hunts, huntMap } from './content/hunts.js';
import { questions, questionMap, topicLabels } from './content/questions.js';
import { mission } from './content/mission.js';
import { courses, courseMap, lessonMap } from './content/courses.js';
import { careerRoles, businessCases, caseMap, roleMap, gradeCase, computeCareer } from './content/career.js';

seedDemo();

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Frame-Options', 'DENY');
  next();
});

const SECRET_PATH = path.resolve('.data/jwt-secret');
if (!fs.existsSync(SECRET_PATH)) {
  fs.writeFileSync(SECRET_PATH, crypto.randomBytes(48).toString('hex'));
}
const JWT_SECRET = process.env.JWT_SECRET || fs.readFileSync(SECRET_PATH, 'utf8').trim();
const COOKIE = 'lifeng_session';
const GUEST_COOKIE = 'lifeng_guest';
const DEMO_EMAIL = 'demo@lifeng.test';
const cookieOpts = { httpOnly: true, sameSite: 'lax', maxAge: 7 * 24 * 3600 * 1000, path: '/' };
const guestCookieOpts = { httpOnly: true, sameSite: 'lax', maxAge: 30 * 24 * 3600 * 1000, path: '/' };

const fail = (res, status, message) => res.status(status).json({ error: message });

function setSession(res, userId) {
  const token = jwt.sign({ uid: userId }, JWT_SECRET, { expiresIn: '7d' });
  res.cookie(COOKIE, token, cookieOpts);
}

function resolveRealUser(req) {
  const token = req.cookies[COOKIE];
  if (!token) return null;
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    return db.prepare('SELECT * FROM users WHERE id = ? AND is_guest = 0').get(payload.uid) || null;
  } catch {
    return null;
  }
}

function resolveGuestSession(req) {
  const header = String(req.get('x-lifeng-guest') || '').trim();
  const cookie = String(req.cookies[GUEST_COOKIE] || '').trim();
  for (const token of [header, cookie]) {
    if (!token) continue;
    const user = getUserByGuestToken(token);
    if (user) return { user, token };
  }
  return null;
}

function auth(req, res, next) {
  const real = resolveRealUser(req);
  if (real) {
    req.user = real;
    req.isGuest = false;
    return next();
  }
  const guest = resolveGuestSession(req);
  if (guest) {
    req.user = guest.user;
    req.isGuest = true;
    return next();
  }
  return fail(res, 401, 'session_required');
}

// ---------- login throttling ----------
const loginHits = new Map();
function loginAllowed(ip) {
  const now = Date.now();
  const rec = loginHits.get(ip);
  if (!rec || now - rec.start > 60_000) {
    loginHits.set(ip, { start: now, count: 1 });
    return true;
  }
  rec.count += 1;
  return rec.count <= 10;
}

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ---------- session ----------
app.post('/api/session', (req, res) => {
  const real = resolveRealUser(req);
  const guestSession = resolveGuestSession(req);
  if (real) {
    let merged = false;
    if (guestSession && real.email !== DEMO_EMAIL) {
      mergeGuestData(guestSession.user.id, real.id);
      merged = true;
      res.clearCookie(GUEST_COOKIE, { path: '/' });
    }
    return res.json({ user: publicUser(real), stats: computeStats(real.id), merged, created: false });
  }
  if (guestSession) {
    return res.json({
      user: publicUser(guestSession.user),
      stats: computeStats(guestSession.user.id),
      merged: false,
      guestToken: guestSession.token,
      created: false,
    });
  }
  const created = createGuestUser();
  res.cookie(GUEST_COOKIE, created.token, guestCookieOpts);
  res.json({
    user: publicUser(created.user),
    stats: computeStats(created.user.id),
    merged: false,
    guestToken: created.token,
    created: true,
  });
});

// ---------- auth ----------
app.post('/api/auth/register', (req, res) => {
  const nickname = String(req.body?.nickname || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  if (nickname.length < 2 || nickname.length > 20) return fail(res, 400, '昵称需要 2-20 个字符');
  if (!emailRe.test(email)) return fail(res, 400, '邮箱格式不正确');
  if (password.length < 8) return fail(res, 400, '密码至少 8 位');
  if (getUserByEmail(email)) return fail(res, 409, '该邮箱已注册');
  const guestSession = resolveGuestSession(req);
  const hash = bcrypt.hashSync(password, 11);
  const info = db
    .prepare('INSERT INTO users (nickname, email, pass_hash, created_at) VALUES (?, ?, ?, ?)')
    .run(nickname, email, hash, nowISO());
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(Number(info.lastInsertRowid));
  let merged = false;
  if (guestSession) {
    mergeGuestData(guestSession.user.id, user.id);
    merged = true;
    res.clearCookie(GUEST_COOKIE, { path: '/' });
  }
  const fresh = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id);
  setSession(res, user.id);
  res.json({ user: publicUser(fresh), stats: computeStats(user.id), merged });
});

app.post('/api/auth/login', (req, res) => {
  const ip = req.ip || 'local';
  if (!loginAllowed(ip)) return fail(res, 429, '尝试过于频繁，请一分钟后再试');
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const user = getUserByEmail(email);
  if (!user || !bcrypt.compareSync(password, user.pass_hash)) return fail(res, 401, '邮箱或密码不正确');
  const guestSession = resolveGuestSession(req);
  let merged = false;
  if (guestSession && user.email !== DEMO_EMAIL) {
    mergeGuestData(guestSession.user.id, user.id);
    merged = true;
    res.clearCookie(GUEST_COOKIE, { path: '/' });
  }
  const fresh = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id);
  setSession(res, user.id);
  res.json({ user: publicUser(fresh), stats: computeStats(user.id), merged });
});

app.post('/api/auth/logout', (req, res) => {
  res.clearCookie(COOKIE, { path: '/' });
  res.json({ ok: true });
});

app.get('/api/auth/me', (req, res) => {
  const real = resolveRealUser(req);
  if (real) return res.json({ user: publicUser(real), stats: computeStats(real.id) });
  const guest = resolveGuestSession(req);
  if (guest) return res.json({ user: publicUser(guest.user), stats: computeStats(guest.user.id) });
  res.json({ user: null, stats: null });
});

// ---------- stats & roadmap ----------
app.get('/api/stats', auth, (req, res) => {
  res.json(computeStats(req.user.id));
});

app.get('/api/roadmap', auth, (req, res) => {
  const stats = computeStats(req.user.id);
  res.json({ stages: buildRoadmap(req.user.id, stats) });
});

// ---------- notes ----------
app.get('/api/notes/:id', auth, (req, res) => {
  const note = notes.find((n) => n.id === req.params.id);
  if (!note) return fail(res, 404, '笔记不存在');
  const progress = getProgressMap(req.user.id);
  const { checkpoint, ...rest } = note;
  const done = progress.has(`note:${note.id}`);
  res.json({
    ...rest,
    checkpoint: {
      q: checkpoint.q,
      options: checkpoint.options,
      ...(done ? { explain: checkpoint.explain, answer: checkpoint.answer } : {}),
    },
    done,
  });
});

app.post('/api/notes/:id/complete', auth, (req, res) => {
  const note = notes.find((n) => n.id === req.params.id);
  if (!note) return fail(res, 404, '笔记不存在');
  const answer = Number(req.body?.answer);
  const progress = getProgressMap(req.user.id);
  const already = progress.has(`note:${note.id}`);
  if (answer !== note.checkpoint.answer) {
    return res.json({ correct: false, already, message: '答案不对，回到正文再确认一次。' });
  }
  if (!already) {
    upsertProgress(req.user.id, 'note', note.id, null, { checkpoint: note.checkpoint.answer });
    addEvent(req.user.id, 'note', note.id, note.xp, { label: `完成笔记《${note.title}》` });
  }
  res.json({
    correct: true, already, explain: note.checkpoint.explain, answer: note.checkpoint.answer,
    xpEarned: already ? 0 : note.xp, stats: computeStats(req.user.id),
  });
});

// ---------- courses ----------
const lessonSummary = (lesson) => ({
  id: lesson.id, no: lesson.no, title: lesson.title,
  minutes: lesson.minutes, xp: lesson.xp, summary: lesson.summary,
});

const coursePayload = (course, progress) => {
  const lessons = course.lessons.map((lesson) => ({
    ...lessonSummary(lesson),
    done: progress.has(`lesson:${lesson.id}`),
  }));
  const done = lessons.filter((lesson) => lesson.done).length;
  return {
    id: course.id,
    title: course.title,
    kicker: course.kicker,
    tagline: course.tagline,
    description: course.description,
    level: course.level,
    minutes: course.minutes,
    outcomes: course.outcomes,
    lessons,
    done,
    total: lessons.length,
    ratio: lessons.length ? done / lessons.length : 0,
  };
};

app.get('/api/courses', auth, (req, res) => {
  const progress = getProgressMap(req.user.id);
  res.json({
    courses: courses.map((course) => coursePayload(course, progress)),
  });
});

app.get('/api/courses/:courseId', auth, (req, res) => {
  const course = courseMap.get(req.params.courseId);
  if (!course) return fail(res, 404, '课程不存在');
  res.json(coursePayload(course, getProgressMap(req.user.id)));
});

app.get('/api/courses/:courseId/lessons/:lessonId', auth, (req, res) => {
  const course = courseMap.get(req.params.courseId);
  const lesson = lessonMap.get(req.params.lessonId);
  if (!course || !lesson || lesson.courseId !== course.id) return fail(res, 404, '课时不存在');
  const progress = getProgressMap(req.user.id);
  const done = progress.has(`lesson:${lesson.id}`);
  const lessons = course.lessons.map((item) => ({
    id: item.id, no: item.no, title: item.title, done: progress.has(`lesson:${item.id}`),
  }));
  const { checkpoint, ...rest } = lesson;
  res.json({
    ...rest,
    courseTitle: course.title,
    courseKicker: course.kicker,
    lessons,
    done,
    checkpoint: {
      q: checkpoint.q,
      options: checkpoint.options,
      ...(done ? { explain: checkpoint.explain, answer: checkpoint.answer } : {}),
    },
  });
});

app.post('/api/courses/:courseId/lessons/:lessonId/complete', auth, (req, res) => {
  const course = courseMap.get(req.params.courseId);
  const lesson = lessonMap.get(req.params.lessonId);
  if (!course || !lesson || lesson.courseId !== course.id) return fail(res, 404, '课时不存在');
  const answer = Number(req.body?.answer);
  if (!Number.isInteger(answer) || answer < 0 || answer > 3) return fail(res, 400, '选项无效');
  if (answer !== lesson.checkpoint.answer) {
    return res.json({ correct: false, message: '答案不对，回到正文再确认一次。' });
  }
  const already = getProgressMap(req.user.id).has(`lesson:${lesson.id}`);
  if (!already) {
    upsertProgress(req.user.id, 'lesson', lesson.id, null, { checkpoint: lesson.checkpoint.answer });
    addEvent(req.user.id, 'lesson', lesson.id, lesson.xp, {
      label: `完成课程《${course.title} · ${lesson.title}》`,
    });
  }
  res.json({
    correct: true,
    already,
    explain: lesson.checkpoint.explain,
    answer: lesson.checkpoint.answer,
    xpEarned: already ? 0 : lesson.xp,
    stats: computeStats(req.user.id),
  });
});

// ---------- labs ----------
app.get('/api/labs', auth, (req, res) => {
  const progress = getProgressMap(req.user.id);
  res.json({
    labs: labs.map((l) => ({
      id: l.id, name: l.name, subtitle: l.subtitle, topic: l.topic, difficulty: l.difficulty,
      minutes: l.minutes, xp: l.xp, host: l.host, summary: l.summary,
      done: progress.has(`lab:${l.id}`),
    })),
  });
});

app.get('/api/labs/:id', auth, (req, res) => {
  const lab = labs.find((l) => l.id === req.params.id);
  if (!lab) return fail(res, 404, '靶场不存在');
  const done = getProgressMap(req.user.id).has(`lab:${lab.id}`);
  const { debrief, ...rest } = lab;
  res.json({ ...rest, done, ...(done ? { debrief } : {}) });
});

app.post('/api/labs/:id/submit', auth, (req, res) => {
  const lab = labs.find((l) => l.id === req.params.id);
  if (!lab) return fail(res, 404, '靶场不存在');
  const submitted = String(req.body?.flag || '').trim();
  if (submitted !== lab.flag) {
    return res.json({ ok: false, message: 'Flag 不正确。回到目标站点，利用漏洞页面会给出完整 Flag。' });
  }
  const progress = getProgressMap(req.user.id);
  const already = progress.has(`lab:${lab.id}`);
  if (!already) {
    upsertProgress(req.user.id, 'lab', lab.id, 100, { flagSubmitted: true });
    addEvent(req.user.id, 'lab', lab.id, lab.xp, { label: `通关靶场《${lab.name}》` });
  }
  res.json({
    ok: true, already, debrief: lab.debrief,
    xpEarned: already ? 0 : lab.xp, stats: computeStats(req.user.id),
  });
});

// ---------- hunts ----------
app.get('/api/hunts', auth, (req, res) => {
  const progress = getProgressMap(req.user.id);
  res.json({
    hunts: hunts.map((h) => {
      const rec = progress.get(`hunt:${h.id}`);
      const done = !!rec && (rec.score ?? 0) >= 100;
      return {
        id: h.id, title: h.title, lang: h.lang, cwe: h.cwe, difficulty: h.difficulty,
        minutes: h.minutes, xp: h.xp, intro: h.intro,
        done, best: rec?.score ?? 0,
      };
    }),
  });
});

app.get('/api/hunts/:id', auth, (req, res) => {
  const hunt = huntMap.get(req.params.id);
  if (!hunt) return fail(res, 404, '挑战不存在');
  const rec = getProgressMap(req.user.id).get(`hunt:${hunt.id}`);
  const done = !!rec && (rec.score ?? 0) >= 100;
  const base = {
    id: hunt.id, title: hunt.title, lang: hunt.lang, cwe: hunt.cwe, difficulty: hunt.difficulty,
    minutes: hunt.minutes, xp: hunt.xp, intro: hunt.intro, file: hunt.file,
    code: hunt.code, vectors: hunt.vectors, fixes: hunt.fixes, hint: hunt.hint,
    done, best: rec?.score ?? 0,
  };
  if (done) base.reveal = { vulnLines: hunt.vulnLines, explain: hunt.explain, safeSnippet: hunt.safeSnippet };
  res.json(base);
});

app.post('/api/hunts/:id/submit', auth, (req, res) => {
  const hunt = huntMap.get(req.params.id);
  if (!hunt) return fail(res, 404, '挑战不存在');
  const lines = Array.isArray(req.body?.lines) ? [...new Set(req.body.lines.map(Number))].sort((a, b) => a - b) : [];
  const vector = String(req.body?.vector || '');
  const fix = String(req.body?.fix || '');
  const expected = [...hunt.vulnLines].sort((a, b) => a - b);
  const lineOk = lines.length === expected.length && lines.every((v, i) => v === expected[i]);
  const vectorOk = vector === hunt.answerVector;
  const fixOk = fix === hunt.answerFix;
  const all = lineOk && vectorOk && fixOk;
  const score = Math.round(((lineOk ? 1 : 0) + (vectorOk ? 1 : 0) + (fixOk ? 1 : 0)) / 3 * 100);

  const rec = getProgressMap(req.user.id).get(`hunt:${hunt.id}`);
  const already = !!rec && (rec.score ?? 0) >= 100;
  if (all) {
    upsertProgress(req.user.id, 'hunt', hunt.id, 100, { best: 100 });
    if (!already) addEvent(req.user.id, 'hunt', hunt.id, hunt.xp, { label: `通过猎场《${hunt.title}》` });
  } else {
    const best = Math.max(rec?.score ?? 0, score);
    upsertProgress(req.user.id, 'hunt', hunt.id, best, { best });
  }
  res.json({
    lineOk, vectorOk, fixOk, all, already,
    xpEarned: all && !already ? hunt.xp : 0,
    reveal: all ? { vulnLines: hunt.vulnLines, explain: hunt.explain, safeSnippet: hunt.safeSnippet } : null,
    stats: computeStats(req.user.id),
  });
});

// ---------- question bank ----------
const publicQuestion = (q) => ({ id: q.id, topic: q.topic, difficulty: q.difficulty, stem: q.stem, options: q.options });

app.get('/api/questions', auth, (req, res) => {
  const topic = String(req.query.topic || 'all');
  const difficulty = String(req.query.difficulty || 'all');
  const set = String(req.query.set || 'all');
  const limit = Math.min(60, Math.max(1, Number(req.query.limit) || 30));
  const attemptState = getAttemptState(req.user.id);
  let list = questions.filter((q) => (topic === 'all' || q.topic === topic)
    && (difficulty === 'all' || String(q.difficulty) === difficulty));
  if (set === 'wrong') list = list.filter((q) => attemptState.wrongIds.includes(q.id));
  if (set === 'unanswered') list = list.filter((q) => !attemptState.last.has(q.id));
  const shuffled = [...list].sort(() => Math.random() - 0.5).slice(0, limit);
  res.json({ questions: shuffled.map(publicQuestion), total: list.length });
});

app.get('/api/bank/stats', auth, (req, res) => {
  const attemptState = getAttemptState(req.user.id);
  const last = attemptState.last;
  const perTopic = Object.keys(topicLabels).map((topic) => {
    const all = questions.filter((q) => q.topic === topic);
    const answered = all.filter((q) => last.has(q.id));
    const correct = answered.filter((q) => last.get(q.id).correct);
    return {
      topic, label: topicLabels[topic], total: all.length,
      answered: answered.length, correct: correct.length,
      accuracy: answered.length ? Math.round((correct.length / answered.length) * 100) : 0,
    };
  });
  const answered = last.size;
  const correct = attemptState.correctSet.size;
  res.json({
    total: questions.length, answered, correct, wrongIds: attemptState.wrongIds,
    accuracy: answered ? Math.round((correct / answered) * 100) : 0,
    perTopic,
  });
});

app.post('/api/questions/:id/answer', auth, (req, res) => {
  const q = questionMap.get(req.params.id);
  if (!q) return fail(res, 404, '题目不存在');
  const choice = Number(req.body?.choice);
  if (!Number.isInteger(choice) || choice < 0 || choice > 3) return fail(res, 400, '选项无效');
  const correct = choice === q.answer;
  db.prepare('INSERT INTO attempts (user_id, question_id, choice, correct, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(req.user.id, q.id, choice, correct ? 1 : 0, nowISO());
  const alreadyCorrect = getAttemptState(req.user.id).correctSet.has(q.id) &&
    db.prepare('SELECT COUNT(*) AS n FROM events WHERE user_id = ? AND kind = ? AND ref = ?').get(req.user.id, 'question', q.id).n > 0;
  let xpEarned = 0;
  if (correct && !alreadyCorrect) {
    addEvent(req.user.id, 'question', q.id, 6, { label: `答对 1 题 · ${q.stem.slice(0, 18)}…` });
    xpEarned = 6;
  }
  res.json({ correct, answer: q.answer, explain: q.explain, xpEarned, stats: computeStats(req.user.id) });
});

// ---------- exams ----------
const EXAM_MINUTES = 25;

app.post('/api/exams', auth, (req, res) => {
  const requested = Math.min(30, Math.max(5, Number(req.body?.count) || 20));
  const topics = Array.isArray(req.body?.topics) && req.body.topics.length ? req.body.topics : null;
  let pool = topics ? questions.filter((q) => topics.includes(q.topic)) : questions;
  if (pool.length < 5) return fail(res, 400, '所选主题题目不足');
  const picked = [...pool].sort(() => Math.random() - 0.5).slice(0, Math.min(requested, pool.length));
  const id = crypto.randomUUID();
  db.prepare('INSERT INTO exams (id, user_id, question_ids, started_at) VALUES (?, ?, ?, ?)')
    .run(id, req.user.id, JSON.stringify(picked.map((q) => q.id)), nowISO());
  res.json({
    id, durationMin: EXAM_MINUTES, startedAt: nowISO(),
    questions: picked.map(publicQuestion),
  });
});

function examResult(exam) {
  const ids = JSON.parse(exam.question_ids);
  const answers = JSON.parse(exam.answers || '{}');
  let score = 0;
  const details = ids.map((qid) => {
    const q = questionMap.get(qid);
    const chosen = answers[qid];
    const correct = chosen === q.answer;
    if (correct) score += 1;
    return { questionId: qid, stem: q.stem, topic: q.topic, options: q.options, chosen, answer: q.answer, correct, explain: q.explain };
  });
  const byTopic = {};
  for (const d of details) {
    const t = (byTopic[d.topic] ||= { topic: d.topic, label: topicLabels[d.topic], total: 0, correct: 0 });
    t.total += 1;
    if (d.correct) t.correct += 1;
  }
  return { id: exam.id, score, total: ids.length, ratio: Math.round((score / ids.length) * 100), details, byTopic: Object.values(byTopic) };
}

app.get('/api/exams', auth, (req, res) => {
  const rows = db.prepare('SELECT id, score, total, started_at, submitted_at FROM exams WHERE user_id = ? ORDER BY started_at DESC LIMIT 12').all(req.user.id);
  res.json({
    exams: rows.map((r) => ({
      id: r.id, score: r.score, total: r.total, startedAt: r.started_at, submittedAt: r.submitted_at,
      ratio: r.submitted_at ? Math.round((r.score / r.total) * 100) : null,
    })),
  });
});

app.get('/api/exams/:id', auth, (req, res) => {
  const exam = db.prepare('SELECT * FROM exams WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!exam) return fail(res, 404, '考试不存在');
  if (exam.submitted_at) return res.json({ ...examResult(exam), submittedAt: exam.submitted_at });
  const ids = JSON.parse(exam.question_ids);
  res.json({
    id: exam.id, startedAt: exam.started_at, durationMin: EXAM_MINUTES,
    questions: ids.map((id) => publicQuestion(questionMap.get(id))),
  });
});

app.post('/api/exams/:id/submit', auth, (req, res) => {
  const exam = db.prepare('SELECT * FROM exams WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!exam) return fail(res, 404, '考试不存在');
  if (exam.submitted_at) return res.json({ ...examResult(exam), already: true });
  const ids = JSON.parse(exam.question_ids);
  const incoming = req.body?.answers && typeof req.body.answers === 'object' ? req.body.answers : {};
  const answers = {};
  for (const id of ids) {
    const v = Number(incoming[id]);
    if (Number.isInteger(v) && v >= 0 && v <= 3) answers[id] = v;
  }
  const score = ids.reduce((n, id) => n + (answers[id] === questionMap.get(id).answer ? 1 : 0), 0);
  db.prepare('UPDATE exams SET answers = ?, submitted_at = ?, score = ?, total = ? WHERE id = ?')
    .run(JSON.stringify(answers), nowISO(), score, ids.length, exam.id);
  for (const [qid, choice] of Object.entries(answers)) {
    db.prepare('INSERT INTO attempts (user_id, question_id, choice, correct, exam_id, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(req.user.id, qid, choice, choice === questionMap.get(qid).answer ? 1 : 0, exam.id, nowISO());
  }
  const xpEarned = Math.round((score / ids.length) * 80);
  const existed = db.prepare('SELECT 1 FROM events WHERE user_id = ? AND kind = ? AND ref = ?').get(req.user.id, 'exam', exam.id);
  if (!existed) addEvent(req.user.id, 'exam', exam.id, xpEarned, { label: `模拟考试 ${Math.round((score / ids.length) * 100)} 分` });
  const updated = db.prepare('SELECT * FROM exams WHERE id = ?').get(exam.id);
  res.json({ ...examResult(updated), xpEarned: existed ? 0 : xpEarned, stats: computeStats(req.user.id) });
});

// ---------- mission ----------
function getReport(userId) {
  const row = db.prepare('SELECT draft, score, feedback FROM reports WHERE user_id = ?').get(userId);
  return {
    draft: row ? JSON.parse(row.draft) : { summary: '', riskLevel: '', impact: '', remediation: '', retest: '' },
    score: row?.score ?? null,
    feedback: row ? JSON.parse(row.feedback || '[]') : [],
  };
}

function missionView(userId, nickname) {
  const state = getMissionState(userId);
  const report = getReport(userId);
  const phaseResults = {};
  for (const phase of mission.phases) {
    const taskResults = {};
    for (const task of phase.tasks) {
      const rec = state.tasks[task.id];
      if (rec) taskResults[task.id] = { chosen: rec.chosen, correct: rec.correct, explain: task.explain };
    }
    phaseResults[phase.id] = { done: !!state.phases[phase.id], tasks: taskResults };
  }
  const evidence = mission.phases
    .map((p) => p.evidence)
    .filter((e) => state.evidenceIds.includes(e.id));
  const phasesDone = Object.values(state.phases).filter(Boolean).length;
  return {
    mission: {
      id: mission.id, code: mission.code, name: mission.name, client: mission.client,
      window: mission.window, testerRole: mission.testerRole, scope: mission.scope,
      outOfScope: mission.outOfScope, rules: mission.rules, brief: mission.brief,
      outcome: mission.outcome, report: mission.report,
      phases: mission.phases.map((p) => ({
        id: p.id, no: p.no, title: p.title, tagline: p.tagline, xp: p.xp,
        narrative: p.narrative, artifact: p.artifact,
        tasks: p.tasks.map((t) => ({ id: t.id, type: t.type, prompt: t.prompt, options: t.options })),
        evidence: { id: p.evidence.id, title: p.evidence.title },
        done: !!state.phases[p.id],
      })),
    },
    state: {
      tasks: phaseResults,
      phasesDone,
      evidence,
      reportDraft: { ...report.draft, author: report.draft.author || nickname },
      reportScore: report.score,
      reportFeedback: report.feedback,
      canSubmitReport: phasesDone >= 5,
      reportSubmitted: report.score !== null,
    },
  };
}

app.get('/api/mission', auth, (req, res) => {
  res.json(missionView(req.user.id, req.user.nickname));
});

app.post('/api/mission/phase', auth, (req, res) => {
  const phaseId = String(req.body?.phaseId || '');
  const phase = mission.phases.find((p) => p.id === phaseId);
  if (!phase) return fail(res, 400, '阶段不存在');
  const incoming = req.body?.answers && typeof req.body.answers === 'object' ? req.body.answers : {};
  const state = getMissionState(req.user.id);
  if (state.phases[phaseId]) return res.json({ ...missionView(req.user.id, req.user.nickname), already: true });

  const results = {};
  let allCorrect = true;
  let missing = false;
  for (const task of phase.tasks) {
    const raw = incoming[task.id];
    const chosen = Array.isArray(raw) ? [...new Set(raw.map(String))].sort() : [];
    if (!chosen.length) missing = true;
    const expected = [...task.answers].sort();
    const correct = chosen.length === expected.length && chosen.every((v, i) => v === expected[i]);
    results[task.id] = { chosen, correct, explain: task.explain };
    if (!correct) allCorrect = false;
    state.tasks[task.id] = { chosen, correct };
  }
  if (missing) return fail(res, 400, '请先完成本阶段的所有判断');

  let xpEarned = 0;
  if (allCorrect) {
    state.phases[phaseId] = true;
    if (!state.evidenceIds.includes(phase.evidence.id)) state.evidenceIds.push(phase.evidence.id);
    addEvent(req.user.id, 'mission', phaseId, phase.xp, { label: `演练阶段 ${phase.no} · ${phase.title}` });
    xpEarned = phase.xp;
  }
  saveMissionState(req.user.id, state);
  res.json({ results, phaseDone: allCorrect, xpEarned, ...missionView(req.user.id, req.user.nickname) });
});

function saveReport(userId, draft) {
  db.prepare(
    `INSERT INTO reports (user_id, draft, updated_at) VALUES (?, ?, ?)
     ON CONFLICT (user_id) DO UPDATE SET draft = excluded.draft, updated_at = excluded.updated_at`
  ).run(userId, JSON.stringify(draft), nowISO());
}

function cleanDraft(input, nickname) {
  const s = (v, max) => String(v || '').slice(0, max);
  return {
    summary: s(input?.summary, 2000),
    riskLevel: s(input?.riskLevel, 10),
    impact: s(input?.impact, 2000),
    remediation: s(input?.remediation, 2000),
    retest: s(input?.retest, 1000),
    author: s(input?.author, 30) || nickname,
  };
}

app.put('/api/mission/report', auth, (req, res) => {
  const draft = cleanDraft(req.body, req.user.nickname);
  saveReport(req.user.id, draft);
  res.json({ draft, savedAt: nowISO() });
});

function gradeReport(draft) {
  const rubric = [];
  let score = 40;
  rubric.push({ key: 'base', label: '证据链完整', got: 40, max: 40, note: '五个调查阶段全部完成' });

  const summaryLen = draft.summary.trim().length;
  const summaryGot = summaryLen >= 60 ? 15 : summaryLen >= 30 ? 8 : 0;
  score += summaryGot;
  rubric.push({ key: 'summary', label: '摘要', got: summaryGot, max: 15, note: summaryLen >= 60 ? '覆盖范围、漏洞与影响' : '摘要需要至少 60 字，写明授权范围、漏洞类型与影响' });

  const riskGot = draft.riskLevel === '高危' ? 10 : draft.riskLevel === '严重' ? 5 : 0;
  score += riskGot;
  rubric.push({ key: 'risk', label: '风险评级', got: riskGot, max: 10, note: draft.riskLevel === '高危' ? '与 PII 泄露、低门槛利用相符' : '结合数据敏感度与利用门槛，应为高危' });

  const impactLen = draft.impact.trim().length;
  const impactGot = impactLen >= 40 ? 10 : impactLen >= 20 ? 5 : 0;
  score += impactGot;
  rubric.push({ key: 'impact', label: '业务影响', got: impactGot, max: 10, note: impactLen >= 40 ? '写清了数据范围与用户规模' : '需要至少 40 字，写明数据类型与受影响用户规模' });

  const remediationLen = draft.remediation.trim().length;
  const keywords = ['归属', '服务端', '校验', '参数化'];
  const hits = keywords.filter((k) => draft.remediation.includes(k)).length;
  let remediationGot = 0;
  if (remediationLen >= 40) remediationGot = hits >= 2 ? 15 : 8;
  else if (remediationLen >= 20) remediationGot = 4;
  score += remediationGot;
  rubric.push({ key: 'remediation', label: '修复建议', got: remediationGot, max: 15, note: hits >= 2 ? '给出了服务端归属校验与可执行动作' : '修复建议需具体：服务端绑定会话用户、对象级校验、验证标准' });

  const retestLen = draft.retest.trim().length;
  const retestGot = retestLen >= 20 ? 10 : retestLen >= 8 ? 5 : 0;
  score += retestGot;
  rubric.push({ key: 'retest', label: '复测标准', got: retestGot, max: 10, note: retestLen >= 20 ? '给出了修复后的预期行为' : '用至少 20 字描述修复后应如何验证（例如越权请求返回 404/403）' });

  return { score: Math.min(100, score), rubric };
}

app.post('/api/mission/report/submit', auth, (req, res) => {
  const state = getMissionState(req.user.id);
  const phasesDone = Object.values(state.phases).filter(Boolean).length;
  if (phasesDone < 5) return fail(res, 400, '请先完成全部五个调查阶段');
  const draft = cleanDraft(req.body?.draft || req.body, req.user.nickname);
  const { score, rubric } = gradeReport(draft);
  const feedback = rubric.map((r) => ({ key: r.key, label: r.label, got: r.got, max: r.max, note: r.note }));
  saveReport(req.user.id, draft);
  db.prepare('UPDATE reports SET score = ?, feedback = ?, updated_at = ? WHERE user_id = ?')
    .run(score, JSON.stringify(feedback), nowISO(), req.user.id);
  let xpEarned = 0;
  if (score >= 70) {
    const existed = db.prepare('SELECT 1 FROM events WHERE user_id = ? AND kind = ? AND ref = ?').get(req.user.id, 'report', mission.id);
    if (!existed) {
      addEvent(req.user.id, 'report', mission.id, 200, { label: `提交演练报告 ${score} 分` });
      xpEarned = 200;
    }
  }
  res.json({
    score, rubric, passed: score >= 70, expert: score >= 85, xpEarned,
    stats: computeStats(req.user.id),
  });
});


// ---------- career ----------
function careerPayload(uid) {
  const stats = computeStats(uid);
  const role = getCareerRole(uid);
  const progress = getProgressMap(uid);
  const missionState = getMissionState(uid);
  const caseProgress = getCaseProgress(uid);
  const reportRow = db.prepare('SELECT score FROM reports WHERE user_id = ?').get(uid);
  const caseScores = Object.fromEntries([...caseProgress.entries()].map(([caseId, item]) => [caseId, item.score]));
  const readiness = role
    ? computeCareer(role, {
        progress,
        correctByTopic: stats.correctByTopic || {},
        missionPhases: missionState.phases || {},
        reportScore: reportRow?.score ?? 0,
        caseScores,
      })
    : null;
  const roles = careerRoles.map(({ requiredCases, missionRequired, competencies, ...rest }) => ({
    ...rest,
    requiredCases,
    missionRequired,
    competencies,
  }));
  const cases = businessCases.map((item) => {
    const rec = caseProgress.get(item.id);
    return {
      id: item.id,
      title: item.title,
      subtitle: item.subtitle,
      roleTags: item.roleTags,
      minutes: item.minutes,
      xp: item.xp,
      difficulty: item.difficulty,
      brief: item.brief,
      required: role ? roleMap.get(role)?.requiredCases.includes(item.id) || false : false,
      score: rec?.score ?? 0,
      delivered: !!rec?.delivered,
      updatedAt: rec?.updatedAt ?? null,
    };
  });
  return { role, roles, cases, readiness };
}

app.get('/api/career', auth, (req, res) => {
  res.json(careerPayload(req.user.id));
});

app.put('/api/career/role', auth, (req, res) => {
  const role = String(req.body?.role ?? '');
  if (!roleMap.has(role)) return fail(res, 400, '岗位方向不存在');
  saveCareerRole(req.user.id, role);
  res.json(careerPayload(req.user.id));
});

app.get('/api/career/cases/:id', auth, (req, res) => {
  const caseDef = caseMap.get(req.params.id);
  if (!caseDef) return fail(res, 404, '业务案例不存在');
  const rec = getCaseProgress(req.user.id).get(caseDef.id);
  const { tasks, debrief, ...meta } = caseDef;
  res.json({
    ...meta,
    tasks: tasks.map(({ answers, explain, ...task }) => task),
    progress: rec ? { score: rec.score, delivered: rec.delivered, data: rec.data, updatedAt: rec.updatedAt } : null,
    result: rec ? gradeCase(caseDef.id, rec.data) : null,
  });
});

app.post('/api/career/cases/:id/submit', auth, (req, res) => {
  const caseDef = caseMap.get(req.params.id);
  if (!caseDef) return fail(res, 404, '业务案例不存在');
  const submission = {
    answers: req.body?.answers && typeof req.body.answers === 'object' ? req.body.answers : {},
    deliverable: req.body?.deliverable && typeof req.body.deliverable === 'object' ? req.body.deliverable : {},
  };
  const result = gradeCase(caseDef.id, submission);
  const saved = saveCaseProgress(req.user.id, caseDef.id, result.score, result.passed, submission);
  let xpEarned = 0;
  if (result.passed) {
    const existed = db.prepare('SELECT 1 FROM events WHERE user_id = ? AND kind = ? AND ref = ?').get(req.user.id, 'case', caseDef.id);
    if (!existed) {
      addEvent(req.user.id, 'case', caseDef.id, caseDef.xp, { label: `交付《${caseDef.title}》 ${result.score} 分` });
      xpEarned = caseDef.xp;
    }
  }
  res.json({ result, bestScore: saved.bestScore, delivered: saved.delivered, xpEarned, stats: computeStats(req.user.id) });
});

// ---------- local backup for guests ----------
const backupString = (value, max = 160) => (typeof value === 'string' ? value.slice(0, max) : '');
const backupObject = (value) => (value && typeof value === 'object' && !Array.isArray(value) ? value : {});
const backupArray = (value) => (Array.isArray(value) ? value : []);
const backupISO = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? nowISO() : date.toISOString();
};
const backupKnownProgress = (type, id) => {
  if (type === 'note') return notes.some((note) => note.id === id);
  if (type === 'lesson') return lessonMap.has(id);
  if (type === 'lab') return labs.some((lab) => lab.id === id);
  if (type === 'hunt') return huntMap.has(id);
  return false;
};

app.get('/api/backup', auth, (req, res) => {
  const uid = req.user.id;
  const progressRows = db.prepare(
    'SELECT item_type, item_id, score, data, updated_at FROM progress WHERE user_id = ?'
  ).all(uid);
  const eventRows = db.prepare(
    'SELECT kind, ref, xp, meta, created_at FROM events WHERE user_id = ? ORDER BY created_at ASC'
  ).all(uid);
  const attemptRows = db.prepare(
    'SELECT question_id, choice, correct, created_at FROM attempts WHERE user_id = ? ORDER BY created_at ASC'
  ).all(uid);
  const examRows = db.prepare(
    'SELECT id, question_ids, answers, started_at, submitted_at, score, total FROM exams WHERE user_id = ? ORDER BY started_at DESC'
  ).all(uid);
  const reportRow = db.prepare('SELECT draft, score, feedback FROM reports WHERE user_id = ?').get(uid);
  const caseRows = db.prepare(
    'SELECT case_id, score, delivered, data, updated_at FROM case_progress WHERE user_id = ?'
  ).all(uid);

  res.json({
    version: 1,
    exportedAt: nowISO(),
    user: { nickname: req.user.nickname, isGuest: !!req.user.is_guest },
    progress: progressRows.map((row) => ({
      type: row.item_type,
      id: row.item_id,
      score: row.score,
      data: JSON.parse(row.data || '{}'),
      updatedAt: row.updated_at,
    })),
    events: eventRows.map((row) => ({
      kind: row.kind,
      ref: row.ref,
      xp: row.xp,
      label: JSON.parse(row.meta || '{}').label || '',
      at: row.created_at,
    })),
    attempts: attemptRows.map((row) => ({
      questionId: row.question_id,
      choice: row.choice,
      correct: !!row.correct,
      at: row.created_at,
    })),
    exams: examRows.map((row) => ({
      id: row.id,
      questions: JSON.parse(row.question_ids || '[]'),
      answers: JSON.parse(row.answers || '{}'),
      startedAt: row.started_at,
      submittedAt: row.submitted_at,
      score: row.score,
      total: row.total,
    })),
    mission: getMissionState(uid),
    report: reportRow
      ? {
        draft: JSON.parse(reportRow.draft || '{}'),
        score: reportRow.score,
        feedback: JSON.parse(reportRow.feedback || '[]'),
      }
      : null,
    career: {
      role: getCareerRole(uid),
      cases: caseRows.map((row) => ({
        caseId: row.case_id,
        score: row.score,
        delivered: !!row.delivered,
        data: JSON.parse(row.data || '{}'),
        updatedAt: row.updated_at,
      })),
    },
  });
});

app.post('/api/backup/restore', auth, (req, res) => {
  if (!req.isGuest) return fail(res, 403, '请先退出登录，以游客身份导入本地档案');
  const snapshot = req.body || {};
  if (snapshot.version !== 1) return fail(res, 400, '备份版本不支持');
  const uid = req.user.id;
  const imported = { progress: 0, events: 0, attempts: 0, exams: 0, mission: 0, report: 0, cases: 0 };

  for (const row of backupArray(snapshot.progress).slice(0, 600)) {
    const type = backupString(row?.type, 20);
    const id = backupString(row?.id, 80);
    if (!backupKnownProgress(type, id)) continue;
    const rawScore = Number(row?.score);
    const score = Number.isFinite(rawScore) ? Math.max(0, Math.min(100, Math.floor(rawScore))) : null;
    upsertProgress(uid, type, id, score, backupObject(row?.data));
    imported.progress += 1;
  }

  const existingEvents = new Set(
    db.prepare('SELECT kind, ref FROM events WHERE user_id = ?').all(uid)
      .map((row) => `${row.kind}\u0000${row.ref}`)
  );
  for (const row of backupArray(snapshot.events).slice(0, 1200)) {
    const kind = backupString(row?.kind, 20);
    const ref = backupString(row?.ref, 80);
    if (!kind || !ref) continue;
    const key = `${kind}\u0000${ref}`;
    if (existingEvents.has(key)) continue;
    const xp = Math.max(0, Math.min(500, Math.floor(Number(row?.xp) || 0)));
    addEvent(uid, kind, ref, xp, { label: backupString(row?.label, 120) }, backupISO(row?.at));
    existingEvents.add(key);
    imported.events += 1;
  }

  const existingAttempts = new Set(
    db.prepare('SELECT question_id, created_at FROM attempts WHERE user_id = ?').all(uid)
      .map((row) => `${row.question_id}\u0000${row.created_at}`)
  );
  for (const row of backupArray(snapshot.attempts).slice(0, 1500)) {
    const questionId = backupString(row?.questionId, 80);
    const question = questionMap.get(questionId);
    const choice = Number(row?.choice);
    if (!question || !Number.isInteger(choice) || choice < 0 || choice > 3) continue;
    const at = backupISO(row?.at);
    const key = `${questionId}\u0000${at}`;
    if (existingAttempts.has(key)) continue;
    db.prepare(
      'INSERT INTO attempts (user_id, question_id, choice, correct, exam_id, created_at) VALUES (?, ?, ?, ?, NULL, ?)'
    ).run(uid, questionId, choice, choice === question.answer ? 1 : 0, at);
    existingAttempts.add(key);
    imported.attempts += 1;
  }

  const existingExamIds = new Set(
    db.prepare('SELECT id FROM exams WHERE user_id = ?').all(uid).map((row) => row.id)
  );
  for (const row of backupArray(snapshot.exams).slice(0, 120)) {
    const questions = backupArray(row?.questions)
      .filter((id) => typeof id === 'string' && questionMap.has(id))
      .slice(0, 60);
    if (!questions.length) continue;
    const id = backupString(row?.id, 80) || crypto.randomUUID();
    if (existingExamIds.has(id)) continue;
    const total = questions.length;
    const rawScore = Number(row?.score);
    const score = Number.isFinite(rawScore) ? Math.max(0, Math.min(total, Math.floor(rawScore))) : null;
    const startedAt = backupISO(row?.startedAt);
    const submittedAt = row?.submittedAt ? backupISO(row.submittedAt) : null;
    try {
      db.prepare(
        'INSERT INTO exams (id, user_id, question_ids, answers, started_at, submitted_at, score, total) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
      ).run(
        id, uid, JSON.stringify(questions), JSON.stringify(backupObject(row?.answers)),
        startedAt, submittedAt, score, total
      );
      existingExamIds.add(id);
      imported.exams += 1;
    } catch {
      // Exam IDs are global primary keys; skip a collision from another account.
    }
  }

  const incomingMission = backupObject(snapshot.mission);
  const missionHasContent = Object.keys(incomingMission).length > 0 && (
    Object.values(backupObject(incomingMission.phases)).some(Boolean)
    || Object.keys(backupObject(incomingMission.tasks)).length > 0
    || backupArray(incomingMission.evidenceIds).length > 0
    || Object.values(backupObject(incomingMission.reportDraft)).some((value) => String(value || '').trim() !== '')
  );
  if (missionHasContent) {
    const current = getMissionState(uid);
    const incomingPhases = backupObject(incomingMission.phases);
    const phases = { ...(current.phases || {}), ...incomingPhases };
    for (const [key, value] of Object.entries(incomingPhases)) if (value) phases[key] = true;
    const evidenceIds = [...new Set([
      ...(current.evidenceIds || []),
      ...backupArray(incomingMission.evidenceIds).filter((id) => typeof id === 'string').slice(0, 100),
    ])];
    const tasks = { ...(current.tasks || {}), ...backupObject(incomingMission.tasks) };
    const hasDraft = (draft) => !!draft && Object.values(draft).some((value) => String(value || '').trim() !== '');
    const incomingDraft = backupObject(incomingMission.reportDraft);
    const reportDraft = hasDraft(current.reportDraft) ? current.reportDraft : (incomingDraft || current.reportDraft || {});
    saveMissionState(uid, { ...current, tasks, phases, evidenceIds, reportDraft });
    imported.mission = 1;
  }

  const incomingReport = backupObject(snapshot.report);
  if (Object.keys(incomingReport).length) {
    const rawScore = Number(incomingReport.score);
    const score = Number.isFinite(rawScore) ? Math.max(0, Math.min(100, Math.floor(rawScore))) : null;
    const draft = JSON.stringify(backupObject(incomingReport.draft));
    const feedback = JSON.stringify(backupArray(incomingReport.feedback).slice(0, 20));
    const existing = db.prepare('SELECT score FROM reports WHERE user_id = ?').get(uid);
    if (!existing) {
      db.prepare('INSERT INTO reports (user_id, draft, score, feedback, updated_at) VALUES (?, ?, ?, ?, ?)')
        .run(uid, draft, score, feedback, nowISO());
      imported.report = 1;
    } else if ((score ?? -1) > (existing.score ?? -1)) {
      db.prepare('UPDATE reports SET draft = ?, score = ?, feedback = ?, updated_at = ? WHERE user_id = ?')
        .run(draft, score, feedback, nowISO(), uid);
      imported.report = 1;
    }
  }

  const incomingCareer = backupObject(snapshot.career);
  const role = backupString(incomingCareer.role, 40);
  if (role && roleMap.has(role) && !getCareerRole(uid)) saveCareerRole(uid, role);
  for (const row of backupArray(incomingCareer.cases).slice(0, 200)) {
    const caseId = backupString(row?.caseId, 80);
    if (!caseMap.has(caseId)) continue;
    const score = Math.max(0, Math.min(100, Math.floor(Number(row?.score) || 0)));
    saveCaseProgress(uid, caseId, score, row?.delivered === true, backupObject(row?.data));
    imported.cases += 1;
  }

  res.json({ ok: true, imported, stats: computeStats(uid) });
});

// ---------- profile ----------

app.get('/api/profile', auth, (req, res) => {
  const exams = db.prepare('SELECT id, score, total, started_at, submitted_at FROM exams WHERE user_id = ? ORDER BY started_at DESC LIMIT 12').all(req.user.id);
  res.json({
    user: publicUser(req.user),
    stats: computeStats(req.user.id),
    exams: exams.map((r) => ({
      id: r.id, score: r.score, total: r.total, startedAt: r.started_at, submittedAt: r.submitted_at,
      ratio: r.submitted_at ? Math.round((r.score / r.total) * 100) : null,
    })),
  });
});

app.patch('/api/profile', auth, (req, res) => {
  const nickname = String(req.body?.nickname || '').trim();
  if (nickname.length < 2 || nickname.length > 20) return fail(res, 400, '昵称需要 2-20 个字符');
  db.prepare('UPDATE users SET nickname = ? WHERE id = ?').run(nickname, req.user.id);
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  res.json({ user: publicUser(user) });
});

app.post('/api/profile/reset', auth, (req, res) => {
  const uid = req.user.id;
  db.prepare('DELETE FROM events WHERE user_id = ?').run(uid);
  db.prepare('DELETE FROM progress WHERE user_id = ?').run(uid);
  db.prepare('DELETE FROM attempts WHERE user_id = ?').run(uid);
  db.prepare('DELETE FROM exams WHERE user_id = ?').run(uid);
  db.prepare('DELETE FROM mission_state WHERE user_id = ?').run(uid);
  db.prepare('DELETE FROM reports WHERE user_id = ?').run(uid);
  db.prepare('DELETE FROM career_profiles WHERE user_id = ?').run(uid);
  db.prepare('DELETE FROM case_progress WHERE user_id = ?').run(uid);
  res.json({ ok: true, stats: computeStats(uid) });
});

app.use('/api', (req, res) => fail(res, 404, '接口不存在'));

// ---------- static hosting for production ----------
const dist = path.resolve('dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use((err, req, res, next) => {
  console.error(err);
  if (res.headersSent) return next(err);
  fail(res, 500, '服务器内部错误');
});

const PORT = Number(process.env.PORT) || 3001;
app.listen(PORT, () => {
  console.log(`[lifeng] api on http://localhost:${PORT}`);
});
