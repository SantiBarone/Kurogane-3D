import type { QuoteBreakdown, QuoteInput } from '../../../types/domain';

export const DEFAULT_QUOTE_INPUT: QuoteInput = {
  name: '',
  material: 'PLA',
  weightGrams: 85,
  filamentPricePerKg: 22000,
  wastePercent: 5,
  printHours: 3,
  printMinutesOnly: 30,
  machineRatePerHour: 450,
  extraCost: 0,
  failurePercent: 5,
  marginPercent: 100,
  ivaPercent: 21,
  commissionPercent: 0,
  quantity: 1,
};

function clampNonNegative(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return value;
}

export function calculateQuote(input: QuoteInput): QuoteBreakdown {
  const weightGrams = clampNonNegative(input.weightGrams);
  const filamentPricePerKg = clampNonNegative(input.filamentPricePerKg);
  const wastePercent = clampNonNegative(input.wastePercent);
  const printHours = clampNonNegative(input.printHours);
  const printMinutesOnly = clampNonNegative(input.printMinutesOnly);
  const machineRatePerHour = clampNonNegative(input.machineRatePerHour);
  const extraCost = clampNonNegative(input.extraCost);
  const failurePercent = clampNonNegative(input.failurePercent);
  const marginPercent = clampNonNegative(input.marginPercent);
  const ivaPercent = Math.min(100, clampNonNegative(input.ivaPercent));
  const commissionPercent = Math.min(
    95,
    clampNonNegative(input.commissionPercent)
  );
  const quantity = Math.max(1, Math.round(clampNonNegative(input.quantity)));

  const effectiveWeightGrams = weightGrams * (1 + wastePercent / 100);
  const filamentCost = (effectiveWeightGrams / 1000) * filamentPricePerKg;

  const totalMinutes = printHours * 60 + printMinutesOnly;
  const timeCost = (totalMinutes / 60) * machineRatePerHour;

  const baseCost = filamentCost + timeCost + extraCost;
  const riskCost = baseCost * (failurePercent / 100);
  const totalCost = baseCost + riskCost;

  const profit = totalCost * (marginPercent / 100);
  const netPriceNoIva = totalCost + profit;

  const subtotalWithCommission =
    commissionPercent > 0
      ? netPriceNoIva / (1 - commissionPercent / 100)
      : netPriceNoIva;
  const commissionCost = subtotalWithCommission - netPriceNoIva;

  const ivaAmount = subtotalWithCommission * (ivaPercent / 100);
  const suggestedPrice = subtotalWithCommission + ivaAmount;

  const batchTotalCost = totalCost * quantity;
  const batchIvaAmount = ivaAmount * quantity;
  const batchFinalPrice = suggestedPrice * quantity;
  const batchProfit = profit * quantity;

  const realMarginOnSalePercent =
    subtotalWithCommission > 0 ? (profit / subtotalWithCommission) * 100 : 0;

  const pricePerGram = weightGrams > 0 ? suggestedPrice / weightGrams : 0;

  return {
    effectiveWeightGrams,
    totalMinutes,
    filamentCost,
    timeCost,
    extraCost,
    riskCost,
    totalCost,
    profit,
    netPriceNoIva,
    commissionCost,
    subtotalWithCommission,
    ivaAmount,
    suggestedPrice,
    batchTotalCost,
    batchIvaAmount,
    batchFinalPrice,
    batchProfit,
    realMarginOnSalePercent,
    pricePerGram,
  };
}
