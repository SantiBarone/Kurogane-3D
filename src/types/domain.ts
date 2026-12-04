export type AppView = 'landing' | 'store' | 'dashboard';

export type WorkspaceSection =
  | 'quoter'
  | 'publications'
  | 'ledger'
  | 'analytics';

export type CostCategory =
  | 'Filamento'
  | 'Electricidad'
  | 'Repuestos'
  | 'Insumos'
  | 'Otros';

export const COST_CATEGORIES: readonly CostCategory[] = [
  'Filamento',
  'Electricidad',
  'Repuestos',
  'Insumos',
  'Otros',
];

export type ProductCategory =
  | 'Decoración'
  | 'Gaming & Setup'
  | 'Accesorios'
  | 'Repuestos'
  | 'Figuras'
  | 'Personalizado';

export const PRODUCT_CATEGORIES: readonly ProductCategory[] = [
  'Decoración',
  'Gaming & Setup',
  'Accesorios',
  'Repuestos',
  'Figuras',
  'Personalizado',
];

export type ProductAvailability =
  | 'En stock'
  | 'A pedido'
  | 'Edición limitada';

export const PRODUCT_AVAILABILITIES: readonly ProductAvailability[] = [
  'En stock',
  'A pedido',
  'Edición limitada',
];

export interface MaterialPreset {
  id: string;
  label: string;
  defaultPricePerKg: number;
}

export const MATERIAL_PRESETS: readonly MaterialPreset[] = [
  { id: 'PLA', label: 'PLA', defaultPricePerKg: 22000 },
  { id: 'PETG', label: 'PETG', defaultPricePerKg: 26000 },
  { id: 'ABS', label: 'ABS', defaultPricePerKg: 25000 },
  { id: 'TPU', label: 'TPU', defaultPricePerKg: 34000 },
  { id: 'Personalizado', label: 'Personalizado', defaultPricePerKg: 28000 },
];

export const IVA_PRESETS: readonly { label: string; value: number }[] = [
  { label: 'Sin IVA', value: 0 },
  { label: '10.5%', value: 10.5 },
  { label: '21%', value: 21 },
];

export interface QuoteInput {
  name: string;
  material: string;
  weightGrams: number;
  filamentPricePerKg: number;
  wastePercent: number;
  printHours: number;
  printMinutesOnly: number;
  machineRatePerHour: number;
  extraCost: number;
  failurePercent: number;
  marginPercent: number;
  ivaPercent: number;
  commissionPercent: number;
  quantity: number;
}

export interface QuoteBreakdown {
  effectiveWeightGrams: number;
  totalMinutes: number;
  filamentCost: number;
  timeCost: number;
  extraCost: number;
  riskCost: number;
  totalCost: number;
  profit: number;
  netPriceNoIva: number;
  commissionCost: number;
  subtotalWithCommission: number;
  ivaAmount: number;
  suggestedPrice: number;
  batchTotalCost: number;
  batchIvaAmount: number;
  batchFinalPrice: number;
  batchProfit: number;
  realMarginOnSalePercent: number;
  pricePerGram: number;
}

export interface QuoteRecord {
  id: string;
  userId: string;
  name: string;
  material: string;
  weightGrams: number;
  filamentPricePerKg: number;
  wastePercent: number;
  printMinutes: number;
  machineRatePerHour: number;
  extraCost: number;
  failurePercent: number;
  marginPercent: number;
  ivaPercent: number;
  commissionPercent: number;
  quantity: number;
  totalCost: number;
  suggestedPrice: number;
  createdAtMs: number;
}

export interface SaleRecord {
  id: string;
  userId: string;
  name: string;
  date: string;
  price: number;
  ivaRate: number;
  ivaAmount: number;
  productionCost: number;
  notes: string;
  createdAtMs: number;
}

export interface CostRecord {
  id: string;
  userId: string;
  name: string;
  date: string;
  amount: number;
  category: CostCategory;
  notes: string;
  createdAtMs: number;
}

export interface ProductRecord {
  id: string;
  userId: string;
  title: string;
  description: string;
  category: ProductCategory;
  material: string;
  price: number;
  productionCost: number;
  weightGrams: number;
  printMinutes: number;
  leadTime: string;
  availability: ProductAvailability;
  colors: string[];
  imageUrl: string;
  badge: string;
  published: boolean;
  featured: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface NewProductPayload {
  title: string;
  description: string;
  category: ProductCategory;
  material: string;
  price: number;
  productionCost: number;
  weightGrams: number;
  printMinutes: number;
  leadTime: string;
  availability: ProductAvailability;
  colors: string[];
  imageUrl: string;
  badge: string;
  published: boolean;
  featured: boolean;
}

export interface ProductPrefill {
  title: string;
  description: string;
  material: string;
  price: number;
  productionCost: number;
  weightGrams: number;
  printMinutes: number;
}

export interface CartItem {
  productId: string;
  color: string;
  quantity: number;
}

export type OrderDeliveryMethod = 'Retiro en taller' | 'Envío a domicilio';
export type StoreOrderStatus = 'Pendiente' | 'Registrado en cuentas';

export interface StoreOrderItem {
  productId: string;
  title: string;
  material: string;
  color: string;
  quantity: number;
  unitPrice: number;
  unitCost: number;
}

export interface StoreOrder {
  id: string;
  customerName: string;
  customerContact: string;
  deliveryMethod: OrderDeliveryMethod;
  notes: string;
  items: StoreOrderItem[];
  total: number;
  totalCost: number;
  status: StoreOrderStatus;
  createdAtMs: number;
}

export interface SalePrefill {
  name: string;
  price: number;
  ivaRate: number;
  ivaAmount: number;
  productionCost: number;
  notes: string;
}

export interface NewSalePayload {
  name: string;
  date: string;
  price: number;
  ivaRate: number;
  ivaAmount: number;
  productionCost: number;
  notes?: string;
}

export interface NewCostPayload {
  name: string;
  date: string;
  amount: number;
  category: CostCategory;
  notes?: string;
}

export interface NewQuotePayload {
  name: string;
  material: string;
  weightGrams: number;
  filamentPricePerKg: number;
  wastePercent: number;
  printMinutes: number;
  machineRatePerHour: number;
  extraCost: number;
  failurePercent: number;
  marginPercent: number;
  ivaPercent: number;
  commissionPercent: number;
  quantity: number;
  totalCost: number;
  suggestedPrice: number;
}
