import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Clock, X } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth, useToast } from '../lib/store';
import type { NoteDetail, RoadmapStage, Stats } from '../lib/types';
import { NoteBlockView } from '../components/NoteBlocks';
import { ErrorState, Loading, Tag } from '../components/ui';

const RELATED: Record<string, { to: string; label: string }[]> = {
  'n-http': [{ to: '/labs/lab-sqli', label: '靶场 · 登录框下的引号' }],
  'n-linux': [{ to: '/labs/lab-sqli', label: '靶场 · 登录框下的引号' }],
  'n-recon': [{ to: '/mission', label: '演练 · 海豚商城授权评估' }],
  'n-sqli': [{ to: '/labs/lab-sqli', label: '靶场 · 登录框下的引号' }],
  'n-authz': [{ to: '/labs/lab-idor', label: '靶场 · 订单接口的裂缝' }],
  'n-upload': [
    { to: '/labs/lab-logic', label: '靶场 · 价格参数的谎言' },
    { to: '/hunt/h-lfi', label: '猎场 · include 后面的变量' },
  ],
  'n-ad': [
    { to: '/hunt/h-jwt-decode', label: '猎场 · 只解码不验签的令牌' },
    { to: '/bank?topic=intranet', label: '题库 · 内网与身份' },
  ],
  'n-cloud': [{ to: '/hunt/h-ssrf', label: '猎场 · 好心的抓取接口' }],
  'n-ops': [{ to: '/bank?topic=ops', label: '题库 · 运营与应急' }],
  'n-report': [{ to: '/mission?view=report', label: '演练 · 报告交付与评分' }],
  'n-research': [{ to: '/hunt', label: '漏洞猎场 · 全部挑战' }],
};

interface NoteResult {
  correct: boolean;
  explain?: string;
  answer?: number;
  xpEarned?: number;
}

