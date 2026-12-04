import { ArrowRight, Bookmark, Check, Megaphone } from 'lucide-react';
import { formatCurrency, formatDuration } from '../../../lib/formatters';
import type { QuoteBreakdown, QuoteInput } from '../../../types/domain';

interface QuoterSummaryProps {
  input: QuoteInput;
  breakdown: QuoteBreakdown;
  saving: boolean;
  savedNotice: boolean;
  onSave: () => void;
  onRegisterAsSale: () => void;
  onPublishToStore: () => void;
}

export function QuoterSummary({
  input,
  breakdown,
  saving,
  savedNotice,
  onSave,
  onRegisterAsSale,
  onPublishToStore,
}: QuoterSummaryProps) {
  const totalBar = Math.max(breakdown.suggestedPrice, 1);
  const filamentPct = (breakdown.filamentCost / totalBar) * 100;
  const timePct = (breakdown.timeCost / totalBar) * 100;
  const extraRiskPct =
    ((breakdown.extraCost + breakdown.riskCost) / totalBar) * 100;
  const taxesCommPct =
    ((breakdown.commissionCost + breakdown.ivaAmount) / totalBar) * 100;
  const profitPct = (breakdown.profit / totalBar) * 100;

  return (
    <aside className="lg:col-span-5 bg-[#121824] border border-slate-800/90 rounded-xl p-6 space-y-5 lg:sticky lg:top-20">
      <div>
        <p className="text-xs font-medium text-slate-400">
          {input.ivaPercent > 0
            ? `Precio final unitario (IVA ${input.ivaPercent}% incl.)`
            : 'Precio final unitario (sin IVA)'}
        </p>
        <div className="mt-1 flex items-baseline justify-between gap-3">
          <span className="text-4xl font-semibold font-mono tabular-nums text-white tracking-tight">
            {formatCurrency(breakdown.suggestedPrice)}
          </span>
          <span className="text-sm font-mono tabular-nums text-emerald-400">
            +{formatCurrency(breakdown.profit)} ganancia
          </span>
        </div>

        {input.quantity > 1 && (
          <div className="mt-2 pt-2 border-t border-slate-800/70 flex items-center justify-between text-sm">
            <span className="text-slate-300">
              Total lote ({input.quantity} u.)
            </span>
            <span className="font-mono tabular-nums font-semibold text-orange-400">
              {formatCurrency(breakdown.batchFinalPrice)}
            </span>
          </div>
        )}

        <p className="mt-2 text-xs text-slate-400 font-mono tabular-nums">
          {input.material} · {breakdown.effectiveWeightGrams.toFixed(1)}g
          efectivos · {formatDuration(breakdown.totalMinutes)} ·{' '}
          {formatCurrency(breakdown.pricePerGram)}/g
        </p>
      </div>

      {/* Composition Bar */}
      <div className="space-y-2">
        <div className="h-2.5 w-full bg-[#0B0F17] rounded-full overflow-hidden flex">
          <div
            style={{ width: `${filamentPct}%` }}
            className="bg-sky-500 transition-all duration-150"
            title="Filamento"
          />
          <div
            style={{ width: `${timePct}%` }}
            className="bg-amber-500 transition-all duration-150"
            title="Tiempo máquina"
          />
          <div
            style={{ width: `${extraRiskPct}%` }}
            className="bg-slate-500 transition-all duration-150"
            title="Insumos y riesgo"
          />
          <div
            style={{ width: `${taxesCommPct}%` }}
            className="bg-rose-400 transition-all duration-150"
            title="IVA y comisión"
          />
          <div
            style={{ width: `${profitPct}%` }}
            className="bg-emerald-500 transition-all duration-150"
            title="Ganancia"
          />
        </div>
        <div className="flex flex-wrap gap-x-3.5 gap-y-1 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-xs bg-sky-500" />
            Filamento
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-xs bg-amber-500" />
            Máquina
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-xs bg-slate-500" />
            Insumos/Riesgo
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-xs bg-rose-400" />
            IVA/Comisión
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-xs bg-emerald-500" />
            Ganancia
          </span>
        </div>
      </div>

      {/* Cost & Tax Breakdown */}
      <div className="divide-y divide-slate-800/80 text-sm">
        <div className="py-2 flex items-center justify-between">
          <span className="text-slate-400">
            Filamento ({breakdown.effectiveWeightGrams.toFixed(1)} g)
          </span>
          <span className="font-mono tabular-nums text-slate-200">
            {formatCurrency(breakdown.filamentCost)}
          </span>
        </div>
        <div className="py-2 flex items-center justify-between">
          <span className="text-slate-400">
            Tiempo de impresión ({formatDuration(breakdown.totalMinutes)})
          </span>
          <span className="font-mono tabular-nums text-slate-200">
            {formatCurrency(breakdown.timeCost)}
          </span>
        </div>
        <div className="py-2 flex items-center justify-between">
          <span className="text-slate-400">
            Insumos + Falla ({input.failurePercent}%)
          </span>
          <span className="font-mono tabular-nums text-slate-200">
            {formatCurrency(breakdown.extraCost + breakdown.riskCost)}
          </span>
        </div>
        <div className="py-2.5 flex items-center justify-between font-medium">
          <span className="text-slate-200">Costo unitario producción</span>
          <span className="font-mono tabular-nums text-white">
            {formatCurrency(breakdown.totalCost)}
          </span>
        </div>
        {input.commissionPercent > 0 && (
          <div className="py-2 flex items-center justify-between">
            <span className="text-slate-400">
              Comisión de cobro ({input.commissionPercent}%)
            </span>
            <span className="font-mono tabular-nums text-slate-200">
              {formatCurrency(breakdown.commissionCost)}
            </span>
          </div>
        )}
        <div className="py-2 flex items-center justify-between">
          <span className="text-slate-400">Precio neto (sin IVA)</span>
          <span className="font-mono tabular-nums text-slate-200">
            {formatCurrency(breakdown.subtotalWithCommission)}
          </span>
        </div>
        <div className="py-2 flex items-center justify-between">
          <span className="text-slate-400">IVA ({input.ivaPercent}%)</span>
          <span className="font-mono tabular-nums text-rose-300">
            {formatCurrency(breakdown.ivaAmount)}
          </span>
        </div>
        <div className="py-2.5 flex items-center justify-between font-medium">
          <span className="text-slate-200">Margen real sobre neto</span>
          <span className="font-mono tabular-nums text-emerald-400">
            {breakdown.realMarginOnSalePercent.toFixed(1)}%
          </span>
        </div>
      </div>

      {/* Actions */}
      <div className="space-y-2.5 pt-1">
        <button
          type="button"
          onClick={onRegisterAsSale}
          className="w-full h-11 px-4 bg-orange-600 hover:bg-orange-500 active:scale-[0.99] text-white text-sm font-medium rounded-lg inline-flex items-center justify-center gap-2 transition-all duration-150 whitespace-nowrap cursor-pointer"
        >
          Registrar como venta
          <ArrowRight className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onPublishToStore}
          className="w-full h-11 px-4 bg-orange-600/15 hover:bg-orange-600/25 border border-orange-500/35 text-orange-300 text-sm font-medium rounded-lg inline-flex items-center justify-center gap-2 transition-all duration-150 whitespace-nowrap cursor-pointer"
        >
          <Megaphone className="w-4 h-4" />
          Publicar en Tienda
        </button>

        <button
          type="button"
          onClick={onSave}
          disabled={saving}
          className="w-full h-11 px-4 bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 text-slate-100 text-sm font-medium rounded-lg inline-flex items-center justify-center gap-2 transition-all duration-150 whitespace-nowrap cursor-pointer disabled:opacity-50"
        >
          {savedNotice ? (
            <>
              <Check className="w-4 h-4 text-emerald-400" />
              Cotización guardada
            </>
          ) : (
            <>
              <Bookmark className="w-4 h-4" />
              {saving ? 'Guardando...' : 'Guardar cotización'}
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
