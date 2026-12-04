import {
  ArrowRight,
  Box,
  Calculator,
  Cpu,
  Flame,
  Layers,
  Lock,
  Megaphone,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Wrench,
} from 'lucide-react';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { ProductVisual } from '../../components/ui/ProductVisual';
import { formatCurrency } from '../../lib/formatters';
import type {
  AppView,
  ProductRecord,
  WorkspaceSection,
} from '../../types/domain';

interface LandingPageProps {
  products: ProductRecord[];
  onNavigateView: (view: AppView) => void;
  onOpenDashboardSection: (section: WorkspaceSection) => void;
  onSelectProduct: (product: ProductRecord) => void;
  onAddToCart: (product: ProductRecord) => void;
}

const CAPABILITIES = [
  {
    icon: Cpu,
    title: 'Prototipado & Ingeniería',
    desc: 'Piezas funcionales con tolerancias calibradas en PETG y ABS para pruebas reales, mecanismos y carcasas.',
    tag: 'Precisión ±0.15 mm',
  },
  {
    icon: Layers,
    title: 'Series Cortas & Repuestos',
    desc: 'Producción bajo demanda de lotes pequeños, soportes industriales y repuestos difíciles de conseguir.',
    tag: 'Repetibilidad',
  },
  {
    icon: Sparkles,
    title: 'Diseño, Setup & Deco',
    desc: 'Luminarias paramétricas, organizadores modulares, accesorios gaming y coleccionables con acabado limpio.',
    tag: 'Estética Kurogane',
  },
  {
    icon: Wrench,
    title: 'Materiales Seleccionados',
    desc: 'Trabajamos con PLA+, PETG, ABS y TPU flexible según resistencia térmica, impacto o flexibilidad.',
    tag: 'PLA · PETG · ABS · TPU',
  },
];

const PROCESS_STEPS = [
  {
    step: '01',
    title: 'Elegí o envianos tu idea',
    desc: 'Seleccioná una pieza de nuestra tienda o traé tu archivo STL, boceto o medida necesaria.',
  },
  {
    step: '02',
    title: 'Cotización & Forja 3D',
    desc: 'Calculamos peso, material y tiempo exacto en el taller para fabricar cada capa con precisión.',
  },
  {
    step: '03',
    title: 'Control & Entrega',
    desc: 'Inspección dimensional, limpieza de soportes y despacho rápido o retiro coordinado.',
  },
];