export function NoteReader() {
  const { id } = useParams();
  const { stats, setStats } = useAuth();
  const { push } = useToast();
  const [note, setNote] = useState<NoteDetail | null>(null);
  const [stages, setStages] = useState<RoadmapStage[] | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [result, setResult] = useState<NoteResult | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    setNote(null);
    setResult(null);
    setSelected(null);
    setMessage('');
    setError('');
    Promise.all([api<NoteDetail>(`/notes/${id}`), api<{ stages: RoadmapStage[] }>('/roadmap')])
      .then(([n, r]) => {
        if (!alive) return;
        setNote(n);
        setStages(r.stages);
        if (n.done && n.checkpoint.answer !== undefined) {
          setSelected(n.checkpoint.answer);
          setResult({ correct: true, explain: n.checkpoint.explain, answer: n.checkpoint.answer });
        }
      })
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [id]);

  const nextNote = useMemo(() => {
    if (!stages) return null;
    const notes = stages.flatMap((s) => s.modules).filter((m) => m.type === 'note');
    const idx = notes.findIndex((m) => m.ref === id);
    return idx >= 0 && idx < notes.length - 1 ? notes[idx + 1] : null;
  }, [stages, id]);

  const submit = async () => {
    if (selected === null || !note) return;
    setBusy(true);
    setMessage('');
    try {
      const res = await api<NoteResult & { already?: boolean; message?: string; stats?: Stats }>(
        `/notes/${note.id}/complete`,
        { body: { answer: selected } }
      );
      if (res.correct) {
        setResult(res);
        setNote({ ...note, done: true });
        if (res.stats) setStats(res.stats);
        if (res.xpEarned) push(`完成检查 · +${res.xpEarned} XP`, 'success');
        else push('检查已通过', 'info');
      } else {
        setResult({ correct: false });
        setMessage(res.message || '答案不对，回到正文再确认一次。');
      }
    } catch (e) {
      setMessage(e instanceof Error ? e.message : '提交失败');
    } finally {
      setBusy(false);
    }
  };

  if (error) {
    return (
      <div className="note-page">
        <Link to="/roadmap" className="back-link">
          <ArrowLeft size={15} /> 进阶路线
        </Link>
        <ErrorState message={error} />
      </div>
    );
  }

  if (!note) {
    return (
      <div className="note-page">
        <Link to="/roadmap" className="back-link">
          <ArrowLeft size={15} /> 进阶路线
        </Link>
        <Loading label="载入笔记" />
      </div>
    );
  }

  const correctAnswer = result?.correct ? result.answer ?? note.checkpoint.answer : undefined;
  const done = note.done || result?.correct;

  return (
    <div className="note-page">
      <Link to="/roadmap" className="back-link">
        <ArrowLeft size={15} /> 进阶路线
      </Link>

      <div className="note-layout">
        <article className="paper">
          <header className="paper-head">
            <span className="paper-kicker mono">FIELD NOTE · {note.kicker}</span>
            <h1>{note.title}</h1>
            <p className="paper-summary">{note.summary}</p>
            <div className="paper-meta mono">
              <span><Clock size={12} /> {note.minutes} 分钟</span>
              <span>+{note.xp} XP</span>
              <span>检查点 1 道</span>
            </div>
          </header>

          <div className="note-body">
            {note.blocks.map((b, i) => (
              <NoteBlockView block={b} key={`${b.type}-${i}`} />
            ))}
          </div>

          <section className="note-takeaways">
            <h2>本章要点</h2>
            <ul>
              {note.takeaways.map((t) => (
                <li key={t}>
                  <Check size={13} />
                  {t}
                </li>
              ))}
            </ul>
          </section>

          <section className="checkpoint">
            <div className="checkpoint-head">
              <h2>完成检查</h2>
              {done ? <Tag tone="green"><CheckCircle2 size={11} /> 已通过</Tag> : <Tag tone="amber">待完成</Tag>}
            </div>
            <p className="checkpoint-q">{note.checkpoint.q}</p>
            <div className="checkpoint-options" role="radiogroup" aria-label="检查点选项">
              {note.checkpoint.options.map((opt, i) => {
                const isCorrect = correctAnswer === i;
                const isWrongPick = !!result && !result.correct && selected === i;
                return (
                  <label
                    key={opt}
                    className={`check-option ${isCorrect ? 'is-correct' : ''} ${isWrongPick ? 'is-wrong' : ''} ${selected === i && !isCorrect ? 'is-selected' : ''}`}
                  >
                    <input
                      type="radio"
                      name="checkpoint"
                      checked={selected === i}
                      onChange={() => setSelected(i)}
                      disabled={!!done || busy}
                    />
                    <span className="opt-key mono">{String.fromCharCode(65 + i)}</span>
                    <span className="opt-text">{opt}</span>
                    {isCorrect && <Check size={15} className="opt-icon" />}
                    {isWrongPick && <X size={15} className="opt-icon" />}
                  </label>
                );
              })}
            </div>

            {message && <p className="checkpoint-message">{message}</p>}

            {result?.correct ? (
              <div className="checkpoint-feedback is-success">
                <span className="mono-label">判定</span>
                <p>{result.explain || note.checkpoint.explain}</p>
                <div className="checkpoint-actions">
                  {nextNote ? (
                    <Link className="btn btn-primary btn-sm" to={`/roadmap/note/${nextNote.ref}`}>
                      下一篇《{nextNote.title}》
                      <ArrowRight size={14} />
                    </Link>
                  ) : (
                    <Link className="btn btn-primary btn-sm" to="/roadmap">
                      返回路线
                      <ArrowRight size={14} />
                    </Link>
                  )}
                  <Link className="btn btn-ghost btn-sm" to="/labs">
                    去靶场
                  </Link>
                </div>
              </div>
            ) : (
              <button type="button" className="btn btn-primary checkpoint-submit" disabled={selected === null || busy} onClick={submit}>
                {busy ? '判定中…' : '提交判断'}
              </button>
            )}
          </section>
        </article>

        <aside className="note-side">
          <div className="side-card">
            <span className="mono-label">本篇</span>
            <div className="side-row"><span>主题</span><strong>{note.kicker}</strong></div>
            <div className="side-row"><span>阅读</span><strong>{note.minutes} 分钟</strong></div>
            <div className="side-row"><span>完成</span><strong className="side-xp">+{note.xp} XP</strong></div>
            <div className="side-row"><span>状态</span><strong>{done ? '已通过' : '待检查'}</strong></div>
          </div>

          {(RELATED[note.id] || []).length > 0 && (
            <div className="side-card">
              <span className="mono-label">关联训练</span>
              {RELATED[note.id].map((r) => (
                <Link to={r.to} className="side-link" key={r.to}>
                  {r.label}
                  <ArrowRight size={13} />
                </Link>
              ))}
            </div>
          )}

          <div className="side-card side-tip">
            <span className="mono-label">训练建议</span>
            <p>读完立刻做一个关联训练，把「看懂」变成「做出来」。笔记与实验是两条腿，少一条都走不远。</p>
          </div>

          {stats && (
            <div className="side-card side-progress">
              <span className="mono-label">笔记进度</span>
              <div className="side-progress-bar">
                <span className="mono">{stats.notesDone} / {stats.counts.notes}</span>
                <div className="bar">
                  <span className="bar-fill" style={{ width: `${(stats.notesDone / stats.counts.notes) * 100}%` }} />
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
