import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  BookOpen, Briefcase, Crosshair, Fingerprint, FlaskConical, Gauge, ListChecks, LogIn, LogOut, Mail, Menu, Milestone, Target, X,
} from 'lucide-react';
import { useAuth } from '../lib/store';
import { SITES_MODE } from '../lib/api';
import { Logo } from './Logo';
import { ThemeSwitcher } from './ThemeSwitcher';

const NAV = [
  {
    label: '开始',
    items: [
      { to: '/', label: '作战台', icon: Gauge, end: true },
      { to: '/letter', label: '致同学的一封信', icon: Mail },
      { to: '/courses', label: '系统课程', icon: BookOpen },
    ],
  },
  {
    label: '训练',
    items: [
      { to: '/roadmap', label: '进阶路线', icon: Milestone },
      { to: '/labs', label: '靶场', icon: FlaskConical },
      { to: '/hunt', label: '漏洞猎场', icon: Crosshair },
    ],
  },
  {
    label: '评估',
    items: [
      { to: '/bank', label: '题库', icon: ListChecks },
      { to: '/mission', label: '综合演练', icon: Target },
      { to: '/career', label: '岗位实战', icon: Briefcase },
    ],
  },
  {
    label: '档案',
    items: [{ to: '/profile', label: '训练档案', icon: Fingerprint }],
  },
];

const LABELS: { prefix: string; label: string }[] = [
  { prefix: '/courses/', label: '系统课程 / 目录' },
  { prefix: '/courses', label: '系统课程' },
  { prefix: '/roadmap/note/', label: '进阶路线 / 笔记' },
  { prefix: '/roadmap', label: '进阶路线' },
  { prefix: '/labs/', label: '靶场 / 实验' },
  { prefix: '/labs', label: '靶场' },
  { prefix: '/hunt/', label: '漏洞猎场 / 挑战' },
  { prefix: '/hunt', label: '漏洞猎场' },
  { prefix: '/exam/', label: '题库 / 模拟考试' },
  { prefix: '/bank', label: '题库' },
  { prefix: '/career/case/', label: '岗位实战 / 业务交付' },
  { prefix: '/career', label: '岗位实战' },
  { prefix: '/mission', label: '综合演练' },
  { prefix: '/profile', label: '训练档案' },
  { prefix: '/letter', label: '致同学的一封信' },
  { prefix: '/', label: '作战台' },
];

function crumbFor(path: string) {
  if (path.includes('/lessons/')) return '系统课程 / 课时';
  return LABELS.find((l) => path.startsWith(l.prefix))?.label || '作战台';
}

export function Shell() {
  const { user, stats, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  const initial = user?.nickname?.slice(0, 1) || '砺';
  const level = stats?.level;

  return (
    <div className="shell">
      <a className="skip-link" href="#main-content">
        跳到主要内容
      </a>
      {open && <button className="drawer-scrim" aria-label="关闭菜单" onClick={() => setOpen(false)} />}
      <aside className={`sidebar ${open ? 'is-open' : ''}`}>
        <div className="sidebar-top">
          <Link to="/" aria-label="砺锋首页">
            <Logo />
          </Link>
          <button type="button" className="icon-btn sidebar-close" onClick={() => setOpen(false)} aria-label="关闭菜单">
            <X size={16} />
          </button>
        </div>
        <nav className="sidebar-nav" aria-label="主导航">
          {NAV.map((group) => (
            <div className="nav-group" key={group.label}>
              <span className="nav-group-label">{group.label}</span>
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  aria-label={item.label}
                  title={item.label}
                  className={({ isActive }) => `nav-item ${isActive ? 'is-active' : ''}`}
                >
                  <item.icon size={17} strokeWidth={1.8} />
                  <span className="nav-label">{item.label}</span>
                  <span className="nav-dot" aria-hidden="true" />
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-foot">
          <Link to="/profile" className="user-chip" aria-label="打开训练档案">
            <span className="avatar">{initial}</span>
            <span className="user-chip-main">
              <strong>{user?.nickname || '未登录'}</strong>
              <span className="mono-label">
                {user?.isGuest ? `游客${level ? ` · LV.${level.index + 1}` : ''}` : level ? `LV.${level.index + 1} ${level.name}` : '载入中'}
              </span>
            </span>
          </Link>
          <div className="sidebar-xp">
            <div className="bar">
              <span className="bar-fill" style={{ width: `${Math.round((level?.progress || 0) * 100)}%` }} />
            </div>
            <span className="mono-label">{stats?.xp ?? 0} XP</span>
          </div>
          {user?.isGuest && (
            <Link to="/login" className="guest-sync-btn">
              <LogIn size={14} />
              <span>登录并同步进度</span>
            </Link>
          )}
          {!SITES_MODE && user && !user.isGuest && (
            <button type="button" className="logout-btn" onClick={() => logout()}>
              <LogOut size={15} />
              <span>退出账号</span>
            </button>
          )}
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="topbar-left">
            <button type="button" className="icon-btn menu-btn" onClick={() => setOpen(true)} aria-label="打开菜单">
              <Menu size={18} />
            </button>
            <span className="topbar-crumb mono">
              LIFENG <span className="crumb-sep">/</span> {crumbFor(location.pathname)}
            </span>
          </div>
          <div className="topbar-right">
            <span className="top-stat" title="连续训练天数">
              <span className="top-stat-dot" /> {stats?.streak ?? 0} 天连续
            </span>
            <span className="top-stat mono">{stats?.xp ?? 0} XP</span>
            {user?.isGuest && (
              <Link to="/login" className="top-guest-login">
                登录同步
              </Link>
            )}
            <ThemeSwitcher />
            <Link to="/profile" className="avatar avatar-sm" aria-label="打开训练档案">
              {initial}
            </Link>
          </div>
        </header>
        <main className="page" id="main-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
