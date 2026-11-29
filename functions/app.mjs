import { notes } from './content/notes.js';
import { labs } from './content/labs.js';
import { hunts, huntMap } from './content/hunts.js';
import { questions, questionMap, topicLabels } from './content/questions.js';
import { mission } from './content/mission.js';
import { stages } from './content/roadmap.js';
import { courses, courseMap, lessonMap } from './content/courses.js';
import { careerRoles, businessCases, caseMap, roleMap, gradeCase, computeCareer } from './content/career.js';

const nowISO = () => new Date().toISOString();
const CN_OFFSET = 8 * 60 * 60 * 1000;
const dayKey = (iso) => new Date(new Date(iso).getTime() + CN_OFFSET).toISOString().slice(0, 10);
const cnToday = () => new Date(Date.now() + CN_OFFSET).toISOString().slice(0, 10);

const LEVELS = [
  { xp: 0, name: '旁观者', note: '刚开始接触安全' },
  { xp: 250, name: '学徒', note: '掌握基础工具与协议' },
  { xp: 700, name: '猎手', note: '能独立完成单点漏洞验证' },
  { xp: 1400, name: '攻防工程师', note: '能覆盖完整攻击面' },
  { xp: 2400, name: '红队指挥', note: '能组织完整作业' },
  { xp: 4000, name: '首席专家', note: '方法论与交付能力成熟' },
];

const NOTE_MAP = new Map(notes.map((n) => [n.id, n]));
const LAB_MAP = new Map(labs.map((l) => [l.id, l]));
const DEFAULT_DRAFT = { summary: '', riskLevel: '', impact: '', remediation: '', retest: '', author: '' };

const levelFor = (xp) => {
  let index = 0;
  for (let i = 0; i < LEVELS.length; i++) if (xp >= LEVELS[i].xp) index = i;
  const current = LEVELS[index];
  const next = LEVELS[index + 1] || null;
  const spanEnd = next ? next.xp : current.xp + 1600;
  return {
    index,
    name: current.name,
    note: current.note,
    xp,
    spanStart: current.xp,
    spanEnd,
    nextXp: next ? next.xp : null,
    nextName: next ? next.name : null,
    progress: next ? Math.min(1, Math.max(0, (xp - current.xp) / (spanEnd - current.xp))) : 1,
    ladder: LEVELS.map((l, i) => ({ name: l.name, xp: l.xp, reached: i <= index, current: i === index })),
  };
};

const sameSet = (a = [], b = []) =>
  a.length === b.length && [...a].sort().every((v, i) => v === [...b].sort()[i]);

const asJson = (value) => {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') {
    try { return JSON.parse(value); } catch { return null; }
  }
  return value;
};

