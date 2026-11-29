import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, ArrowRight, CheckCircle2, Loader2, RotateCcw, XCircle,
} from 'lucide-react';
import { api, formatDateTime } from '../lib/api';
import { useAuth, useToast } from '../lib/store';
import type { ExamResult, ExamSession, Question, Stats } from '../lib/types';
import { Bar, ErrorState, Loading, Modal, PageHeader, SectionHead, Tag } from '../components/ui';
import { ScoreRing } from '../components/charts';
import { ToolRail, toRailTopic } from '../components/ToolRail';

const TOPIC_LABEL: Record<string, string> = {
  basics: '网络与 Web 基础',
  web: 'Web 漏洞',
  crypto: '密码学与编码',
  code: '代码安全',
  intranet: '内网与身份',
  ops: '运营与应急',
  cloud: '云与容器',
  compliance: '合规与报告',
};

const isResult = (d: ExamResult | ExamSession): d is ExamResult => 'details' in d;

interface SubmitResult extends ExamResult {
  xpEarned?: number;
  stats?: Stats;
  already?: boolean;
}

export function Exam() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { setStats } = useAuth();
  const { push } = useToast();
  const [session, setSession] = useState<ExamSession | null>(null);
  const [result, setResult] = useState<ExamResult | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [index, setIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [restarting, setRestarting] = useState(false);
  const submitting = useRef(false);
  const submitRef = useRef<() => void>(() => undefined);
  const warnedRef = useRef(false);
  const answerKey = `lifeng_exam_${id}`;

  useEffect(() => {
    let alive = true;
    setSession(null);
    setResult(null);
    setAnswers({});
    setIndex(0);
    setError('');
    api<ExamResult | ExamSession>(`/exams/${id}`)
      .then((d) => {
        if (!alive) return;
        if (isResult(d)) {
          setResult(d);
          try { window.localStorage.removeItem(answerKey); } catch { /* ignore */ }
        } else {
          setSession(d);
          try {
            const raw = window.localStorage.getItem(answerKey);
            if (raw) {
              const parsed = JSON.parse(raw) as Record<string, unknown>;
              const restored: Record<string, number> = {};
              for (const question of d.questions) {
                const value = Number(parsed[question.id]);
                if (Number.isInteger(value) && value >= 0 && value <= 3) restored[question.id] = value;
              }
              setAnswers(restored);
            }
          } catch {
            // A malformed local draft should never block starting the exam.
          }
        }
      })
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [id, answerKey]);

  useEffect(() => {
    if (!session || result) return;
    try { window.localStorage.setItem(answerKey, JSON.stringify(answers)); } catch { /* ignore */ }
  }, [answers, session, result, answerKey]);

  useEffect(() => {
    if (timeLeft !== null && timeLeft > 0 && timeLeft <= 300000 && !warnedRef.current) {
      warnedRef.current = true;
      push('还剩 5 分钟，检查一下未作答的题目。', 'info');
    }
  }, [timeLeft, push]);

  useEffect(() => {
    if (!session || result) return;
    const end = new Date(session.startedAt).getTime() + session.durationMin * 60000;
    const tick = () => setTimeLeft(Math.max(0, end - Date.now()));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [session, result]);

  const submit = async (auto = false) => {
    if (!session || result || submitting.current) return;
    submitting.current = true;
    setBusy(true);
    try {
      const res = await api<SubmitResult>(`/exams/${session.id}/submit`, { body: { answers } });
      setResult(res);
      setConfirm(false);
      try { window.localStorage.removeItem(answerKey); } catch { /* ignore */ }
      if (res.stats) setStats(res.stats);
      if (auto) push('时间到，已自动交卷', 'info');
      else if (res.xpEarned) push(`模考完成 · ${res.ratio} 分 · +${res.xpEarned} XP`, 'success');
      else push(`模考完成 · ${res.ratio} 分`, 'success');
    } catch (e) {
      push(e instanceof Error ? e.message : '交卷失败', 'error');
    } finally {
      setBusy(false);
      submitting.current = false;
    }
  };

  submitRef.current = () => {
    if (timeLeft === 0 && session && !result) void submit(true);
  };

  useEffect(() => {
    if (timeLeft === 0 && session && !result) submitRef.current();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, session, result]);

  const startNew = async () => {
    setRestarting(true);
    try {
      const exam = await api<ExamSession>('/exams', { body: { count: 20 } });
      navigate(`/exam/${exam.id}`);
    } catch (e) {
      push(e instanceof Error ? e.message : '无法开始新的考试', 'error');
    } finally {
      setRestarting(false);
    }
  };

  if (error) {
    return (
      <div>
        <Link to="/bank" className="back-link"><ArrowLeft size={15} /> 题库</Link>
        <ErrorState message={error} />
      </div>
    );
  }

  if (!session && !result) {
    return (
      <div>
        <Link to="/bank" className="back-link"><ArrowLeft size={15} /> 题库</Link>
        <Loading label="载入试卷" />
      </div>
    );
  }

  if (result) {
    const answerText = (q: ExamResult['details'][number], idx?: number) =>
      idx !== undefined && q.options[idx] ? `${String.fromCharCode(65 + idx)} · ${q.options[idx]}` : '未作答';
    return (
      <div>
        <Link to="/bank" className="back-link"><ArrowLeft size={15} /> 题库</Link>
        <PageHeader
          title="模考结果"
          sub={`${result.score} / ${result.total} 题正确 · ${formatDateTime(result.submittedAt || new Date().toISOString())} 交卷`}
          actions={
            <>
              <Link to="/bank" className="btn btn-secondary btn-sm">返回题库</Link>
              <button type="button" className="btn btn-primary btn-sm" onClick={startNew} disabled={restarting}>
                {restarting ? <Loader2 size={14} className="spin" /> : <RotateCcw size={14} />}
                再考一场
              </button>
            </>
          }
        />

        <div className="result-grid">
          <section className="panel result-hero">
            <ScoreRing value={result.ratio} label="得分" size={140} />
            <div className="result-copy">
              <span className="mono-label">ASSESSMENT</span>
              <h2>{result.ratio >= 85 ? '判断扎实' : result.ratio >= 70 ? '基础稳定' : '需要复盘'}</h2>
              <p>
                {result.ratio >= 85
                  ? '知识面覆盖到位，下一步把判断带进靶场与演练。'
                  : result.ratio >= 70
                    ? '主干知识已经成型，回看错题的主题分布，补齐短板。'
                    : '先读对应主题笔记，再回来重做一轮；错题解析在下方。'}
              </p>
              <div className="result-actions">
                <Link to="/bank?mode=wrong" className="text-link">把这场的错题练一遍</Link>
              </div>
            </div>
          </section>

          <section className="panel result-topics">
            <SectionHead title="主题分布" aside={<span className="mono-label">正确 / 总数</span>} />
            <ul>
              {result.byTopic.map((t) => (
                <li key={t.topic}>
                  <span className="topic-name">{t.label}</span>
                  <span className="topic-bar"><Bar value={(t.correct / t.total) * 100} /></span>
                  <span className="topic-num mono">{t.correct}/{t.total}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="panel result-review">
            <SectionHead title="逐题复盘" aside={<span className="mono-label">{result.details.length} 题</span>} />
            <ul className="review-list">
              {result.details.map((q, i) => (
                <li key={q.questionId}>
                  <details className={`review-item ${q.correct ? 'ok' : 'bad'}`}>
                    <summary>
                      <span className="review-idx mono">{String(i + 1).padStart(2, '0')}</span>
                      <span className="review-stem">{q.stem}</span>
                      <span className={`review-mark ${q.correct ? 'ok' : 'bad'}`}>
                        {q.correct ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                        {q.correct ? '正确' : '错误'}
                      </span>
                    </summary>
                    <div className="review-body">
                      <p className="review-answer">
                        你的选择：{answerText(q, q.chosen)} · 正确答案：{answerText(q, q.answer)}
                      </p>
                      <p className="review-explain">{q.explain}</p>
                      <Tag>{TOPIC_LABEL[q.topic] || q.topic}</Tag>
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    );
  }

  const total = session!.questions.length;
  const question: Question = session!.questions[index];
  const answeredCount = Object.keys(answers).length;
  const formatTime = (ms: number) => {
    const s = Math.floor(ms / 1000);
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  };

  return (
    <div>
      <Link to="/bank" className="back-link"><ArrowLeft size={15} /> 题库</Link>
      <PageHeader
        title="模拟考试"
        sub={`${session!.durationMin} 分钟 · ${total} 题 · 交卷后按整卷评分，自动写入档案。`}
        actions={<Tag tone="amber">进行中</Tag>}
      />

      <div className="exam-mobile-bar">
        <span className="exam-mobile-time">
          <span className="mono-label">剩余</span>
          <strong className={timeLeft !== null && timeLeft < 300000 ? 'warn' : ''}>
            {timeLeft === null ? '--:--' : formatTime(timeLeft)}
          </strong>
        </span>
        <span className="mono exam-mobile-count">已答 {answeredCount} / {total}</span>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => setConfirm(true)}>交卷</button>
      </div>

      <div className="exam-grid">
        <main>
          <section className="panel q-card">
            <div className="q-meta-row">
              <span className="mono-label">QUESTION {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}</span>
              <span className="q-tags"><Tag>{TOPIC_LABEL[question.topic]}</Tag><Tag>模考</Tag></span>
            </div>
            <Bar value={((index + 1) / total) * 100} />
            <h2 className="q-stem">{question.stem}</h2>
            <div className="q-options">
              {question.options.map((opt, i) => (
                <button
                  type="button"
                  key={opt}
                  className={`q-option ${answers[question.id] === i ? 'is-chosen' : ''}`}
                  onClick={() => setAnswers((a) => ({ ...a, [question.id]: i }))}
                >
                  <span className="opt-key mono">{String.fromCharCode(65 + i)}</span>
                  <span className="opt-text">{opt}</span>
                </button>
              ))}
            </div>
            <div className="exam-nav">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={index === 0}
                onClick={() => setIndex((i) => Math.max(0, i - 1))}
              >
                <ArrowLeft size={14} /> 上一题
              </button>
              {index < total - 1 ? (
                <button type="button" className="btn btn-primary btn-sm" onClick={() => setIndex((i) => i + 1)}>
                  下一题 <ArrowRight size={14} />
                </button>
              ) : (
                <button type="button" className="btn btn-primary btn-sm" onClick={() => setConfirm(true)}>
                  检查并交卷
                </button>
              )}
            </div>
          </section>
        </main>

        <aside className="exam-side">
          <section className="panel exam-side-panel">
            <div className="exam-clock">
              <span className="mono-label">剩余时间</span>
              <strong className={timeLeft !== null && timeLeft < 300000 ? 'warn' : ''}>
                {timeLeft === null ? '--:--' : formatTime(timeLeft)}
              </strong>
            </div>
            <div className="exam-palette-head">
              <span className="mono-label">题卡</span>
              <span className="mono">已答 {answeredCount} / {total}</span>
            </div>
            <div className="palette-grid">
              {session!.questions.map((q, i) => (
                <button
                  type="button"
                  key={q.id}
                  className={`palette-cell ${answers[q.id] !== undefined ? 'is-answered' : ''} ${i === index ? 'is-current' : ''}`}
                  onClick={() => setIndex(i)}
                  aria-label={`第 ${i + 1} 题${answers[q.id] !== undefined ? '，已作答' : ''}`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
            <div className="palette-legend">
              <span><i className="legend-dot answered" /> 已答</span>
              <span><i className="legend-dot current" /> 当前</span>
              <span><i className="legend-dot" /> 未答</span>
            </div>
            <button type="button" className="btn btn-primary btn-block" onClick={() => setConfirm(true)}>
              交卷
            </button>
            <p className="exam-note">答案自动保存在本机，刷新不丢；时间结束会自动交卷。</p>
          </section>
          <div className="exam-tools">
            <ToolRail topic={toRailTopic(question.topic)} />
          </div>
        </aside>
      </div>

      <Modal
        open={confirm}
        onClose={() => setConfirm(false)}
        title="确认交卷？"
        footer={
          <>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirm(false)}>继续作答</button>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => submit(false)} disabled={busy}>
              {busy ? <Loader2 size={14} className="spin" /> : null}
              确认交卷
            </button>
          </>
        }
      >
        <p>
          已作答 <strong>{answeredCount}</strong> / {total} 题，未作答 <strong>{total - answeredCount}</strong> 题。
          交卷后立即评分，本场无法再次修改。
        </p>
      </Modal>
    </div>
  );
}
