import {
  BarChart3,
  BookOpen,
  Calculator,
  LogIn,
  LogOut,
  Megaphone,
  Sparkles,
  Store,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { AppView, WorkspaceSection } from '../../types/domain';
import { BrandLogo } from '../ui/BrandLogo';

interface SidebarProps {
  activeSection: WorkspaceSection;
  onSelectSection: (section: WorkspaceSection) => void;
  onNavigateView: (view: AppView) => void;
  publishedCount: number;
  pendingOrdersCount: number;
  user: User | null;
  authReady: boolean;
  authError: string | null;
  onLogin: () => void;
  onLogout: () => void;
}

const NAV_ITEMS: {
  id: WorkspaceSection;
  label: string;
  icon: typeof Calculator;
}[] = [
  { id: 'quoter', label: 'Cotizador', icon: Calculator },
  { id: 'publications', label: 'Publicaciones', icon: Megaphone },
  { id: 'ledger', label: 'Cuentas', icon: BookOpen },
  { id: 'analytics', label: 'Analítica', icon: BarChart3 },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  onNavigateView,
  publishedCount,
  pendingOrdersCount,
  user,
  authReady,
  authError,
  onLogin,
  onLogout,
}: SidebarProps) {
  return (
    <aside className="hidden lg:flex w-64 shrink-0 flex-col justify-between bg-[#0C111B] border-r border-slate-800/90 p-5">
      <div className="space-y-7">
        <button
          type="button"
          onClick={() => onNavigateView('landing')}
          className="px-1 text-left cursor-pointer"
          aria-label="Volver al inicio"
        >
          <BrandLogo showTagline size="md" />
        </button>

        <div className="space-y-2">
          <p className="px-3 text-[11px] font-mono uppercase tracking-wider text-slate-500">
            Dashboard Privado
          </p>
          <nav className="space-y-1" aria-label="Herramientas">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activeSection === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectSection(id)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-sm font-medium rounded-lg transition-all duration-150 whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-orange-600/15 text-orange-400 border border-orange-500/25'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/40 border border-transparent'
                  }`}
                >
                  <span className="inline-flex items-center gap-3">
                    <Icon className="w-4 h-4 shrink-0" />
                    {label}
                  </span>
                  {id === 'publications' && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-mono">
                      <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                        {publishedCount}
                      </span>
                      {pendingOrdersCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-orange-600 text-white">
                          {pendingOrdersCount}
                        </span>
                      )}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 pt-4 border-t border-slate-800/80">
          <p className="px-3 text-[11px] font-mono uppercase tracking-wider text-slate-500">
            Sitio Público
          </p>
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => onNavigateView('landing')}
              className="w-full flex items-center gap-3 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/40 rounded-lg transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-orange-400" />
              Ir al Landing
            </button>
            <button
              type="button"
              onClick={() => onNavigateView('store')}
              className="w-full flex items-center gap-3 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/40 rounded-lg transition-colors cursor-pointer"
            >
              <Store className="w-3.5 h-3.5 text-sky-400" />
              Ver Tienda E-commerce
            </button>
          </div>
        </div>
      </div>

      <div className="pt-4 border-t border-slate-800/80 space-y-3">
        {authReady && user ? (
          <div className="space-y-2.5">
            <div className="px-2">
              <p className="text-xs font-medium text-slate-200 truncate">
                {user.displayName || 'Cuenta sincronizada'}
              </p>
              <p className="text-xs text-slate-400 truncate">{user.email}</p>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white bg-slate-800/60 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Cerrar sesión
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="px-2 text-xs text-slate-400 leading-relaxed">
              Modo local activo. Conectá Google para sincronizar en la nube.
            </p>
            <button
              type="button"
              onClick={onLogin}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              Conectar Google
            </button>
          </div>
        )}
        {authError && (
          <p className="px-2 text-xs text-rose-400">{authError}</p>
        )}
      </div>
    </aside>
  );
}
