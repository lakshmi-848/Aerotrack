import { useMemo, useState } from 'react';

interface Props {
  data: Array<{ label: string; tx: number; rx: number }>;
}

export function TrafficChart({ data }: Props) {
  const [hover, setHover] = useState<number | null>(null);
  const w = 720;
  const h = 240;
  const pad = { l: 44, r: 12, t: 14, b: 26 };

  const max = useMemo(() => Math.max(...data.map((d) => Math.max(d.tx, d.rx))) * 1.15 || 1, [data]);
  const x = (i: number) => pad.l + (i / Math.max(1, data.length - 1)) * (w - pad.l - pad.r);
  const y = (v: number) => pad.t + (1 - v / max) * (h - pad.t - pad.b);

  const line = (key: 'tx' | 'rx') =>
    data.map((d, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(d[key]).toFixed(1)}`).join(' ');
  const area = (key: 'tx' | 'rx') =>
    `${line(key)} L${x(data.length - 1).toFixed(1)},${h - pad.b} L${x(0).toFixed(1)},${h - pad.b} Z`;

  const gridVals = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(max * f));

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" onMouseLeave={() => setHover(null)}>
        <defs>
          <linearGradient id="txFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="rxFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
          </linearGradient>
          <filter id="lineGlow" x="-20%" y="-40%" width="140%" height="180%">
            <feGaussianBlur stdDeviation="2.6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        {gridVals.map((v) => (
          <g key={v}>
            <line x1={pad.l} x2={w - pad.r} y1={y(v)} y2={y(v)} stroke="#16294e" strokeWidth="1" strokeDasharray="3 4" />
            <text x={pad.l - 8} y={y(v) + 4} textAnchor="end" className="fill-slate-500 font-mono" fontSize="10">
              {v}
            </text>
          </g>
        ))}
        <path d={area('tx')} fill="url(#txFill)" />
        <path d={area('rx')} fill="url(#rxFill)" />
        <path d={line('tx')} fill="none" stroke="#22d3ee" strokeWidth="2" strokeLinejoin="round" filter="url(#lineGlow)" />
        <path d={line('rx')} fill="none" stroke="#8b5cf6" strokeWidth="2" strokeLinejoin="round" filter="url(#lineGlow)" />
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
            <circle cx={x(hover)} cy={y(data[hover].tx)} r="4.5" fill="#22d3ee" stroke="#04070f" strokeWidth="2">
              <animate attributeName="r" values="4.5;6;4.5" dur="1.4s" repeatCount="indefinite" />
            </circle>
            <circle cx={x(hover)} cy={y(data[hover].rx)} r="4.5" fill="#8b5cf6" stroke="#04070f" strokeWidth="2">
              <animate attributeName="r" values="4.5;6;4.5" dur="1.4s" repeatCount="indefinite" />
            </circle>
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
      <div className="mt-2 flex flex-wrap items-center gap-4 rounded-lg border border-navy-600/40 bg-navy-900/60 px-3 py-2 text-xs">
        <span className="flex items-center gap-1.5 text-slate-400">
          <span className="h-0.5 w-4 rounded bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]" /> Telemetry TX (KB/s)
        </span>
        <span className="flex items-center gap-1.5 text-slate-400">
          <span className="h-0.5 w-4 rounded bg-violet-signal shadow-[0_0_8px_rgba(139,92,246,0.8)]" /> Video RX (KB/s)
        </span>
        {hover !== null && (
          <span className="ml-auto font-mono text-[11px] text-cyan-300">
            {data[hover].label} · TX {data[hover].tx} · RX {data[hover].rx}
          </span>
        )}
      </div>
    </div>
  );
}
