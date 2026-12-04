import { formatCurrency } from '../../../lib/formatters';
import type { AnalyticsMetrics } from '../utils/analyticsMetrics';

interface AnalyticsKpiStripProps {
  metrics: AnalyticsMetrics;
}

export function AnalyticsKpiStrip({ metrics }: AnalyticsKpiStripProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 bg-[#121824] border border-slate-800/90 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-800/80">
      <div className="p-5 space-y-1">
        <p className="text-xs font-medium text-slate-400">Facturación total</p>
        <p className="text-2xl font-semibold font-mono tabular-nums text-white">
          {formatCurrency(metrics.totalRevenue)}
        </p>
        <p className="text-xs text-slate-400 font-mono tabular-nums">
          Neto {formatCurrency(metrics.netRevenue)} · IVA{' '}
          {formatCurrency(metrics.totalIva)}
        </p>
      </div>

      <div className="p-5 space-y-1">
        <p className="text-xs font-medium text-slate-400">Costos totales</p>
        <p className="text-2xl font-semibold font-mono tabular-nums text-rose-400">
          {formatCurrency(metrics.totalCosts)}
        </p>
        <p className="text-xs text-slate-400 font-mono tabular-nums">
          Gastos {formatCurrency(metrics.operatingCosts)} · Prod.{' '}
          {formatCurrency(metrics.productionCosts)}
        </p>
      </div>

      <div className="p-5 space-y-1">
        <p className="text-xs font-medium text-slate-400">
          Ganancia neta (post-IVA)
        </p>
        <p
          className={`text-2xl font-semibold font-mono tabular-nums ${
            metrics.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
          }`}
        >
          {formatCurrency(metrics.netProfit)}
        </p>
        <p className="text-xs text-slate-400 font-mono tabular-nums">
          {metrics.salesCount} ventas registradas
        </p>
      </div>

      <div className="p-5 space-y-1">
        <p className="text-xs font-medium text-slate-400">
          Margen neto sobre ventas
        </p>
        <p className="text-2xl font-semibold font-mono tabular-nums text-white">
          {metrics.marginPercent.toFixed(1)}%
        </p>
        <p className="text-xs text-slate-400 font-mono tabular-nums">
          Ticket promedio {formatCurrency(metrics.avgTicket)}
        </p>
      </div>
    </div>
  );
}
