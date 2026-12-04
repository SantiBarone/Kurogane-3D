import { useMemo, useState } from 'react';
import {
  downloadCsvFile,
  formatCurrency,
  getTodayDateString,
} from '../../lib/formatters';
import type {
  CostRecord,
  NewCostPayload,
  NewSalePayload,
  SalePrefill,
  SaleRecord,
} from '../../types/domain';
import {
  LedgerEntryForm,
  type EditingLedgerItem,
} from './components/LedgerEntryForm';
import { LedgerSummaryStrip } from './components/LedgerSummaryStrip';
import {
  LedgerTable,
  type FilterType,
  type LedgerRow,
  type PeriodFilter,
} from './components/LedgerTable';

interface LedgerPageProps {
  sales: SaleRecord[];
  costs: CostRecord[];
  loading: boolean;
  prefillSale: SalePrefill | null;
  onClearPrefill: () => void;
  onAddSale: (payload: NewSalePayload) => Promise<void>;
  onUpdateSale: (id: string, payload: NewSalePayload) => Promise<void>;
  onDeleteSale: (id: string) => Promise<void>;
  onAddCost: (payload: NewCostPayload) => Promise<void>;
  onUpdateCost: (id: string, payload: NewCostPayload) => Promise<void>;
  onDeleteCost: (id: string) => Promise<void>;
}

export function LedgerPage({
  sales,
  costs,
  loading,
  prefillSale,
  onClearPrefill,
  onAddSale,
  onUpdateSale,
  onDeleteSale,
  onAddCost,
  onUpdateCost,
  onDeleteCost,
}: LedgerPageProps) {
  const [editingItem, setEditingItem] = useState<EditingLedgerItem | null>(
    null
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<FilterType>('todos');
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>('todo');

  const filteredRows = useMemo(() => {
    const now = new Date();
    const currentMonthPrefix = `${now.getFullYear()}-${String(
      now.getMonth() + 1
    ).padStart(2, '0')}`;
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 86400000)
      .toISOString()
      .slice(0, 10);

    const combined: LedgerRow[] = [
      ...sales.map((s) => {
        const parts: string[] = [];
        if (s.ivaRate > 0) {
          parts.push(`IVA ${s.ivaRate}% (${formatCurrency(s.ivaAmount)})`);
        }
        if (s.productionCost > 0) {
          parts.push(`Prod. ${formatCurrency(s.productionCost)}`);
        }
        return {
          kind: 'venta' as const,
          id: s.id,
          name: s.name,
          date: s.date,
          amount: s.price,
          ivaRate: s.ivaRate,
          ivaAmount: s.ivaAmount,
          secondaryAmount: s.productionCost,
          detail: parts.length > 0 ? parts.join(' · ') : 'Venta directa',
          notes: s.notes,
          createdAtMs: s.createdAtMs,
        };
      }),
      ...costs.map((c) => ({
        kind: 'costo' as const,
        id: c.id,
        name: c.name,
        date: c.date,
        amount: c.amount,
        category: c.category,
        detail: c.category,
        notes: c.notes,
        createdAtMs: c.createdAtMs,
      })),
    ];

    const q = searchQuery.trim().toLowerCase();

    return combined
      .filter((row) => {
        if (filterType === 'ventas' && row.kind !== 'venta') return false;
        if (filterType === 'costos' && row.kind !== 'costo') return false;
        if (periodFilter === 'mes' && !row.date.startsWith(currentMonthPrefix))
          return false;
        if (periodFilter === '30d' && row.date < thirtyDaysAgo) return false;
        if (q) {
          const hay = `${row.name} ${row.detail} ${row.notes}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) =>
        b.date !== a.date
          ? b.date.localeCompare(a.date)
          : b.createdAtMs - a.createdAtMs
      );
  }, [sales, costs, filterType, periodFilter, searchQuery]);

  const summary = useMemo(() => {
    let totalSales = 0;
    let totalIva = 0;
    let totalCosts = 0;
    for (const row of filteredRows) {
      if (row.kind === 'venta') {
        totalSales += row.amount;
        totalIva += row.ivaAmount;
        totalCosts += row.secondaryAmount;
      } else {
        totalCosts += row.amount;
      }
    }
    return {
      totalSales,
      totalIva,
      totalCosts,
      netProfit: totalSales - totalIva - totalCosts,
    };
  }, [filteredRows]);

  const handleEditRow = (row: LedgerRow) => {
    if (row.kind === 'venta') {
      setEditingItem({
        kind: 'venta',
        id: row.id,
        name: row.name,
        date: row.date,
        amount: row.amount,
        ivaRate: row.ivaRate,
        productionCost: row.secondaryAmount,
        notes: row.notes,
      });
    } else {
      setEditingItem({
        kind: 'costo',
        id: row.id,
        name: row.name,
        date: row.date,
        amount: row.amount,
        category: row.category,
        notes: row.notes,
      });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteRow = (row: LedgerRow) => {
    if (row.kind === 'venta') {
      void onDeleteSale(row.id);
    } else {
      void onDeleteCost(row.id);
    }
  };

  const handleExportCsv = () => {
    const header = [
      'Fecha',
      'Tipo',
      'Nombre',
      'Detalle/Categoría',
      'Neto',
      'IVA %',
      'IVA $',
      'Total',
      'Costo Producción',
      'Notas',
    ];
    const dataRows = filteredRows.map((row) => {
      const net = row.kind === 'venta' ? row.amount - row.ivaAmount : row.amount;
      return [
        row.date,
        row.kind === 'venta' ? 'Venta' : 'Costo',
        row.name,
        row.detail,
        net.toFixed(2),
        row.kind === 'venta' ? String(row.ivaRate) : '0',
        row.kind === 'venta' ? row.ivaAmount.toFixed(2) : '0',
        row.amount.toFixed(2),
        row.kind === 'venta' ? String(row.secondaryAmount) : '0',
        row.notes,
      ];
    });
    downloadCsvFile(`kurogane-cuentas-${getTodayDateString()}.csv`, [
      header,
      ...dataRows,
    ]);
  };

  return (
    <div className="space-y-6 animate-view-enter">
      <LedgerSummaryStrip
        totalSales={summary.totalSales}
        totalIva={summary.totalIva}
        totalCosts={summary.totalCosts}
        netProfit={summary.netProfit}
      />

      <LedgerEntryForm
        prefillSale={prefillSale}
        editingItem={editingItem}
        onClearPrefill={onClearPrefill}
        onCancelEdit={() => setEditingItem(null)}
        onSaveSale={async (payload, editingId) => {
          if (editingId) await onUpdateSale(editingId, payload);
          else await onAddSale(payload);
        }}
        onSaveCost={async (payload, editingId) => {
          if (editingId) await onUpdateCost(editingId, payload);
          else await onAddCost(payload);
        }}
      />

      <LedgerTable
        rows={filteredRows}
        loading={loading}
        searchQuery={searchQuery}
        filterType={filterType}
        periodFilter={periodFilter}
        onSearchChange={setSearchQuery}
        onFilterTypeChange={setFilterType}
        onPeriodFilterChange={setPeriodFilter}
        onExportCsv={handleExportCsv}
        onResetFilters={() => {
          setFilterType('todos');
          setPeriodFilter('todo');
          setSearchQuery('');
          document.getElementById('entry-name')?.focus();
        }}
        onEditRow={handleEditRow}
        onDeleteRow={handleDeleteRow}
      />
    </div>
  );
}
