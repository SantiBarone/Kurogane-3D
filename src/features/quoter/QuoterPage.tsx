import { useMemo, useState } from 'react';
import { formatDuration } from '../../lib/formatters';
import {
  MATERIAL_PRESETS,
  type NewQuotePayload,
  type ProductPrefill,
  type QuoteInput,
  type QuoteRecord,
  type SalePrefill,
} from '../../types/domain';
import { QuoterForm } from './components/QuoterForm';
import { QuoterSummary } from './components/QuoterSummary';
import { SavedQuotesTable } from './components/SavedQuotesTable';
import { calculateQuote, DEFAULT_QUOTE_INPUT } from './utils/quoteCalculator';

interface QuoterPageProps {
  quotes: QuoteRecord[];
  loading: boolean;
  onSaveQuote: (quote: NewQuotePayload) => Promise<void>;
  onDeleteQuote: (id: string) => Promise<void>;
  onRegisterAsSale: (prefill: SalePrefill) => void;
  onPublishToStore: (prefill: ProductPrefill) => void;
}

export function QuoterPage({
  quotes,
  loading,
  onSaveQuote,
  onDeleteQuote,
  onRegisterAsSale,
  onPublishToStore,
}: QuoterPageProps) {
  const [input, setInput] = useState<QuoteInput>(DEFAULT_QUOTE_INPUT);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const breakdown = useMemo(() => calculateQuote(input), [input]);

  const handleFieldChange = <K extends keyof QuoteInput>(
    field: K,
    value: QuoteInput[K]
  ) => {
    setInput((prev) => ({ ...prev, [field]: value }));
  };

  const handleMaterialSelect = (presetId: string) => {
    const found = MATERIAL_PRESETS.find((m) => m.id === presetId);
    if (!found) return;
    setInput((prev) => ({
      ...prev,
      material: found.id,
      filamentPricePerKg: found.defaultPricePerKg,
    }));
  };

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await onSaveQuote({
        name:
          input.name.trim() || `Pieza ${input.material} (${input.weightGrams}g)`,
        material: input.material,
        weightGrams: input.weightGrams,
        filamentPricePerKg: input.filamentPricePerKg,
        wastePercent: input.wastePercent,
        printMinutes: breakdown.totalMinutes,
        machineRatePerHour: input.machineRatePerHour,
        extraCost: input.extraCost,
        failurePercent: input.failurePercent,
        marginPercent: input.marginPercent,
        ivaPercent: input.ivaPercent,
        commissionPercent: input.commissionPercent,
        quantity: input.quantity,
        totalCost: breakdown.batchTotalCost,
        suggestedPrice: breakdown.batchFinalPrice,
      });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  const handleLoadQuote = (q: QuoteRecord) => {
    setInput({
      name: q.name,
      material: q.material,
      weightGrams: q.weightGrams,
      filamentPricePerKg: q.filamentPricePerKg,
      wastePercent: q.wastePercent,
      printHours: Math.floor(q.printMinutes / 60),
      printMinutesOnly: q.printMinutes % 60,
      machineRatePerHour: q.machineRatePerHour,
      extraCost: q.extraCost,
      failurePercent: q.failurePercent,
      marginPercent: q.marginPercent,
      ivaPercent: q.ivaPercent ?? 0,
      commissionPercent: q.commissionPercent ?? 0,
      quantity: q.quantity ?? 1,
    });
  };

  const handleSendToSale = () => {
    const baseName =
      input.name.trim() || `Impresión ${input.material} (${input.weightGrams}g)`;
    const fullName =
      input.quantity > 1 ? `${baseName} ×${input.quantity}` : baseName;
    onRegisterAsSale({
      name: fullName,
      price: Math.round(breakdown.batchFinalPrice),
      ivaRate: input.ivaPercent,
      ivaAmount: Math.round(breakdown.batchIvaAmount),
      productionCost: Math.round(breakdown.batchTotalCost),
      notes: `${input.material} · ${input.weightGrams}g · ${formatDuration(
        breakdown.totalMinutes
      )}${input.ivaPercent > 0 ? ` · IVA ${input.ivaPercent}%` : ''}`,
    });
  };

  const handleSendToStore = () => {
    const baseName =
      input.name.trim() || `Pieza ${input.material} (${input.weightGrams}g)`;
    onPublishToStore({
      title: baseName,
      description: `Impresión 3D de precisión en ${input.material}. Peso aproximado ${input.weightGrams}g · tiempo estimado ${formatDuration(
        breakdown.totalMinutes
      )}.`,
      material: input.material,
      price: Math.round(breakdown.suggestedPrice),
      productionCost: Math.round(breakdown.totalCost),
      weightGrams: input.weightGrams,
      printMinutes: breakdown.totalMinutes,
    });
  };

  return (
    <div className="space-y-8 animate-view-enter">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <QuoterForm
          input={input}
          onChangeField={handleFieldChange}
          onSelectMaterial={handleMaterialSelect}
          onReset={() => setInput(DEFAULT_QUOTE_INPUT)}
        />
        <QuoterSummary
          input={input}
          breakdown={breakdown}
          saving={saving}
          savedNotice={savedNotice}
          onSave={() => void handleSave()}
          onRegisterAsSale={handleSendToSale}
          onPublishToStore={handleSendToStore}
        />
      </div>

      <SavedQuotesTable
        quotes={quotes}
        loading={loading}
        onLoadQuote={handleLoadQuote}
        onDeleteQuote={(id) => void onDeleteQuote(id)}
        onRegisterAsSale={onRegisterAsSale}
        onPublishToStore={onPublishToStore}
      />
    </div>
  );
}
