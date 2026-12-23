import type { MomentumPoint } from '../types/football';

interface MomentumChartProps {
  points: MomentumPoint[];
  homeColor: string;
  awayColor: string;
  homeCode: string;
  awayCode: string;
}

export function MomentumChart({
  points,
  homeColor,
  awayColor,
  homeCode,
  awayCode,
}: MomentumChartProps) {
  const safePoints = points.length > 0 ? points : [{ minute: 1, value: 0 }];
  const width = 520;
  const height = 108;
  const midY = height / 2;
  const barWidth = Math.max(6, Math.min(20, Math.floor((width - 24) / Math.max(safePoints.length, 10)) - 3));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: 'var(--text-muted)' }}>
        <span className="mono" style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>
          {homeCode} Momentum
        </span>
        <span className="mono">Match Flow (0&apos;–90&apos;)</span>
        <span className="mono" style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>
          {awayCode} Momentum
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{
          width: '100%',
          height: 112,
          background: 'var(--bg-elevated)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 10,
        }}
        role="img"
        aria-label="Live match momentum chart"
      >
        <line
          x1={10}
          y1={midY}
          x2={width - 10}
          y2={midY}
          stroke="var(--border-strong)"
          strokeDasharray="3 3"
          strokeWidth={1}
        />
        {safePoints.map((pt, idx) => {
          const x = 14 + (idx / Math.max(safePoints.length - 1, 1)) * (width - 28 - barWidth);
          const mag = Math.max(4, Math.round((Math.abs(pt.value) / 100) * (midY - 12)));
          const isHome = pt.value >= 0;
          const y = isHome ? midY - mag : midY;
          return (
            <rect
              key={`${pt.minute}-${idx}`}
              x={x}
              y={y}
              width={barWidth}
              height={mag}
              rx={2}
              fill={isHome ? homeColor : awayColor}
              opacity={isHome ? 0.88 : 0.72}
            >
              <title>{`${pt.minute}': ${isHome ? homeCode : awayCode} +${Math.abs(pt.value)}`}</title>
            </rect>
          );
        })}
      </svg>
    </div>
  );
}
