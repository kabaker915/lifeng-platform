import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ListChecks, Play, Timer, XCircle } from 'lucide-react';
import { api, relativeDay } from '../lib/api';
import { useAuth, useToast } from '../lib/store';
import type { BankStats, ExamSession, ExamSummary, Question, Stats } from '../lib/types';
import { ToolRail, toRailTopic } from '../components/ToolRail';
import { Bar, EmptyState, ErrorState, Loading, PageHeader, SectionHead, Tag } from '../components/ui';

const TOPICS = [
  { key: 'all', label: '全部主题' },
  { key: 'basics', label: '网络与 Web 基础' },
  { key: 'web', label: 'Web 漏洞' },
  { key: 'crypto', label: '密码学与编码' },
  { key: 'code', label: '代码安全' },
  { key: 'intranet', label: '内网与身份' },
  { key: 'ops', label: '运营与应急' },
  { key: 'cloud', label: '云与容器' },
  { key: 'compliance', label: '合规与报告' },
];

const DIFFS = [
  { key: 'all', label: '全部难度' },
  { key: '1', label: '入门' },
  { key: '2', label: '进阶' },
  { key: '3', label: '困难' },
];

const diffLabel = (d: number) => (d === 1 ? '入门' : d === 2 ? '进阶' : '困难');
const topicLabel = (key: string) => TOPICS.find((t) => t.key === key)?.label || key;

interface AnswerResponse {
  correct: boolean;
  answer: number;
  explain: string;
  xpEarned: number;
  stats?: Stats;
}