export function LandingPage({
  products,
  onNavigateView,
  onOpenDashboardSection,
  onSelectProduct,
  onAddToCart,
}: LandingPageProps) {
  const published = products.filter((p) => p.published);
  const featuredList = published.filter((p) => p.featured);
  const showcaseProducts = (
    featuredList.length > 0 ? featuredList : published
  ).slice(0, 3);

  return (
    <div className="animate-view-enter">
      {/* HERO */}
      <section className="relative overflow-hidden border-b border-white/[0.06]">
        <div className="absolute inset-0 kurogane-grid-bg pointer-events-none" />
        <div className="absolute inset-0 kurogane-ember-glow pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-orange-500/10 border border-orange-500/25 text-orange-300 text-xs font-mono tracking-wider uppercase">
              <Flame className="w-3.5 h-3.5 text-orange-400" />
              Estudio & Taller de Impresión 3D
            </div>

            <div className="space-y-3">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-display font-extrabold tracking-tight text-white leading-[1.04]">
                Kurogane <span className="text-orange-400">3D</span>
              </h1>
              <p className="text-xl sm:text-2xl font-display font-semibold text-slate-200 tracking-tight">
                “Ideas que toman forma”
              </p>
            </div>

            <p className="text-base sm:text-lg text-slate-400 max-w-2xl leading-relaxed">
              Convertimos bocetos, modelos digitales y necesidades reales en
              objetos sólidos de alta precisión. Explorá nuestra tienda de
              piezas listas para fabricar o administrá cotizaciones,
              publicaciones y cuentas desde el panel privado.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigateView('store')}
                className="px-6 py-3.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-sm font-semibold inline-flex items-center gap-2 transition-all shadow-[0_0_28px_rgba(234,88,12,0.32)] cursor-pointer"
              >
                <Store className="w-4 h-4" />
                Explorar Tienda E-commerce
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onOpenDashboardSection('quoter')}
                className="px-5 py-3.5 rounded-xl bg-[#121824] hover:bg-[#192233] border border-slate-700/90 text-slate-100 text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Calculator className="w-4 h-4 text-orange-400" />
                Ir al Dashboard Privado
              </button>
            </div>

            <div className="pt-4 grid grid-cols-3 gap-4 max-w-lg border-t border-white/[0.07]">
              <div>
                <p className="text-xl sm:text-2xl font-mono font-semibold text-white tabular-nums">
                  {published.length}
                </p>
                <p className="text-xs text-slate-400">Piezas en catálogo</p>
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-mono font-semibold text-orange-400 tabular-nums">
                  0.12mm
                </p>
                <p className="text-xs text-slate-400">Detalle mínimo</p>
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-mono font-semibold text-white tabular-nums">
                  4+
                </p>
                <p className="text-xs text-slate-400">Polímeros técnicos</p>
              </div>
            </div>
          </div>

          {/* Right: Forge Precision Card */}
          <div className="lg:col-span-5">
            <div className="relative rounded-2xl bg-[#0F1522]/95 border border-slate-800 p-6 shadow-2xl space-y-5">
              <div className="flex items-center justify-between border-b border-slate-800/90 pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-xs font-mono uppercase tracking-wider text-slate-300">
                    Kurogane Forge · En línea
                  </span>
                </div>
                <span className="text-[11px] font-mono text-orange-300 bg-orange-500/10 border border-orange-500/25 px-2.5 py-0.5 rounded-md">
                  FDM / Precisión
                </span>
              </div>

              <div className="rounded-xl bg-[#090D15] border border-slate-800/80 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400">
                    Accesos rápidos del ecosistema
                  </span>
                  <Box className="w-4 h-4 text-orange-400" />
                </div>

                <div className="grid grid-cols-1 gap-2.5">
                  <button
                    type="button"
                    onClick={() => onNavigateView('store')}
                    className="w-full p-3 rounded-lg bg-[#121927] hover:bg-[#172033] border border-slate-800 hover:border-orange-500/40 flex items-center justify-between text-left transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center gap-3">
                      <ShoppingBag className="w-4 h-4 text-orange-400" />
                      <div>
                        <p className="text-sm font-medium text-white">
                          Tienda Kurogane 3D
                        </p>
                        <p className="text-xs text-slate-400">
                          {published.length} productos publicados disponibles
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-orange-400 transition-colors" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenDashboardSection('publications')}
                    className="w-full p-3 rounded-lg bg-[#121927] hover:bg-[#172033] border border-slate-800 hover:border-orange-500/40 flex items-center justify-between text-left transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center gap-3">
                      <Megaphone className="w-4 h-4 text-sky-400" />
                      <div>
                        <p className="text-sm font-medium text-white">
                          Publicar desde Dashboard
                        </p>
                        <p className="text-xs text-slate-400">
                          Creá y editá piezas del e-commerce al instante
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-sky-400 transition-colors" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenDashboardSection('quoter')}
                    className="w-full p-3 rounded-lg bg-[#121927] hover:bg-[#172033] border border-slate-800 hover:border-orange-500/40 flex items-center justify-between text-left transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center gap-3">
                      <Calculator className="w-4 h-4 text-emerald-400" />
                      <div>
                        <p className="text-sm font-medium text-white">
                          Cotizador y Cuentas Privadas
                        </p>
                        <p className="text-xs text-slate-400">
                          Peso, tiempo de impresión, ventas y analítica
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-emerald-400 transition-colors" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
                <span>PLA+ · PETG · ABS · TPU</span>
                <span className="text-slate-300">Kurogane 3D</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CAPABILITIES */}
      <section id="capacidades" className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div className="space-y-1.5">
            <span className="text-xs font-mono uppercase tracking-widest text-orange-400">
              Capacidades de fabricación
            </span>
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-white">
              Precisión industrial en cada capa
            </h2>
          </div>
          <p className="text-sm text-slate-400 max-w-md">
            Combinamos diseño paramétrico, filamentos técnicos y control de
            costos transparente para piezas duraderas.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {CAPABILITIES.map(({ icon: Icon, title, desc, tag }) => (
            <article
              key={title}
              className="bg-[#0F1522] border border-slate-800/90 hover:border-orange-500/35 rounded-xl p-5 space-y-3 transition-colors"
            >
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-lg bg-orange-500/10 border border-orange-500/25 flex items-center justify-center text-orange-400">
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-mono text-slate-400 bg-slate-800/70 px-2 py-0.5 rounded">
                  {tag}
                </span>
              </div>
              <h3 className="text-base font-semibold text-white">{title}</h3>
              <p className="text-sm text-slate-400 leading-relaxed">{desc}</p>
            </article>
          ))}
        </div>
      </section>

      {/* FEATURED STORE SHOWCASE */}
      <section className="border-y border-white/[0.06] bg-[#0B101A]/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1.5">
              <span className="text-xs font-mono uppercase tracking-widest text-orange-400">
                Catálogo E-commerce
              </span>
              <h2 className="text-2xl sm:text-3xl font-display font-bold text-white">
                Piezas destacadas de la tienda
              </h2>
              <p className="text-sm text-slate-400">
                Publicadas directamente desde nuestro dashboard de producción.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigateView('store')}
              className="px-4 py-2.5 rounded-lg bg-[#141C2B] hover:bg-[#1B2538] border border-slate-700 text-sm font-medium text-white inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              Ver toda la tienda
              <ArrowRight className="w-4 h-4 text-orange-400" />
            </button>
          </div>

          {showcaseProducts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-800 p-10 text-center space-y-3">
              <p className="text-sm text-slate-400">
                Todavía no hay publicaciones activas en la tienda.
              </p>
              <button
                type="button"
                onClick={() => onOpenDashboardSection('publications')}
                className="px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold cursor-pointer"
              >
                Crear primera publicación en el Dashboard
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {showcaseProducts.map((product) => (
                <article
                  key={product.id}
                  className="group bg-[#101624] border border-slate-800/90 hover:border-orange-500/45 rounded-2xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5"
                >
                  <div
                    onClick={() => onSelectProduct(product)}
                    className="relative cursor-pointer"
                  >
                    <ProductVisual
                      title={product.title}
                      imageUrl={product.imageUrl}
                      category={product.category}
                      material={product.material}
                      className="h-48"
                    />
                    {product.badge && (
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-[#080B11]/85 border border-orange-500/35 text-[11px] font-medium text-orange-300 backdrop-blur-xs">
                        {product.badge}
                      </span>
                    )}
                    <span className="absolute top-3 right-3 px-2 py-1 rounded-md bg-[#080B11]/85 border border-slate-700 text-[11px] font-mono text-slate-300 backdrop-blur-xs">
                      {product.material}
                    </span>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                        <span>{product.category}</span>
                        <span className="font-mono">{product.leadTime}</span>
                      </div>
                      <h3
                        onClick={() => onSelectProduct(product)}
                        className="text-base font-semibold text-white group-hover:text-orange-300 transition-colors cursor-pointer"
                      >
                        {product.title}
                      </h3>
                      <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                        {product.description}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-lg font-mono font-semibold text-white tabular-nums">
                          {formatCurrency(product.price)}
                        </p>
                        <p className="text-[11px] text-emerald-400">
                          {product.availability}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => onAddToCart(product)}
                        className="px-3.5 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        Agregar
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* PROCESS */}
      <section id="proceso" className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="text-center max-w-2xl mx-auto space-y-2 mb-10">
          <span className="text-xs font-mono uppercase tracking-widest text-orange-400">
            Flujo Kurogane
          </span>
          <h2 className="text-2xl sm:text-3xl font-display font-bold text-white">
            Del archivo digital a tus manos
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PROCESS_STEPS.map((item) => (
            <div
              key={item.step}
              className="bg-[#0F1522] border border-slate-800/90 rounded-xl p-6 space-y-3"
            >
              <span className="inline-block text-xs font-mono font-semibold text-orange-400 bg-orange-500/10 border border-orange-500/25 px-2.5 py-1 rounded-md">
                PASO {item.step}
              </span>
              <h3 className="text-lg font-semibold text-white">{item.title}</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* PRIVATE DASHBOARD CTA BANNER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
        <div className="rounded-2xl bg-gradient-to-r from-[#131A29] via-[#101725] to-[#1A1412] border border-slate-800 p-8 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-mono text-orange-300">
              <Lock className="w-3.5 h-3.5" />
              Área Privada de Gestión
            </div>
            <h2 className="text-2xl font-display font-bold text-white">
              Cotizá, publicá en tu tienda y controlá tus cuentas
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Accedé al dashboard del taller para calcular costos por gramo y
              hora de máquina, crear nuevas publicaciones para el e-commerce en
              un clic y analizar tu ganancia neta real.
            </p>
          </div>

          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onOpenDashboardSection('publications')}
              className="px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Megaphone className="w-4 h-4" />
              Crear Publicación
            </button>
            <button
              type="button"
              onClick={() => onOpenDashboardSection('quoter')}
              className="px-4 py-2.5 rounded-xl bg-[#0B0F17] hover:bg-slate-900 border border-slate-700 text-slate-100 text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Abrir Taller
            </button>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-white/[0.06] bg-[#070A0F]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <BrandLogo showTagline size="md" />
            <p className="text-xs text-slate-500 max-w-sm">
              Kurogane 3D — Ideas que toman forma. Diseño, impresión 3D y
              gestión integral de taller.
            </p>
          </div>

          <div className="flex flex-wrap gap-5 text-xs font-medium text-slate-400">
            <button
              type="button"
              onClick={() => onNavigateView('landing')}
              className="hover:text-white cursor-pointer"
            >
              Inicio
            </button>
            <button
              type="button"
              onClick={() => onNavigateView('store')}
              className="hover:text-white cursor-pointer"
            >
              Tienda E-commerce
            </button>
            <button
              type="button"
              onClick={() => onOpenDashboardSection('quoter')}
              className="hover:text-white cursor-pointer"
            >
              Cotizador
            </button>
            <button
              type="button"
              onClick={() => onOpenDashboardSection('publications')}
              className="hover:text-white cursor-pointer"
            >
              Publicaciones
            </button>
            <button
              type="button"
              onClick={() => onOpenDashboardSection('ledger')}
              className="hover:text-white cursor-pointer"
            >
              Cuentas
            </button>
            <button
              type="button"
              onClick={() => onOpenDashboardSection('analytics')}
              className="hover:text-white cursor-pointer"
            >
              Analítica
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
