import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, BookOpen, ChevronRight, FlaskConical, ListChecks, Mail, Scale, Target, Code2, Award, X,
} from 'lucide-react';
import { useAuth } from '../lib/store';
import { api, relativeDay } from '../lib/api';
import type { RoadmapModule, RoadmapStage } from '../lib/types';
import { Heatmap, PhaseDots, Radar, RankLine } from '../components/charts';
import { Bar, Modal, SectionHead, Tag } from '../components/ui';
import { CareerStrip } from '../components/CareerStrip';

const TYPE_META: Record<string, { label: string; route: (m: RoadmapModule) => string; icon: typeof BookOpen }> = {
  note: { label: '笔记', route: (m) => `/roadmap/note/${m.ref}`, icon: BookOpen },
  lab: { label: '靶场', route: (m) => `/labs/${m.ref}`, icon: FlaskConical },
  hunt: { label: '猎场', route: (m) => `/hunt/${m.ref}`, icon: Code2 },
  bank: { label: '题库', route: (m) => `/bank?topic=${m.ref}`, icon: ListChecks },
  mission: { label: '演练', route: () => '/mission', icon: Target },
  capstone: { label: '验收', route: (m) => (m.ref === 'report' ? '/mission?view=report' : '/hunt'), icon: Award },
};

function greeting() {
  const h = new Date().getHours();
  if (h < 6) return '凌晨好';
  if (h < 11) return '早上好';
  if (h < 14) return '中午好';
  if (h < 18) return '下午好';
  return '晚上好';
}

