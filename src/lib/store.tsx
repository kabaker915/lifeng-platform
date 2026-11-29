import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { api, setGuestToken } from './api';
import { saveLocalSnapshot } from './backup';
import type { BackupSnapshot, Stats, User } from './types';

interface AuthContextValue {
  user: User | null;
  stats: Stats | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (nickname: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  startGuest: () => Promise<void>;
  setStats: (stats: Stats) => void;
  setUser: (user: User) => void;
  refresh: () => Promise<void>;
}

interface SessionResponse {
  user: User;
  stats: Stats;
  merged?: boolean;
  created?: boolean;
  guestToken?: string;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const backupTimer = useRef<number | null>(null);

  const saveLocalBackup = useCallback(async () => {
    try {
      const snapshot = await api<BackupSnapshot>('/backup');
      saveLocalSnapshot(snapshot);
    } catch {
      // Local backup must never block training.
    }
  }, []);

  const scheduleLocalBackup = useCallback(() => {
    if (backupTimer.current) window.clearTimeout(backupTimer.current);
    backupTimer.current = window.setTimeout(() => {
      backupTimer.current = null;
      void saveLocalBackup();
    }, 1200);
  }, [saveLocalBackup]);

  const applySession = useCallback((data: SessionResponse) => {
    setUser(data.user);
    setStats(data.stats);
    if (data.user.isGuest) {
      if (data.guestToken) setGuestToken(data.guestToken);
      scheduleLocalBackup();
    } else {
      setGuestToken(null);
      if (backupTimer.current) {
        window.clearTimeout(backupTimer.current);
        backupTimer.current = null;
      }
    }
    if (data.merged) {
      window.dispatchEvent(new CustomEvent('lifeng:flash', {
        detail: { kind: 'success', message: '游客进度已合并到账号。' },
      }));
    }
  }, [scheduleLocalBackup]);

  const establishSession = useCallback(async () => {
    const data = await api<SessionResponse>('/session', { method: 'POST' });
    applySession(data);
    return data;
  }, [applySession]);

  useEffect(() => {
    let alive = true;
    establishSession()
      .catch(() => undefined)
      .finally(() => alive && setLoading(false));
    const onUnauthorized = () => {
      setUser(null);
      setStats(null);
    };
    window.addEventListener('lifeng:unauthorized', onUnauthorized);
    return () => {
      alive = false;
      window.removeEventListener('lifeng:unauthorized', onUnauthorized);
    };
  }, [establishSession]);

  useEffect(() => () => {
    if (backupTimer.current) window.clearTimeout(backupTimer.current);
  }, []);

  const applyStats = useCallback((next: Stats) => {
    setStats(next);
    if (user?.isGuest) scheduleLocalBackup();
  }, [scheduleLocalBackup, user?.isGuest]);

  const login = useCallback(async (email: string, password: string) => {
    const data = await api<SessionResponse>('/auth/login', { body: { email, password } });
    applySession(data);
  }, [applySession]);

  const register = useCallback(async (nickname: string, email: string, password: string) => {
    const data = await api<SessionResponse>('/auth/register', { body: { nickname, email, password } });
    applySession(data);
  }, [applySession]);

  const startGuest = useCallback(async () => {
    await establishSession();
  }, [establishSession]);

  const logout = useCallback(async () => {
    await api('/auth/logout', { method: 'POST' }).catch(() => undefined);
    try {
      await establishSession();
    } catch {
      setUser(null);
      setStats(null);
    }
  }, [establishSession]);

  const refresh = useCallback(async () => {
    const data = await api<Stats>('/stats');
    applyStats(data);
  }, [applyStats]);

  const value = useMemo(
    () => ({ user, stats, loading, login, register, logout, startGuest, setStats: applyStats, setUser, refresh }),
    [user, stats, loading, login, register, logout, startGuest, applyStats, refresh]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

type ToastKind = 'success' | 'error' | 'info';
interface ToastItem {
  id: string;
  message: string;
  kind: ToastKind;
}

interface ToastContextValue {
  push: (message: string, kind?: ToastKind) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const timers = useRef<Map<string, number>>(new Map());

  const remove = useCallback((id: string) => {
    setItems((prev) => prev.filter((t) => t.id !== id));
    const timer = timers.current.get(id);
    if (timer) window.clearTimeout(timer);
    timers.current.delete(id);
  }, []);

  const push = useCallback(
    (message: string, kind: ToastKind = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setItems((prev) => [...prev.slice(-3), { id, message, kind }]);
      timers.current.set(id, window.setTimeout(() => remove(id), 4200));
    },
    [remove]
  );

  useEffect(() => {
    const onFlash = (event: Event) => {
      const detail = (event as CustomEvent<{ message?: string; kind?: ToastKind }>).detail;
      if (detail?.message) push(detail.message, detail.kind || 'info');
    };
    window.addEventListener('lifeng:flash', onFlash);
    return () => window.removeEventListener('lifeng:flash', onFlash);
  }, [push]);

  const value = useMemo(() => ({ push }), [push]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-viewport" role="region" aria-label="通知">
        {items.map((t) => (
          <div className={`toast toast-${t.kind}`} key={t.id} role="status">
            {t.kind === 'success' ? <CheckCircle2 size={16} /> : t.kind === 'error' ? <AlertCircle size={16} /> : <Info size={16} />}
            <span>{t.message}</span>
            <button type="button" className="toast-close" onClick={() => remove(t.id)} aria-label="关闭通知">
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
