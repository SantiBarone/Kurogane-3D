import { useMemo, useState } from 'react';
import { formatCurrency } from '../../../lib/formatters';
import type { ChartBucket } from '../utils/analyticsMetrics';

interface SalesVsCostsChartProps {
  buckets: ChartBucket[];
}

export function SalesVsCostsChart({ buckets }: SalesVsCostsChartProps) {
  const [hoveredBucket, setHoveredBucket] = useState<ChartBucket | null>(null);

  const maxBucketValue = useMemo(() => {
    let max = 0;
    for (const b of buckets) {
      if (b.sales > max) max = b.sales;
      if (b.costs > max) max = b.costs;
    }
    return max || 1;
  }, [buckets]);

  return (
    <section className="lg:col-span-7 bg-[#121824] border border-slate-800/90 rounded-xl p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-white">
            Ventas vs. Costos por período
          </h3>
          <p className="text-xs text-slate-400 font-mono tabular-nums">
            {hoveredBucket
              ? `${hoveredBucket.label} — Ventas: ${formatCurrency(
                  hoveredBucket.sales
                )} · Costos: ${formatCurrency(
                  hoveredBucket.costs
                )} · Neto: ${formatCurrency(hoveredBucket.net)}`
              : 'Pasá el cursor sobre una barra para ver el detalle exacto.'}
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500" />
            Ventas
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-rose-500" />
            Costos
          </span>
        </div>
      </div>

      <div className="h-64 flex items-end gap-2 pt-4 pb-2 border-b border-slate-800/80 overflow-x-auto">
        {buckets.map((b) => {
          const salesHeight = Math.max(
            b.sales > 0 ? 4 : 0,
            Math.round((b.sales / maxBucketValue) * 190)
          );
          const costsHeight = Math.max(
            b.costs > 0 ? 4 : 0,
            Math.round((b.costs / maxBucketValue) * 190)
          );
          return (
            <div
              key={b.key}
              onMouseEnter={() => setHoveredBucket(b)}
              onMouseLeave={() => setHoveredBucket(null)}
              className="flex-1 min-w-[44px] flex flex-col items-center gap-2 group cursor-default"
            >
              <div className="h-48 flex items-end gap-1.5">
                <div
                  style={{ height: `${salesHeight}px` }}
                  className="w-3.5 sm:w-4 bg-emerald-500/85 group-hover:bg-emerald-400 rounded-t-sm transition-all duration-150"
                />
                <div
                  style={{ height: `${costsHeight}px` }}
                  className="w-3.5 sm:w-4 bg-rose-500/85 group-hover:bg-rose-400 rounded-t-sm transition-all duration-150"
                />
              </div>
              <span className="text-[11px] font-mono tabular-nums text-slate-400 group-hover:text-white whitespace-nowrap">
                {b.label}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
