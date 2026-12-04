import { useMemo, useState } from 'react';
import type { CostRecord, SaleRecord } from '../../types/domain';
import { AnalyticsKpiStrip } from './components/AnalyticsKpiStrip';
import { CumulativeProfitChart } from './components/CumulativeProfitChart';
import { ExpenseDonutChart } from './components/ExpenseDonutChart';
import { SalesVsCostsChart } from './components/SalesVsCostsChart';
import { TopProductsChart } from './components/TopProductsChart';
import {
  buildChartBuckets,
  buildDonutBreakdown,
  computeAnalyticsMetrics,
  computeTopProducts,
  getCutoffDate,
  type AnalyticsRange,
} from './utils/analyticsMetrics';

interface AnalyticsPageProps {
  sales: SaleRecord[];
  costs: CostRecord[];
  loading: boolean;
  onGoToLedger: () => void;
}

const RANGE_OPTIONS: { id: AnalyticsRange; label: string }[] = [
  { id: '7d', label: '7 días' },
  { id: '30d', label: '30 días' },
  { id: '6m', label: '6 meses' },
  { id: 'todo', label: 'Todo' },
];

export function AnalyticsPage({
  sales,
  costs,
  loading,
  onGoToLedger,
}: AnalyticsPageProps) {
  const [range, setRange] = useState<AnalyticsRange>('30d');

  const cutoffDate = useMemo(() => getCutoffDate(range), [range]);

  const filteredSales = useMemo(
    () => (cutoffDate ? sales.filter((s) => s.date >= cutoffDate) : sales),
    [sales, cutoffDate]
  );

  const filteredCosts = useMemo(
    () => (cutoffDate ? costs.filter((c) => c.date >= cutoffDate) : costs),
    [costs, cutoffDate]
  );

  const metrics = useMemo(
    () => computeAnalyticsMetrics(filteredSales, filteredCosts),
    [filteredSales, filteredCosts]
  );

  const buckets = useMemo(
    () => buildChartBuckets(filteredSales, filteredCosts, range),
    [filteredSales, filteredCosts, range]
  );

  const donut = useMemo(
    () =>
      buildDonutBreakdown(
        filteredCosts,
        metrics.productionCosts,
        metrics.totalIva
      ),
    [filteredCosts, metrics.productionCosts, metrics.totalIva]
  );

  const topProducts = useMemo(
    () => computeTopProducts(filteredSales),
    [filteredSales]
  );

  const isEmpty = filteredSales.length === 0 && filteredCosts.length === 0;

  return (
    <div className="space-y-6 animate-view-enter">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-white">
            Rendimiento financiero
          </h2>
          <p className="text-sm text-slate-400">
            Ingresos, IVA, costos operativos y evolución de ganancia neta.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#121824] border border-slate-800 rounded-lg">
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setRange(opt.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                range === opt.id
                  ? 'bg-orange-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <AnalyticsKpiStrip metrics={metrics} />

      {loading ? (
        <div className="h-72 bg-[#121824] border border-slate-800/90 rounded-xl animate-pulse" />
      ) : isEmpty ? (
        <section className="bg-[#121824] border border-slate-800/90 rounded-xl p-12 text-center space-y-3">
          <h3 className="text-base font-semibold text-white">
            Sin datos en este período
          </h3>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            Registrá tus primeras ventas y costos en el libro de Cuentas para
            visualizar gráficos comparativos y márgenes reales.
          </p>
          <button
            type="button"
            onClick={onGoToLedger}
            className="px-4 py-2 text-sm font-medium bg-orange-600 hover:bg-orange-500 text-white rounded-lg transition-colors cursor-pointer"
          >
            Ir a Cuentas
          </button>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <SalesVsCostsChart buckets={buckets} />
          <ExpenseDonutChart
            total={donut.total}
            radius={donut.radius}
            segments={donut.segments}
          />
          <CumulativeProfitChart
            buckets={buckets}
            totalNetProfit={metrics.netProfit}
          />
          <TopProductsChart items={topProducts} />
        </div>
      )}
    </div>
  );
}
