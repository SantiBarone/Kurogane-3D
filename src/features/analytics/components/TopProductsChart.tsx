import { useMemo } from 'react';
import { formatCurrency } from '../../../lib/formatters';
import type { TopProductItem } from '../utils/analyticsMetrics';

interface TopProductsChartProps {
  items: TopProductItem[];
}

export function TopProductsChart({ items }: TopProductsChartProps) {
  const maxRevenue = useMemo(
    () => Math.max(...items.map((item) => item.revenue), 1),
    [items]
  );

  return (
    <section className="lg:col-span-5 bg-[#121824] border border-slate-800/90 rounded-xl p-6 space-y-4">
      <div>
        <h3 className="text-base font-semibold text-white">
          Top productos por facturación
        </h3>
        <p className="text-xs text-slate-400">
          Comparativa visual entre ingresos netos y costo de producción.
        </p>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-slate-400 py-6">
          Todavía no hay ventas en este rango de fechas.
        </p>
      ) : (
        <div className="space-y-3.5">
          {items.map((item) => {
            const widthPct = (item.revenue / maxRevenue) * 100;
            const netRev = item.revenue - item.iva;
            const margin =
              netRev > 0 ? ((netRev - item.cost) / netRev) * 100 : 0;
            const costRatio =
              item.revenue > 0
                ? Math.min(100, (item.cost / item.revenue) * 100)
                : 0;

            return (
              <div key={item.name} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="font-medium text-slate-200 truncate">
                    {item.name} ({item.count})
                  </span>
                  <span className="font-mono tabular-nums text-slate-300 shrink-0">
                    {formatCurrency(item.revenue)} ·{' '}
                    <span className="text-emerald-400">
                      {margin.toFixed(0)}%
                    </span>
                  </span>
                </div>
                <div className="h-2 bg-[#0B0F17] rounded-full overflow-hidden">
                  <div
                    style={{ width: `${widthPct}%` }}
                    className="h-full bg-emerald-500/80 rounded-full flex overflow-hidden transition-all duration-200"
                  >
                    <div
                      style={{ width: `${costRatio}%` }}
                      className="h-full bg-rose-500/85"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
