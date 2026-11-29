import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Clock, PlayCircle } from 'lucide-react';
import { api } from '../lib/api';
import type { Course } from '../lib/types';
import { Bar, ErrorState, Loading } from '../components/ui';

export function CourseDetail() {
  const { courseId } = useParams();
  const [course, setCourse] = useState<Course | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    setCourse(null);
    setError('');
    api<Course>(`/courses/${courseId}`)
      .then((d) => alive && setCourse(d))
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [courseId]);

  if (error) {
    return (
      <div>
        <Link to="/courses" className="back-link"><ArrowLeft size={15} /> 系统课程</Link>
        <ErrorState message={error} />
      </div>
    );
  }

  if (!course) {
    return (
      <div>
        <Link to="/courses" className="back-link"><ArrowLeft size={15} /> 系统课程</Link>
        <Loading label="载入课程" />
      </div>
    );
  }

  const next = course.lessons.find((lesson) => !lesson.done) || course.lessons[0];
  const allDone = course.done === course.total;

  return (
    <div>
      <Link to="/courses" className="back-link"><ArrowLeft size={15} /> 系统课程</Link>

      <header className="page-head">
        <div className="page-head-main">
          <span className="mono-label">{course.kicker}</span>
          <h1 className="page-title">{course.title}</h1>
          <p className="page-sub">{course.tagline}</p>
        </div>
        <div className="page-actions">
          <Link className="btn btn-primary btn-sm" to={`/courses/${course.id}/lessons/${next.id}`}>
            <PlayCircle size={14} />
            {allDone ? '重新学习' : course.done > 0 ? '继续学习' : '开始第一课'}
          </Link>
        </div>
      </header>

      <div className="course-detail">
        <section className="panel course-lessons">
          <div className="course-lessons-head">
            <span className="mono-label">课程目录</span>
            <span className="mono">{course.done}/{course.total} 已完成</span>
          </div>
          <Bar value={course.ratio * 100} tone={course.done === course.total ? 'green' : 'amber'} />
          <ol className="lesson-list">
            {course.lessons.map((lesson) => (
              <li key={lesson.id}>
                <Link to={`/courses/${course.id}/lessons/${lesson.id}`} className={`lesson-row ${lesson.done ? 'is-done' : ''}`}>
                  <span className="lesson-no mono">{lesson.done ? <Check size={12} /> : String(lesson.no).padStart(2, '0')}</span>
                  <span className="lesson-main">
                    <strong>{lesson.title}</strong>
                    <span>{lesson.summary}</span>
                  </span>
                  <span className="lesson-meta mono">
                    <span><Clock size={11} /> {lesson.minutes} 分钟</span>
                    <span>+{lesson.xp} XP</span>
                  </span>
                  <ArrowRight size={13} className="lesson-arrow" />
                </Link>
              </li>
            ))}
          </ol>
        </section>

        <aside className="note-side">
          <div className="side-card">
            <span className="mono-label">这门课</span>
            <p className="course-desc">{course.description}</p>
            <div className="side-row"><span>难度</span><strong>{course.level}</strong></div>
            <div className="side-row"><span>总时长</span><strong>{course.minutes} 分钟</strong></div>
            <div className="side-row"><span>进度</span><strong>{course.done}/{course.total}</strong></div>
          </div>

          <div className="side-card">
            <span className="mono-label">完成后你能</span>
            <ul className="course-outcomes">
              {course.outcomes.map((item) => (
                <li key={item}><Check size={12} />{item}</li>
              ))}
            </ul>
          </div>

          <div className="side-card side-tip">
            <span className="mono-label">配套训练</span>
            <p>课程是地图，靶场与题库是实地。每学完一节，至少做一次对应的判断或实验。</p>
            <div className="side-links">
              <Link to="/roadmap" className="side-link">进阶路线 <ArrowRight size={13} /></Link>
              <Link to="/labs" className="side-link">靶场 <ArrowRight size={13} /></Link>
              <Link to="/bank" className="side-link">题库 <ArrowRight size={13} /></Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
