import { useState } from 'react';
import { formatCurrency } from '../../../lib/formatters';
import type { DonutSegment } from '../utils/analyticsMetrics';

interface ExpenseDonutChartProps {
  total: number;
  radius: number;
  segments: DonutSegment[];
}

export function ExpenseDonutChart({
  total,
  radius,
  segments,
}: ExpenseDonutChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const active = hoveredIdx !== null ? segments[hoveredIdx] : null;

  return (
    <section className="lg:col-span-5 bg-[#121824] border border-slate-800/90 rounded-xl p-6 space-y-5">
      <div>
        <h3 className="text-base font-semibold text-white">
          Composición de egresos e IVA
        </h3>
        <p className="text-xs text-slate-400">
          Distribución porcentual de costos operativos, producción e IVA.
        </p>
      </div>

      {segments.length === 0 ? (
        <p className="text-sm text-slate-400 py-10 text-center">
          No hay egresos ni IVA registrados en este período.
        </p>
      ) : (
        <div className="flex flex-col sm:flex-row items-center gap-6">
          <div className="relative w-44 h-44 shrink-0 flex items-center justify-center">
            <svg
              viewBox="0 0 160 160"
              className="w-full h-full -rotate-90"
              role="img"
              aria-label="Gráfico circular de costos e IVA"
            >
              <circle
                cx="80"
                cy="80"
                r={radius}
                fill="none"
                stroke="#1E293B"
                strokeWidth="20"
              />
              {segments.map((seg, idx) => (
                <circle
                  key={seg.label}
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={hoveredIdx === idx ? '24' : '20'}
                  strokeDasharray={seg.dashArray}
                  strokeDashoffset={seg.dashOffset}
                  className="transition-all duration-150 cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                />
              ))}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
              <span className="text-[11px] text-slate-400 truncate max-w-[100px]">
                {active ? active.label : 'Total salidas'}
              </span>
              <span className="text-sm font-semibold font-mono tabular-nums text-white">
                {formatCurrency(active ? active.amount : total)}
              </span>
              {active && (
                <span className="text-[11px] font-mono tabular-nums text-orange-400">
                  {active.pct.toFixed(1)}%
                </span>
              )}
            </div>
          </div>

          <div className="flex-1 w-full space-y-2.5">
            {segments.map((seg, idx) => (
              <div
                key={seg.label}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className={`flex items-center justify-between text-xs p-1.5 rounded-md transition-colors cursor-default ${
                  hoveredIdx === idx ? 'bg-slate-800/60' : ''
                }`}
              >
                <span className="inline-flex items-center gap-2 text-slate-200 truncate">
                  <span
                    className="w-2.5 h-2.5 rounded-xs shrink-0"
                    style={{ backgroundColor: seg.color }}
                  />
                  {seg.label}
                </span>
                <span className="font-mono tabular-nums text-slate-300 shrink-0 ml-2">
                  {seg.pct.toFixed(1)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
