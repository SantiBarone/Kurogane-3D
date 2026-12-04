import {
  COST_CATEGORIES,
  type CostRecord,
  type SaleRecord,
} from '../../../types/domain';

export type AnalyticsRange = '7d' | '30d' | '6m' | 'todo';

export interface ChartBucket {
  key: string;
  label: string;
  sales: number;
  iva: number;
  costs: number;
  net: number;
  cumulativeNet: number;
}

export interface AnalyticsMetrics {
  totalRevenue: number;
  totalIva: number;
  netRevenue: number;
  productionCosts: number;
  operatingCosts: number;
  totalCosts: number;
  netProfit: number;
  marginPercent: number;
  avgTicket: number;
  salesCount: number;
}

export interface DonutSegment {
  label: string;
  amount: number;
  pct: number;
  color: string;
  dashArray: string;
  dashOffset: number;
}

export interface TopProductItem {
  name: string;
  count: number;
  revenue: number;
  iva: number;
  cost: number;
}

const DONUT_COLORS = [
  '#F97316',
  '#38BDF8',
  '#F59E0B',
  '#F43F5E',
  '#A78BFA',
  '#10B981',
  '#94A3B8',
];

export function getCutoffDate(range: AnalyticsRange): string {
  const now = new Date();
  if (range === '7d') {
    return new Date(now.getTime() - 7 * 86400000).toISOString().slice(0, 10);
  }
  if (range === '30d') {
    return new Date(now.getTime() - 30 * 86400000).toISOString().slice(0, 10);
  }
  if (range === '6m') {
    const d = new Date(now);
    d.setMonth(d.getMonth() - 6);
    return d.toISOString().slice(0, 10);
  }
  return '';
}

export function computeAnalyticsMetrics(
  sales: SaleRecord[],
  costs: CostRecord[]
): AnalyticsMetrics {
  const totalRevenue = sales.reduce((acc, s) => acc + s.price, 0);
  const totalIva = sales.reduce((acc, s) => acc + s.ivaAmount, 0);
  const netRevenue = totalRevenue - totalIva;
  const productionCosts = sales.reduce((acc, s) => acc + s.productionCost, 0);
  const operatingCosts = costs.reduce((acc, c) => acc + c.amount, 0);
  const totalCosts = productionCosts + operatingCosts;
  const netProfit = netRevenue - totalCosts;
  const marginPercent = netRevenue > 0 ? (netProfit / netRevenue) * 100 : 0;
  const avgTicket = sales.length > 0 ? totalRevenue / sales.length : 0;

  return {
    totalRevenue,
    totalIva,
    netRevenue,
    productionCosts,
    operatingCosts,
    totalCosts,
    netProfit,
    marginPercent,
    avgTicket,
    salesCount: sales.length,
  };
}

export function buildChartBuckets(
  sales: SaleRecord[],
  costs: CostRecord[],
  range: AnalyticsRange
): ChartBucket[] {
  const groupByMonth = range === '6m' || range === 'todo';
  const map = new Map<string, Omit<ChartBucket, 'net' | 'cumulativeNet'>>();

  const ensureBucket = (key: string) => {
    let existing = map.get(key);
    if (!existing) {
      existing = {
        key,
        label: groupByMonth ? key : key.slice(5),
        sales: 0,
        iva: 0,
        costs: 0,
      };
      map.set(key, existing);
    }
    return existing;
  };

  for (const s of sales) {
    const key = groupByMonth ? s.date.slice(0, 7) : s.date;
    const b = ensureBucket(key);
    b.sales += s.price;
    b.iva += s.ivaAmount;
    b.costs += s.productionCost;
  }

  for (const c of costs) {
    const key = groupByMonth ? c.date.slice(0, 7) : c.date;
    const b = ensureBucket(key);
    b.costs += c.amount;
  }

  const sorted = Array.from(map.values())
    .sort((a, b) => a.key.localeCompare(b.key))
    .slice(-14);

  let running = 0;
  return sorted.map((b) => {
    const net = b.sales - b.iva - b.costs;
    running += net;
    return { ...b, net, cumulativeNet: running };
  });
}

export function buildDonutBreakdown(
  costs: CostRecord[],
  productionCosts: number,
  totalIva: number
): { total: number; radius: number; segments: DonutSegment[] } {
  const raw: { label: string; amount: number }[] = [];
  if (productionCosts > 0) {
    raw.push({ label: 'Producción directa', amount: productionCosts });
  }
  for (const cat of COST_CATEGORIES) {
    const sum = costs
      .filter((c) => c.category === cat)
      .reduce((acc, c) => acc + c.amount, 0);
    if (sum > 0) raw.push({ label: cat, amount: sum });
  }
  if (totalIva > 0) {
    raw.push({ label: 'IVA facturado', amount: totalIva });
  }

  const sorted = raw.sort((a, b) => b.amount - a.amount);
  const total = sorted.reduce((acc, item) => acc + item.amount, 0);
  const radius = 64;
  const circumference = 2 * Math.PI * radius;

  let offset = 0;
  const segments: DonutSegment[] = sorted.map((item, idx) => {
    const pct = total > 0 ? (item.amount / total) * 100 : 0;
    const dash = (pct / 100) * circumference;
    const seg: DonutSegment = {
      ...item,
      pct,
      color: DONUT_COLORS[idx % DONUT_COLORS.length],
      dashArray: `${dash} ${circumference - dash}`,
      dashOffset: -offset,
    };
    offset += dash;
    return seg;
  });

  return { total, radius, segments };
}

export function computeTopProducts(sales: SaleRecord[]): TopProductItem[] {
  const byName = new Map<string, TopProductItem>();
  for (const s of sales) {
    const key = s.name.trim().toLowerCase();
    const prev = byName.get(key) ?? {
      name: s.name,
      count: 0,
      revenue: 0,
      iva: 0,
      cost: 0,
    };
    prev.count += 1;
    prev.revenue += s.price;
    prev.iva += s.ivaAmount;
    prev.cost += s.productionCost;
    byName.set(key, prev);
  }
  return Array.from(byName.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 6);
}
