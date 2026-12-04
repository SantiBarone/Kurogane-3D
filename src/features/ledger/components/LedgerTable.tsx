import { Download, Pencil, Search, Trash2 } from 'lucide-react';
import { LoadingRows } from '../../../components/ui/LoadingRows';
import { formatCurrency } from '../../../lib/formatters';
import type { CostCategory } from '../../../types/domain';

export type FilterType = 'todos' | 'ventas' | 'costos';
export type PeriodFilter = 'mes' | '30d' | 'todo';

export type LedgerRow =
  | {
      kind: 'venta';
      id: string;
      name: string;
      date: string;
      amount: number;
      ivaRate: number;
      ivaAmount: number;
      secondaryAmount: number;
      detail: string;
      notes: string;
      createdAtMs: number;
    }
  | {
      kind: 'costo';
      id: string;
      name: string;
      date: string;
      amount: number;
      category: CostCategory;
      detail: string;
      notes: string;
      createdAtMs: number;
    };

interface LedgerTableProps {
  rows: LedgerRow[];
  loading: boolean;
  searchQuery: string;
  filterType: FilterType;
  periodFilter: PeriodFilter;
  onSearchChange: (q: string) => void;
  onFilterTypeChange: (type: FilterType) => void;
  onPeriodFilterChange: (period: PeriodFilter) => void;
  onExportCsv: () => void;
  onResetFilters: () => void;
  onEditRow: (row: LedgerRow) => void;
  onDeleteRow: (row: LedgerRow) => void;
}

export function LedgerTable({
  rows,
  loading,
  searchQuery,
  filterType,
  periodFilter,
  onSearchChange,
  onFilterTypeChange,
  onPeriodFilterChange,
  onExportCsv,
  onResetFilters,
  onEditRow,
  onDeleteRow,
}: LedgerTableProps) {
  return (
    <section className="bg-[#121824] border border-slate-800/90 rounded-xl p-6 space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar por nombre o nota..."
            className="w-full h-10 pl-10 pr-3.5 bg-[#0B0F17] border border-slate-800 focus:border-orange-500 rounded-lg text-sm text-white placeholder:text-slate-500 outline-none transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-[#0B0F17] border border-slate-800 rounded-lg">
            {(
              [
                { id: 'todos', label: 'Todos' },
                { id: 'ventas', label: 'Ventas' },
                { id: 'costos', label: 'Costos' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onFilterTypeChange(t.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filterType === t.id
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#0B0F17] border border-slate-800 rounded-lg">
            {(
              [
                { id: 'mes', label: 'Este mes' },
                { id: '30d', label: '30 días' },
                { id: 'todo', label: 'Todo' },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onPeriodFilterChange(p.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  periodFilter === p.id
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onExportCsv}
            disabled={rows.length === 0}
            className="h-9 px-3.5 bg-[#0B0F17] hover:bg-slate-800 border border-slate-800 text-xs font-medium text-slate-300 hover:text-white rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar CSV
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingRows count={4} />
      ) : rows.length === 0 ? (
        <div className="py-12 text-center border border-dashed border-slate-800 rounded-lg space-y-3">
          <p className="text-sm text-slate-400">
            No hay registros que coincidan con el filtro actual.
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="px-4 py-2 text-xs font-medium bg-orange-600 hover:bg-orange-500 text-white rounded-lg transition-colors cursor-pointer"
          >
            Registrar primera venta
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400 font-medium">
                <th className="py-2.5 pr-4">Fecha</th>
                <th className="py-2.5 px-4">Concepto</th>
                <th className="py-2.5 px-4">Tipo</th>
                <th className="py-2.5 px-4">Detalle / IVA</th>
                <th className="py-2.5 px-4 text-right">Importe</th>
                <th className="py-2.5 pl-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-sm">
              {rows.map((row) => (
                <tr
                  key={`${row.kind}-${row.id}`}
                  className="hover:bg-slate-800/30 transition-colors"
                >
                  <td className="py-3 pr-4 font-mono tabular-nums text-xs text-slate-400 whitespace-nowrap">
                    {row.date}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-100">{row.name}</div>
                    {row.notes && (
                      <div className="text-xs text-slate-400 truncate max-w-xs">
                        {row.notes}
                      </div>
                    )}
                  </td>
                  <td
                    className={`py-3 px-4 text-xs font-medium whitespace-nowrap ${
                      row.kind === 'venta'
                        ? 'text-emerald-400'
                        : 'text-rose-400'
                    }`}
                  >
                    {row.kind === 'venta' ? 'Ingreso · Venta' : 'Egreso · Costo'}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-400 font-mono tabular-nums whitespace-nowrap">
                    {row.detail}
                  </td>
                  <td
                    className={`py-3 px-4 text-right font-mono tabular-nums font-medium whitespace-nowrap ${
                      row.kind === 'venta'
                        ? 'text-emerald-400'
                        : 'text-rose-400'
                    }`}
                  >
                    {row.kind === 'venta' ? '+' : '-'}
                    {formatCurrency(row.amount)}
                  </td>
                  <td className="py-3 pl-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEditRow(row)}
                        aria-label={`Editar ${row.name}`}
                        className="p-1.5 text-slate-400 hover:text-white rounded-md transition-colors cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteRow(row)}
                        aria-label={`Eliminar ${row.name}`}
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
