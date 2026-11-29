import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Check, Clock, GraduationCap } from 'lucide-react';
import { api } from '../lib/api';
import type { Course } from '../lib/types';
import { Bar, ErrorState, Loading, PageHeader, Tag } from '../components/ui';

export function Courses() {
  const [courses, setCourses] = useState<Course[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    api<{ courses: Course[] }>('/courses')
      .then((d) => alive && setCourses(d.courses))
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, []);

  if (error) return <ErrorState message={error} onRetry={() => window.location.reload()} />;
  if (!courses) return <Loading label="载入课程" />;

  const totalLessons = courses.reduce((sum, course) => sum + course.total, 0);
  const doneLessons = courses.reduce((sum, course) => sum + course.done, 0);

  return (
    <div>
      <PageHeader
        title="系统课程"
        sub="从零散知识点到可复用的方法论：4 门系统课，每节配检查点，完成后自动计入训练档案。"
        actions={
          <Link to="/letter" className="btn btn-secondary btn-sm">
            <BookOpen size={14} />
            写在开课前
          </Link>
        }
      />

      <section className="panel course-hero">
        <div className="course-hero-main">
          <span className="mono-label">SYSTEMATIC TRACK</span>
          <h2>先成体系，再谈技巧</h2>
          <p>
            靶场教你「怎么做」，课程解释「为什么」。每门课按能力顺序编排，读完一节就做一个检查点，
            再回到靶场验证。全部完成会解锁「体系成型」的路径。
          </p>
        </div>
        <div className="course-hero-stats">
          <div>
            <strong>{courses.length}</strong>
            <span className="mono-label">门课程</span>
          </div>
          <div>
            <strong>{totalLessons}</strong>
            <span className="mono-label">节课时</span>
          </div>
          <div>
            <strong>{doneLessons}</strong>
            <span className="mono-label">已完成</span>
          </div>
        </div>
      </section>

      <div className="course-grid">
        {courses.map((course) => {
          const next = course.lessons.find((lesson) => !lesson.done) || course.lessons[0];
          const allDone = course.done === course.total;
          return (
            <article className="panel course-card" key={course.id}>
              <div className="course-card-top">
                <span className="mono-label">{course.kicker}</span>
                <Tag tone={allDone ? 'green' : 'amber'}>{course.level}</Tag>
              </div>
              <h2>{course.title}</h2>
              <p className="course-tagline">{course.tagline}</p>
              <ul className="course-outcomes">
                {course.outcomes.slice(0, 3).map((item) => (
                  <li key={item}>
                    <Check size={12} />
                    {item}
                  </li>
                ))}
              </ul>
              <div className="course-meta mono">
                <span><Clock size={12} /> {course.minutes} 分钟</span>
                <span><GraduationCap size={12} /> {course.total} 节</span>
              </div>
              <Bar value={course.ratio * 100} tone={allDone ? 'green' : 'amber'} />
              <div className="course-progress-row">
                <span className="mono">{course.done}/{course.total} 已完成</span>
                <Link className="btn btn-primary btn-sm" to={`/courses/${course.id}/lessons/${next.id}`}>
                  {allDone ? '再看一遍' : course.done > 0 ? '继续学习' : '开始学习'}
                  <ArrowRight size={13} />
                </Link>
              </div>
            </article>
          );
        })}
      </div>

      <section className="panel course-foot">
        <span className="mono-label">学习建议</span>
        <p>
          课程与靶场交替进行：读完一节，去对应靶场或题库验证一次；遇到不懂的，回到课程检查点确认概念。
          平台题目有限，更多练习可以看「致同学的一封信」里的公益 CTF 站点。
        </p>
        <div className="course-foot-links">
          <Link to="/letter" className="btn btn-ghost btn-sm">致同学的一封信 <ArrowRight size={13} /></Link>
          <Link to="/roadmap" className="btn btn-ghost btn-sm">进阶路线 <ArrowRight size={13} /></Link>
          <Link to="/bank" className="btn btn-ghost btn-sm">主题题库 <ArrowRight size={13} /></Link>
        </div>
      </section>
    </div>
  );
}
