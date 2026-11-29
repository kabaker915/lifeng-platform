import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { AlertTriangle, Loader2, RefreshCw, X } from 'lucide-react';

export function Tag({ children, tone = 'muted' }: { children: ReactNode; tone?: 'muted' | 'amber' | 'green' | 'red' | 'blue' }) {
  return <span className={`tag tag-${tone}`}>{children}</span>;
}

export function Bar({ value, tone = 'amber' }: { value: number; tone?: 'amber' | 'green' | 'blue' | 'red' }) {
  return (
    <div className="bar" role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
      <span className={`bar-fill bar-${tone}`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

export function PageHeader({ title, sub, actions }: { title: ReactNode; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="page-head">
      <div className="page-head-main">
        <h1 className="page-title">{title}</h1>
        {sub && <p className="page-sub">{sub}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </header>
  );
}

export function SectionHead({ title, aside }: { title: string; aside?: ReactNode }) {
  return (
    <div className="sec-head">
      <h2>{title}</h2>
      {aside && <div className="sec-aside">{aside}</div>}
    </div>
  );
}

export function Loading({ label = '载入训练数据' }: { label?: string }) {
  return (
    <div className="loading" role="status">
      <Loader2 size={16} className="spin" />
      <span className="mono-label">{label}</span>
    </div>
  );
}

export function EmptyState({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <div className="empty-state">
      <div className="empty-mark" aria-hidden="true">
        ○
      </div>
      <p className="empty-title">{title}</p>
      <p className="empty-text">{text}</p>
      {action && <div className="empty-action">{action}</div>}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="error-state" role="alert">
      <span className="error-state-mark">
        <AlertTriangle size={18} />
      </span>
      <h3>这一页没有加载出来</h3>
      <p>{message || '网络或服务暂时不可用，稍后再试一次。'}</p>
      <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry || (() => window.location.reload())}>
        <RefreshCw size={13} />
        重新加载
      </button>
    </div>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="field">
      <span className="field-label">
        {label}
        {hint && <span className="field-hint">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);
  return (
    <dialog
      className="modal"
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="modal-card">
        <div className="modal-head">
          <h3>{title}</h3>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="关闭">
            <X size={16} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </dialog>
  );
}
