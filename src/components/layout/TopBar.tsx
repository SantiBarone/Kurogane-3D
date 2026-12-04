import { Plus, Sparkles, Store } from 'lucide-react';
import type { AppView, WorkspaceSection } from '../../types/domain';

interface TopBarProps {
  activeSection: WorkspaceSection;
  onSelectSection: (section: WorkspaceSection) => void;
  onNavigateView: (view: AppView) => void;
}

const SECTION_LABELS: Record<WorkspaceSection, string> = {
  quoter: 'Cotizador 3D',
  publications: 'Publicaciones E-commerce',
  ledger: 'Cuentas',
  analytics: 'Analítica',
};

const NAV_TABS: { id: WorkspaceSection; label: string }[] = [
  { id: 'quoter', label: 'Cotizador' },
  { id: 'publications', label: 'Publicaciones' },
  { id: 'ledger', label: 'Cuentas' },
  { id: 'analytics', label: 'Analítica' },
];

export function TopBar({
  activeSection,
  onSelectSection,
  onNavigateView,
}: TopBarProps) {
  return (
    <header className="h-16 px-4 sm:px-6 border-b border-slate-800/90 bg-[#080B11]/90 backdrop-blur-md flex items-center justify-between gap-4 sticky top-0 z-20">
      <div className="flex items-center gap-2 text-sm whitespace-nowrap shrink-0">
        <button
          type="button"
          onClick={() => onNavigateView('landing')}
          className="lg:hidden font-display font-bold text-white cursor-pointer"
        >
          Kurogane <span className="text-orange-400">3D</span>
        </button>
        <span className="hidden lg:inline text-slate-400">Taller Privado</span>
        <span className="hidden lg:inline text-slate-600">/</span>
        <span className="hidden lg:inline font-medium text-white">
          {SECTION_LABELS[activeSection]}
        </span>
      </div>

      <nav
        className="flex items-center gap-3 sm:gap-5 text-xs sm:text-sm font-medium overflow-x-auto"
        aria-label="Navegación del panel"
      >
        {NAV_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onSelectSection(tab.id)}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeSection === tab.id
                ? 'border-orange-500 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => onNavigateView('landing')}
          className="lg:hidden p-2 rounded-lg bg-[#121824] border border-slate-800 text-slate-300 hover:text-white cursor-pointer"
          title="Ir al Landing"
        >
          <Sparkles className="w-4 h-4 text-orange-400" />
        </button>

        <button
          type="button"
          onClick={() => onNavigateView('store')}
          className="px-3 py-2 text-xs font-medium bg-[#121824] hover:bg-[#192233] border border-slate-800 text-slate-200 rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
        >
          <Store className="w-3.5 h-3.5 text-orange-400" />
          <span className="hidden sm:inline">Tienda</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectSection('ledger')}
          className="px-3.5 py-2 text-xs font-medium bg-orange-600 hover:bg-orange-500 text-white rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Nueva venta</span>
        </button>
      </div>
    </header>
  );
}
