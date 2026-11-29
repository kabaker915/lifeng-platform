const BASE = 'https://lifeng-academy-yn0wku233h1.qoder.zone';
const originHeaders = { Origin: BASE, Referer: `${BASE}/` };

let failures = 0;
const check = (label, condition, extra = '') => {
  console.log(`${condition ? 'PASS' : 'FAIL'} ${label}${extra ? ' · ' + extra : ''}`);
  if (!condition) failures += 1;
};

async function call(path, { method = 'GET', body, token } = {}) {
  const headers = { ...originHeaders };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers['X-Lifeng-Guest'] = token;
  const res = await fetch(`${BASE}/functions/v1/app${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json();
  return { status: res.status, data };
}

const session = await call('/api/session', { method: 'POST' });
const token = session.data.guestToken;
check('创建游客会话', session.status === 200 && session.data.user?.isGuest === true && !!token);

const lab = await call('/api/labs/lab-sqli/submit', {
  method: 'POST', token, body: { flag: 'flag{sqli_bypass_admin_7c1f}' },
});
check('靶场写入与 XP', lab.data.ok === true && lab.data.stats.xp === 120 && lab.data.stats.labsDone === 1);

const hunt = await call('/api/hunts/h-sqli-line/submit', {
  method: 'POST', token,
  body: { lines: [3], vector: 'sqli', fix: 'param' },
});
check('猎场写入与 XP', hunt.data.all === true && hunt.data.stats.huntsDone === 1);

const phase = await call('/api/mission/phase', {
  method: 'POST', token,
  body: {
    phaseId: 'p1',
    answers: {
      'p1-t1': ['mall', 'shop'],
      'p1-t2': ['orders'],
      'p1-t3': ['record'],
    },
  },
});
check('演练 JSONB 状态写入', phase.data.phaseDone === true && phase.data.state.evidence.length === 1);

const exam = await call('/api/exams', { method: 'POST', token, body: { count: 5 } });
const examId = exam.data.id;
const answers = {};
for (const q of exam.data.questions) answers[q.id] = 0;
const submitted = await call(`/api/exams/${examId}/submit`, { method: 'POST', token, body: { answers } });
check('模考试卷与提交', submitted.data.total === 5 && submitted.data.stats.examsTaken === 1);
const history = await call('/api/exams', { token });
check('模考历史读取', history.data.exams.length === 1 && history.data.exams[0].ratio !== null);

const stats = await call('/api/stats', { token });
check('统计读回', stats.data.xp >= 120 && stats.data.missionPhases === 1);

const reset = await call('/api/profile/reset', { method: 'POST', token });
check('游客数据清空', reset.data.ok === true && reset.data.stats.xp === 0);
const after = await call('/api/session', { method: 'POST', token });
check('清空后会话保留', after.data.user?.isGuest === true && after.data.stats.xp === 0);

console.log(failures === 0 ? 'ALL PASS' : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
