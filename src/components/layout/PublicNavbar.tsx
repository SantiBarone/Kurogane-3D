import { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Calculator,
  ChevronDown,
  LayoutDashboard,
  Megaphone,
  Menu,
  ShoppingBag,
  Sparkles,
  Store,
  X,
} from 'lucide-react';
import type { AppView, WorkspaceSection } from '../../types/domain';
import { BrandLogo } from '../ui/BrandLogo';

interface PublicNavbarProps {
  activeView: AppView;
  cartCount: number;
  onNavigateView: (view: AppView) => void;
  onOpenDashboardSection: (section: WorkspaceSection) => void;
  onOpenCart: () => void;
  onJumpToSection?: (sectionId: string) => void;
}

const DASHBOARD_LINKS: {
  id: WorkspaceSection;
  label: string;
  desc: string;
  icon: typeof Calculator;
}[] = [
  {
    id: 'quoter',
    label: 'Cotizador 3D',
    desc: 'Costos, margen e IVA',
    icon: Calculator,
  },
  {
    id: 'publications',
    label: 'Publicaciones',
    desc: 'Crear y gestionar tienda',
    icon: Megaphone,
  },
  {
    id: 'ledger',
    label: 'Cuentas',
    desc: 'Registro de ventas y costos',
    icon: BookOpen,
  },
  {
    id: 'analytics',
    label: 'Analítica',
    desc: 'Rentabilidad y métricas',
    icon: BarChart3,
  },
];