export function createApp({ store, requireUser, BackendError }) {
  const fail = (code, status) => { throw new BackendError(code, status); };
  const json = (value, status = 200, headers = {}) =>
    Response.json(value, { status, headers: { 'cache-control': 'private, no-store', ...headers } });

  const GUEST_COOKIE = 'lifeng_guest';
  const GUEST_MAX_AGE = 30 * 24 * 60 * 60;
  const guestTokenOf = (request) => {
    const header = request.headers.get('x-lifeng-guest');
    if (header && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(header)) {
      return header.toLowerCase();
    }
    const raw = request.headers.get('cookie') || '';
    const match = raw.match(/(?:^|;\s*)lifeng_guest=([0-9a-f-]{36})(?:;|$)/);
    return match ? match[1] : null;
  };
  const guestCookie = (token, secure) =>
    `${GUEST_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${GUEST_MAX_AGE}${secure ? '; Secure' : ''}`;
  const clearGuestCookie = (secure) =>
    `${GUEST_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure ? '; Secure' : ''}`;
  const tryPlatformUser = (ctx) => {
    try {
      return requireUser(ctx);
    } catch (error) {
      if (
        error?.status === 401
        || error?.code === 'login_required'
        || error?.code === 'invalid_user_context'
      ) return null;
      throw error;
    }
  };

  const readJson = async (request, max = 65536) => {
    const type = request.headers.get('content-type')?.split(';')[0].trim();
    if (type !== 'application/json') fail('invalid_input', 415);
    const reader = request.body?.getReader();
    if (!reader) fail('invalid_input', 400);
    let size = 0;
    const chunks = [];
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.length;
        if (size > max) { await reader.cancel(); fail('payload_too_large', 413); }
        chunks.push(value);
      }
    } finally {
      reader.releaseLock();
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
    try {
      const parsed = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) fail('invalid_input', 400);
      return parsed;
    } catch (error) {
      if (error instanceof BackendError) throw error;
      fail('invalid_input', 400);
    }
  };

  const publicUser = async (uid, user, isGuest = false) => {
    const profile = await store.getProfile(uid);
    const platformName = typeof user?.name === 'string' ? user.name.trim().slice(0, 20) : '';
    return {
      id: uid,
      nickname: profile?.display_name || platformName || (isGuest ? '游客' : '砺锋学员'),
      email: '',
      createdAt: profile?.created_at || '',
      isGuest,
    };
  };

  const resolveIdentity = (ctx) => {
    const platform = tryPlatformUser(ctx);
    if (platform) {
      return { ownerId: platform.id, platformUser: platform, guestToken: null, isGuest: false };
    }
    const token = guestTokenOf(ctx.request);
    if (!token) fail('session_required', 401);
    return {
      ownerId: `guest:${token}`,
      platformUser: { name: '游客' },
      guestToken: token,
      isGuest: true,
    };
  };

  const getProgress = async (uid) => {
    const rows = await store.getProgress(uid);
    const map = new Map();
    for (const row of rows) {
      map.set(`${row.item_type}:${row.item_id}`, {
        id: row.id,
        type: row.item_type,
        itemId: row.item_id,
        score: row.score,
        data: asJson(row.data) || {},
        updatedAt: row.updated_at,
      });
    }
    return map;
  };

  const saveProgress = async (uid, type, itemId, score, data) => {
    const progress = await getProgress(uid);
    const existing = progress.get(`${type}:${itemId}`);
    if (existing) {
      await store.updateProgress(uid, existing.id, {
        score,
        data,
        updated_at: nowISO(),
      });
    } else {
      await store.insertProgress({
        id: crypto.randomUUID(),
        owner_id: uid,
        item_type: type,
        item_id: itemId,
        score,
        data,
        updated_at: nowISO(),
      });
    }
  };

  const addEvent = async (uid, kind, ref, xp, meta, createdAt = nowISO()) => {
    const existing = await store.findEvent(uid, kind, ref);
    if (existing) return false;
    try {
      await store.insertEvent({
        id: crypto.randomUUID(),
        owner_id: uid,
        kind,
        ref,
        xp,
        meta,
        created_at: createdAt,
      });
      return true;
    } catch (error) {
      const again = await store.findEvent(uid, kind, ref);
      if (again) return false;
      throw error;
    }
  };

  const attemptsFrom = (rows) => {
    const last = new Map();
    const correctSet = new Set();
    const wrongEver = new Set();
    for (const row of rows) {
      last.set(row.question_id, { choice: row.choice, correct: !!row.correct });
      if (row.correct) correctSet.add(row.question_id);
      else if (!correctSet.has(row.question_id)) wrongEver.add(row.question_id);
    }
    return { last, correctSet, wrongIds: [...wrongEver].filter((id) => !correctSet.has(id)) };
  };

  const statsFor = async (uid) => {
    const [events, progress, attempts, exams, missionData, reportRow] = await Promise.all([
      store.getEvents(uid),
      getProgress(uid),
      store.getAttempts(uid),
      store.getExams(uid),
      store.getMission(uid),
      store.getReport(uid),
    ]);
    const attemptState = attemptsFrom(attempts);
    const notesDone = [...progress.values()].filter((p) => p.type === 'note').length;
    const lessonsDone = [...progress.values()].filter((p) => p.type === 'lesson').length;
    const labsDone = [...progress.values()].filter((p) => p.type === 'lab').length;
    const huntsDone = [...progress.values()].filter((p) => p.type === 'hunt' && (p.score ?? 0) >= 100).length;
    const xp = events.reduce((sum, e) => sum + (e.xp || 0), 0);
    const correct = attemptState.correctSet.size;
    const submitted = exams.filter((e) => e.submitted_at);
    const examBest = submitted.length
      ? Math.max(...submitted.map((e) => Math.round((e.score / e.total) * 100)))
      : 0;
    const missionState = { tasks: {}, phases: {}, evidenceIds: [], ...(asJson(missionData) || {}) };
    const phaseCount = Object.values(missionState.phases || {}).filter(Boolean).length;
    const reportScore = reportRow?.score ?? null;

    const correctByTopic = {};
    for (const id of attemptState.correctSet) {
      const q = questionMap.get(id);
      if (q) correctByTopic[q.topic] = (correctByTopic[q.topic] || 0) + 1;
    }
    const domains = {
      web: Math.min(100, (correctByTopic.web || 0) * 4 + labsDone * 18 + huntsDone * 5),
      intranet: Math.min(100, (correctByTopic.intranet || 0) * 8 + (progress.has('note:n-ad') ? 18 : 0) + huntsDone * 4),
      cloud: Math.min(100, (correctByTopic.cloud || 0) * 10 + (progress.has('note:n-cloud') ? 20 : 0)),
      ops: Math.min(100, (correctByTopic.ops || 0) * 8 + (progress.has('note:n-ops') ? 18 : 0) + examBest * 0.2),
      compliance: Math.min(100, (correctByTopic.compliance || 0) * 10 + phaseCount * 8 + (reportScore || 0) * 0.3),
    };
    const radar = [
      { key: 'web', label: 'Web 攻防', value: Math.round(domains.web) },
      { key: 'intranet', label: '内网身份', value: Math.round(domains.intranet) },
      { key: 'cloud', label: '云与容器', value: Math.round(domains.cloud) },
      { key: 'ops', label: '运营应急', value: Math.round(domains.ops) },
      { key: 'compliance', label: '合规交付', value: Math.round(domains.compliance) },
    ];

    const dayMap = new Map();
    for (const e of events) {
      const key = dayKey(e.created_at);
      const cell = dayMap.get(key) || { count: 0, xp: 0 };
      cell.count += 1;
      cell.xp += e.xp || 0;
      dayMap.set(key, cell);
    }
    const heatmap = [];
    const nowCn = new Date(Date.now() + CN_OFFSET);
    for (let i = 83; i >= 0; i--) {
      const d = new Date(nowCn);
      d.setUTCDate(d.getUTCDate() - i);
      const key = d.toISOString().slice(0, 10);
      const cell = dayMap.get(key) || { count: 0, xp: 0 };
      heatmap.push({ date: key, count: cell.count, xp: cell.xp });
    }

    const today = cnToday();
    let cursor = new Date(`${today}T00:00:00.000Z`);
    if (!dayMap.has(today)) cursor = new Date(cursor.getTime() - 86400000);
    let streak = 0;
    while (dayMap.has(cursor.toISOString().slice(0, 10))) {
      streak += 1;
      cursor = new Date(cursor.getTime() - 86400000);
    }

    const recent = [...events]
      .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
      .slice(0, 8)
      .map((e) => ({
        kind: e.kind,
        ref: e.ref,
        xp: e.xp,
        label: asJson(e.meta)?.label || '',
        at: e.created_at,
      }));

    const level = levelFor(xp);
    const badges = [
      { id: 'first-note', label: '第一页', desc: '完成第一篇笔记', earned: notesDone >= 1 },
      { id: 'first-lesson', label: '开学', desc: '完成第一节课', earned: lessonsDone >= 1 },
      { id: 'first-blood', label: '首杀', desc: '通关第一个靶场', earned: labsDone >= 1 },
      { id: 'hunter', label: '猎手', desc: '通过 3 个代码审计挑战', earned: huntsDone >= 3 },
      { id: 'auditor', label: '审计员', desc: '通过全部 6 个挑战', earned: huntsDone >= 6 },
      { id: 'streak7', label: '连续七日', desc: '连续训练 7 天', earned: streak >= 7 },
      { id: 'examiner', label: '考场稳手', desc: '模拟考试达到 80 分', earned: examBest >= 80 },
      { id: 'reporter', label: '交付者', desc: '演练报告评估合格', earned: (reportScore || 0) >= 70 },
      { id: 'expert-report', label: '专家级报告', desc: '演练报告达到 85 分', earned: (reportScore || 0) >= 85 },
      { id: 'scholar', label: '题库深耕', desc: '累计答对 30 题', earned: correct >= 30 },
      { id: 'veteran', label: '体系成型', desc: '达到攻防工程师等级', earned: xp >= 1400 },
    ];

    return {
      xp,
      level,
      streak,
      correct,
      answered: attemptState.last.size,
      wrongCount: attemptState.wrongIds.length,
      notesDone,
      lessonsDone,
      labsDone,
      huntsDone,
      examsTaken: submitted.length,
      examBest,
      missionPhases: phaseCount,
      reportScore,
      correctByTopic,
      radar,
      heatmap,
      recent,
      badges,
      counts: { notes: notes.length, lessons: [...lessonMap.values()].length, labs: labs.length, hunts: hunts.length, questions: questions.length, stages: stages.length },
    };
  };

  const roadmapFor = async (uid, stats) => {
    const [progress, attempts, missionData, reportRow] = await Promise.all([
      getProgress(uid),
      store.getAttempts(uid),
      store.getMission(uid),
      store.getReport(uid),
    ]);
    const attemptState = attemptsFrom(attempts);
    const missionState = { tasks: {}, phases: {}, evidenceIds: [], ...(asJson(missionData) || {}) };
    const reportScore = reportRow?.score ?? 0;
    const topicCorrect = (topic) => {
      let count = 0;
      for (const id of attemptState.correctSet) {
        const q = questionMap.get(id);
        if (q && (topic === 'all' || q.topic === topic)) count += 1;
      }
      return count;
    };
    const result = stages.map((stage) => {
      const modules = stage.modules.map((m) => {
        let done = false;
        let detail = '';
        if (m.type === 'note') {
          done = progress.has(`note:${m.ref}`);
          detail = done ? '已完成' : '未读';
        } else if (m.type === 'lab') {
          done = progress.has(`lab:${m.ref}`);
          detail = done ? '已通关' : '未通关';
        } else if (m.type === 'hunt') {
          const rec = progress.get(`hunt:${m.ref}`);
          done = !!rec && (rec.score ?? 0) >= 100;
          detail = done ? '已通过' : rec?.score ? `最高 ${rec.score}%` : '未通过';
        } else if (m.type === 'bank') {
          const n = topicCorrect(m.ref);
          done = n >= (m.need || 8);
          detail = `${Math.min(n, m.need || 8)}/${m.need || 8} 题`;
        } else if (m.type === 'mission') {
          done = ['p1', 'p2', 'p3', 'p4', 'p5'].every((p) => missionState.phases?.[p]);
          detail = done ? '已完成' : `${Object.values(missionState.phases || {}).filter(Boolean).length}/5 阶段`;
        } else if (m.type === 'capstone' && m.ref === 'hunts') {
          done = stats.huntsDone >= (m.need || 6);
          detail = `${Math.min(stats.huntsDone, m.need || 6)}/${m.need || 6} 个`;
        } else if (m.type === 'capstone' && m.ref === 'report') {
          done = reportScore >= (m.need || 85);
          detail = reportScore ? `报告 ${reportScore} 分` : '未提交';
        }
        return { ...m, done, detail };
      });
      const doneCount = modules.filter((m) => m.done).length;
      return {
        ...stage,
        modules,
        doneCount,
        total: modules.length,
        ratio: modules.length ? doneCount / modules.length : 0,
        done: doneCount === modules.length,
      };
    });
    return result.map((stage, idx) => ({
      ...stage,
      unlocked: idx === 0 || result[idx - 1].ratio >= 0.5,
    }));
  };

  const getMissionState = async (uid) => {
    const raw = asJson(await store.getMission(uid)) || {};
    return {
      tasks: {},
      phases: {},
      evidenceIds: [],
      reportDraft: {},
      ...raw,
    };
  };

  const getReportState = async (uid) => {
    const row = await store.getReport(uid);
    return {
      draft: { ...DEFAULT_DRAFT, ...(asJson(row?.draft) || {}) },
      score: row?.score ?? null,
      feedback: asJson(row?.feedback) || [],
    };
  };

  const cleanDraft = (input, nickname) => {
    const s = (v, max) => String(v ?? '').slice(0, max);
    return {
      summary: s(input?.summary, 2000),
      riskLevel: s(input?.riskLevel, 10),
      impact: s(input?.impact, 2000),
      remediation: s(input?.remediation, 2000),
      retest: s(input?.retest, 1000),
      author: s(input?.author, 30) || nickname,
    };
  };

  const gradeReport = (draft) => {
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
    const hits = ['归属', '服务端', '校验', '参数化'].filter((k) => draft.remediation.includes(k)).length;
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
  };

  const missionView = async (uid, nickname) => {
    const state = await getMissionState(uid);
    const report = await getReportState(uid);
    const phaseResults = {};
    for (const phase of mission.phases) {
      const taskResults = {};
      for (const task of phase.tasks) {
        const rec = state.tasks?.[task.id];
        if (rec) taskResults[task.id] = { chosen: rec.chosen, correct: rec.correct, explain: task.explain };
      }
      phaseResults[phase.id] = { done: !!state.phases?.[phase.id], tasks: taskResults };
    }
    const evidence = mission.phases
      .map((p) => p.evidence)
      .filter((e) => (state.evidenceIds || []).includes(e.id));
    const phasesDone = Object.values(state.phases || {}).filter(Boolean).length;
    return {
      mission: {
        id: mission.id,
        code: mission.code,
        name: mission.name,
        client: mission.client,
        window: mission.window,
        testerRole: mission.testerRole,
        scope: mission.scope,
        outOfScope: mission.outOfScope,
        rules: mission.rules,
        brief: mission.brief,
        outcome: mission.outcome,
        report: mission.report,
        phases: mission.phases.map((p) => ({
          id: p.id,
          no: p.no,
          title: p.title,
          tagline: p.tagline,
          xp: p.xp,
          narrative: p.narrative,
          artifact: p.artifact,
          tasks: p.tasks.map((t) => ({ id: t.id, type: t.type, prompt: t.prompt, options: t.options })),
          evidence: { id: p.evidence.id, title: p.evidence.title },
          done: !!state.phases?.[p.id],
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
  };

  const examResult = (exam) => {
    const ids = asJson(exam.question_ids) || [];
    const answers = asJson(exam.answers) || {};
    let score = 0;
    const details = ids.map((qid) => {
      const q = questionMap.get(qid);
      if (!q) return null;
      const chosen = answers[qid];
      const correct = chosen === q.answer;
      if (correct) score += 1;
      return {
        questionId: qid,
        stem: q.stem,
        topic: q.topic,
        options: q.options,
        chosen,
        answer: q.answer,
        correct,
        explain: q.explain,
      };
    }).filter(Boolean);
    const byTopic = {};
    for (const d of details) {
      const t = (byTopic[d.topic] ||= { topic: d.topic, label: topicLabels[d.topic], total: 0, correct: 0 });
      t.total += 1;
      if (d.correct) t.correct += 1;
    }
    return {
      id: exam.id,
      score,
      total: ids.length,
      ratio: Math.round((score / ids.length) * 100),
      details,
      byTopic: Object.values(byTopic),
    };
  };

  return async (ctx) => {
    const request = ctx.request;
    const url = new URL(request.url);
    let path = url.pathname;
    const match = path.match(/^\/(?:functions\/v1\/)?(?:app|app-d[0-9a-f]{32})(\/.*)?$/);
    if (match) path = match[1] || '/';
    if (path === '/api/health' && request.method === 'GET') return json({ ok: true });
    if (!path.startsWith('/api/')) fail('not_found', 404);

    const method = request.method;
    const secure = url.protocol === 'https:';

    if (path === '/api/session' && method === 'POST') {
      const platform = tryPlatformUser(ctx);
      const guestToken = guestTokenOf(request);
      if (platform) {
        let merged = false;
        if (guestToken) {
          merged = await store.mergeGuest(`guest:${guestToken}`, platform.id);
        }
        const user = await publicUser(platform.id, platform, false);
        const headers = guestToken ? { 'Set-Cookie': clearGuestCookie(secure) } : {};
        return json({ user, stats: await statsFor(platform.id), merged: Boolean(merged), created: false }, 200, headers);
      }
      if (guestToken) {
        const ownerId = `guest:${guestToken}`;
        const user = await publicUser(ownerId, { name: '游客' }, true);
        return json({ user, stats: await statsFor(ownerId), merged: false, guestToken, created: false });
      }
      const newToken = crypto.randomUUID();
      const ownerId = `guest:${newToken}`;
      const user = await publicUser(ownerId, { name: '游客' }, true);
      return json(
        { user, stats: await statsFor(ownerId), merged: false, guestToken: newToken, created: true },
        200,
        { 'Set-Cookie': guestCookie(newToken, secure) }
      );
    }

    const identity = resolveIdentity(ctx);
    const uid = identity.ownerId;
    const user = identity.platformUser;
    const isGuest = identity.isGuest;

    if (path === '/api/auth/me' && method === 'GET') {
      return json({ user: await publicUser(uid, user, isGuest), stats: await statsFor(uid) });
    }

    if (path === '/api/stats' && method === 'GET') return json(await statsFor(uid));

    if (path === '/api/roadmap' && method === 'GET') {
      const stats = await statsFor(uid);
      return json({ stages: await roadmapFor(uid, stats) });
    }

    const noteMatch = path.match(/^\/api\/notes\/([a-z0-9-]+)$/);
    if (noteMatch && method === 'GET') {
      const note = NOTE_MAP.get(noteMatch[1]);
      if (!note) fail('not_found', 404);
      const progress = await getProgress(uid);
      const done = progress.has(`note:${note.id}`);
      const { checkpoint, ...rest } = note;
      return json({
        ...rest,
        checkpoint: {
          q: checkpoint.q,
          options: checkpoint.options,
          ...(done ? { explain: checkpoint.explain, answer: checkpoint.answer } : {}),
        },
        done,
      });
    }

    const noteComplete = path.match(/^\/api\/notes\/([a-z0-9-]+)\/complete$/);
    if (noteComplete && method === 'POST') {
      const note = NOTE_MAP.get(noteComplete[1]);
      if (!note) fail('not_found', 404);
      const body = await readJson(request, 8192);
      const answer = Number(body.answer);
      const progress = await getProgress(uid);
      const already = progress.has(`note:${note.id}`);
      if (answer !== note.checkpoint.answer) {
        return json({ correct: false, already, message: '答案不对，回到正文再确认一次。' });
      }
      if (!already) {
        await saveProgress(uid, 'note', note.id, null, { checkpoint: note.checkpoint.answer });
        await addEvent(uid, 'note', note.id, note.xp, { label: `完成笔记《${note.title}》` });
      }
      return json({
        correct: true,
        already,
        explain: note.checkpoint.explain,
        answer: note.checkpoint.answer,
        xpEarned: already ? 0 : note.xp,
        stats: await statsFor(uid),
      });
    }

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

    if (path === '/api/courses' && method === 'GET') {
      const progress = await getProgress(uid);
      return json({ courses: courses.map((course) => coursePayload(course, progress)) });
    }

    const courseMatch = path.match(/^\/api\/courses\/([a-z0-9-]+)$/);
    if (courseMatch && method === 'GET') {
      const course = courseMap.get(courseMatch[1]);
      if (!course) fail('not_found', 404);
      return json(coursePayload(course, await getProgress(uid)));
    }

    const lessonMatch = path.match(/^\/api\/courses\/([a-z0-9-]+)\/lessons\/([a-z0-9-]+)$/);
    if (lessonMatch && method === 'GET') {
      const course = courseMap.get(lessonMatch[1]);
      const lesson = lessonMap.get(lessonMatch[2]);
      if (!course || !lesson || lesson.courseId !== course.id) fail('not_found', 404);
      const progress = await getProgress(uid);
      const done = progress.has(`lesson:${lesson.id}`);
      const lessons = course.lessons.map((item) => ({
        id: item.id, no: item.no, title: item.title, done: progress.has(`lesson:${item.id}`),
      }));
      const { checkpoint, ...rest } = lesson;
      return json({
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
    }

    const lessonComplete = path.match(/^\/api\/courses\/([a-z0-9-]+)\/lessons\/([a-z0-9-]+)\/complete$/);
    if (lessonComplete && method === 'POST') {
      const course = courseMap.get(lessonComplete[1]);
      const lesson = lessonMap.get(lessonComplete[2]);
      if (!course || !lesson || lesson.courseId !== course.id) fail('not_found', 404);
      const body = await readJson(request, 8192);
      const answer = Number(body.answer);
      if (!Number.isInteger(answer) || answer < 0 || answer > 3) fail('invalid_input', 400);
      if (answer !== lesson.checkpoint.answer) {
        return json({ correct: false, message: '答案不对，回到正文再确认一次。' });
      }
      const progress = await getProgress(uid);
      const already = progress.has(`lesson:${lesson.id}`);
      if (!already) {
        await saveProgress(uid, 'lesson', lesson.id, null, { checkpoint: lesson.checkpoint.answer });
        await addEvent(uid, 'lesson', lesson.id, lesson.xp, {
          label: `完成课程《${course.title} · ${lesson.title}》`,
        });
      }
      return json({
        correct: true,
        already,
        explain: lesson.checkpoint.explain,
        answer: lesson.checkpoint.answer,
        xpEarned: already ? 0 : lesson.xp,
        stats: await statsFor(uid),
      });
    }

    if (path === '/api/labs' && method === 'GET') {
      const progress = await getProgress(uid);
      return json({
        labs: labs.map((l) => ({
          id: l.id, name: l.name, subtitle: l.subtitle, topic: l.topic, difficulty: l.difficulty,
          minutes: l.minutes, xp: l.xp, host: l.host, summary: l.summary,
          done: progress.has(`lab:${l.id}`),
        })),
      });
    }

    const labMatch = path.match(/^\/api\/labs\/([a-z0-9-]+)$/);
    if (labMatch && method === 'GET') {
      const lab = LAB_MAP.get(labMatch[1]);
      if (!lab) fail('not_found', 404);
      const done = (await getProgress(uid)).has(`lab:${lab.id}`);
      const { debrief, ...rest } = lab;
      return json({ ...rest, done, ...(done ? { debrief } : {}) });
    }

    const labSubmit = path.match(/^\/api\/labs\/([a-z0-9-]+)\/submit$/);
    if (labSubmit && method === 'POST') {
      const lab = LAB_MAP.get(labSubmit[1]);
      if (!lab) fail('not_found', 404);
      const body = await readJson(request, 8192);
      const submitted = String(body.flag ?? '').trim();
      if (submitted !== lab.flag) {
        return json({ ok: false, message: 'Flag 不正确。回到目标站点，利用漏洞页面会给出完整 Flag。' });
      }
      const progress = await getProgress(uid);
      const already = progress.has(`lab:${lab.id}`);
      if (!already) {
        await saveProgress(uid, 'lab', lab.id, 100, { flagSubmitted: true });
        await addEvent(uid, 'lab', lab.id, lab.xp, { label: `通关靶场《${lab.name}》` });
      }
      return json({
        ok: true,
        already,
        debrief: lab.debrief,
        xpEarned: already ? 0 : lab.xp,
        stats: await statsFor(uid),
      });
    }

    if (path === '/api/hunts' && method === 'GET') {
      const progress = await getProgress(uid);
      return json({
        hunts: hunts.map((h) => {
          const rec = progress.get(`hunt:${h.id}`);
          const done = !!rec && (rec.score ?? 0) >= 100;
          return {
            id: h.id, title: h.title, lang: h.lang, cwe: h.cwe, difficulty: h.difficulty,
            minutes: h.minutes, xp: h.xp, intro: h.intro, done, best: rec?.score ?? 0,
          };
        }),
      });
    }

    const huntMatch = path.match(/^\/api\/hunts\/([a-z0-9-]+)$/);
    if (huntMatch && method === 'GET') {
      const hunt = huntMap.get(huntMatch[1]);
      if (!hunt) fail('not_found', 404);
      const rec = (await getProgress(uid)).get(`hunt:${hunt.id}`);
      const done = !!rec && (rec.score ?? 0) >= 100;
      const base = {
        id: hunt.id, title: hunt.title, lang: hunt.lang, cwe: hunt.cwe, difficulty: hunt.difficulty,
        minutes: hunt.minutes, xp: hunt.xp, intro: hunt.intro, file: hunt.file,
        code: hunt.code, vectors: hunt.vectors, fixes: hunt.fixes, hint: hunt.hint,
        done, best: rec?.score ?? 0,
      };
      if (done) base.reveal = { vulnLines: hunt.vulnLines, explain: hunt.explain, safeSnippet: hunt.safeSnippet };
      return json(base);
    }

    const huntSubmit = path.match(/^\/api\/hunts\/([a-z0-9-]+)\/submit$/);
    if (huntSubmit && method === 'POST') {
      const hunt = huntMap.get(huntSubmit[1]);
      if (!hunt) fail('not_found', 404);
      const body = await readJson(request, 16384);
      const lines = Array.isArray(body.lines) ? [...new Set(body.lines.map(Number))].sort((a, b) => a - b) : [];
      const vector = String(body.vector ?? '');
      const fix = String(body.fix ?? '');
      const expected = [...hunt.vulnLines].sort((a, b) => a - b);
      const lineOk = lines.length === expected.length && lines.every((v, i) => v === expected[i]);
      const vectorOk = vector === hunt.answerVector;
      const fixOk = fix === hunt.answerFix;
      const all = lineOk && vectorOk && fixOk;
      const score = Math.round(((lineOk ? 1 : 0) + (vectorOk ? 1 : 0) + (fixOk ? 1 : 0)) / 3 * 100);
      const progress = await getProgress(uid);
      const rec = progress.get(`hunt:${hunt.id}`);
      const already = !!rec && (rec.score ?? 0) >= 100;
      if (all) {
        await saveProgress(uid, 'hunt', hunt.id, 100, { best: 100 });
        if (!already) await addEvent(uid, 'hunt', hunt.id, hunt.xp, { label: `通过猎场《${hunt.title}》` });
      } else {
        const best = Math.max(rec?.score ?? 0, score);
        await saveProgress(uid, 'hunt', hunt.id, best, { best });
      }
      return json({
        lineOk, vectorOk, fixOk, all, already,
        xpEarned: all && !already ? hunt.xp : 0,
        reveal: all ? { vulnLines: hunt.vulnLines, explain: hunt.explain, safeSnippet: hunt.safeSnippet } : null,
        stats: await statsFor(uid),
      });
    }

    if (path === '/api/questions' && method === 'GET') {
      const topic = url.searchParams.get('topic') || 'all';
      const difficulty = url.searchParams.get('difficulty') || 'all';
      const set = url.searchParams.get('set') || 'all';
      const limit = Math.min(60, Math.max(1, Number(url.searchParams.get('limit')) || 30));
      const attemptState = attemptsFrom(await store.getAttempts(uid));
      let list = questions.filter((q) => (topic === 'all' || q.topic === topic)
        && (difficulty === 'all' || String(q.difficulty) === difficulty));
      if (set === 'wrong') list = list.filter((q) => attemptState.wrongIds.includes(q.id));
      if (set === 'unanswered') list = list.filter((q) => !attemptState.last.has(q.id));
      const shuffled = [...list].sort(() => Math.random() - 0.5).slice(0, limit);
      return json({
        questions: shuffled.map((q) => ({ id: q.id, topic: q.topic, difficulty: q.difficulty, stem: q.stem, options: q.options })),
        total: list.length,
      });
    }

    if (path === '/api/bank/stats' && method === 'GET') {
      const attemptState = attemptsFrom(await store.getAttempts(uid));
      const perTopic = Object.keys(topicLabels).map((topic) => {
        const all = questions.filter((q) => q.topic === topic);
        const answered = all.filter((q) => attemptState.last.has(q.id));
        const correct = answered.filter((q) => attemptState.last.get(q.id).correct);
        return {
          topic, label: topicLabels[topic], total: all.length,
          answered: answered.length, correct: correct.length,
          accuracy: answered.length ? Math.round((correct.length / answered.length) * 100) : 0,
        };
      });
      const answered = attemptState.last.size;
      const correct = attemptState.correctSet.size;
      return json({
        total: questions.length, answered, correct, wrongIds: attemptState.wrongIds,
        accuracy: answered ? Math.round((correct / answered) * 100) : 0,
        perTopic,
      });
    }

    const questionAnswer = path.match(/^\/api\/questions\/([a-z0-9-]+)\/answer$/);
    if (questionAnswer && method === 'POST') {
      const q = questionMap.get(questionAnswer[1]);
      if (!q) fail('not_found', 404);
      const body = await readJson(request, 8192);
      const choice = Number(body.choice);
      if (!Number.isInteger(choice) || choice < 0 || choice > 3) fail('invalid_input', 400);
      const correct = choice === q.answer;
      await store.insertAttempt({
        id: crypto.randomUUID(),
        owner_id: uid,
        question_id: q.id,
        choice,
        correct,
        exam_id: null,
        created_at: nowISO(),
      });
      let xpEarned = 0;
      if (correct) {
        const added = await addEvent(uid, 'question', q.id, 6, { label: `答对 1 题 · ${q.stem.slice(0, 18)}…` });
        if (added) xpEarned = 6;
      }
      return json({ correct, answer: q.answer, explain: q.explain, xpEarned, stats: await statsFor(uid) });
    }

    if (path === '/api/exams' && method === 'POST') {
      const body = await readJson(request, 8192);
      const requested = Math.min(30, Math.max(5, Number(body.count) || 20));
      const topics = Array.isArray(body.topics) && body.topics.length ? body.topics : null;
      const pool = topics ? questions.filter((q) => topics.includes(q.topic)) : questions;
      if (pool.length < 5) fail('invalid_input', 400);
      const picked = [...pool].sort(() => Math.random() - 0.5).slice(0, Math.min(requested, pool.length));
      const id = crypto.randomUUID();
      const startedAt = nowISO();
      await store.insertExam({
        id,
        owner_id: uid,
        question_ids: picked.map((q) => q.id),
        answers: null,
        started_at: startedAt,
        submitted_at: null,
        score: null,
        total: null,
      });
      return json({
        id,
        durationMin: 25,
        startedAt,
        questions: picked.map((q) => ({ id: q.id, topic: q.topic, difficulty: q.difficulty, stem: q.stem, options: q.options })),
      });
    }

    if (path === '/api/exams' && method === 'GET') {
      const rows = await store.getExams(uid);
      return json({
        exams: rows.map((r) => ({
          id: r.id,
          score: r.score,
          total: r.total,
          startedAt: r.started_at,
          submittedAt: r.submitted_at,
          ratio: r.submitted_at ? Math.round((r.score / r.total) * 100) : null,
        })),
      });
    }

    const examMatch = path.match(/^\/api\/exams\/([0-9a-f-]{36})$/);
    if (examMatch && method === 'GET') {
      const exam = await store.getExam(uid, examMatch[1]);
      if (!exam) fail('not_found', 404);
      if (exam.submitted_at) return json({ ...examResult(exam), submittedAt: exam.submitted_at });
      const ids = asJson(exam.question_ids) || [];
      return json({
        id: exam.id,
        startedAt: exam.started_at,
        durationMin: 25,
        questions: ids.map((id) => questionMap.get(id)).filter(Boolean).map((q) => ({
          id: q.id, topic: q.topic, difficulty: q.difficulty, stem: q.stem, options: q.options,
        })),
      });
    }

    const examSubmit = path.match(/^\/api\/exams\/([0-9a-f-]{36})\/submit$/);
    if (examSubmit && method === 'POST') {
      const exam = await store.getExam(uid, examSubmit[1]);
      if (!exam) fail('not_found', 404);
      if (exam.submitted_at) return json({ ...examResult(exam), submittedAt: exam.submitted_at, already: true });
      const body = await readJson(request, 65536);
      const ids = asJson(exam.question_ids) || [];
      const incoming = body.answers && typeof body.answers === 'object' ? body.answers : {};
      const answers = {};
      for (const id of ids) {
        const v = Number(incoming[id]);
        if (Number.isInteger(v) && v >= 0 && v <= 3) answers[id] = v;
      }
      const score = ids.reduce((n, id) => n + (answers[id] === questionMap.get(id)?.answer ? 1 : 0), 0);
      const submittedAt = nowISO();
      await store.updateExam(uid, exam.id, {
        answers,
        submitted_at: submittedAt,
        score,
        total: ids.length,
      });
      for (const [qid, choice] of Object.entries(answers)) {
        await store.insertAttempt({
          id: crypto.randomUUID(),
          owner_id: uid,
          question_id: qid,
          choice,
          correct: choice === questionMap.get(qid)?.answer,
          exam_id: exam.id,
          created_at: nowISO(),
        });
      }
      const xp = Math.round((score / ids.length) * 80);
      const added = await addEvent(uid, 'exam', exam.id, xp, { label: `模拟考试 ${Math.round((score / ids.length) * 100)} 分` });
      const updated = await store.getExam(uid, exam.id);
      return json({
        ...examResult(updated),
        submittedAt,
        xpEarned: added ? xp : 0,
        stats: await statsFor(uid),
      });
    }

    if (path === '/api/mission' && method === 'GET') {
      const userProfile = await publicUser(uid, user, isGuest);
      return json(await missionView(uid, userProfile.nickname));
    }

    if (path === '/api/mission/phase' && method === 'POST') {
      const body = await readJson(request, 32768);
      const phaseId = String(body.phaseId ?? '');
      const phase = mission.phases.find((p) => p.id === phaseId);
      if (!phase) fail('invalid_input', 400);
      const state = await getMissionState(uid);
      const userProfile = await publicUser(uid, user, isGuest);
      if (state.phases?.[phaseId]) return json({ ...(await missionView(uid, userProfile.nickname)), already: true });
      const incoming = body.answers && typeof body.answers === 'object' ? body.answers : {};
      const results = {};
      let allCorrect = true;
      let missing = false;
      state.tasks = state.tasks || {};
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
      if (missing) fail('invalid_input', 400);
      let xpEarned = 0;
      state.phases = state.phases || {};
      state.evidenceIds = state.evidenceIds || [];
      if (allCorrect) {
        state.phases[phaseId] = true;
        if (!state.evidenceIds.includes(phase.evidence.id)) state.evidenceIds.push(phase.evidence.id);
        await addEvent(uid, 'mission', phaseId, phase.xp, { label: `演练阶段 ${phase.no} · ${phase.title}` });
        xpEarned = phase.xp;
      }
      await store.saveMission(uid, state);
      return json({
        results,
        phaseDone: allCorrect,
        xpEarned,
        ...(await missionView(uid, userProfile.nickname)),
      });
    }

    if (path === '/api/mission/report' && method === 'PUT') {
      const body = await readJson(request, 65536);
      const userProfile = await publicUser(uid, user, isGuest);
      const draft = cleanDraft(body, userProfile.nickname);
      const state = await getMissionState(uid);
      const phasesDone = Object.values(state.phases || {}).filter(Boolean).length;
      if (phasesDone < 5) fail('invalid_input', 400);
      await store.saveReport(uid, { draft, keepScore: true });
      return json({ draft, savedAt: nowISO() });
    }

    if (path === '/api/mission/report/submit' && method === 'POST') {
      const body = await readJson(request, 65536);
      const userProfile = await publicUser(uid, user, isGuest);
      const state = await getMissionState(uid);
      const phasesDone = Object.values(state.phases || {}).filter(Boolean).length;
      if (phasesDone < 5) fail('invalid_input', 400);
      const draft = cleanDraft(body.draft || body, userProfile.nickname);
      const { score, rubric } = gradeReport(draft);
      await store.saveReport(uid, {
        draft,
        score,
        feedback: rubric.map((r) => ({ key: r.key, label: r.label, got: r.got, max: r.max, note: r.note })),
        keepScore: false,
      });
      let xpEarned = 0;
      if (score >= 70) {
        const added = await addEvent(uid, 'report', mission.id, 200, { label: `提交演练报告 ${score} 分` });
        if (added) xpEarned = 200;
      }
      return json({
        score, rubric,
        passed: score >= 70,
        expert: score >= 85,
        xpEarned,
        stats: await statsFor(uid),
      });
    }


  const careerPayload = async (uid) => {
    const [stats, role, caseRows, missionData, reportRow, progress] = await Promise.all([
      statsFor(uid),
      store.getCareerRole(uid),
      store.getCaseProgress(uid),
      store.getMission(uid),
      store.getReport(uid),
      getProgress(uid),
    ]);
    const missionState = { phases: {}, ...(asJson(missionData) || {}) };
    const caseProgress = new Map(caseRows.map((row) => [row.case_id, {
      caseId: row.case_id,
      score: row.score,
      delivered: !!row.delivered,
      data: asJson(row.data) || {},
      updatedAt: row.updated_at,
    }]));
    const caseScores = Object.fromEntries(caseRows.map((row) => [row.case_id, row.score]));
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
        required: role ? (roleMap.get(role)?.requiredCases || []).includes(item.id) : false,
        score: rec?.score ?? 0,
        delivered: !!rec?.delivered,
        updatedAt: rec?.updatedAt ?? null,
      };
    });
    return { role, roles, cases, readiness };
  };

    if (path === '/api/career' && method === 'GET') {
      return json(await careerPayload(uid));
    }

    if (path === '/api/career/role' && method === 'PUT') {
      const body = await readJson(request, 8192);
      const role = String(body.role ?? '');
      if (!roleMap.has(role)) fail('invalid_input', 400);
      await store.saveCareerRole(uid, role);
      return json(await careerPayload(uid));
    }

    const caseMatch = path.match(/^\/api\/career\/cases\/([a-z0-9-]+)$/);
    if (caseMatch && method === 'GET') {
      const caseDef = caseMap.get(caseMatch[1]);
      if (!caseDef) fail('not_found', 404);
      const rec = (await store.getCaseProgress(uid)).find((row) => row.case_id === caseDef.id);
      const { tasks, debrief, ...meta } = caseDef;
      return json({
        ...meta,
        tasks: tasks.map(({ answers, explain, ...task }) => task),
        progress: rec
          ? { score: rec.score, delivered: !!rec.delivered, data: asJson(rec.data) || {}, updatedAt: rec.updated_at }
          : null,
        result: rec ? gradeCase(caseDef.id, asJson(rec.data) || {}) : null,
      });
    }

    const caseSubmit = path.match(/^\/api\/career\/cases\/([a-z0-9-]+)\/submit$/);
    if (caseSubmit && method === 'POST') {
      const caseDef = caseMap.get(caseSubmit[1]);
      if (!caseDef) fail('not_found', 404);
      const body = await readJson(request, 65536);
      const submission = {
        answers: body.answers && typeof body.answers === 'object' ? body.answers : {},
        deliverable: body.deliverable && typeof body.deliverable === 'object' ? body.deliverable : {},
      };
      const result = gradeCase(caseDef.id, submission);
      const saved = await store.saveCaseProgress(uid, caseDef.id, result.score, result.passed, submission);
      let xpEarned = 0;
      if (result.passed) {
        const added = await addEvent(uid, 'case', caseDef.id, caseDef.xp, {
          label: `交付《${caseDef.title}》 ${result.score} 分`,
        });
        if (added) xpEarned = caseDef.xp;
      }
      return json({
        result,
        bestScore: saved.bestScore,
        delivered: saved.delivered,
        xpEarned,
        stats: await statsFor(uid),
      });
    }

    if (path === '/api/backup' && method === 'GET') {
      const [progressRows, events, attempts, exams, mission, report, role, cases] = await Promise.all([
        store.getProgress(uid),
        store.getEvents(uid),
        store.getAttempts(uid),
        store.getExams(uid),
        store.getMission(uid),
        store.getReport(uid),
        store.getCareerRole(uid),
        store.getCaseProgress(uid),
      ]);
      return json({
        version: 1,
        exportedAt: nowISO(),
        user: { nickname: isGuest ? '游客' : (user?.name || '砺锋学员'), isGuest },
        progress: (progressRows || []).map((row) => ({
          type: row.item_type,
          id: row.item_id,
          score: row.score,
          data: asJson(row.data) || {},
          updatedAt: row.updated_at,
        })),
        events: (events || []).map((row) => ({
          kind: row.kind,
          ref: row.ref,
          xp: row.xp,
          label: asJson(row.meta)?.label || '',
          at: row.created_at,
        })),
        attempts: (attempts || []).map((row) => ({
          questionId: row.question_id,
          choice: row.choice,
          correct: !!row.correct,
          at: row.created_at,
        })),
        exams: (exams || []).map((row) => ({
          id: row.id,
          questions: asJson(row.question_ids) || [],
          answers: asJson(row.answers) || {},
          startedAt: row.started_at,
          submittedAt: row.submitted_at,
          score: row.score,
          total: row.total,
        })),
        mission: asJson(mission) || null,
        report: report
          ? {
            draft: asJson(report.draft) || {},
            score: report.score,
            feedback: asJson(report.feedback) || [],
          }
          : null,
        career: {
          role: role || null,
          cases: (cases || []).map((row) => ({
            caseId: row.case_id,
            score: row.score,
            delivered: !!row.delivered,
            data: asJson(row.data) || {},
            updatedAt: row.updated_at,
          })),
        },
      });
    }

    if (path === '/api/backup/restore' && method === 'POST') {
      if (!isGuest) return json({ error: '请先退出登录，以游客身份导入本地档案' }, 403);
      const snapshot = await readJson(request, 1000000);
      if (snapshot.version !== 1) fail('invalid_input', 400);
      const imported = { progress: 0, events: 0, attempts: 0, exams: 0, mission: 0, report: 0, cases: 0 };
      const text = (value, max = 160) => (typeof value === 'string' ? value.slice(0, max) : '');
      const object = (value) => (value && typeof value === 'object' && !Array.isArray(value) ? value : {});
      const arr = (value) => (Array.isArray(value) ? value : []);
      const iso = (value) => {
        const date = new Date(value);
        return Number.isNaN(date.getTime()) ? nowISO() : date.toISOString();
      };
      const knownProgress = (type, id) => {
        if (type === 'note') return NOTE_MAP.has(id);
        if (type === 'lesson') return lessonMap.has(id);
        if (type === 'lab') return LAB_MAP.has(id);
        if (type === 'hunt') return huntMap.has(id);
        return false;
      };

      const progressMap = await getProgress(uid);
      for (const row of arr(snapshot.progress).slice(0, 600)) {
        const type = text(row?.type, 20);
        const id = text(row?.id, 80);
        if (!knownProgress(type, id)) continue;
        const rawScore = Number(row?.score);
        const score = Number.isFinite(rawScore) ? Math.max(0, Math.min(100, Math.floor(rawScore))) : null;
        const existing = progressMap.get(`${type}:${id}`);
        if (existing) {
          if ((score ?? -1) > (existing.score ?? -1)) {
            await store.updateProgress(uid, existing.id, {
              score,
              data: object(row?.data),
              updated_at: nowISO(),
            });
          }
        } else {
          await store.insertProgress({
            id: crypto.randomUUID(),
            owner_id: uid,
            item_type: type,
            item_id: id,
            score,
            data: object(row?.data),
            updated_at: nowISO(),
          });
        }
        imported.progress += 1;
      }

      const existingEvents = new Set(
        (await store.getEvents(uid)).map((row) => `${row.kind}\u0000${row.ref}`)
      );
      for (const row of arr(snapshot.events).slice(0, 1200)) {
        const kind = text(row?.kind, 20);
        const ref = text(row?.ref, 80);
        if (!kind || !ref) continue;
        const key = `${kind}\u0000${ref}`;
        if (existingEvents.has(key)) continue;
        const xp = Math.max(0, Math.min(500, Math.floor(Number(row?.xp) || 0)));
        await store.insertEvent({
          id: crypto.randomUUID(),
          owner_id: uid,
          kind,
          ref,
          xp,
          meta: { label: text(row?.label, 120) },
          created_at: iso(row?.at),
        });
        existingEvents.add(key);
        imported.events += 1;
      }

      const existingAttempts = new Set(
        (await store.getAttempts(uid)).map((row) => `${row.question_id}\u0000${row.created_at}`)
      );
      for (const row of arr(snapshot.attempts).slice(0, 1500)) {
        const questionId = text(row?.questionId, 80);
        const question = questionMap.get(questionId);
        const choice = Number(row?.choice);
        if (!question || !Number.isInteger(choice) || choice < 0 || choice > 3) continue;
        const at = iso(row?.at);
        const key = `${questionId}\u0000${at}`;
        if (existingAttempts.has(key)) continue;
        await store.insertAttempt({
          id: crypto.randomUUID(),
          owner_id: uid,
          question_id: questionId,
          choice,
          correct: choice === question.answer,
          exam_id: null,
          created_at: at,
        });
        existingAttempts.add(key);
        imported.attempts += 1;
      }

      for (const row of arr(snapshot.exams).slice(0, 120)) {
        const questions = arr(row?.questions)
          .filter((id) => typeof id === 'string' && questionMap.has(id))
          .slice(0, 60);
        if (!questions.length) continue;
        const total = questions.length;
        const rawScore = Number(row?.score);
        const score = Number.isFinite(rawScore) ? Math.max(0, Math.min(total, Math.floor(rawScore))) : null;
        await store.insertExam({
          id: crypto.randomUUID(),
          owner_id: uid,
          question_ids: questions,
          answers: object(row?.answers),
          started_at: iso(row?.startedAt),
          submitted_at: row?.submittedAt ? iso(row.submittedAt) : null,
          score,
          total,
        });
        imported.exams += 1;
      }

      const incomingMission = object(snapshot.mission);
      const missionHasContent = Object.keys(incomingMission).length > 0 && (
        Object.values(object(incomingMission.phases)).some(Boolean)
        || Object.keys(object(incomingMission.tasks)).length > 0
        || arr(incomingMission.evidenceIds).length > 0
        || Object.values(object(incomingMission.reportDraft)).some((value) => String(value || '').trim() !== '')
      );
      if (missionHasContent) {
        const current = object(await store.getMission(uid));
        const incomingPhases = object(incomingMission.phases);
        const phases = { ...object(current.phases), ...incomingPhases };
        for (const [key, value] of Object.entries(incomingPhases)) if (value) phases[key] = true;
        const evidenceIds = [...new Set([
          ...arr(current.evidenceIds),
          ...arr(incomingMission.evidenceIds).filter((id) => typeof id === 'string').slice(0, 100),
        ])];
        const tasks = { ...object(current.tasks), ...object(incomingMission.tasks) };
        const hasDraft = (draft) => !!draft && Object.values(draft).some((value) => String(value || '').trim() !== '');
        const incomingDraft = object(incomingMission.reportDraft);
        const reportDraft = hasDraft(current.reportDraft) ? current.reportDraft : (incomingDraft || current.reportDraft || {});
        await store.saveMission(uid, { ...current, tasks, phases, evidenceIds, reportDraft });
        imported.mission = 1;
      }

      const incomingReport = object(snapshot.report);
      if (Object.keys(incomingReport).length) {
        const existing = await store.getReport(uid);
        const rawScore = Number(incomingReport.score);
        const score = Number.isFinite(rawScore) ? Math.max(0, Math.min(100, Math.floor(rawScore))) : null;
        if (!existing || (score ?? -1) > (existing.score ?? -1)) {
          await store.saveReport(uid, {
            draft: object(incomingReport.draft),
            score,
            feedback: arr(incomingReport.feedback).slice(0, 20),
            keepScore: false,
          });
          imported.report = 1;
        }
      }

      const incomingCareer = object(snapshot.career);
      const role = text(incomingCareer.role, 40);
      if (role && roleMap.has(role) && !(await store.getCareerRole(uid))) {
        await store.saveCareerRole(uid, role);
      }
      for (const row of arr(incomingCareer.cases).slice(0, 200)) {
        const caseId = text(row?.caseId, 80);
        if (!caseMap.has(caseId)) continue;
        const score = Math.max(0, Math.min(100, Math.floor(Number(row?.score) || 0)));
        await store.saveCaseProgress(uid, caseId, score, row?.delivered === true, object(row?.data));
        imported.cases += 1;
      }

      return json({ ok: true, imported, stats: await statsFor(uid) });
    }

    if (path === '/api/profile' && method === 'GET') {
      const [userProfile, stats, examRows] = await Promise.all([
        publicUser(uid, user, isGuest),
        statsFor(uid),
        store.getExams(uid),
      ]);
      return json({
        user: userProfile,
        stats,
        exams: examRows.map((r) => ({
          id: r.id,
          score: r.score,
          total: r.total,
          startedAt: r.started_at,
          submittedAt: r.submitted_at,
          ratio: r.submitted_at ? Math.round((r.score / r.total) * 100) : null,
        })),
      });
    }

    if (path === '/api/profile' && method === 'PATCH') {
      const body = await readJson(request, 8192);
      const nickname = String(body.nickname ?? '').trim();
      if (nickname.length < 2 || nickname.length > 20) fail('invalid_input', 400);
      await store.upsertProfile(uid, nickname);
      return json({ user: await publicUser(uid, { ...user, name: nickname }, isGuest) });
    }

    if (path === '/api/profile/reset' && method === 'POST') {
      await store.deleteAllForUser(uid);
      return json({ ok: true, stats: await statsFor(uid) });
    }

    fail('not_found', 404);
  };
}
