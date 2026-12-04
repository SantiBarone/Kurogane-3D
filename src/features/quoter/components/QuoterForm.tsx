import { RotateCcw } from 'lucide-react';
import {
  IVA_PRESETS,
  MATERIAL_PRESETS,
  type QuoteInput,
} from '../../../types/domain';

interface QuoterFormProps {
  input: QuoteInput;
  onChangeField: <K extends keyof QuoteInput>(
    field: K,
    value: QuoteInput[K]
  ) => void;
  onSelectMaterial: (materialId: string) => void;
  onReset: () => void;
}

export function QuoterForm({
  input,
  onChangeField,
  onSelectMaterial,
  onReset,
}: QuoterFormProps) {
  return (
    <section className="lg:col-span-7 bg-[#121824] border border-slate-800/90 rounded-xl p-6 space-y-6">
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
        <div>
          <h2 className="text-lg font-semibold text-white tracking-tight">
            Parámetros de impresión
          </h2>
          <p className="text-sm text-slate-400">
            Calculá peso, filamento, tiempo de máquina, margen e IVA al instante.
          </p>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-slate-800/60 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Restablecer
        </button>
      </div>

      {/* Product Name & Quantity */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="sm:col-span-3 space-y-2">
          <label
            htmlFor="quote-name"
            className="block text-sm font-medium text-slate-300"
          >
            Nombre de la pieza o proyecto
          </label>
          <input
            id="quote-name"
            type="text"
            maxLength={140}
            value={input.name}
            onChange={(e) => onChangeField('name', e.target.value)}
            placeholder="Ej. Soporte auricular modular"
            className="w-full h-11 px-3.5 bg-[#0B0F17] border border-slate-800 focus:border-orange-500 rounded-lg text-sm text-white placeholder:text-slate-500 outline-none transition-colors"
          />
        </div>

        <div className="space-y-2">
          <label
            htmlFor="quote-qty"
            className="block text-sm font-medium text-slate-300"
          >
            Cantidad (u.)
          </label>
          <input
            id="quote-qty"
            type="number"
            min={1}
            step="1"
            value={input.quantity}
            onChange={(e) =>
              onChangeField(
                'quantity',
                Math.max(1, Math.round(Number(e.target.value) || 1))
              )
            }
            className="w-full h-11 px-3.5 bg-[#0B0F17] border border-slate-800 focus:border-orange-500 rounded-lg text-sm font-mono tabular-nums text-white outline-none transition-colors"
          />
        </div>
      </div>

      {/* Material Presets */}
      <div className="space-y-2.5">
        <span className="block text-sm font-medium text-slate-300">
          Tipo de filamento
        </span>
        <div className="flex flex-wrap gap-1.5 p-1 bg-[#0B0F17] border border-slate-800 rounded-lg">
          {MATERIAL_PRESETS.map((preset) => {
            const active = input.material === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectMaterial(preset.id)}
                className={`flex-1 min-w-[82px] px-3 py-2 text-xs font-medium rounded-md transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-orange-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Weight & Filament Price */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="space-y-2">
          <label
            htmlFor="quote-weight"
            className="block text-sm font-medium text-slate-300"
          >
            Peso (gramos)
          </label>
          <input
            id="quote-weight"
            type="number"
            min={0}
            step="1"
            value={input.weightGrams || ''}
            onChange={(e) =>
              onChangeField('weightGrams', Number(e.target.value) || 0)
            }
            className="w-full h-11 px-3.5 bg-[#0B0F17] border border-slate-800 focus:border-orange-500 rounded-lg text-sm font-mono tabular-nums text-white outline-none transition-colors"
          />
        </div>

        <div className="space-y-2">
          <label
            htmlFor="quote-kg-price"
            className="block text-sm font-medium text-slate-300"
          >
            Valor filamento ($/kg)
          </label>
          <input
            id="quote-kg-price"
            type="number"
            min={0}
            step="100"
            value={input.filamentPricePerKg || ''}
            onChange={(e) =>
              onChangeField('filamentPricePerKg', Number(e.target.value) || 0)
            }
            className="w-full h-11 px-3.5 bg-[#0B0F17] border border-slate-800 focus:border-orange-500 rounded-lg text-sm font-mono tabular-nums text-white outline-none transition-colors"
          />
        </div>

        <div className="space-y-2">
          <label
            htmlFor="quote-waste"
            className="block text-sm font-medium text-slate-300"
          >
            Desperdicio / soportes (%)
          </label>
          <input
            id="quote-waste"
            type="number"
            min={0}
            max={200}
            step="1"
            value={input.wastePercent}
            onChange={(e) =>
              onChangeField('wastePercent', Number(e.target.value) || 0)
            }
            className="w-full h-11 px-3.5 bg-[#0B0F17] border border-slate-800 focus:border-orange-500 rounded-lg text-sm font-mono tabular-nums text-white outline-none transition-colors"
          />
        </div>
      </div>

      {/* Print Time & Machine Rate */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-800/80">
        <div className="space-y-2">
          <label
            htmlFor="quote-hours"
            className="block text-sm font-medium text-slate-300"
          >
            Tiempo (horas)
          </label>
          <input
            id="quote-hours"
            type="number"
            min={0}
            step="1"
            value={input.printHours}
            onChange={(e) =>
              onChangeField(
                'printHours',
                Math.max(0, Number(e.target.value) || 0)
              )
            }
            className="w-full h-11 px-3.5 bg-[#0B0F17] border border-slate-800 focus:border-orange-500 rounded-lg text-sm font-mono tabular-nums text-white outline-none transition-colors"
          />
        </div>

        <div className="space-y-2">
          <label
            htmlFor="quote-minutes"
            className="block text-sm font-medium text-slate-300"
          >
            Minutos
          </label>
          <input
            id="quote-minutes"
            type="number"
            min={0}
            max={59}
            step="1"
            value={input.printMinutesOnly}
            onChange={(e) =>
              onChangeField(
                'printMinutesOnly',
                Math.min(59, Math.max(0, Number(e.target.value) || 0))
              )
            }
            className="w-full h-11 px-3.5 bg-[#0B0F17] border border-slate-800 focus:border-orange-500 rounded-lg text-sm font-mono tabular-nums text-white outline-none transition-colors"
          />
        </div>

        <div className="space-y-2">
          <label
            htmlFor="quote-rate"
            className="block text-sm font-medium text-slate-300"
          >
            Costo máquina ($/hora)
          </label>
          <input
            id="quote-rate"
            type="number"
            min={0}
            step="50"
            value={input.machineRatePerHour}
            onChange={(e) =>
              onChangeField('machineRatePerHour', Number(e.target.value) || 0)
            }
            className="w-full h-11 px-3.5 bg-[#0B0F17] border border-slate-800 focus:border-orange-500 rounded-lg text-sm font-mono tabular-nums text-white outline-none transition-colors"
          />
        </div>
      </div>

      {/* Extras, Failure & Profit Margin */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-800/80">
        <div className="space-y-2">
          <label
            htmlFor="quote-extra"
            className="block text-sm font-medium text-slate-300"
          >
            Insumos extra ($)
          </label>
          <input
            id="quote-extra"
            type="number"
            min={0}
            step="50"
            value={input.extraCost}
            onChange={(e) =>
              onChangeField('extraCost', Number(e.target.value) || 0)
            }
            className="w-full h-11 px-3.5 bg-[#0B0F17] border border-slate-800 focus:border-orange-500 rounded-lg text-sm font-mono tabular-nums text-white outline-none transition-colors"
          />
        </div>

        <div className="space-y-2">
          <label
            htmlFor="quote-failure"
            className="block text-sm font-medium text-slate-300"
          >
            Margen de falla (%)
          </label>
          <input
            id="quote-failure"
            type="number"
            min={0}
            max={100}
            step="1"
            value={input.failurePercent}
            onChange={(e) =>
              onChangeField('failurePercent', Number(e.target.value) || 0)
            }
            className="w-full h-11 px-3.5 bg-[#0B0F17] border border-slate-800 focus:border-orange-500 rounded-lg text-sm font-mono tabular-nums text-white outline-none transition-colors"
          />
        </div>

        <div className="space-y-2">
          <label
            htmlFor="quote-margin"
            className="block text-sm font-medium text-slate-300"
          >
            Ganancia (%)
          </label>
          <input
            id="quote-margin"
            type="number"
            min={0}
            max={2000}
            step="5"
            value={input.marginPercent}
            onChange={(e) =>
              onChangeField('marginPercent', Number(e.target.value) || 0)
            }
            className="w-full h-11 px-3.5 bg-[#0B0F17] border border-slate-800 focus:border-orange-500 rounded-lg text-sm font-mono tabular-nums text-white outline-none transition-colors"
          />
        </div>
      </div>

      {/* IVA & Payment Commission */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-800/80">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="quote-iva"
              className="block text-sm font-medium text-slate-300"
            >
              IVA (%)
            </label>
            <div className="flex items-center gap-1">
              {IVA_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => onChangeField('ivaPercent', preset.value)}
                  className={`px-2 py-0.5 text-[11px] font-mono tabular-nums rounded border transition-colors cursor-pointer whitespace-nowrap ${
                    input.ivaPercent === preset.value
                      ? 'bg-orange-600/20 border-orange-500 text-orange-300'
                      : 'bg-[#0B0F17] border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
          <input
            id="quote-iva"
            type="number"
            min={0}
            max={100}
            step="0.5"
            value={input.ivaPercent}
            onChange={(e) =>
              onChangeField('ivaPercent', Number(e.target.value) || 0)
            }
            className="w-full h-11 px-3.5 bg-[#0B0F17] border border-slate-800 focus:border-orange-500 rounded-lg text-sm font-mono tabular-nums text-white outline-none transition-colors"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="quote-commission"
              className="block text-sm font-medium text-slate-300"
            >
              Comisión de cobro (%)
            </label>
            <div className="flex items-center gap-1">
              {[0, 4.5, 6.5].map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => onChangeField('commissionPercent', rate)}
                  className={`px-2 py-0.5 text-[11px] font-mono tabular-nums rounded border transition-colors cursor-pointer whitespace-nowrap ${
                    input.commissionPercent === rate
                      ? 'bg-orange-600/20 border-orange-500 text-orange-300'
                      : 'bg-[#0B0F17] border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {rate === 0 ? 'Efectivo' : `${rate}%`}
                </button>
              ))}
            </div>
          </div>
          <input
            id="quote-commission"
            type="number"
            min={0}
            max={90}
            step="0.5"
            value={input.commissionPercent}
            onChange={(e) =>
              onChangeField('commissionPercent', Number(e.target.value) || 0)
            }
            className="w-full h-11 px-3.5 bg-[#0B0F17] border border-slate-800 focus:border-orange-500 rounded-lg text-sm font-mono tabular-nums text-white outline-none transition-colors"
          />
        </div>
      </div>

      {/* Quick Margin Shortcuts */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <span className="text-xs text-slate-400">
          Atajos de margen sobre costo:
        </span>
        <div className="flex items-center gap-1.5">
          {[50, 100, 150, 200, 300].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => onChangeField('marginPercent', m)}
              className={`px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                input.marginPercent === m
                  ? 'bg-orange-600/20 border-orange-500 text-orange-300'
                  : 'bg-[#0B0F17] border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              +{m}%
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
