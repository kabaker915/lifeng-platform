import { createApp } from '../functions/app.mjs';

class BackendError extends Error {
  constructor(code, status) {
    super(code);
    this.code = code;
    this.status = status;
  }
}

const clone = (value) => (value === undefined ? value : structuredClone(value));

function createMemoryStore() {
  const tables = {
    profiles: [],
    events: [],
    progress: [],
    attempts: [],
    exams: [],
    mission_state: [],
    reports: [],
  };

  const ownerRows = (table, uid) => tables[table].filter((row) => row.owner_id === uid || row.user_id === uid);

  return {
    async getProfile(uid) {
      const row = tables.profiles.find((r) => r.user_id === uid);
      return row ? clone(row) : null;
    },
    async upsertProfile(uid, displayName) {
      const existing = tables.profiles.find((r) => r.user_id === uid);
      if (existing) {
        existing.display_name = displayName;
        return clone(existing);
      }
      const row = { user_id: uid, display_name: displayName, created_at: new Date().toISOString() };
      tables.profiles.push(row);
      return clone(row);
    },
    async getEvents(uid) {
      return clone(ownerRows('events', uid).sort((a, b) => a.created_at.localeCompare(b.created_at)));
    },
    async findEvent(uid, kind, ref) {
      const row = tables.events.find((r) => r.owner_id === uid && r.kind === kind && r.ref === ref);
      return row ? clone(row) : null;
    },
    async insertEvent(row) {
      if (tables.events.some((r) => r.owner_id === row.owner_id && r.kind === row.kind && r.ref === row.ref)) {
        throw new BackendError('conflict', 409);
      }
      tables.events.push(clone(row));
    },
    async getProgress(uid) {
      return clone(ownerRows('progress', uid));
    },
    async insertProgress(row) {
      if (tables.progress.some((r) => r.owner_id === row.owner_id && r.item_type === row.item_type && r.item_id === row.item_id)) {
        throw new BackendError('conflict', 409);
      }
      tables.progress.push(clone(row));
    },
    async updateProgress(uid, id, patch) {
      const row = tables.progress.find((r) => r.owner_id === uid && r.id === id);
      if (!row) throw new BackendError('not_found', 404);
      Object.assign(row, clone(patch));
    },
    async getAttempts(uid) {
      return clone(ownerRows('attempts', uid).sort((a, b) => a.created_at.localeCompare(b.created_at)));
    },
    async insertAttempt(row) {
      tables.attempts.push(clone(row));
    },
    async getExams(uid) {
      return clone(ownerRows('exams', uid).sort((a, b) => b.started_at.localeCompare(a.started_at)));
    },
    async getExam(uid, id) {
      const row = tables.exams.find((r) => r.owner_id === uid && r.id === id);
      return row ? clone(row) : null;
    },
    async insertExam(row) {
      tables.exams.push(clone(row));
    },
    async updateExam(uid, id, patch) {
      const row = tables.exams.find((r) => r.owner_id === uid && r.id === id);
      if (!row) throw new BackendError('not_found', 404);
      Object.assign(row, clone(patch));
    },
    async getMission(uid) {
      const row = tables.mission_state.find((r) => r.owner_id === uid);
      return row ? clone(row.data) : null;
    },
    async saveMission(uid, data) {
      const existing = tables.mission_state.find((r) => r.owner_id === uid);
      if (existing) {
        existing.data = clone(data);
        existing.updated_at = new Date().toISOString();
      } else {
        tables.mission_state.push({ owner_id: uid, data: clone(data), updated_at: new Date().toISOString() });
      }
    },
    async getReport(uid) {
      const row = tables.reports.find((r) => r.owner_id === uid);
      return row ? clone(row) : null;
    },
    async saveReport(uid, { draft, score = null, feedback = null, keepScore = true }) {
      const existing = tables.reports.find((r) => r.owner_id === uid);
      if (existing) {
        existing.draft = clone(draft);
        existing.updated_at = new Date().toISOString();
        if (!keepScore) {
          existing.score = score;
          existing.feedback = clone(feedback);
        }
      } else {
        tables.reports.push({
          owner_id: uid,
          draft: clone(draft),
          score,
          feedback: clone(feedback),
          updated_at: new Date().toISOString(),
        });
      }
    },
    async deleteAllForUser(uid) {
      for (const table of ['events', 'progress', 'attempts', 'exams', 'mission_state', 'reports']) {
        tables[table] = tables[table].filter((row) => row.owner_id !== uid);
      }
    },
  };
}

const store = createMemoryStore();
const user = { id: 'user-a', name: '单测学员', picture: '' };
const requireUser = () => user;
const handle = createApp({ store, requireUser, BackendError });

