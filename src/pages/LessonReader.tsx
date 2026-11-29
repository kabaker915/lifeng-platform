import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Clock, X } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth, useToast } from '../lib/store';
import type { LessonDetail, LessonResult, Stats } from '../lib/types';
import { NoteBlockView } from '../components/NoteBlocks';
import { ErrorState, Loading, Tag } from '../components/ui';

export function LessonReader() {
  const { courseId, lessonId } = useParams();
  const { setStats } = useAuth();
  const { push } = useToast();
  const [lesson, setLesson] = useState<LessonDetail | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [result, setResult] = useState<LessonResult | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    setLesson(null);
    setSelected(null);
    setResult(null);
    setMessage('');
    setError('');
    api<LessonDetail>(`/courses/${courseId}/lessons/${lessonId}`)
      .then((d) => {
        if (!alive) return;
        setLesson(d);
        if (d.done && d.checkpoint.answer !== undefined) {
          setSelected(d.checkpoint.answer);
          setResult({ correct: true, explain: d.checkpoint.explain });
        }
      })
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [courseId, lessonId]);

  const order = useMemo(() => lesson?.lessons ?? [], [lesson]);
  const currentIndex = order.findIndex((item) => item.id === lessonId);
  const prev = currentIndex > 0 ? order[currentIndex - 1] : null;
  const next = currentIndex >= 0 && currentIndex < order.length - 1 ? order[currentIndex + 1] : null;
  const doneCount = order.filter((item) => item.done).length;

  const submit = async () => {
    if (!lesson || selected === null) return;
    setBusy(true);
    setMessage('');
    try {
      const res = await api<LessonResult>(`/courses/${lesson.courseId}/lessons/${lesson.id}/complete`, {
        body: { answer: selected },
      });
      if (res.correct) {
        setResult(res);
        setLesson({
          ...lesson,
          done: true,
          lessons: lesson.lessons.map((item) => (item.id === lesson.id ? { ...item, done: true } : item)),
        });
        if (res.stats) setStats(res.stats as Stats);
        if (res.xpEarned) push(`完成课时 · +${res.xpEarned} XP`, 'success');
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
        <Link to="/courses" className="back-link"><ArrowLeft size={15} /> 系统课程</Link>
        <ErrorState message={error} />
      </div>
    );
  }

  if (!lesson) {
    return (
      <div className="note-page">
        <Link to="/courses" className="back-link"><ArrowLeft size={15} /> 系统课程</Link>
        <Loading label="载入课时" />
      </div>
    );
  }

  const done = lesson.done || result?.correct;
  const correctIndex = result?.correct ? (result.answer ?? lesson.checkpoint.answer) : undefined;

  return (
    <div className="note-page">
      <Link to={`/courses/${lesson.courseId}`} className="back-link"><ArrowLeft size={15} /> {lesson.courseTitle}</Link>

      <div className="note-layout">
        <article className="paper">
          <header className="paper-head">
            <span className="paper-kicker mono">{lesson.courseKicker} · LESSON {String(lesson.no).padStart(2, '0')}</span>
            <h1>{lesson.title}</h1>
            <p className="paper-summary">{lesson.summary}</p>
            <div className="paper-meta mono">
              <span><Clock size={12} /> {lesson.minutes} 分钟</span>
              <span>+{lesson.xp} XP</span>
              <span>第 {lesson.no} / {lesson.lessons.length} 节</span>
            </div>
          </header>

          <div className="note-body">
            {lesson.blocks.map((block, index) => (
              <NoteBlockView block={block} key={`${block.type}-${index}`} />
            ))}
          </div>

          <section className="note-takeaways">
            <h2>本节要点</h2>
            <ul>
              {lesson.takeaways.map((item) => (
                <li key={item}>
                  <Check size={13} />
                  {item}
                </li>
              ))}
            </ul>
          </section>

          <section className="checkpoint">
            <div className="checkpoint-head">
              <h2>完成检查</h2>
              {done ? <Tag tone="green"><CheckCircle2 size={11} /> 已通过</Tag> : <Tag tone="amber">待完成</Tag>}
            </div>
            <p className="checkpoint-q">{lesson.checkpoint.q}</p>
            <div className="checkpoint-options" role="radiogroup" aria-label="检查点选项">
              {lesson.checkpoint.options.map((option, index) => {
                const isCorrect = correctIndex === index;
                const isWrongPick = !!result && !result.correct && selected === index;
                return (
                  <label
                    key={option}
                    className={`check-option ${isCorrect ? 'is-correct' : ''} ${isWrongPick ? 'is-wrong' : ''} ${selected === index && !isCorrect ? 'is-selected' : ''}`}
                  >
                    <input
                      type="radio"
                      name="lesson-checkpoint"
                      checked={selected === index}
                      onChange={() => setSelected(index)}
                      disabled={!!done || busy}
                    />
                    <span className="opt-key mono">{String.fromCharCode(65 + index)}</span>
                    <span className="opt-text">{option}</span>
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
                <p>{result.explain || lesson.checkpoint.explain}</p>
                <div className="checkpoint-actions">
                  {next ? (
                    <Link className="btn btn-primary btn-sm" to={`/courses/${lesson.courseId}/lessons/${next.id}`}>
                      下一节《{next.title}》
                      <ArrowRight size={14} />
                    </Link>
                  ) : (
                    <Link className="btn btn-primary btn-sm" to={`/courses/${lesson.courseId}`}>
                      返回课程
                      <ArrowRight size={14} />
                    </Link>
                  )}
                  {prev && (
                    <Link className="btn btn-ghost btn-sm" to={`/courses/${lesson.courseId}/lessons/${prev.id}`}>
                      上一节
                    </Link>
                  )}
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
            <span className="mono-label">课程进度</span>
            <div className="side-row"><span>课程</span><strong>{lesson.courseTitle}</strong></div>
            <div className="side-row"><span>本节</span><strong>第 {lesson.no} 节</strong></div>
            <div className="side-row"><span>已完成</span><strong>{doneCount}/{order.length}</strong></div>
            <div className="bar course-side-bar">
              <span className="bar-fill" style={{ width: `${order.length ? (doneCount / order.length) * 100 : 0}%` }} />
            </div>
          </div>

          <div className="side-card">
            <span className="mono-label">课程目录</span>
            <ul className="course-side-lessons">
              {order.map((item) => (
                <li key={item.id}>
                  <Link
                    to={`/courses/${lesson.courseId}/lessons/${item.id}`}
                    className={`course-side-lesson ${item.id === lesson.id ? 'is-current' : ''} ${item.done ? 'is-done' : ''}`}
                  >
                    <span className="mono">{item.done ? <Check size={11} /> : String(item.no).padStart(2, '0')}</span>
                    <span>{item.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="side-card side-tip">
            <span className="mono-label">训练建议</span>
            <p>读完立刻去对应靶场或题库验证一次。课程给你框架，动手才会留下记忆。</p>
            <div className="side-links">
              <Link to="/labs" className="side-link">去靶场 <ArrowRight size={13} /></Link>
              <Link to="/bank" className="side-link">去做题 <ArrowRight size={13} /></Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
