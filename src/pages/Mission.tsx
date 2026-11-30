import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowRight, Check, CheckCircle2, ClipboardList, Download, Loader2, Lock, ShieldAlert,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth, useToast } from '../lib/store';
import type {
  MissionContent, MissionPhase, MissionState, MissionTask, ReportDraft, ReportFeedback, Stats,
} from '../lib/types';
import { Bar, ErrorState, Loading, PageHeader, SectionHead, Tag } from '../components/ui';
import { ScoreRing } from '../components/charts';

interface MissionData {
  mission: MissionContent;
  state: MissionState;
}

interface PhaseResponse extends MissionData {
  results?: Record<string, { chosen: string[]; correct: boolean; explain: string }>;
  phaseDone?: boolean;
  xpEarned?: number;
  already?: boolean;
}

interface ReportResponse {
  score: number;
  rubric: ReportFeedback[];
  passed: boolean;
  expert: boolean;
  xpEarned: number;
  stats?: Stats;
}

const sameSet = (a: string[] = [], b: string[] = []) =>
  a.length === b.length && [...a].sort().every((v, i) => v === [...b].sort()[i]);

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function Mission() {
  const [params] = useSearchParams();
  const [data, setData] = useState<MissionData | null>(null);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<string | null>(params.get('view') === 'report' ? 'report' : null);
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<ReportDraft>({ summary: '', riskLevel: '', impact: '', remediation: '', retest: '' });
  const [reportScore, setReportScore] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<ReportFeedback[]>([]);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState('');
  const autosaveReady = useRef(false);
  const { setStats, refresh } = useAuth();
  const { push } = useToast();

  useEffect(() => {
    let alive = true;
    api<MissionData>('/mission')
      .then((d) => {
        if (!alive) return;
        setData(d);
        setDraft(d.state.reportDraft);
        setReportScore(d.state.reportScore);
        setFeedback(d.state.reportFeedback);
      })
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!data || selected) return;
    const firstOpen = data.mission.phases.find((p) => !data.state.tasks[p.id]?.done);
    setSelected(firstOpen ? firstOpen.id : 'report');
  }, [data, selected]);

  const phase = useMemo(
    () => (data && selected !== 'report' ? data.mission.phases.find((p) => p.id === selected) || null : null),
    [data, selected]
  );

  useEffect(() => {
    if (!phase || !data) return;
    const stored = data.state.tasks[phase.id]?.tasks || {};
    const next: Record<string, string[]> = {};
    for (const task of phase.tasks) {
      next[task.id] = stored[task.id]?.chosen || [];
    }
    setAnswers(next);
  }, [phase, data]);

  useEffect(() => {
    if (!data?.state.canSubmitReport) return;
    if (!autosaveReady.current) {
      autosaveReady.current = true;
      return;
    }
    const timer = window.setTimeout(async () => {
      try {
        await api('/mission/report', { method: 'PUT', body: draft });
        setSavedAt(new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }));
      } catch {
        // 自动保存失败时保留手动保存入口，不打断编辑。
      }
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [draft, data?.state.canSubmitReport]);

  if (error) {
    return (
      <div>
        <PageHeader title="综合演练" sub="载入演练数据。" />
        <ErrorState message={error} />
      </div>
    );
  }

  if (!data) {
    return (
      <div>
        <PageHeader title="综合演练" sub="载入演练数据。" />
        <Loading label="载入演练现场" />
      </div>
    );
  }

  const { mission, state } = data;
  const phasesDone = state.phasesDone;

  const toggleOption = (task: MissionTask, optionId: string) => {
    if (!phase || state.tasks[phase.id]?.done) return;
    setAnswers((prev) => {
      const cur = prev[task.id] || [];
      if (task.type === 'single') return { ...prev, [task.id]: [optionId] };
      return {
        ...prev,
        [task.id]: cur.includes(optionId) ? cur.filter((v) => v !== optionId) : [...cur, optionId],
      };
    });
  };

  const submitPhase = async () => {
    if (!phase || busy) return;
    const missing = phase.tasks.some((t) => !(answers[t.id] || []).length);
    if (missing) {
      push('还有判断没有选择', 'info');
      return;
    }
    setBusy(true);
    try {
      const res = await api<PhaseResponse>('/mission/phase', {
        body: { phaseId: phase.id, answers },
      });
      if (res.mission && res.state) setData({ mission: res.mission, state: res.state });
      if (res.phaseDone) {
        push(`阶段完成 · +${res.xpEarned ?? phase.xp} XP`, 'success');
        void refresh();
      } else {
        push('有判断不正确，解释已展开，修改后可再次提交', 'error');
      }
    } catch (e) {
      push(e instanceof Error ? e.message : '提交失败', 'error');
    } finally {
      setBusy(false);
    }
  };

  const goNext = () => {
    if (!phase) return;
    const idx = mission.phases.findIndex((p) => p.id === phase.id);
    if (idx < mission.phases.length - 1) setSelected(mission.phases[idx + 1].id);
    else setSelected('report');
  };

  const nextOpenPhase = mission.phases.find((p) => !state.tasks[p.id]?.done);

  const saveDraft = async (silent = false) => {
    if (!data) return;
    setSaving(true);
    try {
      await api('/mission/report', { method: 'PUT', body: draft });
      setSavedAt(new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }));
      if (!silent) push('报告草稿已保存', 'success');
    } catch (e) {
      push(e instanceof Error ? e.message : '保存失败', 'error');
    } finally {
      setSaving(false);
    }
  };

  const submitReport = async () => {
    if (!data || busy) return;
    setBusy(true);
    try {
      const res = await api<ReportResponse>('/mission/report/submit', { body: { draft } });
      setReportScore(res.score);
      setFeedback(res.rubric);
      setData({ ...data, state: { ...data.state, reportScore: res.score, reportSubmitted: true } });
      if (res.stats) setStats(res.stats);
      else void refresh();
      push(
        res.passed
          ? `报告评估 ${res.score} 分${res.xpEarned ? ` · +${res.xpEarned} XP` : ''}`
          : `报告评估 ${res.score} 分，按反馈补充后再提交`,
        res.passed ? 'success' : 'error'
      );
    } catch (e) {
      push(e instanceof Error ? e.message : '提交失败', 'error');
    } finally {
      setBusy(false);
    }
  };

  const buildMarkdown = () => {
    const lines = [
      `# ${mission.name}授权评估报告`,
      '',
      `- 报告编号：${mission.code}`,
      `- 作者：${draft.author || ''}`,
      `- 日期：${today()}`,
      `- 风险评级：${draft.riskLevel || '待评级'}`,
      '',
      '## 一、评估概述',
      draft.summary || '（待补充）',
      '',
      '## 二、授权范围',
      ...mission.scope.map((s) => `- ${s}`),
      '',
      `范围外：${mission.outOfScope.join('；')}`,
      '',
      `测试窗口：${mission.window}`,
      '',
      '## 三、发现',
      '### 订单详情接口存在水平越权（IDOR）',
      `影响：${draft.impact || '（待补充）'}`,
      '',
      '复现步骤：',
      '1. 以 alice 登录会员中心，访问订单 1001',
      '2. 保持 alice 会话，将对象编号改为 1002',
      '3. 响应返回 bob 的脱敏手机号与地址',
      '',
      '证据：',
      ...state.evidence.map((e) => `- ${e.title}：${e.detail}`),
      '',
      '## 四、修复建议',
      draft.remediation || '（待补充）',
      '',
      '## 五、复测标准',
      draft.retest || '（待补充）',
      '',
      '## 附录 · 证据清单',
      ...state.evidence.map((e, i) => `${i + 1}. ${e.title}`),
      '',
      '> 本报告由砺锋 LIFENG 综合演练生成。资产与数据均为虚构教学用途。',
    ];
    return lines.join('\n');
  };

  const exportMarkdown = () => {
    const blob = new Blob([buildMarkdown()], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${mission.code}-report.md`;
    a.click();
    URL.revokeObjectURL(url);
    push('报告已导出为 Markdown', 'success');
  };

  const renderPhase = (p: MissionPhase) => {
    const phaseState = state.tasks[p.id];
    const done = !!phaseState?.done;
    const totalTasks = p.tasks.length;
    const selectedTasks = p.tasks.filter((t) => (answers[t.id] || []).length > 0).length;
    const allAnswered = selectedTasks === totalTasks;
    return (
      <div className="mission-phase">
        <header className="mission-phase-head">
          <span className="mono-label">PHASE {String(p.no).padStart(2, '0')} / 05</span>
          <div className="mission-phase-title">
            <h2>{p.title}</h2>
            {done ? <Tag tone="green"><CheckCircle2 size={11} /> 已完成</Tag> : <Tag tone="amber">进行中</Tag>}
          </div>
          <p className="mission-phase-tagline">{p.tagline}</p>
          <p className="mission-narrative">{p.narrative}</p>
        </header>

        <div className="mission-artifact">
          <div className="mission-artifact-head">
            <span className="mono-label">{p.artifact.title}</span>
            <span className="mono">{p.artifact.type}</span>
          </div>
          <pre>{p.artifact.text}</pre>
        </div>

        <div className="mission-tasks">
          {p.tasks.map((task, idx) => {
            const chosen = answers[task.id] || [];
            const stored = phaseState?.tasks[task.id];
            const showResult = !!stored && sameSet(stored.chosen, chosen);
            return (
              <section className="mission-task" key={task.id}>
                <div className="mission-task-head">
                  <span className="task-no mono">{String(idx + 1).padStart(2, '0')}</span>
                  <p>{task.prompt}</p>
                  <Tag>{task.type === 'multi' ? '多选' : '单选'}</Tag>
                </div>
                <div className="mission-options">
                  {task.options.map((o) => {
                    const checked = chosen.includes(o.id);
                    return (
                      <label className={`mission-option ${checked ? 'is-checked' : ''} ${task.type === 'single' ? 'is-single' : ''}`} key={o.id}>
                        <input
                          type={task.type === 'multi' ? 'checkbox' : 'radio'}
                          name={task.id}
                          checked={checked}
                          disabled={done}
                          onChange={() => toggleOption(task, o.id)}
                        />
                        <span className="mission-check">{checked && <Check size={10} />}</span>
                        <span>{o.label}</span>
                      </label>
                    );
                  })}
                </div>
                {showResult && (
                  <div className={`mission-task-result ${stored.correct ? 'ok' : 'bad'}`}>
                    <span className="mono-label">{stored.correct ? '判断正确' : '判断有误'}</span>
                    <p>{stored.explain}</p>
                  </div>
                )}
              </section>
            );
          })}
        </div>

        {done ? (
          <div className="phase-done">
            <CheckCircle2 size={20} />
            <div>
              <strong>阶段 {String(p.no).padStart(2, '0')} 完成</strong>
              <p>证据已归档：{p.evidence.title} · +{p.xp} XP</p>
            </div>
            <button type="button" className="btn btn-primary btn-sm" onClick={goNext}>
              {p.no < 5 ? '进入下一阶段' : '开始写报告'}
              <ArrowRight size={14} />
            </button>
          </div>
        ) : (
          <div className="mission-submit-row">
            <span className="mono mission-submit-note">{selectedTasks} / {totalTasks} 项已选择 · 修改后可重新提交</span>
            <button type="button" className="btn btn-primary" onClick={submitPhase} disabled={busy || !allAnswered}>
              {busy ? <Loader2 size={15} className="spin" /> : null}
              提交本阶段判断
            </button>
          </div>
        )}
      </div>
    );
  };

  const severityClass = draft.riskLevel === '严重' ? 'crit' : draft.riskLevel === '高危' ? 'high' : draft.riskLevel === '中危' ? 'mid' : 'low';

  const renderReport = () => {
    if (!state.canSubmitReport) {
      return (
        <section className="panel report-locked">
          <Lock size={22} />
          <h2>报告需要一条完整的证据链</h2>
          <p>
            完成五个调查阶段后才能提交报告。当前完成 {phasesDone} / 5 个阶段，证据 {state.evidence.length} 条。
          </p>
          <div className="report-lock-progress">
            <Bar value={(phasesDone / 5) * 100} />
            <span className="mono-label">{phasesDone * 20}%</span>
          </div>
          {nextOpenPhase && (
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setSelected(nextOpenPhase.id)}>
              继续第 {nextOpenPhase.no} 阶段 · {nextOpenPhase.title}
              <ArrowRight size={14} />
            </button>
          )}
        </section>
      );
    }

    return (
      <div className="report-view">
        <header className="mission-phase-head">
          <span className="mono-label">PHASE 06 / 06</span>
          <div className="mission-phase-title">
            <h2>报告交付</h2>
            {reportScore !== null ? <Tag tone={reportScore >= 70 ? 'green' : 'amber'}>已评估 · {reportScore} 分</Tag> : <Tag tone="amber">待提交</Tag>}
          </div>
          <p className="mission-phase-tagline">{mission.report.tagline}</p>
          <p className="mission-narrative">{mission.report.intro}</p>
        </header>

        <div className="report-layout">
          <div className="report-form">
            {reportScore !== null && (
              <section className="panel report-score">
                <div className="report-score-top">
                  <ScoreRing value={reportScore} label="报告" size={112} />
                  <div>
                    <h3>{reportScore >= 85 ? '专家级交付' : reportScore >= 70 ? '合格交付' : '需要补充'}</h3>
                    <p>
                      {reportScore >= 85
                        ? '结构、影响与修复都可直接排期，达到专家级评分。'
                        : reportScore >= 70
                          ? '报告已达到可交付标准，可以按反馈继续打磨。'
                          : '按评分反馈补齐摘要、影响与修复方案，再提交一次。'}
                    </p>
                  </div>
                </div>
                <ul className="rubric-list">
                  {feedback.map((f) => (
                    <li key={f.key}>
                      <span>{f.label}</span>
                      <span className="mono">{f.got}/{f.max}</span>
                      <p>{f.note}</p>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section className="panel report-fields">
              <div className="report-fields-head">
                <div>
                  <SectionHead title="填写报告" />
                  <p className="report-fields-sub">摘要、影响、修复与复测将进入报告；证据由系统自动附带。</p>
                </div>
                <span className="mono-label">{savedAt ? `草稿 ${savedAt}` : '未保存'}</span>
              </div>

              <label className="field">
                <span className="field-label">摘要 <span className="field-hint">≥ 60 字，写清范围、漏洞与影响</span></span>
                <textarea
                  className="textarea"
                  rows={4}
                  value={draft.summary}
                  onChange={(e) => setDraft({ ...draft, summary: e.target.value })}
                  placeholder="2026 年 11 月，受海豚商城委托，对 mall 与 shop 两个域名进行黑盒评估。发现订单详情接口存在水平越权，任意注册用户可读取他人手机号与收货地址……"
                />
              </label>

              <div className="field-row">
                <label className="field">
                  <span className="field-label">风险评级</span>
                  <select className="select" value={draft.riskLevel} onChange={(e) => setDraft({ ...draft, riskLevel: e.target.value })}>
                    <option value="">选择评级</option>
                    <option value="严重">严重</option>
                    <option value="高危">高危</option>
                    <option value="中危">中危</option>
                    <option value="低危">低危</option>
                  </select>
                </label>
                <label className="field">
                  <span className="field-label">署名</span>
                  <input className="input" value={draft.author || ''} onChange={(e) => setDraft({ ...draft, author: e.target.value })} />
                </label>
              </div>

              <label className="field">
                <span className="field-label">业务影响 <span className="field-hint">≥ 40 字，写到数据与规模</span></span>
                <textarea
                  className="textarea"
                  rows={3}
                  value={draft.impact}
                  onChange={(e) => setDraft({ ...draft, impact: e.target.value })}
                  placeholder="任意注册用户均可利用该接口读取他人手机号、地址与订单信息，影响约 12 万注册用户……"
                />
              </label>

              <label className="field">
                <span className="field-label">修复建议 <span className="field-hint">写清服务端归属校验</span></span>
                <textarea
                  className="textarea"
                  rows={4}
                  value={draft.remediation}
                  onChange={(e) => setDraft({ ...draft, remediation: e.target.value })}
                  placeholder="在订单查询中绑定会话用户：WHERE id = ? AND user_id = ?；对越权请求统一返回 404；为订单接口增加对象级访问审计……"
                />
              </label>

              <label className="field">
                <span className="field-label">复测标准 <span className="field-hint">≥ 20 字</span></span>
                <textarea
                  className="textarea"
                  rows={2}
                  value={draft.retest}
                  onChange={(e) => setDraft({ ...draft, retest: e.target.value })}
                  placeholder="修复后 alice 会话请求订单 1002 应返回 404/403，无法读取任何 bob 的字段……"
                />
              </label>

              <div className="report-actions">
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => saveDraft()} disabled={saving}>
                  {saving ? <Loader2 size={14} className="spin" /> : null}
                  保存草稿
                </button>
                <button type="button" className="btn btn-primary btn-sm" onClick={submitReport} disabled={busy}>
                  {busy ? <Loader2 size={14} className="spin" /> : <ShieldAlert size={14} />}
                  提交评估
                </button>
                <span className="report-action-note">合格 70 分 · 专家级 85 分 · 首次合格 +200 XP</span>
              </div>
            </section>
          </div>

          <div className="report-preview-wrap">
            <div className="report-preview-head">
              <span className="mono-label">报告预览</span>
              <button type="button" className="btn btn-ghost btn-sm" onClick={exportMarkdown}>
                <Download size={13} />
                导出 Markdown
              </button>
            </div>
            <article className="paper report-paper">
              <header className="report-paper-head">
                <p className="paper-kicker mono">PENETRATION TEST REPORT · {mission.code}</p>
                <h1>海豚商城授权评估报告</h1>
                <div className="report-meta-grid">
                  <span>编号 · {mission.code}</span>
                  <span>作者 · {draft.author || '未署名'}</span>
                  <span>日期 · {today()}</span>
                  <span>版本 · v1.0</span>
                </div>
              </header>

              <section className="report-section">
                <h2>一、评估概述</h2>
                <p className={draft.summary ? '' : 'is-placeholder'}>{draft.summary || '尚未填写摘要。'}</p>
              </section>

              <section className="report-section">
                <h2>二、授权范围</h2>
                <ul>
                  {mission.scope.map((s) => <li key={s}>{s}</li>)}
                </ul>
                <p className="report-note">范围外：{mission.outOfScope.join('；')}。测试窗口：{mission.window}。</p>
              </section>

              <section className="report-section">
                <h2>三、发现</h2>
                <div className="report-finding-head">
                  <h3>订单详情接口存在水平越权（IDOR）</h3>
                  <span className={`finding-sev ${severityClass}`}>{draft.riskLevel || '待评级'}</span>
                </div>
                <dl className="report-finding-meta">
                  <div><dt>资产</dt><dd>/api/v1/orders/{'{id}'}</dd></div>
                  <div><dt>类型</dt><dd>对象级授权缺失</dd></div>
                  <div><dt>影响</dt><dd className={draft.impact ? '' : 'is-placeholder'}>{draft.impact || '待填写业务影响。'}</dd></div>
                </dl>
                <h4>复现步骤</h4>
                <ol>
                  <li>以测试账号 alice 登录会员中心，访问订单 1001。</li>
                  <li>保持同一会话，将对象编号改为 1002。</li>
                  <li>响应返回 bob 的脱敏手机号、地址与订单内容。</li>
                </ol>
                <h4>证据</h4>
                <ul className="report-evidence">
                  {state.evidence.map((e) => (
                    <li key={e.id}><strong>{e.title}</strong><span>{e.detail}</span></li>
                  ))}
                </ul>
              </section>

              <section className="report-section">
                <h2>四、修复建议</h2>
                <p className={draft.remediation ? '' : 'is-placeholder'}>{draft.remediation || '待填写修复建议。'}</p>
              </section>

              <section className="report-section">
                <h2>五、复测标准</h2>
                <p className={draft.retest ? '' : 'is-placeholder'}>{draft.retest || '待填写复测标准。'}</p>
              </section>

              <section className="report-section">
                <h2>附录 · 证据清单</h2>
                <ol>
                  {state.evidence.map((e) => <li key={e.id}>{e.title}</li>)}
                </ol>
              </section>

              <footer className="report-paper-foot">
                本报告仅用于虚构演练，域名、账号与数据均为教学用途，不包含任何真实个人信息。
              </footer>
            </article>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="mission-page">
      <PageHeader
        title={mission.name}
        sub={mission.brief}
        actions={
          <>
            <Tag>{mission.code}</Tag>
            <Tag tone="amber">阶段 {phasesDone} / 5</Tag>
            <Tag tone={reportScore !== null ? 'green' : 'muted'}>{reportScore !== null ? `报告 ${reportScore} 分` : '报告未提交'}</Tag>
          </>
        }
      />

      <div className="mission-layout">
        <aside className="mission-rail">
          <section className="mission-scope">
            <span className="mono-label">授权信息</span>
            <dl>
              <div><dt>委托方</dt><dd>{mission.client}</dd></div>
              <div><dt>窗口</dt><dd>{mission.window}</dd></div>
              <div><dt>角色</dt><dd>{mission.testerRole}</dd></div>
            </dl>
            <div className="mission-scope-list">
              <span className="mono-label">允许</span>
              {mission.scope.map((s) => <span className="scope-chip mono" key={s}>{s.replace('https://', '')}</span>)}
              <span className="mono-label danger">范围外</span>
              {mission.outOfScope.map((s) => <span className="scope-chip mono blocked" key={s}>{s}</span>)}
            </div>
          </section>

          <ol className="mission-steps">
            {mission.phases.map((p) => {
              const done = !!state.tasks[p.id]?.done;
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    className={`mission-step ${selected === p.id ? 'is-active' : ''} ${done ? 'is-done' : ''}`}
                    onClick={() => setSelected(p.id)}
                  >
                    <span className="mission-step-no">{done ? <Check size={11} /> : String(p.no).padStart(2, '0')}</span>
                    <span className="mission-step-main">
                      <strong>{p.title}</strong>
                      <span>{p.tagline}</span>
                    </span>
                    <span className="mission-step-xp mono">+{p.xp}</span>
                  </button>
                </li>
              );
            })}
            <li>
              <button
                type="button"
                className={`mission-step ${selected === 'report' ? 'is-active' : ''} ${reportScore !== null ? 'is-done' : ''} ${!state.canSubmitReport ? 'is-locked' : ''}`}
                onClick={() => setSelected('report')}
              >
                <span className="mission-step-no">
                  {reportScore !== null ? <Check size={11} /> : state.canSubmitReport ? '06' : <Lock size={10} />}
                </span>
                <span className="mission-step-main">
                  <strong>报告交付</strong>
                  <span>{state.canSubmitReport ? '撰写并提交评估报告' : '完成五个阶段后解锁'}</span>
                </span>
                <span className="mission-step-xp mono">+{mission.report.xp}</span>
              </button>
            </li>
          </ol>

          <section className="mission-evidence">
            <div className="mission-evidence-head">
              <span className="mono-label">证据库</span>
              <span className="mono">{state.evidence.length} / 5</span>
            </div>
            {state.evidence.length ? (
              <ul>
                {state.evidence.map((e) => (
                  <li key={e.id}>
                    <span className="evidence-mark"><Check size={9} /></span>
                    <div>
                      <strong>{e.title}</strong>
                      <p>{e.detail}</p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mission-evidence-empty">尚未归档证据。完成阶段判断会自动加入证据库。</p>
            )}
          </section>

          <section className="mission-rules">
            <span className="mono-label">行动规则</span>
            <ul>
              {mission.rules.map((r) => <li key={r}>{r}</li>)}
            </ul>
          </section>
        </aside>

        <main className="mission-main">
          {selected === 'report' ? renderReport() : phase ? renderPhase(phase) : (
            <div className="panel">
              <p className="muted-text">选择一个阶段开始。</p>
            </div>
          )}
        </main>
      </div>

      <div className="mission-foot">
        <ClipboardList size={14} />
        <span>每一次判断、请求与证据都会留在训练档案中。授权范围内动手，范围外记录。</span>
        <span className="mono">{mission.code} · FICTIONAL ASSETS</span>
      </div>
    </div>
  );
}