export function Dashboard() {
  const { user, stats } = useAuth();
  const [stages, setStages] = useState<RoadmapStage[] | null>(null);
  const [letterOpen, setLetterOpen] = useState(false);
  const [letterSeen, setLetterSeen] = useState(() => {
    try {
      return window.localStorage.getItem('lifeng_letter_prompt_seen_v1') === '1'
        || window.localStorage.getItem('lifeng_welcome_dismissed') === '1';
    } catch {
      return false;
    }
  });
  const [welcomeHidden, setWelcomeHidden] = useState(() => {
    try {
      return window.localStorage.getItem('lifeng_welcome_dismissed') === '1';
    } catch {
      return false;
    }
  });

  const isNewUser = !!stats
    && stats.xp === 0
    && stats.answered === 0
    && stats.notesDone === 0
    && stats.lessonsDone === 0
    && stats.labsDone === 0
    && stats.huntsDone === 0
    && stats.examsTaken === 0
    && stats.missionPhases === 0
    && stats.recent.length === 0;

  const welcomeVisible = isNewUser && !welcomeHidden;

  const markLetterSeen = () => {
    setLetterSeen(true);
    try {
      window.localStorage.setItem('lifeng_letter_prompt_seen_v1', '1');
    } catch {
      // localStorage may be unavailable; hiding for this session is enough.
    }
  };

  const closeLetterPrompt = () => {
    markLetterSeen();
    setLetterOpen(false);
  };

  useEffect(() => {
    if (!stats) return;
    if (!isNewUser) {
      setLetterOpen(false);
      return;
    }
    if (!letterSeen) setLetterOpen(true);
  }, [stats, isNewUser, letterSeen]);

  const dismissWelcome = () => {
    setWelcomeHidden(true);
    try {
      window.localStorage.setItem('lifeng_welcome_dismissed', '1');
    } catch {
      // localStorage may be unavailable; hiding for this session is enough.
    }
  };

  useEffect(() => {
    let alive = true;
    api<{ stages: RoadmapStage[] }>('/roadmap')
      .then((d) => alive && setStages(d.stages))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  const currentStage = stages?.find((s) => s.unlocked && !s.done) || null;
  const nextModule = currentStage?.modules.find((m) => !m.done);
  const accuracy = stats && stats.answered > 0 ? Math.round((stats.correct / stats.answered) * 100) : 0;
  const lowest = stats ? [...stats.radar].sort((a, b) => a.value - b.value)[0] : null;
  const dateText = new Intl.DateTimeFormat('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' }).format(new Date());

  const plan: { tag: string; title: string; meta: string; to: string; icon: typeof BookOpen }[] = [];
  if (isNewUser) {
    plan.push({ tag: '第一步', title: '网络安全法规速览', meta: '5 分钟 · 先知道红线', to: '/letter#law', icon: Scale });
    plan.push({ tag: '开始', title: '读一封信：为什么做砺锋', meta: '5 分钟 · 先找到方向', to: '/letter', icon: Mail });
  }
  if (nextModule) {
    const meta = TYPE_META[nextModule.type];
    plan.push({ tag: meta.label, title: nextModule.title, meta: `${nextModule.minutes} 分钟 · ${nextModule.detail}`, to: meta.route(nextModule), icon: meta.icon });
  }
  if (stats && stats.wrongCount > 0) {
    plan.push({ tag: '错题', title: `重做 ${stats.wrongCount} 道错题`, meta: '把错因写进判断里', to: '/bank?mode=wrong', icon: ListChecks });
  }
  if (stats && stats.missionPhases < 5) {
    plan.push({
      tag: '演练',
      title: `推进综合演练 · 第 ${stats.missionPhases + 1} 阶段`,
      meta: '证据链还差最后几步',
      to: '/mission',
      icon: Target,
    });
  } else if (stats && !stats.reportScore) {
    plan.push({ tag: '报告', title: '撰写授权评估报告', meta: '证据齐全，可以开始交付', to: '/mission?view=report', icon: Target });
  }
  if (plan.length < 3 && stats) {
    plan.push({ tag: '模考', title: '来一场 20 题限时模考', meta: `当前最好成绩 ${stats.examBest || '—'} 分`, to: '/bank?mode=exam', icon: ListChecks });
  }

  if (!stats) return null;

  return (
    <div className="dash">
      <section className="dash-hero">
        <div className="dash-hero-main">
          <p className="dash-date mono">{dateText}</p>
          <h1 className="dash-greet">
            {greeting()}，{user?.nickname}。
          </h1>
          <p className="dash-status">
            {stages === null ? (
              '正在载入训练进度。'
            ) : isNewUser ? (
              <>第一次来？先读法规与信，再按一条清晰的路开始，不用先想清楚所有名词。</>
            ) : currentStage ? (
              <>
                你在 <strong>阶段 {String(currentStage.no).padStart(2, '0')} · {currentStage.title}</strong>。
                {nextModule ? <>下一步：{nextModule.title}。</> : '本阶段已完成，向下一阶段推进。'}
              </>
            ) : (
              <>五个阶段已经全部完成。可以回到任意模块复训，或者换一个演练目标继续打磨。</>
            )}
          </p>
          <div className="dash-cta">
            {isNewUser ? (
              <>
                <Link className="btn btn-primary" to="/letter#law">
                  先读法规与信
                  <ArrowRight size={16} />
                </Link>
                <Link className="btn btn-secondary" to="/courses/course-web/lessons/l-web-01">
                  直接开始第一课
                </Link>
              </>
            ) : (
              <>
                <Link className="btn btn-primary" to={nextModule ? TYPE_META[nextModule.type].route(nextModule) : '/roadmap'}>
                  {nextModule ? '继续训练' : '打开路线'}
                  <ArrowRight size={16} />
                </Link>
                <Link className="btn btn-secondary" to="/roadmap">
                  查看路线
                </Link>
              </>
            )}
          </div>
          <div className="dash-stats">
            <div className="dash-stat">
              <span className="mono-label">累计 XP</span>
              <strong>{stats.xp}</strong>
            </div>
            <div className="dash-stat">
              <span className="mono-label">连续训练</span>
              <strong>{stats.streak}<em>天</em></strong>
            </div>
            <div className="dash-stat">
              <span className="mono-label">靶场通过</span>
              <strong>{stats.labsDone}<em>/ {stats.counts.labs}</em></strong>
            </div>
            <div className="dash-stat">
              <span className="mono-label">题库正确率</span>
              <strong>{accuracy}<em>%</em></strong>
            </div>
          </div>
        </div>
        <div className="dash-hero-rank">
          <span className="mono-label">当前段位</span>
          <strong className="rank-big">{stats.level.name}</strong>
          <span className="rank-sub">
            {stats.level.nextXp
              ? `距 ${stats.level.nextName} 还差 ${stats.level.nextXp - stats.xp} XP`
              : '已达到最高段位'}
          </span>
          <RankLine level={stats.level} showCaption={false} />
          <p className="rank-note">{stats.level.note}</p>
        </div>
      </section>

      <section className="law-strip">
        <div className="law-strip-main">
          <span className="mono-label">第一步 · 法规与边界</span>
          <h2>先知道红线，再动手</h2>
          <p>
            未经授权测试可能触犯《网络安全法》《数据安全法》《个人信息保护法》与《刑法》第 285/286 条。
            只测授权资产，数据最小化，发现漏洞先报告。
          </p>
        </div>
        <Link className="btn btn-secondary btn-sm" to="/letter#law">
          读法规速览
          <ArrowRight size={14} />
        </Link>
      </section>

      {welcomeVisible && (
        <section className="welcome-ramp" aria-labelledby="welcome-title">
          <div className="welcome-main">
            <div className="welcome-head">
              <span className="welcome-tag mono">{user?.isGuest ? '第一次来 · 先读法规' : '第一次来 · 从这里开始'}</span>
              <h2 id="welcome-title">先读法规与信，再完成第一件小事。</h2>
            </div>
            <p className="welcome-lede">
              先用 10 分钟读法规速览和一封信：知道红线在哪、平台是什么、题目不够去哪里练。
              读完再选方向，比直接扎进靶场更省时间。
              {user?.isGuest && ' 你现在是游客，进度会保存在当前浏览器，登录后自动合并。'}
            </p>
            <ol className="welcome-steps">
              <li>
                <Link to="/letter#law">
                  <span className="welcome-step-no mono">01</span>
                  <span className="welcome-step-main">
                    <strong>法规与一封信</strong>
                    <span>10 分钟 · 先知道红线，再找方向</span>
                  </span>
                </Link>
              </li>
              <li>
                <Link to="/courses/course-web/lessons/l-web-01">
                  <span className="welcome-step-no mono">02</span>
                  <span className="welcome-step-main">
                    <strong>系统课程第一课</strong>
                    <span>18 分钟 · 读懂一次请求</span>
                  </span>
                </Link>
              </li>
              <li>
                <Link to="/labs/lab-sqli">
                  <span className="welcome-step-no mono">03</span>
                  <span className="welcome-step-main">
                    <strong>在仿真商城绕过登录</strong>
                    <span>25 分钟 · 第一次拿到 Flag</span>
                  </span>
                </Link>
              </li>
            </ol>
            <div className="welcome-actions">
              <Link className="btn btn-primary btn-sm" to="/letter#law">
                先读法规与信
                <ArrowRight size={14} />
              </Link>
              <Link className="btn btn-ghost btn-sm" to="/courses/course-web/lessons/l-web-01">直接开始第一课</Link>
              <Link className="text-link" to="/roadmap">看完整路线</Link>
              <Link className="text-link" to="/career">选岗位方向</Link>
              {user?.isGuest && <Link className="text-link welcome-login" to="/login">登录同步进度</Link>}
            </div>
          </div>
          <button type="button" className="welcome-dismiss" onClick={dismissWelcome} aria-label="关闭新手引导">
            <X size={15} />
          </button>
        </section>
      )}

      {!welcomeVisible && <CareerStrip />}

      <div className="dash-grid">
        <section className="panel panel-plan">
          <SectionHead title="今日训练" aside={<span className="mono-label">{Math.min(plan.length, 3)} 项</span>} />
          <ul className="plan-list">
            {plan.slice(0, 3).map((item, i) => (
              <li key={`${item.title}-${i}`}>
                <Link to={item.to} className="plan-row">
                  <span className="plan-check" aria-hidden="true" />
                  <span className="plan-icon">
                    <item.icon size={15} />
                  </span>
                  <span className="plan-main">
                    <span className="plan-title">{item.title}</span>
                    <span className="plan-meta">{item.tag} · {item.meta}</span>
                  </span>
                  <ChevronRight size={16} className="plan-arrow" />
                </Link>
              </li>
            ))}
          </ul>
          <div className="plan-foot">
            <span className="mono-label">TIP</span>
            <p>先完成一个 25 分钟以内的模块，再决定要不要加量。</p>
          </div>
        </section>

        <section className="panel panel-radar">
          <SectionHead title="能力剖面" aside={<Link className="text-link" to="/profile">档案</Link>} />
          <Radar points={stats.radar} size={252} />
          {lowest && (
            <div className="radar-foot">
              <span className="mono-label">{stats.radar.every((r) => r.value === 0) ? '尚未生成' : '短板'}</span>
              <span>
                {stats.radar.every((r) => r.value === 0) ? '完成首个训练后开始成形' : <>{lowest.label} <strong>{lowest.value}</strong></>}
              </span>
              <Link className="text-link" to="/roadmap">
                {stats.radar.every((r) => r.value === 0) ? '去开始' : '补强'}
              </Link>
            </div>
          )}
        </section>

        <section className="panel panel-heat">
          <SectionHead
            title="训练热力"
            aside={<span className="mono-label">近 12 周 · {stats.heatmap.filter((h) => h.count > 0).length} 天有记录</span>}
          />
          <div className="heat-body">
            <Heatmap cells={stats.heatmap} />
            <div className="week-load">
              <div className="week-load-head">
                <span className="mono-label">本周负载</span>
                <span className="week-load-xp mono">{stats.heatmap.slice(-7).reduce((s, d) => s + d.xp, 0)} XP</span>
              </div>
              <div className="week-bars">
                {stats.heatmap.slice(-7).map((d) => {
                  const day = new Date(`${d.date}T12:00:00`);
                  const maxXp = Math.max(1, ...stats.heatmap.slice(-7).map((x) => x.xp));
                  return (
                    <div className="week-col" key={d.date} title={`${d.date} · ${d.xp} XP`}>
                      <span className="week-bar-wrap">
                        <span
                          className={`week-bar ${d.xp === 0 ? 'is-zero' : ''}`}
                          style={{ height: `${Math.max(4, (d.xp / maxXp) * 100)}%` }}
                        />
                      </span>
                      <span className="week-day">{'日一二三四五六'[day.getDay()]}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
          <div className="heat-summary">
            <div>
              <span className="mono-label">最活跃一天</span>
              <strong>
                {Math.max(...stats.heatmap.map((h) => h.count))} 次记录
              </strong>
            </div>
            <div>
              <span className="mono-label">连续训练</span>
              <strong>{stats.streak} 天</strong>
            </div>
            <div>
              <span className="mono-label">本周 XP</span>
              <strong>{stats.heatmap.slice(-7).reduce((s, d) => s + d.xp, 0)}</strong>
            </div>
          </div>
        </section>

        <section className="panel panel-recent">
          <SectionHead title="最近动态" aside={<span className="mono-label">最近 8 条</span>} />
          {stats.recent.length ? (
            <ul className="recent-list">
              {stats.recent.slice(0, 6).map((e, i) => (
                <li key={`${e.ref}-${i}`}>
                  <span className={`recent-dot kind-${e.kind}`} />
                  <span className="recent-main">
                    <span className="recent-label">{e.label}</span>
                    <span className="mono-label">{relativeDay(e.at)}</span>
                  </span>
                  <span className="recent-xp mono">+{e.xp}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted-text">还没有训练记录。完成第一篇笔记，这里就会亮起来。</p>
          )}
        </section>

        <section className="mission-strip">
          <div className="mission-strip-main">
            <div className="mission-strip-head">
              <Tag tone="amber">综合演练</Tag>
              <span className="mono-label">SRC-2026-11</span>
            </div>
            <h2>海豚商城授权评估</h2>
            <p>从信息收集到报告交付，六阶段证据链。当前完成 {stats.missionPhases} / 5 个调查阶段。</p>
          </div>
          <div className="mission-strip-side">
            <PhaseDots done={stats.missionPhases} total={5} reportDone={!!stats.reportScore} />
            <div className="mission-strip-progress">
              <Bar value={(stats.missionPhases / 5) * 100} />
              <span className="mono-label">{stats.reportScore ? `报告 ${stats.reportScore} 分` : `${stats.missionPhases * 20}%`}</span>
            </div>
            <Link className="btn btn-primary btn-sm" to="/mission">
              {stats.reportScore ? '查看报告' : stats.missionPhases >= 5 ? '撰写报告' : '继续演练'}
              <ArrowRight size={14} />
            </Link>
          </div>
        </section>
      </div>

      <Modal
        open={letterOpen}
        onClose={closeLetterPrompt}
        title="第一次来？先花 10 分钟读法规与信"
        footer={
          <>
            <button type="button" className="btn btn-ghost btn-sm" onClick={closeLetterPrompt}>随便看看</button>
            <Link className="btn btn-secondary btn-sm" to="/courses/course-web/lessons/l-web-01" onClick={closeLetterPrompt}>
              直接开始第一课
            </Link>
            <Link className="btn btn-primary btn-sm" to="/letter#law" onClick={closeLetterPrompt}>
              先读法规与信
              <ArrowRight size={14} />
            </Link>
          </>
        }
      >
        <div className="letter-prompt">
          <p>砺锋有系统课程、靶场、题库和演练。第一次来，先知道红线，再找方向。</p>
          <ol>
            <li>
              <strong>先读法规速览</strong>
              <span>5 分钟，知道授权、数据与《刑法》第 285/286 条的边界。</span>
            </li>
            <li>
              <strong>再读一封信</strong>
              <span>5 分钟，知道平台是什么、题目不够去哪练。</span>
            </li>
            <li>
              <strong>然后开始第一课</strong>
              <span>18 分钟，读懂一个 HTTP 请求，建立共同语言。</span>
            </li>
          </ol>
          <p className="muted-text">这个提示只出现一次；之后可以从左侧「致同学的一封信」随时打开法规与信件。</p>
        </div>
      </Modal>
    </div>
  );
}
