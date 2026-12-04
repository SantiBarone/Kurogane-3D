import { Trash2 } from 'lucide-react';
import { LoadingRows } from '../../../components/ui/LoadingRows';
import { formatCurrency, formatDuration } from '../../../lib/formatters';
import type {
  ProductPrefill,
  QuoteRecord,
  SalePrefill,
} from '../../../types/domain';

interface SavedQuotesTableProps {
  quotes: QuoteRecord[];
  loading: boolean;
  onLoadQuote: (quote: QuoteRecord) => void;
  onDeleteQuote: (id: string) => void;
  onRegisterAsSale: (prefill: SalePrefill) => void;
  onPublishToStore: (prefill: ProductPrefill) => void;
}

export function SavedQuotesTable({
  quotes,
  loading,
  onLoadQuote,
  onDeleteQuote,
  onRegisterAsSale,
  onPublishToStore,
}: SavedQuotesTableProps) {
  return (
    <section className="bg-[#121824] border border-slate-800/90 rounded-xl p-6 space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-white">
            Cotizaciones guardadas
          </h3>
          <p className="text-xs text-slate-400">
            Cargá cualquier cálculo anterior para editarlo o convertirlo en
            venta.
          </p>
        </div>
        <span className="text-xs font-mono tabular-nums text-slate-400">
          {quotes.length} guardadas
        </span>
      </div>

      {loading ? (
        <LoadingRows count={3} />
      ) : quotes.length === 0 ? (
        <div className="py-8 text-center border border-dashed border-slate-800 rounded-lg">
          <p className="text-sm text-slate-400">
            Todavía no guardaste cotizaciones. Calculá una pieza arriba y hacé
            clic en Guardar cotización.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400 font-medium">
                <th className="py-2.5 pr-4">Pieza</th>
                <th className="py-2.5 px-4">Detalle</th>
                <th className="py-2.5 px-4 text-right">Costo prod.</th>
                <th className="py-2.5 px-4 text-right">Precio final</th>
                <th className="py-2.5 pl-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-sm">
              {quotes.map((q) => (
                <tr
                  key={q.id}
                  className="hover:bg-slate-800/30 transition-colors"
                >
                  <td className="py-3 pr-4 font-medium text-slate-100">
                    {q.name}
                    {q.quantity > 1 ? ` ×${q.quantity}` : ''}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-400 font-mono tabular-nums whitespace-nowrap">
                    {q.material} · {q.weightGrams}g ·{' '}
                    {formatDuration(q.printMinutes)}
                    {q.ivaPercent > 0 ? ` · IVA ${q.ivaPercent}%` : ''}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-300 whitespace-nowrap">
                    {formatCurrency(q.totalCost)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-white whitespace-nowrap">
                    {formatCurrency(q.suggestedPrice)}
                  </td>
                  <td className="py-3 pl-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onLoadQuote(q)}
                        className="px-2.5 py-1 text-xs font-medium text-slate-300 hover:text-white bg-slate-800/70 hover:bg-slate-800 rounded-md transition-colors cursor-pointer"
                      >
                        Cargar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const qty = q.quantity || 1;
                          const ivaRate = q.ivaPercent || 0;
                          const net =
                            ivaRate > 0
                              ? q.suggestedPrice / (1 + ivaRate / 100)
                              : q.suggestedPrice;
                          const ivaAmount = q.suggestedPrice - net;
                          onRegisterAsSale({
                            name: qty > 1 ? `${q.name} ×${qty}` : q.name,
                            price: Math.round(q.suggestedPrice),
                            ivaRate,
                            ivaAmount: Math.round(ivaAmount),
                            productionCost: Math.round(q.totalCost),
                            notes: `${q.material} · ${q.weightGrams}g · ${formatDuration(
                              q.printMinutes
                            )}${ivaRate > 0 ? ` · IVA ${ivaRate}%` : ''}`,
                          });
                        }}
                        className="px-2.5 py-1 text-xs font-medium text-orange-300 hover:text-white bg-orange-600/20 hover:bg-orange-600 rounded-md transition-colors cursor-pointer"
                      >
                        Vender
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const qty = Math.max(1, q.quantity || 1);
                          onPublishToStore({
                            title: q.name,
                            description: `Pieza impresa en 3D con ${q.material}. Peso aproximado ${q.weightGrams}g.`,
                            material: q.material,
                            price: Math.round(q.suggestedPrice / qty),
                            productionCost: Math.round(q.totalCost / qty),
                            weightGrams: q.weightGrams,
                            printMinutes: q.printMinutes,
                          });
                        }}
                        className="px-2.5 py-1 text-xs font-medium text-sky-300 hover:text-white bg-sky-600/20 hover:bg-sky-600 rounded-md transition-colors cursor-pointer"
                      >
                        Publicar
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteQuote(q.id)}
                        aria-label={`Eliminar cotización ${q.name}`}
                        className="p-1.5 text-slate-400 hover:text-rose-400 rounded-md transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
