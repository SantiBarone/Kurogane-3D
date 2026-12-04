import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Plus, X } from 'lucide-react';
import { formatCurrency, getTodayDateString } from '../../../lib/formatters';
import {
  COST_CATEGORIES,
  IVA_PRESETS,
  type CostCategory,
  type NewCostPayload,
  type NewSalePayload,
  type SalePrefill,
} from '../../../types/domain';

export type EntryMode = 'venta' | 'costo';

export interface EditingLedgerItem {
  kind: EntryMode;
  id: string;
  name: string;
  date: string;
  amount: number;
  ivaRate?: number;
  productionCost?: number;
  category?: CostCategory;
  notes: string;
}

interface LedgerEntryFormProps {
  prefillSale: SalePrefill | null;
  editingItem: EditingLedgerItem | null;
  onClearPrefill: () => void;
  onCancelEdit: () => void;
  onSaveSale: (payload: NewSalePayload, editingId: string | null) => Promise<void>;
  onSaveCost: (payload: NewCostPayload, editingId: string | null) => Promise<void>;
}

export function LedgerEntryForm({
  prefillSale,
  editingItem,
  onClearPrefill,
  onCancelEdit,
  onSaveSale,
  onSaveCost,
}: LedgerEntryFormProps) {
  const [entryMode, setEntryMode] = useState<EntryMode>('venta');
  const [name, setName] = useState('');
  const [date, setDate] = useState(getTodayDateString());
  const [amount, setAmount] = useState('');
  const [ivaRate, setIvaRate] = useState<number>(21);
  const [priceIncludesIva, setPriceIncludesIva] = useState<boolean>(true);
  const [productionCost, setProductionCost] = useState('');
  const [category, setCategory] = useState<CostCategory>('Filamento');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const resetForm = () => {
    setName('');
    setDate(getTodayDateString());
    setAmount('');
    setIvaRate(21);
    setPriceIncludesIva(true);
    setProductionCost('');
    setCategory('Filamento');
    setNotes('');
    setFormError(null);
  };

  useEffect(() => {
    if (!prefillSale) return;
    setEntryMode('venta');
    setName(prefillSale.name);
    setDate(getTodayDateString());
    setAmount(String(prefillSale.price));
    setIvaRate(prefillSale.ivaRate);
    setPriceIncludesIva(true);
    setProductionCost(String(prefillSale.productionCost));
    setNotes(prefillSale.notes);
    setFormError(null);
    onClearPrefill();
  }, [prefillSale, onClearPrefill]);

  useEffect(() => {
    if (!editingItem) return;
    setFormError(null);
    setEntryMode(editingItem.kind);
    setName(editingItem.name);
    setDate(editingItem.date);
    setAmount(String(editingItem.amount));
    setNotes(editingItem.notes);
    if (editingItem.kind === 'venta') {
      setIvaRate(editingItem.ivaRate ?? 0);
      setPriceIncludesIva(true);
      setProductionCost(
        editingItem.productionCost ? String(editingItem.productionCost) : ''
      );
    } else {
      setCategory(editingItem.category ?? 'Filamento');
    }
  }, [editingItem]);

  const saleTaxPreview = useMemo(() => {
    const raw = Number(amount);
    if (!Number.isFinite(raw) || raw < 0 || amount === '') {
      return { net: 0, iva: 0, total: 0 };
    }
    if (ivaRate <= 0) {
      return { net: raw, iva: 0, total: raw };
    }
    if (priceIncludesIva) {
      const net = raw / (1 + ivaRate / 100);
      return { net, iva: raw - net, total: raw };
    }
    const iva = raw * (ivaRate / 100);
    return { net: raw, iva, total: raw + iva };
  }, [amount, ivaRate, priceIncludesIva]);

  const handleCancelEdit = () => {
    onCancelEdit();
    resetForm();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedName = name.trim();
    const numericAmount = Number(amount);
    const numericProdCost = Number(productionCost || 0);

    if (!trimmedName) {
      setFormError(
        entryMode === 'venta'
          ? 'Ingresá el nombre de la venta.'
          : 'Ingresá el nombre del costo.'
      );
      return;
    }
    if (!date) {
      setFormError('Seleccioná una fecha válida.');
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount < 0 || amount === '') {
      setFormError('Ingresá un monto válido mayor o igual a 0.');
      return;
    }

    setSubmitting(true);
    try {
      const editingId = editingItem ? editingItem.id : null;
      if (entryMode === 'venta') {
        await onSaveSale(
          {
            name: trimmedName,
            date,
            price: Math.round(saleTaxPreview.total * 100) / 100,
            ivaRate: Math.max(0, ivaRate),
            ivaAmount: Math.round(saleTaxPreview.iva * 100) / 100,
            productionCost: Number.isFinite(numericProdCost)
              ? Math.max(0, numericProdCost)
              : 0,
            notes: notes.trim(),
          },
          editingId
        );
      } else {
        await onSaveCost(
          {
            name: trimmedName,
            date,
            amount: numericAmount,
            category,
            notes: notes.trim(),
          },
          editingId
        );
      }
      onCancelEdit();
      resetForm();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'No se pudo guardar el registro.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const editingId = editingItem?.id ?? null;

  return (
    <section className="bg-[#121824] border border-slate-800/90 rounded-xl p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-[#0B0F17] border border-slate-800 rounded-lg">
          <button
            type="button"
            onClick={() => {
              if (!editingId) setEntryMode('venta');
            }}
            disabled={Boolean(editingId && entryMode !== 'venta')}
            className={`px-4 py-2 text-xs font-medium rounded-md transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
              entryMode === 'venta'
                ? 'bg-orange-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white disabled:opacity-40'
            }`}
          >
            {editingId && entryMode === 'venta'
              ? 'Editando Venta'
              : 'Registrar Venta'}
          </button>
          <button
            type="button"
            onClick={() => {
              if (!editingId) setEntryMode('costo');
            }}
            disabled={Boolean(editingId && entryMode !== 'costo')}
            className={`px-4 py-2 text-xs font-medium rounded-md transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
              entryMode === 'costo'
                ? 'bg-orange-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white disabled:opacity-40'
            }`}
          >
            {editingId && entryMode === 'costo'
              ? 'Editando Costo'
              : 'Registrar Costo'}
          </button>
        </div>

        {editingId && (
          <button
            type="button"
            onClick={handleCancelEdit}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 rounded-lg cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            Cancelar edición
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-4 space-y-1.5">
            <label
              htmlFor="entry-name"
              className="block text-sm font-medium text-slate-300"
            >
              {entryMode === 'venta' ? 'Nombre de la venta' : 'Nombre del costo'}
            </label>
            <input
              id="entry-name"
              type="text"
              maxLength={140}
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={
                entryMode === 'venta'
                  ? 'Ej. Llavero personalizado x10'
                  : 'Ej. Bobina PLA Negro 1kg'
              }
              className="w-full h-11 px-3.5 bg-[#0B0F17] border border-slate-800 focus:border-orange-500 rounded-lg text-sm text-white placeholder:text-slate-500 outline-none transition-colors"
            />
          </div>

          <div className="md:col-span-2 space-y-1.5">
            <label
              htmlFor="entry-date"
              className="block text-sm font-medium text-slate-300"
            >
              Fecha
            </label>
            <input
              id="entry-date"
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full h-11 px-3 bg-[#0B0F17] border border-slate-800 focus:border-orange-500 rounded-lg text-sm font-mono tabular-nums text-white outline-none transition-colors"
            />
          </div>

          <div className="md:col-span-2 space-y-1.5">
            <label
              htmlFor="entry-amount"
              className="block text-sm font-medium text-slate-300"
            >
              {entryMode === 'venta' ? 'Precio ($)' : 'Monto ($)'}
            </label>
            <input
              id="entry-amount"
              type="number"
              min={0}
              step="1"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
              className="w-full h-11 px-3.5 bg-[#0B0F17] border border-slate-800 focus:border-orange-500 rounded-lg text-sm font-mono tabular-nums text-white placeholder:text-slate-500 outline-none transition-colors"
            />
          </div>

          {entryMode === 'venta' ? (
            <>
              <div className="md:col-span-2 space-y-1.5">
                <label
                  htmlFor="entry-iva"
                  className="block text-sm font-medium text-slate-300"
                >
                  IVA (%)
                </label>
                <select
                  id="entry-iva"
                  value={ivaRate}
                  onChange={(e) => setIvaRate(Number(e.target.value))}
                  className="w-full h-11 px-3 bg-[#0B0F17] border border-slate-800 focus:border-orange-500 rounded-lg text-sm font-mono tabular-nums text-white outline-none transition-colors"
                >
                  {IVA_PRESETS.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2 space-y-1.5">
                <label
                  htmlFor="entry-prod-cost"
                  className="block text-sm font-medium text-slate-300"
                >
                  Costo prod. ($)
                </label>
                <input
                  id="entry-prod-cost"
                  type="number"
                  min={0}
                  step="1"
                  value={productionCost}
                  onChange={(e) => setProductionCost(e.target.value)}
                  placeholder="Opcional"
                  className="w-full h-11 px-3.5 bg-[#0B0F17] border border-slate-800 focus:border-orange-500 rounded-lg text-sm font-mono tabular-nums text-white placeholder:text-slate-500 outline-none transition-colors"
                />
              </div>
            </>
          ) : (
            <div className="md:col-span-4 space-y-1.5">
              <label
                htmlFor="entry-category"
                className="block text-sm font-medium text-slate-300"
              >
                Categoría
              </label>
              <select
                id="entry-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as CostCategory)}
                className="w-full h-11 px-3 bg-[#0B0F17] border border-slate-800 focus:border-orange-500 rounded-lg text-sm text-white outline-none transition-colors"
              >
                {COST_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {entryMode === 'venta' && ivaRate > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-4 px-3.5 py-2.5 bg-[#0B0F17] border border-slate-800/80 rounded-lg text-xs">
            <div className="flex items-center gap-3">
              <span className="text-slate-400">Modo de precio:</span>
              <button
                type="button"
                onClick={() => setPriceIncludesIva(true)}
                className={`px-2.5 py-1 rounded transition-colors cursor-pointer ${
                  priceIncludesIva
                    ? 'bg-slate-800 text-white font-medium'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Ya incluye IVA
              </button>
              <button
                type="button"
                onClick={() => setPriceIncludesIva(false)}
                className={`px-2.5 py-1 rounded transition-colors cursor-pointer ${
                  !priceIncludesIva
                    ? 'bg-slate-800 text-white font-medium'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Sumar IVA al precio
              </button>
            </div>

            <div className="font-mono tabular-nums text-slate-300">
              Neto {formatCurrency(saleTaxPreview.net)} + IVA{' '}
              {formatCurrency(saleTaxPreview.iva)} ={' '}
              <span className="text-white font-semibold">
                {formatCurrency(saleTaxPreview.total)}
              </span>
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-end gap-4">
          <div className="flex-1 space-y-1.5">
            <label
              htmlFor="entry-notes"
              className="block text-sm font-medium text-slate-300"
            >
              Notas (opcional)
            </label>
            <input
              id="entry-notes"
              type="text"
              maxLength={300}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Detalle de cliente, color de filamento o proveedor"
              className="w-full h-11 px-3.5 bg-[#0B0F17] border border-slate-800 focus:border-orange-500 rounded-lg text-sm text-white placeholder:text-slate-500 outline-none transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="h-11 px-6 bg-orange-600 hover:bg-orange-500 active:scale-[0.99] text-white text-sm font-medium rounded-lg inline-flex items-center justify-center gap-2 transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            {submitting
              ? 'Guardando...'
              : editingId
                ? 'Guardar cambios'
                : entryMode === 'venta'
                  ? 'Guardar venta'
                  : 'Guardar costo'}
          </button>
        </div>

        {formError && (
          <p className="text-sm text-rose-400" role="alert">
            {formError}
          </p>
        )}
      </form>
    </section>
  );
}
