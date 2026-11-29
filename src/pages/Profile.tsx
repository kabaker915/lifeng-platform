import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Award, Check, LogIn, LogOut, Pencil, RotateCcw, X } from 'lucide-react';
import { api, formatDate, formatDateTime } from '../lib/api';
import { SITES_MODE } from '../lib/api';
import { useAuth, useToast } from '../lib/store';
import type { ExamSummary, ProfileResponse, Stats } from '../lib/types';
import { Heatmap, Radar, RankLine, RankList } from '../components/charts';
import { LocalBackupPanel } from '../components/LocalBackupPanel';
import { Bar, Loading, Modal, PageHeader, SectionHead, Tag } from '../components/ui';

export function Profile() {
  const { user, stats, setUser, setStats, logout } = useAuth();
  const { push } = useToast();
  const navigate = useNavigate();
  const [exams, setExams] = useState<ExamSummary[] | null>(null);
  const [editing, setEditing] = useState(false);
  const [nickname, setNickname] = useState(user?.nickname || '');
  const [savingName, setSavingName] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    let alive = true;
    api<ProfileResponse>('/profile')
      .then((d) => {
        if (!alive) return;
        setExams(d.exams);
        setStats(d.stats);
        setUser(d.user);
        setNickname(d.user.nickname);
      })
      .catch((e) => alive && push(e.message, 'error'));
    return () => {
      alive = false;
    };
  }, [push, setStats, setUser]);

  if (!stats || !user) {
    return (
      <div>
        <PageHeader title="训练档案" sub="载入训练数据。" />
        <Loading />
      </div>
    );
  }

  const accuracy = stats.answered ? Math.round((stats.correct / stats.answered) * 100) : 0;
  const lowest = [...stats.radar].sort((a, b) => a.value - b.value)[0];

  const saveName = async () => {
    if (nickname.trim().length < 2) {
      push('昵称至少 2 个字符', 'error');
      return;
    }
    setSavingName(true);
    try {
      const res = await api<{ user: typeof user }>('/profile', { method: 'PATCH', body: { nickname: nickname.trim() } });
      setUser(res.user);
      setEditing(false);
      push('昵称已更新', 'success');
    } catch (e) {
      push(e instanceof Error ? e.message : '更新失败', 'error');
    } finally {
      setSavingName(false);
    }
  };

  const resetData = async () => {
    setResetting(true);
    try {
      const res = await api<{ stats: Stats }>('/profile/reset', { method: 'POST' });
      setStats(res.stats);
      setExams([]);
      setResetOpen(false);
      push('训练数据已清空，账号保留', 'success');
      navigate('/');
    } catch (e) {
      push(e instanceof Error ? e.message : '重置失败', 'error');
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="profile-page">
      <PageHeader
        title="训练档案"
        sub="段位、能力剖面与可验证的训练记录。这里的数据由靶场、题库、猎场和演练实际产生，不靠签到累积。"
        actions={<Tag tone="amber">LV.{stats.level.index + 1} · {stats.level.name}</Tag>}
      />

      <section className="profile-hero">
        <div className="profile-identity">
          <span className="avatar avatar-xl">{user.nickname.slice(0, 1)}</span>
          <div className="profile-id-main">
            <div className="profile-name-row">
              {editing ? (
                <form
                  className="profile-name-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    saveName();
                  }}
                >
                  <input
                    className="input"
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    maxLength={20}
                    autoFocus
                    aria-label="昵称"
                  />
                  <button type="submit" className="icon-btn" disabled={savingName} aria-label="保存昵称">
                    <Check size={14} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => {
                      setEditing(false);
                      setNickname(user.nickname);
                    }}
                    aria-label="取消"
                  >
                    <X size={14} />
                  </button>
                </form>
              ) : (
                <>
                  <h1>{user.nickname}</h1>
                  <button type="button" className="icon-btn icon-btn-sm" onClick={() => setEditing(true)} aria-label="修改昵称">
                    <Pencil size={12} />
                  </button>
                </>
              )}
            </div>
            <p className="profile-meta">
              {SITES_MODE && !user.isGuest
                ? 'Qoder 身份 · 训练记录按账号隔离保存'
                : user.isGuest
                  ? '游客模式 · 进度保存在当前浏览器匿名会话，并自动生成可导出的本地快照；登录后自动合并'
                  : <>{user.email} · 加入于 {formatDate(user.createdAt)}</>}
            </p>
            <div className="profile-tags">
              {user.isGuest && <Tag tone="amber">游客</Tag>}
              <Tag>{stats.xp} XP</Tag>
              <Tag>{stats.streak} 天连续</Tag>
              <Tag>正确率 {accuracy}%</Tag>
              <Tag>{stats.reportScore !== null ? `报告 ${stats.reportScore} 分` : '报告未提交'}</Tag>
            </div>
            {user.isGuest && (
              <Link to="/login" className="guest-profile-cta">
                <LogIn size={13} />
                登录并保存进度
              </Link>
            )}
          </div>
        </div>
        <div className="profile-hero-rank">
          <span className="mono-label">段位进度</span>
          <strong className="rank-big">{stats.level.name}</strong>
          <span className="rank-sub">
            {stats.level.nextXp ? `距 ${stats.level.nextName} 还需 ${stats.level.nextXp - stats.xp} XP` : '已达最高段位'}
          </span>
          <RankLine level={stats.level} showCaption={false} />
        </div>
      </section>

      <div className="bank-strip profile-strip">
        <div className="bank-stat"><span className="mono-label">笔记</span><strong>{stats.notesDone}<em>/ {stats.counts.notes}</em></strong></div>
        <div className="bank-stat"><span className="mono-label">靶场</span><strong>{stats.labsDone}<em>/ {stats.counts.labs}</em></strong></div>
        <div className="bank-stat"><span className="mono-label">猎场</span><strong>{stats.huntsDone}<em>/ {stats.counts.hunts}</em></strong></div>
        <div className="bank-stat"><span className="mono-label">模考</span><strong>{stats.examsTaken}<em>次 · 最好 {stats.examBest || '—'}</em></strong></div>
        <div className="bank-stat"><span className="mono-label">演练阶段</span><strong>{stats.missionPhases}<em>/ 5</em></strong></div>
      </div>

      <div className="profile-grid">
        <section className="panel profile-radar">
          <SectionHead title="能力剖面" aside={<span className="mono-label">五项能力</span>} />
          <Radar points={stats.radar} size={264} />
          <div className="radar-foot">
            <span className="mono-label">{stats.radar.every((r) => r.value === 0) ? '尚未生成' : '短板'}</span>
            <span>
              {stats.radar.every((r) => r.value === 0) ? '完成首个训练后开始成形' : <>{lowest.label} <strong>{lowest.value}</strong></>}
            </span>
            <Link className="text-link" to="/roadmap">{stats.radar.every((r) => r.value === 0) ? '去开始' : '补强'}</Link>
          </div>
        </section>

        <section className="panel profile-rank">
          <SectionHead title="段位阶梯" aside={<span className="mono-label">从旁观者到首席</span>} />
          <RankList level={stats.level} xp={stats.xp} />
        </section>

        <section className="panel profile-heat">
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
            <div><span className="mono-label">最长连击</span><strong>{stats.streak} 天</strong></div>
            <div><span className="mono-label">累计记录</span><strong>{stats.heatmap.reduce((s, d) => s + d.count, 0)} 次</strong></div>
            <div><span className="mono-label">累计 XP</span><strong>{stats.xp}</strong></div>
          </div>
        </section>

        <section className="panel profile-exams">
          <SectionHead title="模考记录" aside={<span className="mono-label">最近 6 场</span>} />
          <div className="profile-exam-summary">
            <div><span className="mono-label">最好成绩</span><strong>{stats.examBest || '—'}{stats.examBest ? ' 分' : ''}</strong></div>
            <div><span className="mono-label">累计场次</span><strong>{stats.examsTaken}</strong></div>
            <Link className="text-link" to="/bank">去模考</Link>
          </div>
          {exams && exams.length ? (
            <ul className="profile-exam-list">
              {exams.slice(0, 6).map((e) => (
                <li key={e.id}>
                  <Link to={`/exam/${e.id}`} className="profile-exam-row">
                    <span className="profile-exam-score mono">{e.ratio !== null ? e.ratio : '—'}</span>
                    <span className="profile-exam-main">
                      <strong>{e.ratio !== null ? `${e.score} / ${e.total} 题` : '进行中'}</strong>
                      <span className="mono-label">{e.submittedAt ? formatDateTime(e.submittedAt) : formatDateTime(e.startedAt)}</span>
                    </span>
                    <span className="profile-exam-bar"><Bar value={e.ratio ?? 0} tone={(e.ratio ?? 0) >= 70 ? 'green' : 'amber'} /></span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="profile-empty">
              <p>还没有模考记录。</p>
              <Link to="/bank" className="text-link">去题库开始一场</Link>
            </div>
          )}
        </section>

        <section className="panel profile-badges">
          <SectionHead
            title="徽章"
            aside={<span className="mono-label">{stats.badges.filter((b) => b.earned).length} / {stats.badges.length} 已获得</span>}
          />
          <div className="badge-grid">
            {stats.badges.map((b) => (
              <div className={`badge ${b.earned ? 'earned' : ''}`} key={b.id}>
                <span className="badge-seal"><Award size={17} /></span>
                <div>
                  <span className="badge-label">{b.label}</span>
                  <p className="badge-desc">{b.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <LocalBackupPanel />

        <section className="panel profile-settings">
          <SectionHead title="账号与数据" aside={<span className="mono-label">{SITES_MODE ? (user.isGuest ? '匿名会话' : 'Qoder 托管') : '本地部署'}</span>} />
          <div className="settings-row">
            <div className="settings-copy">
              <strong>训练数据</strong>
              <p>清空笔记进度、靶场记录、题目作答、演练证据与报告。账号本身保留。</p>
            </div>
            <button type="button" className="btn btn-danger btn-sm" onClick={() => setResetOpen(true)}>
              <RotateCcw size={13} />
              清空训练数据
            </button>
          </div>
          <div className="settings-row">
            <div className="settings-copy">
              <strong>岗位实战与作品集</strong>
              <p>选择蓝队或红队方向，用告警交接、应急复盘、检测规则和企业报告验收，并导出岗位胜任力档案。</p>
            </div>
            <Link to="/career" className="btn btn-secondary btn-sm">打开岗位实战</Link>
          </div>
          <div className="settings-row">
            <div className="settings-copy">
              <strong>账号</strong>
              <p>
                {user.isGuest
                  ? '当前为游客，进度保存在浏览器匿名会话中，并自动生成本地快照；可在上方导出或导入。登录后会自动合并并跨设备保存。'
                  : SITES_MODE
                    ? '由 Qoder 完成身份验证，站点访问由分享设置管理。'
                    : <>{user.email} · 数据保存在本机的 SQLite 中，不上传云端。</>}
              </p>
            </div>
            {user.isGuest ? (
              <Link to="/login" className="btn btn-primary btn-sm">
                <LogIn size={13} />
                登录同步
              </Link>
            ) : !SITES_MODE ? (
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => logout()}>
                <LogOut size={13} />
                退出账号
              </button>
            ) : null}
          </div>
        </section>
      </div>

      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="清空全部训练数据？"
        footer={
          <>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setResetOpen(false)}>取消</button>
            <button type="button" className="btn btn-danger btn-sm" onClick={resetData} disabled={resetting}>
              {resetting ? '清空中…' : '确认清空'}
            </button>
          </>
        }
      >
        <p>
          这会删除你的全部训练记录：笔记进度、三个靶场的通关状态、题目作答、模考历史、演练证据与报告。
          账号与登录信息保留，但无法恢复已清空的内容。
        </p>
      </Modal>
    </div>
  );
}
