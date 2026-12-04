import { formatCurrency } from '../../../lib/formatters';

interface LedgerSummaryStripProps {
  totalSales: number;
  totalIva: number;
  totalCosts: number;
  netProfit: number;
}

export function LedgerSummaryStrip({
  totalSales,
  totalIva,
  totalCosts,
  netProfit,
}: LedgerSummaryStripProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-[#121824] border border-slate-800/90 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-800/80">
      <div className="p-5">
        <p className="text-xs font-medium text-slate-400">Facturación total</p>
        <p className="mt-1 text-2xl font-semibold font-mono tabular-nums text-white">
          {formatCurrency(totalSales)}
        </p>
      </div>
      <div className="p-5">
        <p className="text-xs font-medium text-slate-400">IVA incluido</p>
        <p className="mt-1 text-2xl font-semibold font-mono tabular-nums text-amber-400">
          {formatCurrency(totalIva)}
        </p>
      </div>
      <div className="p-5">
        <p className="text-xs font-medium text-slate-400">Costos totales</p>
        <p className="mt-1 text-2xl font-semibold font-mono tabular-nums text-rose-400">
          {formatCurrency(totalCosts)}
        </p>
      </div>
      <div className="p-5">
        <p className="text-xs font-medium text-slate-400">
          Ganancia neta (post-IVA)
        </p>
        <p
          className={`mt-1 text-2xl font-semibold font-mono tabular-nums ${
            netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
          }`}
        >
          {formatCurrency(netProfit)}
        </p>
      </div>
    </div>
  );
}
