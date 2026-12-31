import { useState } from 'react';
import { monthName, shortMonth } from '../../lib/dates';
import { formatEur } from '../../lib/money';

const W = 360, H = 180, TOP = 18, BOTTOM = 22;

export function MonthlyChart({ values, target }: { values: number[]; target: number }) {
  const [selected, setSelected] = useState<number | null>(null);
  const max = Math.max(1, target, ...values) * 1.1;
  const y = (v: number) => TOP + (H - TOP - BOTTOM) * (1 - v / max);
  const slot = W / 12;
  const base = H - BOTTOM;
  return (
    <figure style={{ margin: 0 }}>
      <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Poupança por mês em 2027">
        <line x1="0" x2={W} y1={base} y2={base} stroke="var(--line)" />
        {values.map((v, i) => {
          const h = base - y(v), x = i * slot + 6, w = slot - 12, r = Math.min(4, h);
          const label = `${monthName(i + 1)}: ${formatEur(v)}`;
          return (
            <g key={i} tabIndex={0} role="img" aria-label={label} onPointerEnter={() => setSelected(i)} onClick={() => setSelected(i)} onFocus={() => setSelected(i)}>
              <title>{label}</title>
              <rect x={i * slot} y={0} width={slot} height={H} fill="transparent" />
              {h > 0 && <path d={`M${x} ${base}V${base - h + r}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}V${base}Z`} fill={selected === i ? 'var(--strong)' : 'var(--muted)'} />}
              <text x={i * slot + slot / 2} y={H - 7} textAnchor="middle">{shortMonth(i + 1)}</text>
            </g>
          );
        })}
        {target > 0 && (
          <g pointerEvents="none">
            <line x1="0" x2={W} y1={y(target)} y2={y(target)} stroke="var(--text)" strokeDasharray="5 4" />
            <text x={W} y={y(target) - 5} textAnchor="end">Meta {formatEur(target)}</text>
          </g>
        )}
      </svg>
      <figcaption className="muted" aria-live="polite">
        {selected === null ? 'Toca numa barra para ver o valor.' : `${monthName(selected + 1)}: ${formatEur(values[selected])} poupados`}
      </figcaption>
    </figure>
  );
}
