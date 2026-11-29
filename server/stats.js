import { db, localDay, getProgressMap, getAttemptState, getMissionState } from './db.js';
import { questions, topicLabels } from './content/questions.js';
import { hunts } from './content/hunts.js';
import { labs } from './content/labs.js';
import { notes } from './content/notes.js';
import { stages } from './content/roadmap.js';
import { allLessons } from './content/courses.js';

export const LEVELS = [
  { xp: 0, name: '旁观者', note: '刚开始接触安全' },
  { xp: 250, name: '学徒', note: '掌握基础工具与协议' },
  { xp: 700, name: '猎手', note: '能独立完成单点漏洞验证' },
  { xp: 1400, name: '攻防工程师', note: '能覆盖完整攻击面' },
  { xp: 2400, name: '红队指挥', note: '能组织完整作业' },
  { xp: 4000, name: '首席专家', note: '方法论与交付能力成熟' },
];

export function levelFor(xp) {
  let index = 0;
  for (let i = 0; i < LEVELS.length; i++) {
    if (xp >= LEVELS[i].xp) index = i;
  }
  const current = LEVELS[index];
  const next = LEVELS[index + 1] || null;
  const spanStart = current.xp;
  const spanEnd = next ? next.xp : current.xp + 1600;
  return {
    index,
    name: current.name,
    note: current.note,
    xp,
    spanStart,
    spanEnd,
    nextXp: next ? next.xp : null,
    nextName: next ? next.name : null,
    progress: next ? Math.min(1, Math.max(0, (xp - spanStart) / (spanEnd - spanStart))) : 1,
    ladder: LEVELS.map((l, i) => ({ name: l.name, xp: l.xp, reached: i <= index, current: i === index })),
  };
}

const dayKey = (d) => localDay(d.toISOString());

export function computeStats(userId) {
  const events = db.prepare('SELECT kind, ref, xp, meta, created_at FROM events WHERE user_id = ? ORDER BY created_at ASC').all(userId);
  const xp = events.reduce((sum, e) => sum + e.xp, 0);
  const progress = getProgressMap(userId);
  const notesDone = [...progress.values()].filter((p) => p.type === 'note').length;
  const lessonsDone = [...progress.values()].filter((p) => p.type === 'lesson').length;
  const labsDone = [...progress.values()].filter((p) => p.type === 'lab').length;
  const huntsDone = [...progress.values()].filter((p) => p.type === 'hunt' && (p.score ?? 0) >= 100).length;
  const attemptState = getAttemptState(userId);
  const correct = attemptState.correctSet.size;
  const examRows = db.prepare('SELECT score, total, submitted_at FROM exams WHERE user_id = ? AND submitted_at IS NOT NULL').all(userId);
  const examBest = examRows.length ? Math.max(...examRows.map((e) => Math.round((e.score / e.total) * 100))) : 0;
  const mission = getMissionState(userId);
  const phaseCount = Object.values(mission.phases).filter(Boolean).length;
  const reportRow = db.prepare('SELECT score FROM reports WHERE user_id = ?').get(userId);
  const reportScore = reportRow?.score ?? null;

  const correctByTopic = {};
  for (const id of attemptState.correctSet) {
    const q = questions.find((x) => x.id === id);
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
    const key = localDay(e.created_at);
    const cell = dayMap.get(key) || { count: 0, xp: 0 };
    cell.count += 1;
    cell.xp += e.xp;
    dayMap.set(key, cell);
  }
  const heatmap = [];
  const cursor = new Date();
  cursor.setHours(12, 0, 0, 0);
  for (let i = 83; i >= 0; i--) {
    const d = new Date(cursor);
    d.setDate(d.getDate() - i);
    const key = dayKey(d);
    const cell = dayMap.get(key) || { count: 0, xp: 0 };
    heatmap.push({ date: key, count: cell.count, xp: cell.xp });
  }

  const todayKey = dayKey(new Date());
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yKey = dayKey(yesterday);
  let cursorDay = dayMap.has(todayKey) ? new Date() : dayMap.has(yKey) ? yesterday : null;
  let streak = 0;
  while (cursorDay) {
    const key = dayKey(cursorDay);
    if (!dayMap.has(key)) break;
    streak += 1;
    const prev = new Date(cursorDay);
    prev.setDate(prev.getDate() - 1);
    cursorDay = prev;
  }

  const recent = db
    .prepare('SELECT kind, ref, xp, meta, created_at FROM events WHERE user_id = ? ORDER BY created_at DESC LIMIT 8')
    .all(userId)
    .map((e) => ({ kind: e.kind, ref: e.ref, xp: e.xp, label: JSON.parse(e.meta || '{}').label || '', at: e.created_at }));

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
    examsTaken: examRows.length,
    examBest,
    missionPhases: phaseCount,
    reportScore,
    correctByTopic,
    radar,
    heatmap,
    recent,
    badges,
    counts: { notes: notes.length, lessons: allLessons.length, labs: labs.length, hunts: hunts.length, questions: questions.length, stages: stages.length },
  };
}

export function buildRoadmap(userId, stats) {
  const progress = getProgressMap(userId);
  const attemptState = getAttemptState(userId);
  const mission = getMissionState(userId);
  const reportRow = db.prepare('SELECT score FROM reports WHERE user_id = ?').get(userId);
  const reportScore = reportRow?.score ?? 0;

  const topicCorrect = (topic) => {
    let count = 0;
    for (const id of attemptState.correctSet) {
      const q = questions.find((x) => x.id === id);
      if (!q) continue;
      if (topic === 'all' || q.topic === topic) count += 1;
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
        done = ['p1', 'p2', 'p3', 'p4', 'p5'].every((p) => mission.phases[p]);
        detail = done ? '已完成' : `${Object.values(mission.phases).filter(Boolean).length}/5 阶段`;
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
}

export const topicSummary = Object.entries(topicLabels).map(([key, label]) => ({ key, label }));
