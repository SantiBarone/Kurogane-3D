import { useMemo, useState } from 'react';
import { formatCurrency } from '../../../lib/formatters';
import type { ChartBucket } from '../utils/analyticsMetrics';

interface CumulativeProfitChartProps {
  buckets: ChartBucket[];
  totalNetProfit: number;
}

export function CumulativeProfitChart({
  buckets,
  totalNetProfit,
}: CumulativeProfitChartProps) {
  const [hoveredPointIdx, setHoveredPointIdx] = useState<number | null>(null);

  const geometry = useMemo(() => {
    const width = 620;
    const height = 210;
    const padX = 24;
    const padY = 22;
    const innerW = width - padX * 2;
    const innerH = height - padY * 2;

    if (buckets.length === 0) {
      return {
        width,
        height,
        zeroY: height / 2,
        points: [] as { x: number; y: number; bucket: ChartBucket }[],
        linePath: '',
        areaPath: '',
      };
    }

    const values = buckets.map((b) => b.cumulativeNet);
    const minVal = Math.min(0, ...values);
    const maxVal = Math.max(0, ...values);
    const span = maxVal - minVal || 1;

    const getY = (val: number) => padY + ((maxVal - val) / span) * innerH;
    const zeroY = getY(0);

    const points = buckets.map((bucket, idx) => {
      const x =
        buckets.length === 1
          ? padX + innerW / 2
          : padX + (idx / (buckets.length - 1)) * innerW;
      const y = getY(bucket.cumulativeNet);
      return { x, y, bucket };
    });

    const linePath = points
      .map(
        (p, idx) =>
          `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`
      )
      .join(' ');

    const areaPath =
      points.length > 0
        ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${zeroY.toFixed(
            1
          )} L ${points[0].x.toFixed(1)} ${zeroY.toFixed(1)} Z`
        : '';

    return { width, height, zeroY, points, linePath, areaPath };
  }, [buckets]);

  const activePoint =
    hoveredPointIdx !== null ? geometry.points[hoveredPointIdx] : null;

  return (
    <section className="lg:col-span-7 bg-[#121824] border border-slate-800/90 rounded-xl p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-white">
            Evolución de ganancia neta acumulada
          </h3>
          <p className="text-xs text-slate-400 font-mono tabular-nums">
            {activePoint
              ? `${activePoint.bucket.label} — Acumulado: ${formatCurrency(
                  activePoint.bucket.cumulativeNet
                )}`
              : 'Trayectoria neta acumulada (ingresos sin IVA menos costos).'}
          </p>
        </div>
        <span
          className={`text-sm font-mono tabular-nums font-medium ${
            totalNetProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
          }`}
        >
          {formatCurrency(totalNetProfit)}
        </span>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${geometry.width} ${geometry.height}`}
          className="w-full min-w-[420px] h-52"
          role="img"
          aria-label="Gráfico de evolución de ganancia neta acumulada"
        >
          <defs>
            <linearGradient id="profitAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F97316" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#F97316" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          <line
            x1="24"
            y1={geometry.zeroY}
            x2={geometry.width - 24}
            y2={geometry.zeroY}
            stroke="#334155"
            strokeDasharray="4 4"
            strokeWidth="1"
          />

          {geometry.areaPath && (
            <path d={geometry.areaPath} fill="url(#profitAreaGrad)" />
          )}

          {geometry.linePath && (
            <path
              d={geometry.linePath}
              fill="none"
              stroke="#F97316"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {geometry.points.map((pt, idx) => {
            const isActive = hoveredPointIdx === idx;
            return (
              <g
                key={pt.bucket.key}
                onMouseEnter={() => setHoveredPointIdx(idx)}
                onMouseLeave={() => setHoveredPointIdx(null)}
                className="cursor-pointer"
              >
                <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isActive ? '5.5' : '3.5'}
                  fill={pt.bucket.cumulativeNet >= 0 ? '#F97316' : '#F43F5E'}
                  stroke="#0B0F17"
                  strokeWidth="2"
                />
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
}
