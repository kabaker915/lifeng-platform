import type { HeatCell, LevelInfo, RadarPoint } from '../lib/types';

export function Radar({ points, size = 280 }: { points: RadarPoint[]; size?: number }) {
  const c = size / 2;
  const R = size * 0.275;
  const angle = (i: number) => (Math.PI * 2 * i) / points.length - Math.PI / 2;
  const pt = (ratio: number, i: number) => {
    const r = R * ratio;
    return [c + Math.cos(angle(i)) * r, c + Math.sin(angle(i)) * r];
  };
  const polygon = points.map((p, i) => pt(Math.max(4, p.value) / 100, i).join(',')).join(' ');
  return (
    <svg className="radar" viewBox={`0 0 ${size} ${size}`} role="img" aria-label="能力雷达图">
      {[0.25, 0.5, 0.75, 1].map((ring) => (
        <polygon
          key={ring}
          points={points.map((_, i) => pt(ring, i).join(',')).join(' ')}
          fill="none"
          stroke="var(--line-soft)"
          strokeWidth={ring === 1 ? 1.2 : 1}
          strokeDasharray={ring === 1 ? undefined : '3 4'}
        />
      ))}
      {points.map((_, i) => {
        const [x, y] = pt(1, i);
        return <line key={i} x1={c} y1={c} x2={x} y2={y} stroke="var(--line-soft)" strokeWidth="1" />;
      })}
      <polygon points={polygon} fill="var(--amber)" fillOpacity="0.14" stroke="var(--amber)" strokeWidth="1.6" strokeLinejoin="round" />
      {points.map((p, i) => {
        const [x, y] = pt(Math.max(4, p.value) / 100, i);
        return <circle key={p.key} cx={x} cy={y} r={2.6} fill="var(--amber)" />;
      })}
      {points.map((p, i) => {
        const a = angle(i);
        const lx = c + Math.cos(a) * (R + 30);
        const ly = c + Math.sin(a) * (R + 26);
        const anchor = Math.abs(Math.cos(a)) < 0.25 ? 'middle' : Math.cos(a) > 0 ? 'start' : 'end';
        return (
          <g key={p.key}>
            <text x={lx} y={ly} textAnchor={anchor} className="radar-label">
              {p.label}
            </text>
            <text x={lx} y={ly + 14} textAnchor={anchor} className="radar-value">
              {p.value}
            </text>
          </g>
        );
      })}
      <circle cx={c} cy={c} r={1.5} fill="var(--ink-faint)" />
    </svg>
  );
}

const levelFor = (count: number) => (count === 0 ? 0 : count === 1 ? 1 : count === 2 ? 2 : count <= 4 ? 3 : 4);

export function Heatmap({ cells }: { cells: HeatCell[] }) {
  if (!cells.length) return null;
  const first = new Date(cells[0].date + 'T12:00:00');
  const offset = (first.getDay() + 6) % 7;
  const padded: (HeatCell | null)[] = [...Array(offset).fill(null), ...cells];
  const whileLen = Math.ceil(padded.length / 7) * 7;
  while (padded.length < whileLen) padded.push(null);
  const weeks = padded.length / 7;
  const activeDays = cells.filter((c) => c.count > 0).length;
  const fmt = (d: string) => `${Number(d.slice(5, 7))}.${Number(d.slice(8, 10))}`;
  return (
    <div className="heatmap">
      <div className="heatmap-grid" style={{ gridTemplateColumns: `repeat(${weeks}, 12px)` }} role="img" aria-label={`近 12 周训练热力图，活跃 ${activeDays} 天`}>
        {padded.map((cell, idx) =>
          cell ? (
            <span
              key={cell.date}
              className={`heat-cell heat-${levelFor(cell.count)}`}
              title={`${cell.date} · ${cell.count} 次记录 · ${cell.xp} XP`}
            />
          ) : (
            <span key={`pad-${idx}`} className="heat-cell heat-pad" />
          )
        )}
      </div>
      <div className="heatmap-foot">
        <span className="mono-label">
          {fmt(cells[0].date)} — {fmt(cells[cells.length - 1].date)}
        </span>
        <span className="heatmap-legend mono-label">
          少
          {[0, 1, 2, 3, 4].map((l) => (
            <span key={l} className={`heat-cell heat-${l}`} />
          ))}
          多
        </span>
      </div>
    </div>
  );
}

export function RankLine({ level, showCaption = true }: { level: LevelInfo; showCaption?: boolean }) {
  return (
    <div className="rank-line-wrap">
      <div className="rank-line">
        {level.ladder.map((s) => (
          <span key={s.name} className={`rank-seg ${s.reached ? 'on' : ''} ${s.current ? 'current' : ''}`} />
        ))}
      </div>
      {showCaption && (
        <div className="rank-caption">
          <span className="mono-label">
            LV.{level.index + 1} · {level.name}
          </span>
          <span className="rank-next">
            {level.nextXp ? `距 ${level.nextName} 还需 ${level.nextXp - level.xp} XP` : '已达最高段位'}
          </span>
        </div>
      )}
    </div>
  );
}

export function RankList({ level, xp }: { level: LevelInfo; xp: number }) {
  return (
    <ol className="rank-list">
      {level.ladder.map((s, i) => {
        const nextXp = level.ladder[i + 1]?.xp;
        return (
          <li key={s.name} className={`rank-row ${s.reached ? 'is-reached' : ''} ${s.current ? 'is-current' : ''}`}>
            <span className="rank-node">{s.reached ? '◆' : '◇'}</span>
            <div className="rank-row-main">
              <span className="rank-name">{s.name}</span>
              <span className="rank-xp mono">{s.xp} XP{nextXp ? ` — ${nextXp} XP` : ' 以上'}</span>
            </div>
            {s.current && <span className="rank-badge">当前 · {xp} XP</span>}
            {s.reached && !s.current && <span className="rank-badge muted">已到达</span>}
          </li>
        );
      })}
    </ol>
  );
}

export function ScoreRing({ value, label, size = 132 }: { value: number; label: string; size?: number }) {
  const stroke = 6;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (Math.min(100, Math.max(0, value)) / 100) * circ;
  return (
    <div className="score-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line-soft)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--amber)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="score-ring-inner">
        <strong>{value}</strong>
        <span>{label}</span>
      </div>
    </div>
  );
}

export function PhaseDots({ done, total, reportDone }: { done: number; total: number; reportDone?: boolean }) {
  return (
    <div className="phase-dots" aria-hidden="true">
      {Array.from({ length: total }).map((_, i) => (
        <span key={i} className={`phase-dot ${i < done ? 'on' : ''}`} />
      ))}
      {reportDone !== undefined && <span className={`phase-dot phase-dot-report ${reportDone ? 'on' : ''}`} />}
    </div>
  );
}