export function Bank() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { setStats, stats } = useAuth();
  const { push } = useToast();
  const [mode, setMode] = useState<'practice' | 'wrong'>(params.get('mode') === 'wrong' ? 'wrong' : 'practice');
  const [topic, setTopic] = useState(params.get('topic') || 'all');
  const [difficulty, setDifficulty] = useState('all');
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [result, setResult] = useState<AnswerResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [bank, setBank] = useState<BankStats | null>(null);
  const [exams, setExams] = useState<ExamSummary[]>([]);
  const [starting, setStarting] = useState(false);
  const [round, setRound] = useState({ answered: 0, correct: 0 });

  const loadStats = useCallback(() => {
    api<BankStats>('/bank/stats').then(setBank).catch(() => undefined);
  }, []);

  const loadQuestions = useCallback(() => {
    setQuestions(null);
    setLoadError('');
    setIndex(0);
    setSelected(null);
    setResult(null);
    setRound({ answered: 0, correct: 0 });
    const q = new URLSearchParams();
    q.set('topic', topic);
    q.set('difficulty', difficulty);
    if (mode === 'wrong') q.set('set', 'wrong');
    api<{ questions: Question[]; total: number }>(`/questions?${q.toString()}`)
      .then((d) => setQuestions(d.questions))
      .catch((e) => {
        setLoadError(e.message);
        push(e.message, 'error');
      });
  }, [topic, difficulty, mode, push]);

  useEffect(() => {
    loadQuestions();
  }, [loadQuestions]);

  useEffect(() => {
    loadStats();
    api<{ exams: ExamSummary[] }>('/exams').then((d) => setExams(d.exams)).catch(() => undefined);
  }, [loadStats]);

  const current = questions?.[index];

  const answer = async (choice: number) => {
    if (!current || result || busy) return;
    setBusy(true);
    setSelected(choice);
    try {
      const res = await api<AnswerResponse>(`/questions/${current.id}/answer`, { body: { choice } });
      setResult(res);
      if (res.stats) setStats(res.stats);
      setRound((r) => ({ answered: r.answered + 1, correct: r.correct + (res.correct ? 1 : 0) }));
      loadStats();
      if (res.correct && res.xpEarned) push(`答对 · +${res.xpEarned} XP`, 'success');
    } catch (e) {
      push(e instanceof Error ? e.message : '判题失败', 'error');
      setSelected(null);
    } finally {
      setBusy(false);
    }
  };

  const next = () => {
    setSelected(null);
    setResult(null);
    setIndex((i) => i + 1);
  };

  const startExam = async () => {
    setStarting(true);
    try {
      const exam = await api<ExamSession>('/exams', { body: { count: 20 } });
      navigate(`/exam/${exam.id}`);
    } catch (e) {
      push(e instanceof Error ? e.message : '无法开始考试', 'error');
    } finally {
      setStarting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="题库"
        sub="主题题库覆盖基础、Web、密码学、内网、运营、云与合规。练习模式即时讲解，错题会自动进入错题本，模考按整卷评分。"
        actions={
          <button type="button" className="btn btn-primary btn-sm" onClick={startExam} disabled={starting}>
            <Play size={14} />
            {starting ? '准备试卷…' : '开始 20 题模考'}
          </button>
        }
      />

      <div className="bank-strip">
        <div className="bank-stat">
          <span className="mono-label">全库</span>
          <strong>{bank?.total ?? '—'}</strong>
        </div>
        <div className="bank-stat">
          <span className="mono-label">已作答</span>
          <strong>{bank?.answered ?? 0}</strong>
        </div>
        <div className="bank-stat">
          <span className="mono-label">正确率</span>
          <strong>{bank?.accuracy ?? 0}<em>%</em></strong>
        </div>
        <div className="bank-stat">
          <span className="mono-label">错题本</span>
          <strong>{bank?.wrongIds.length ?? 0}</strong>
        </div>
        <div className="bank-stat">
          <span className="mono-label">最好模考</span>
          <strong>{stats?.examBest ? stats.examBest : '—'}<em>{stats?.examBest ? '分' : ''}</em></strong>
        </div>
      </div>

      <div className="bank-grid">
        <section className="bank-main">
          <div className="bank-toolbar">
            <div className="bank-modes" role="tablist" aria-label="答题模式">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'practice'}
                className={mode === 'practice' ? 'is-active' : ''}
                onClick={() => setMode('practice')}
              >
                练习
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'wrong'}
                className={mode === 'wrong' ? 'is-active' : ''}
                onClick={() => setMode('wrong')}
              >
                错题本 {bank?.wrongIds.length ? `· ${bank.wrongIds.length}` : ''}
              </button>
            </div>
            <div className="bank-filters">
              <select className="select" value={topic} onChange={(e) => setTopic(e.target.value)} aria-label="主题筛选">
                {TOPICS.map((t) => <option value={t.key} key={t.key}>{t.label}</option>)}
              </select>
              <div className="seg">
                {DIFFS.map((d) => (
                  <button
                    type="button"
                    key={d.key}
                    className={difficulty === d.key ? 'is-active' : ''}
                    onClick={() => setDifficulty(d.key)}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {loadError ? (
            <ErrorState message={loadError} onRetry={loadQuestions} />
          ) : questions === null ? (
            <Loading label="抽取题目" />
          ) : !questions.length ? (
            <EmptyState
              title={mode === 'wrong' ? '错题本已经清空' : '这个筛选下没有题目'}
              text={mode === 'wrong' ? '继续练习或模考，新的错题会自动收进来。' : '换一个主题或难度再试。'}
              action={
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setMode('practice'); setTopic('all'); setDifficulty('all'); }}>
                  回到全部练习
                </button>
              }
            />
          ) : !current ? (
            <section className="panel bank-done">
              <CheckCircle2 size={22} />
              <h2>本轮完成</h2>
              <p>
                共作答 {round.answered} 题，答对 {round.correct} 题，
                正确率 {round.answered ? Math.round((round.correct / round.answered) * 100) : 0}%。
              </p>
              <div className="bank-done-actions">
                <button type="button" className="btn btn-primary btn-sm" onClick={loadQuestions}>再练一组</button>
                <Link to="/bank?mode=wrong" className="btn btn-secondary btn-sm">查看错题本</Link>
              </div>
            </section>
          ) : (
            <section className="panel q-card">
              <div className="q-meta-row">
                <span className="mono-label">QUESTION {String(index + 1).padStart(2, '0')} / {String(questions.length).padStart(2, '0')}</span>
                <span className="q-tags">
                  <Tag>{topicLabel(current.topic)}</Tag>
                  <Tag tone={current.difficulty === 3 ? 'red' : current.difficulty === 2 ? 'amber' : 'green'}>{diffLabel(current.difficulty)}</Tag>
                </span>
              </div>
              <Bar value={((index + 1) / questions.length) * 100} />
              <p className="q-hint">点击选项即判定，先想清楚再落手。</p>
              <h2 className="q-stem">{current.stem}</h2>
              <div className="q-options">
                {current.options.map((opt, i) => {
                  const isChosen = selected === i;
                  const isRight = !!result && result.answer === i;
                  const isWrongPick = !!result && !result.correct && isChosen;
                  return (
                    <button
                      type="button"
                      key={opt}
                      disabled={!!result || busy}
                      onClick={() => answer(i)}
                      className={`q-option ${isChosen ? 'is-chosen' : ''} ${isRight ? 'is-right' : ''} ${isWrongPick ? 'is-wrong' : ''}`}
                    >
                      <span className="opt-key mono">{String.fromCharCode(65 + i)}</span>
                      <span className="opt-text">{opt}</span>
                      {isRight && <CheckCircle2 size={15} className="opt-icon" />}
                      {isWrongPick && <XCircle size={15} className="opt-icon" />}
                    </button>
                  );
                })}
              </div>

              {result && (
                <div className={`q-explain ${result.correct ? 'ok' : 'bad'}`}>
                  <div className="q-explain-head">
                    <span className="mono-label">{result.correct ? '判定 · 正确' : '判定 · 错误'}</span>
                    <span className="mono">正确答案 {String.fromCharCode(65 + result.answer)}</span>
                  </div>
                  <p>{result.explain}</p>
                  <button type="button" className="btn btn-primary btn-sm" onClick={next}>
                    下一题
                    <ArrowRight size={14} />
                  </button>
                </div>
              )}
            </section>
          )}
        </section>

        <aside className="bank-side">
          <ToolRail topic={toRailTopic(current?.topic || topic)} />

          <section className="panel bank-topics">
            <SectionHead title="主题分布" aside={<span className="mono-label">正确 / 已答</span>} />
            <ul>
              {(bank?.perTopic || []).map((t) => (
                <li key={t.topic}>
                  <button type="button" className="topic-row" onClick={() => setTopic(t.topic)}>
                    <span className="topic-name">{t.label}</span>
                    <span className="topic-bar">
                      <Bar value={t.accuracy} tone={t.accuracy >= 70 ? 'green' : 'amber'} />
                    </span>
                    <span className="topic-num mono">{t.correct}/{t.answered}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section className="panel bank-exams">
            <SectionHead title="模拟考试" aside={<span className="mono-label">20 题 · 25 分钟</span>} />
            <p className="bank-exam-copy">按整卷评分，交卷后可逐题复盘，最好成绩与主题分布会写入档案。</p>
            <button type="button" className="btn btn-secondary btn-sm" onClick={startExam} disabled={starting}>
              <Timer size={14} />
              开始模考
            </button>
            {exams.length > 0 && (
              <ul className="exam-history">
                {exams.slice(0, 4).map((e) => (
                  <li key={e.id}>
                    <Link to={`/exam/${e.id}`} className="exam-history-row">
                      <span className="mono">{e.ratio !== null ? `${e.ratio} 分` : '进行中'}</span>
                      <span className="exam-history-date">{relativeDay(e.startedAt)}</span>
                      <ArrowRight size={12} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="panel bank-note">
            <ListChecks size={16} />
            <p>错题在答对后会移出错题本；模考中的错题会计入统计，但不会立即从题库移除。</p>
          </section>

          <section className="panel bank-note">
            <ListChecks size={16} />
            <p>
              想做更多分类挑战？去
              <a className="text-link" href="https://github.com/kabaker915/lifeng-ctfhub" target="_blank" rel="noreferrer">
                砺锋 CTF Hub
              </a>
              刷 Web、密码学、日志与杂项题，进度保存在本机。
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