export function PublicNavbar({
  activeView,
  cartCount,
  onNavigateView,
  onOpenDashboardSection,
  onOpenCart,
  onJumpToSection,
}: PublicNavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dashMenuOpen, setDashMenuOpen] = useState(false);

  const handleAnchor = (sectionId: string) => {
    setMobileOpen(false);
    if (activeView !== 'landing') {
      onNavigateView('landing');
      setTimeout(() => {
        document
          .getElementById(sectionId)
          ?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else if (onJumpToSection) {
      onJumpToSection(sectionId);
    } else {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#080B11]/85 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => {
            setMobileOpen(false);
            onNavigateView('landing');
          }}
          className="text-left cursor-pointer focus:outline-none"
          aria-label="Ir al inicio de Kurogane 3D"
        >
          <BrandLogo showTagline size="md" />
        </button>

        {/* Desktop Nav */}
        <nav
          className="hidden md:flex items-center gap-1.5 text-sm font-medium"
          aria-label="Menú principal"
        >
          <button
            type="button"
            onClick={() => onNavigateView('landing')}
            className={`px-3.5 py-2 rounded-lg transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
              activeView === 'landing'
                ? 'bg-white/[0.07] text-white'
                : 'text-slate-300 hover:text-white hover:bg-white/[0.04]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-orange-400" />
            Inicio
          </button>

          <button
            type="button"
            onClick={() => onNavigateView('store')}
            className={`px-3.5 py-2 rounded-lg transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
              activeView === 'store'
                ? 'bg-orange-500/15 text-orange-300 border border-orange-500/30'
                : 'text-slate-300 hover:text-white hover:bg-white/[0.04]'
            }`}
          >
            <Store className="w-3.5 h-3.5" />
            Tienda
          </button>

          <button
            type="button"
            onClick={() => handleAnchor('capacidades')}
            className="px-3.5 py-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/[0.04] transition-colors cursor-pointer"
          >
            Servicios
          </button>

          <button
            type="button"
            onClick={() => handleAnchor('proceso')}
            className="px-3.5 py-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/[0.04] transition-colors cursor-pointer"
          >
            Proceso
          </button>

          {/* Private Dashboard Dropdown */}
          <div
            className="relative"
            onMouseEnter={() => setDashMenuOpen(true)}
            onMouseLeave={() => setDashMenuOpen(false)}
          >
            <button
              type="button"
              onClick={() => setDashMenuOpen((prev) => !prev)}
              className="px-3.5 py-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/[0.04] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              aria-expanded={dashMenuOpen}
            >
              <LayoutDashboard className="w-3.5 h-3.5 text-slate-400" />
              Dashboard
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${
                  dashMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {dashMenuOpen && (
              <div className="absolute right-0 top-full pt-2 w-64 z-40">
                <div className="bg-[#101623] border border-slate-800 rounded-xl shadow-2xl p-2 space-y-1">
                  <div className="px-3 py-1.5 text-[11px] font-mono uppercase tracking-wider text-slate-500">
                    Panel Privado del Taller
                  </div>
                  {DASHBOARD_LINKS.map(({ id, label, desc, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setDashMenuOpen(false);
                        onOpenDashboardSection(id);
                      }}
                      className="w-full flex items-start gap-3 px-3 py-2 rounded-lg text-left hover:bg-white/[0.05] transition-colors cursor-pointer group"
                    >
                      <Icon className="w-4 h-4 text-orange-400 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-xs font-semibold text-slate-100 group-hover:text-white">
                          {label}
                        </p>
                        <p className="text-[11px] text-slate-400">{desc}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenCart}
            className="relative px-3 py-2 rounded-lg bg-[#121824] hover:bg-[#192131] border border-slate-800 text-slate-200 hover:text-white text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
            aria-label="Abrir carrito"
          >
            <ShoppingBag className="w-4 h-4 text-orange-400" />
            <span className="hidden sm:inline">Carrito</span>
            {cartCount > 0 && (
              <span className="min-w-5 h-5 px-1.5 rounded-full bg-orange-600 text-white text-[11px] font-mono font-semibold inline-flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onOpenDashboardSection('quoter')}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold transition-colors cursor-pointer shadow-[0_0_20px_rgba(234,88,12,0.28)]"
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            Panel privado
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-lg bg-[#121824] border border-slate-800 text-slate-300 hover:text-white cursor-pointer"
            aria-label="Abrir menú"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-800/90 bg-[#0B0F17] px-4 py-4 space-y-4 animate-view-enter">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onNavigateView('landing');
              }}
              className={`px-3 py-2.5 rounded-lg text-sm font-medium text-left inline-flex items-center gap-2 cursor-pointer ${
                activeView === 'landing'
                  ? 'bg-orange-600/15 text-orange-300 border border-orange-500/30'
                  : 'bg-[#121824] text-slate-200 border border-slate-800'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              Inicio
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onNavigateView('store');
              }}
              className={`px-3 py-2.5 rounded-lg text-sm font-medium text-left inline-flex items-center gap-2 cursor-pointer ${
                activeView === 'store'
                  ? 'bg-orange-600/15 text-orange-300 border border-orange-500/30'
                  : 'bg-[#121824] text-slate-200 border border-slate-800'
              }`}
            >
              <Store className="w-4 h-4" />
              Tienda
            </button>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => handleAnchor('capacidades')}
              className="flex-1 px-3 py-2 rounded-lg text-xs font-medium bg-[#121824] border border-slate-800 text-slate-300 text-center cursor-pointer"
            >
              Servicios
            </button>
            <button
              type="button"
              onClick={() => handleAnchor('proceso')}
              className="flex-1 px-3 py-2 rounded-lg text-xs font-medium bg-[#121824] border border-slate-800 text-slate-300 text-center cursor-pointer"
            >
              Proceso
            </button>
          </div>

          <div className="pt-2 border-t border-slate-800/80 space-y-2">
            <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500 px-1">
              Dashboard Privado
            </p>
            <div className="grid grid-cols-2 gap-2">
              {DASHBOARD_LINKS.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenDashboardSection(id);
                  }}
                  className="px-3 py-2.5 rounded-lg bg-[#121824] border border-slate-800 text-xs font-medium text-slate-200 hover:border-orange-500/40 flex items-center gap-2 cursor-pointer"
                >
                  <Icon className="w-3.5 h-3.5 text-orange-400" />
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
