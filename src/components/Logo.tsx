export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <rect x="0.75" y="0.75" width="30.5" height="30.5" rx="8" stroke="currentColor" strokeOpacity="0.28" />
      <path d="M9.5 23 L16 8.5 L22.5 23" stroke="var(--amber)" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M12.8 23 L16 16 L19.2 23" stroke="currentColor" strokeWidth="1.1" strokeOpacity="0.8" strokeLinejoin="round" />
      <path d="M16 8.5 V5.6" stroke="var(--amber)" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M7.5 26.2 H24.5" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1" strokeDasharray="2 3" />
    </svg>
  );
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`logo ${compact ? 'logo-compact' : ''}`}>
      <LogoMark size={compact ? 28 : 32} />
      {!compact && (
        <div className="logo-type">
          <span className="logo-name">砺锋</span>
          <span className="logo-latin">LIFENG</span>
        </div>
      )}
    </div>
  );
}
