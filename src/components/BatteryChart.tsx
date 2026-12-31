import { useMemo, useState } from 'react';

interface Props {
  data: Array<{ label: string; value: number }>;
}

export function BatteryChart({ data }: Props) {
  const [hover, setHover] = useState<number | null>(null);
  const w = 720;
  const h = 220;
  const pad = { l: 40, r: 12, t: 14, b: 26 };

  const x = (i: number) => pad.l + (i / Math.max(1, data.length - 1)) * (w - pad.l - pad.r);
  const y = (v: number) => pad.t + (1 - v / 100) * (h - pad.t - pad.b);

  const path = useMemo(
    () => data.map((d, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(d.value).toFixed(1)}`).join(' '),
    [data]
  );
  const area = `${path} L${x(data.length - 1).toFixed(1)},${h - pad.b} L${x(0).toFixed(1)},${h - pad.b} Z`;

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" onMouseLeave={() => setHover(null)}>
        <defs>
          <linearGradient id="batFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2f7bff" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#2f7bff" stopOpacity="0" />
          </linearGradient>
          <filter id="batGlow" x="-20%" y="-40%" width="140%" height="180%">
            <feGaussianBlur stdDeviation="2.6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        {[0, 25, 50, 75, 100].map((v) => (
          <g key={v}>
            <line x1={pad.l} x2={w - pad.r} y1={y(v)} y2={y(v)} stroke="#16294e" strokeWidth="1" strokeDasharray="3 4" />
            <text x={pad.l - 8} y={y(v) + 4} textAnchor="end" className="fill-slate-500 font-mono" fontSize="10">
              {v}%
            </text>
          </g>
        ))}
        {data.map((_, i) =>
          i > 0 ? (
            <rect
              key={i}
              x={(x(i - 1) + x(i)) / 2 - 0.5}
              y={y(Math.min(data[i].value, data[i - 1].value))}
              width="1"
              height={Math.abs(y(data[i].value) - y(data[i - 1].value))}
              fill={data[i].value < data[i - 1].value ? '#34d399' : '#22d3ee'}
              opacity="0.7"
            />
          ) : null
        )}
        <path d={area} fill="url(#batFill)" />
        <path d={path} fill="none" stroke="#2f7bff" strokeWidth="2.5" strokeLinejoin="round" filter="url(#batGlow)" />
        {data.map((d, i) =>
          i % 4 === 0 ? (
            <text key={d.label + i} x={x(i)} y={h - 8} textAnchor="middle" className="fill-slate-500 font-mono" fontSize="10">
              {d.label}
            </text>
          ) : null
        )}
        {hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={h - pad.b} stroke="#67e8f9" strokeWidth="1" strokeOpacity="0.6" />
            <circle cx={x(hover)} cy={y(data[hover].value)} r="4" fill="#2f7bff" stroke="#04070f" strokeWidth="2" />
          </g>
        )}
        {data.map((_, i) => (
          <rect
            key={i}
            x={x(i) - (w - pad.l - pad.r) / data.length / 2}
            y={pad.t}
            width={(w - pad.l - pad.r) / data.length}
            height={h - pad.t - pad.b}
            fill="transparent"
            onMouseEnter={() => setHover(i)}
          />
        ))}
      </svg>
      {hover !== null && (
        <span className="absolute right-3 top-3 font-mono text-[11px] text-cyan-300">
          {data[hover].label} · Fleet avg {data[hover].value}%
        </span>
      )}
    </div>
  );
}
