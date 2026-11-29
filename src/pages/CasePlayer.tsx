import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft, Check, CheckCircle2, Circle, Copy, Download, Loader2, RotateCcw, XCircle,
} from 'lucide-react';
import { api, formatDate } from '../lib/api';
import { useAuth, useToast } from '../lib/store';
import type {
  CareerCaseDetail, CareerCaseResult, CareerCaseTask, CareerDeliverableField, CareerTaskResult, Stats,
} from '../lib/types';
import { ErrorState, Loading, Tag } from '../components/ui';

interface SubmitResponse {
  result: CareerCaseResult;
  bestScore: number;
  delivered: boolean;
  xpEarned: number;
  stats?: Stats;
}

function roleLabel(tags: string[]) {
  if (tags.length > 1) return '蓝/红通用';
  return tags.includes('blue') ? '蓝队' : '红队';
}

function downloadFile(name: string, content: string) {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export function CasePlayer() {
  const { id } = useParams();
  const { setStats } = useAuth();
  const { push } = useToast();
  const [caseData, setCaseData] = useState<CareerCaseDetail | null>(null);
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [deliverable, setDeliverable] = useState<Record<string, string>>({});
  const [result, setResult] = useState<CareerCaseResult | null>(null);
  const [bestScore, setBestScore] = useState(0);
  const [locked, setLocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    setCaseData(null);
    setError('');
    setResult(null);
    setAnswers({});
    setDeliverable({});
    setLocked(false);
    setBestScore(0);
    api<CareerCaseDetail>(`/career/cases/${id}`)
      .then((data) => {
        if (!alive) return;
        setCaseData(data);
        const savedAnswers = data.progress?.data.answers || {};
        const nextAnswers: Record<string, string[]> = {};
        for (const task of data.tasks) {
          const raw = savedAnswers[task.id];
          const valid = Array.isArray(raw)
            ? raw.filter((value) => task.options.some((option) => option.id === value))
            : [];
          nextAnswers[task.id] = valid;
        }
        setAnswers(nextAnswers);
        setDeliverable({ ...(data.progress?.data.deliverable || {}) });
        if (data.result) {
          setResult(data.result);
          setBestScore(data.progress?.score || data.result.score);
          setLocked(data.result.passed);
        }
      })
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [id]);

  const taskMap = useMemo(() => new Map((caseData?.tasks || []).map((task) => [task.id, task])), [caseData]);

  if (error) {
    return (
      <div>
        <Link to="/career" className="back-link"><ArrowLeft size={15} /> 岗位实战</Link>
        <ErrorState message={error} />
      </div>
    );
  }

  if (!caseData) {
    return (
      <div>
        <Link to="/career" className="back-link"><ArrowLeft size={15} /> 岗位实战</Link>
        <Loading label="载入业务案例" />
      </div>
    );
  }

  const allTasksDone = caseData.tasks.every((task) => (answers[task.id] || []).length > 0);
  const allFieldsFilled = caseData.deliverable.every((field) => (deliverable[field.key] || '').trim().length > 0);

  const toggleOption = (task: CareerCaseTask, optionId: string) => {
    if (locked) return;
    setAnswers((prev) => {
      const current = prev[task.id] || [];
      if (task.type === 'single') return { ...prev, [task.id]: [optionId] };
      return {
        ...prev,
        [task.id]: current.includes(optionId) ? current.filter((value) => value !== optionId) : [...current, optionId],
      };
    });
  };

  const updateField = (field: CareerDeliverableField, value: string) => {
    if (locked) return;
    setDeliverable((prev) => ({ ...prev, [field.key]: value }));
  };

  const submit = async () => {
    if (busy || locked) return;
    if (!allTasksDone || !allFieldsFilled) {
      push('先把所有判断和交付字段填写完整。', 'info');
      return;
    }
    setBusy(true);
    try {
      const res = await api<SubmitResponse>(`/career/cases/${caseData.id}/submit`, {
        body: { answers, deliverable },
      });
      setResult(res.result);
      setBestScore(res.bestScore);
      setLocked(res.result.passed);
      if (res.stats) setStats(res.stats);
      if (res.result.passed) {
        push(res.xpEarned ? `交付通过 · +${res.xpEarned} XP` : '交付已通过，历史最佳已更新', 'success');
      } else {
        push(`本次 ${res.result.score} 分，调整后再提交一次。`, 'error');
      }
    } catch (e) {
      push(e instanceof Error ? e.message : '提交失败', 'error');
    } finally {
      setBusy(false);
    }
  };

  const retry = () => {
    setResult(null);
    setLocked(false);
    setAnswers({});
    setDeliverable({});
    push('已清空当前作答，可重新练习；服务端保留历史最佳。', 'info');
  };

  const optionLabels = (taskId: string) => {
    const task = taskMap.get(taskId);
    if (!task) return '待选择';
    const chosen = answers[taskId] || [];
    return task.options.filter((option) => chosen.includes(option.id)).map((option) => option.label).join('、') || '待选择';
  };

  const rulePreview = caseData.id === 'case-detection'
    ? [
        `logsource: ${optionLabels('t1')}`,
        `fields: ${optionLabels('t2')}`,
        `threshold: ${optionLabels('t3')}`,
        `window: ${optionLabels('t4')}`,
        `level: ${optionLabels('t5')}`,
        `samples: ${optionLabels('t6')}`,
      ].join('\n')
    : '';

  const exportDeliverable = () => {
    const lines = [
      `# ${caseData.title}`,
      '',
      `- 案例：${caseData.subtitle}`,
      `- 岗位：${roleLabel(caseData.roleTags)}`,
      `- 判定：${result?.score ?? bestScore} 分`,
      `- 日期：${formatDate(new Date().toISOString())}`,
      '',
      '## 判断',
      '',
      ...caseData.tasks.map((task) => `- ${task.prompt}\n  - 选择：${optionLabels(task.id)}`),
      '',
      '## 业务交付物',
      '',
      ...caseData.deliverable.map((field) => `### ${field.label}\n\n${deliverable[field.key] || '（未填写）'}`),
      '',
      result ? `## 评审反馈\n\n${result.debrief}` : '',
      '',
      '> 本交付物来自虚构演练，不包含真实业务数据。',
    ];
    downloadFile(`lifeng-${caseData.id}-deliverable.md`, lines.join('\n'));
    push('交付物已导出为 Markdown', 'success');
  };

  const copyRule = async () => {
    try {
      await navigator.clipboard.writeText(rulePreview);
      push('规则草稿已复制', 'success');
    } catch {
      push('复制失败，请手动选择规则内容。', 'error');
    }
  };

  const resultForTask = (taskId: string): CareerTaskResult | undefined =>
    result?.taskResults.find((item) => item.taskId === taskId);

  const resultForField = (key: string) =>
    result?.deliverableResults.find((item) => item.key === key);

  return (
    <div className="case-page">
      <Link to="/career" className="back-link"><ArrowLeft size={15} /> 岗位实战</Link>

      <header className="page-head case-head">
        <div className="page-head-main">
          <div className="lab-title-row">
            <h1 className="page-title">{caseData.title}</h1>
            <Tag tone={caseData.roleTags.length > 1 ? 'amber' : caseData.roleTags.includes('blue') ? 'blue' : 'amber'}>
              {roleLabel(caseData.roleTags)}
            </Tag>
            {locked && <Tag tone="green"><Check size={11} /> 已交付</Tag>}
          </div>
          <p className="page-sub">{caseData.subtitle} · {caseData.minutes} 分钟 · +{caseData.xp} XP</p>
        </div>
        <div className="page-actions">
          {bestScore > 0 && <span className="mono case-best">历史最佳 {bestScore} 分</span>}
          {(result || bestScore > 0) && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={exportDeliverable}>
              <Download size={13} />
              导出交付物
            </button>
          )}
        </div>
      </header>

      <div className="case-layout">
        <main className="case-main">
          <section className="panel case-brief">
            <span className="mono-label">业务背景</span>
            <p>{caseData.brief}</p>
            <p className="case-fictional">虚构演练 · 授权范围内 · 证据只用于本次交付</p>
          </section>

          <section className="case-artifact">
            <div className="case-artifact-head">
              <span className="mono-label">{caseData.artifact.title}</span>
              <span className="mono">{caseData.artifact.type}</span>
            </div>
            <pre>{caseData.artifact.text}</pre>
          </section>

          {rulePreview && (
            <section className="case-rule-preview">
              <div className="case-rule-head">
                <div>
                  <span className="mono-label">规则草稿</span>
                  <p>跟着选择更新，提交前可以随时调整。</p>
                </div>
                <button type="button" className="btn btn-secondary btn-sm" onClick={copyRule}>
                  <Copy size={13} />
                  复制
                </button>
              </div>
              <pre>{rulePreview}</pre>
            </section>
          )}

          <div className="case-tasks">
            {caseData.tasks.map((task, index) => {
              const chosen = answers[task.id] || [];
              const taskResult = resultForTask(task.id);
              return (
                <section className={`panel case-task ${taskResult ? (taskResult.correct ? 'is-correct' : 'is-wrong') : ''}`} key={task.id}>
                  <div className="case-task-head">
                    <span className="mono-label">判断 {String(index + 1).padStart(2, '0')}</span>
                    <Tag>{task.type === 'multi' ? '多选' : '单选'}</Tag>
                  </div>
                  <h2>{task.prompt}</h2>
                  <div className="case-options">
                    {task.options.map((option) => {
                      const checked = chosen.includes(option.id);
                      return (
                        <label className={`case-option ${checked ? 'is-checked' : ''} ${locked ? 'is-locked' : ''}`} key={option.id}>
                          <input
                            type={task.type === 'multi' ? 'checkbox' : 'radio'}
                            name={task.id}
                            checked={checked}
                            disabled={locked}
                            onChange={() => toggleOption(task, option.id)}
                          />
                          <span className="case-option-key mono">{String.fromCharCode(65 + task.options.indexOf(option))}</span>
                          <span>{option.label}</span>
                        </label>
                      );
                    })}
                  </div>
                  {taskResult && (
                    <div className={`case-task-feedback ${taskResult.correct ? 'ok' : 'bad'}`}>
                      <strong>{taskResult.correct ? '判断正确' : '判断有误'}</strong>
                      <p>{taskResult.explain}</p>
                      {!taskResult.correct && (
                        <p className="case-correct-answer">
                          正确选项：{task.options.filter((option) => taskResult.answers.includes(option.id)).map((option) => option.label).join('、')}
                        </p>
                      )}
                    </div>
                  )}
                </section>
              );
            })}
          </div>

          <section className="panel case-deliverable">
            <div className="case-deliverable-head">
              <div>
                <span className="mono-label">业务交付物</span>
                <h2>写给下一班 / 管理层 / 开发的内容</h2>
              </div>
              <Tag tone={allFieldsFilled ? 'green' : 'muted'}>{allFieldsFilled ? '字段已填写' : '待填写'}</Tag>
            </div>
            {caseData.deliverable.map((field) => {
              const value = deliverable[field.key] || '';
              const fieldResult = resultForField(field.key);
              const met = value.trim().length >= field.minLength;
              return (
                <label className="field case-field" key={field.key}>
                  <span className="field-label">
                    {field.label}
                    <span className={`case-char-count ${met ? 'is-met' : ''}`}>
                      {value.trim().length} / {field.minLength}
                    </span>
                  </span>
                  <span className="field-hint">{field.hint}</span>
                  <textarea
                    className="textarea"
                    rows={field.minLength >= 60 ? 4 : 3}
                    value={value}
                    onChange={(e) => updateField(field, e.target.value)}
                    placeholder={field.placeholder}
                    disabled={locked}
                    maxLength={4000}
                  />
                  {fieldResult && (
                    <span className={`case-field-feedback ${fieldResult.met ? 'ok' : 'bad'}`}>
                      {fieldResult.met ? '达到最低长度，已获得该字段分数。' : `还差 ${Math.max(0, fieldResult.minLength - fieldResult.length)} 字达到最低长度。`}
                    </span>
                  )}
                </label>
              );
            })}
          </section>

          {result && (
            <section className={`case-debrief ${result.passed ? 'is-passed' : 'is-failed'}`} role="status">
              <div className="case-debrief-head">
                <div>
                  <span className="mono-label">本次判定</span>
                  <strong>{result.score} 分</strong>
                </div>
                <Tag tone={result.passed ? 'green' : 'red'}>{result.passed ? '交付通过' : '尚未通过'}</Tag>
              </div>
              <div className="case-debrief-metrics">
                <span>判断正确率 {result.taskRatio}%</span>
                <span>交付字段完成度 {result.deliverableRatio}%</span>
                <span>及格线 70 分</span>
              </div>
              <p className="case-debrief-text">{result.debrief}</p>
              {result.passed && (
                <div className="case-debrief-actions">
                  <Link className="btn btn-primary btn-sm" to="/career">回到岗位实战<ArrowLeft size={14} /></Link>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={exportDeliverable}>导出交付物</button>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={retry}><RotateCcw size={13} />重新练习</button>
                </div>
              )}
            </section>
          )}
        </main>

        <aside className="case-side">
          <section className="panel case-side-panel">
            <div className="case-side-score">
              <span className="mono-label">{result ? '本次判定' : bestScore ? '历史最佳' : '交付状态'}</span>
              <strong>{result?.score ?? (bestScore || '—')}</strong>
              <span>{result ? (result.passed ? '已交付' : '可修改后重交') : '未提交'}</span>
            </div>
            <div className="case-checklist">
              <span className="mono-label">判断</span>
              {caseData.tasks.map((task) => {
                const done = (answers[task.id] || []).length > 0;
                return (
                  <span className={`case-check-row ${done ? 'ok' : ''}`} key={task.id}>
                    {done ? <Check size={12} /> : <Circle size={10} />}
                    {task.prompt.slice(0, 28)}…
                  </span>
                );
              })}
              <span className="mono-label">交付字段</span>
              {caseData.deliverable.map((field) => {
                const length = (deliverable[field.key] || '').trim().length;
                return (
                  <span className={`case-check-row ${length >= field.minLength ? 'ok' : ''}`} key={field.key}>
                    {length >= field.minLength ? <Check size={12} /> : <Circle size={10} />}
                    {field.label} <span className="mono">{length}/{field.minLength}</span>
                  </span>
                );
              })}
            </div>
            {!locked && (
              <>
                <button type="button" className="btn btn-primary btn-block" onClick={submit} disabled={busy || !allTasksDone || !allFieldsFilled}>
                  {busy ? <Loader2 size={14} className="spin" /> : null}
                  {result && !result.passed ? '重新提交判定' : '提交业务交付'}
                </button>
                <p className="case-side-note">
                  {!allTasksDone ? '还有判断未选择。' : !allFieldsFilled ? '还有交付字段未填写。' : '提交后由服务端按真实业务标准评分。'}
                </p>
              </>
            )}
            {locked && (
              <div className="case-side-success">
                <CheckCircle2 size={20} />
                <strong>已交付并记录到作品集</strong>
                <p>历史最佳 {bestScore} 分。可以回到岗位实战查看就绪度变化。</p>
                <button type="button" className="btn btn-ghost btn-sm" onClick={retry}>
                  <RotateCcw size={13} />
                  重新练习
                </button>
              </div>
            )}
            {!locked && result && !result.passed && (
              <div className="case-side-fail">
                <XCircle size={14} />
                本次 {result.score} 分，还差 {Math.max(0, 70 - result.score)} 分。判断和交付字段都可以继续修改。
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