const run = async (path, method = 'GET', body) => {
  const request = new Request(`https://site.test/functions/v1/app${path}`, {
    method,
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  try {
    return await handle({ request });
  } catch (error) {
    if (error instanceof BackendError) {
      return Response.json({ error: error.code }, { status: error.status });
    }
    throw error;
  }
};

let failures = 0;
const check = (label, condition, extra = '') => {
  console.log(`${condition ? 'PASS' : 'FAIL'} ${label}${extra ? ' · ' + extra : ''}`);
  if (!condition) failures += 1;
};
const json = async (path, method = 'GET', body) => {
  const response = await run(path, method, body);
  return { status: response.status, data: await response.json() };
};

const me0 = await json('/api/auth/me');
check('身份与空档案', me0.status === 200 && me0.data.user.nickname === '单测学员' && me0.data.stats.xp === 0);

const note = await json('/api/notes/n-http/complete', 'POST', { answer: 1 });
check('笔记完成 +20', note.data.correct && note.data.stats.xp === 20 && note.data.stats.notesDone === 1);

const lab = await json('/api/labs/lab-sqli/submit', 'POST', { flag: 'flag{sqli_bypass_admin_7c1f}' });
check('靶场 Flag 与 XP', lab.data.ok && lab.data.stats.xp === 140 && lab.data.stats.labsDone === 1);

const huntPartial = await json('/api/hunts/h-sqli-line/submit', 'POST', { lines: [3], vector: 'xss', fix: 'param' });
check('猎场部分判定不通过', huntPartial.data.all === false && huntPartial.data.stats.huntsDone === 0);
const huntDone = await json('/api/hunts/h-sqli-line/submit', 'POST', { lines: [3], vector: 'sqli', fix: 'param' });
check('猎场补全后仍可获得 XP', huntDone.data.all && huntDone.data.xpEarned === 60 && huntDone.data.stats.huntsDone === 1);

const q = await json('/api/questions/q-basics-04/answer', 'POST', { choice: 0 });
check('题目判分 +6', q.data.correct && q.data.xpEarned === 6);
const qAgain = await json('/api/questions/q-basics-04/answer', 'POST', { choice: 0 });
check('重复答对不重复给 XP', qAgain.data.xpEarned === 0);

const created = await json('/api/exams', 'POST', { count: 5 });
const exam = created.data;
check('创建模考试卷', created.status === 200 && exam.questions.length === 5);
const examAnswers = {};
for (const item of exam.questions) {
  const correct = (await (async () => {
    const detail = await import('../functions/content/questions.js');
    return detail.questionMap.get(item.id).answer;
  })());
  examAnswers[item.id] = correct;
}
const examSubmit = await json(`/api/exams/${exam.id}/submit`, 'POST', { answers: examAnswers });
check('模考评分与档案记录', examSubmit.data.score === 5 && examSubmit.data.ratio === 100 && examSubmit.data.stats.examsTaken === 1);

const p1 = await json('/api/mission/phase', 'POST', {
  phaseId: 'p1',
  answers: {
    'p1-t1': ['mall', 'shop'],
    'p1-t2': ['orders'],
    'p1-t3': ['record'],
  },
});
check('演练阶段 1 完成', p1.data.phaseDone && p1.data.state.evidence.length === 1);

const blocked = await json('/api/mission/report/submit', 'POST', {
  draft: { summary: 'x', riskLevel: '高危', impact: 'x', remediation: 'x', retest: 'x' },
});
check('证据不全时拒绝报告', blocked.status === 400);

const phaseAnswers = {
  p2: { 'p2-t1': ['orders'], 'p2-t2': ['one'], 'p2-t3': ['req', 'time', 'conclusion'] },
  p3: { 'p3-t1': ['idor'], 'p3-t2': ['minimal'], 'p3-t3': ['owner'] },
  p4: { 'p4-t1': ['report'], 'p4-t2': ['no'], 'p4-t3': ['mask'] },
  p5: { 'p5-t1': ['high'], 'p5-t2': ['data', 'ease', 'scale'], 'p5-t3': ['server'] },
};
for (const [phaseId, answers] of Object.entries(phaseAnswers)) {
  const res = await json('/api/mission/phase', 'POST', { phaseId, answers });
  check(`演练阶段 ${phaseId} 完成`, res.data.phaseDone === true);
}

const draft = {
  summary: '2026 年 11 月 20 日至 22 日，受海豚商城委托，对 mall.haitun-mall.test 与 shop.haitun-mall.test 两个域名完成黑盒授权评估。发现订单详情接口存在水平越权，任意注册用户可读取他人手机号与收货地址，影响约 12 万用户。',
  riskLevel: '高危',
  impact: '任意注册用户无需额外权限即可读取他人订单中的手机号、收货地址与商品信息，涉及约 120,000 名注册用户与每月 41,000 条订单，可能导致个人信息泄露与精准诈骗风险。',
  remediation: '在订单查询服务端绑定会话用户：WHERE id = ? AND user_id = ?，校验对象归属并统一返回 404 避免枚举；增加对象级访问审计与告警；对导出、批量查询接口做同样校验。',
  retest: '修复后以 alice 会话请求订单 1002 应返回 404，无法读取任何 bob 字段。',
  author: '单测学员',
};
const report = await json('/api/mission/report/submit', 'POST', { draft });
check('报告评分与专家级', report.data.score >= 85 && report.data.expert && report.data.stats.reportScore >= 85);

const roadmap = await json('/api/roadmap');
check('路线数据完整', roadmap.data.stages.length === 5 && roadmap.data.stages[0].modules.some((m) => m.done));

const profile = await json('/api/profile');
check('档案读取', profile.data.stats.xp > 0 && profile.data.exams.length === 1);

const renamed = await json('/api/profile', 'PATCH', { nickname: '平台学员' });
check('昵称更新', renamed.data.user.nickname === '平台学员');

const reset = await json('/api/profile/reset', 'POST');
const afterReset = await json('/api/auth/me');
check('清空数据保留账号', reset.data.ok && afterReset.data.stats.xp === 0 && afterReset.data.user.nickname === '平台学员');

console.log(failures === 0 ? 'ALL PASS' : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
