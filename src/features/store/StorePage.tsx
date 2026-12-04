import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Megaphone,
  Search,
  ShoppingBag,
  SlidersHorizontal,
} from 'lucide-react';
import { ProductVisual } from '../../components/ui/ProductVisual';
import { formatCurrency } from '../../lib/formatters';
import {
  PRODUCT_CATEGORIES,
  type ProductCategory,
  type ProductRecord,
} from '../../types/domain';

interface StorePageProps {
  products: ProductRecord[];
  onSelectProduct: (product: ProductRecord) => void;
  onAddToCart: (product: ProductRecord) => void;
  onGoToCreatePublication: () => void;
}

type SortMode = 'featured' | 'price_asc' | 'price_desc' | 'newest';

export function StorePage({
  products,
  onSelectProduct,
  onAddToCart,
  onGoToCreatePublication,
}: StorePageProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ProductCategory | 'Todas'>(
    'Todas'
  );
  const [materialFilter, setMaterialFilter] = useState<string>('Todos');
  const [sortMode, setSortMode] = useState<SortMode>('featured');
  const [justAddedId, setJustAddedId] = useState<string | null>(null);

  const publishedProducts = useMemo(
    () => products.filter((p) => p.published),
    [products]
  );

  const availableMaterials = useMemo(() => {
    const set = new Set<string>();
    publishedProducts.forEach((p) => {
      if (p.material) set.add(p.material);
    });
    return ['Todos', ...Array.from(set)];
  }, [publishedProducts]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = publishedProducts.filter((p) => {
      if (categoryFilter !== 'Todas' && p.category !== categoryFilter) {
        return false;
      }
      if (materialFilter !== 'Todos' && p.material !== materialFilter) {
        return false;
      }
      if (q) {
        const hay =
          `${p.title} ${p.description} ${p.material} ${p.category} ${p.colors.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortMode === 'price_asc') return a.price - b.price;
      if (sortMode === 'price_desc') return b.price - a.price;
      if (sortMode === 'newest') return b.createdAtMs - a.createdAtMs;
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return b.createdAtMs - a.createdAtMs;
    });
  }, [publishedProducts, search, categoryFilter, materialFilter, sortMode]);

  const handleQuickAdd = (product: ProductRecord) => {
    onAddToCart(product);
    setJustAddedId(product.id);
    setTimeout(() => {
      setJustAddedId((curr) => (curr === product.id ? null : curr));
    }, 1200);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8 animate-view-enter">
      {/* Store Header */}
      <section className="relative overflow-hidden rounded-2xl bg-[#0F1522] border border-slate-800/90 p-6 sm:p-8">
        <div className="absolute inset-0 kurogane-ember-glow pointer-events-none" />
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-orange-400">
              Tienda E-commerce · Kurogane 3D
            </div>
            <h1 className="text-2xl sm:text-4xl font-display font-bold text-white tracking-tight">
              Catálogo de piezas impresas en 3D
            </h1>
            <p className="text-sm text-slate-400">
              “Ideas que toman forma” — Cada publicación se gestiona en vivo
              desde el dashboard privado del taller.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="px-4 py-2.5 rounded-xl bg-[#090D15] border border-slate-800 text-xs font-mono text-slate-300">
              <span className="text-white font-semibold">
                {publishedProducts.length}
              </span>{' '}
              publicaciones activas
            </div>
            <button
              type="button"
              onClick={onGoToCreatePublication}
              className="px-4 py-2.5 rounded-xl bg-orange-600/15 hover:bg-orange-600/25 border border-orange-500/35 text-orange-300 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Megaphone className="w-3.5 h-3.5" />
              Publicar desde Dashboard
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Filters & Search */}
      <section className="space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por producto, material, uso o color..."
              className="w-full h-11 pl-10 pr-4 bg-[#101624] border border-slate-800 focus:border-orange-500 rounded-xl text-sm text-white placeholder:text-slate-500 outline-none transition-colors"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-2 px-3 h-11 bg-[#101624] border border-slate-800 rounded-xl text-xs text-slate-400">
              <SlidersHorizontal className="w-3.5 h-3.5 text-orange-400" />
              <select
                value={materialFilter}
                onChange={(e) => setMaterialFilter(e.target.value)}
                aria-label="Filtrar por material"
                className="bg-transparent text-slate-200 outline-none cursor-pointer"
              >
                {availableMaterials.map((mat) => (
                  <option key={mat} value={mat} className="bg-[#0E1420]">
                    Material: {mat}
                  </option>
                ))}
              </select>
            </div>

            <select
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              aria-label="Ordenar productos"
              className="h-11 px-3.5 bg-[#101624] border border-slate-800 rounded-xl text-xs text-slate-200 outline-none cursor-pointer"
            >
              <option value="featured" className="bg-[#0E1420]">
                Orden: Destacados
              </option>
              <option value="newest" className="bg-[#0E1420]">
                Más recientes
              </option>
              <option value="price_asc" className="bg-[#0E1420]">
                Menor precio
              </option>
              <option value="price_desc" className="bg-[#0E1420]">
                Mayor precio
              </option>
            </select>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-2">
          {(['Todas', ...PRODUCT_CATEGORIES] as const).map((cat) => {
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                  active
                    ? 'bg-orange-600 border-orange-500 text-white'
                    : 'bg-[#101624] border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </section>

      {/* Products Grid */}
      {filteredProducts.length === 0 ? (
        <div className="rounded-2xl bg-[#0F1522] border border-dashed border-slate-800 p-12 text-center space-y-3">
          <p className="text-base font-semibold text-white">
            No encontramos publicaciones con esos filtros
          </p>
          <p className="text-sm text-slate-400">
            Probá limpiando la búsqueda o creá una nueva publicación desde el
            dashboard.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategoryFilter('Todas');
                setMaterialFilter('Todos');
              }}
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-white cursor-pointer"
            >
              Limpiar filtros
            </button>
            <button
              type="button"
              onClick={onGoToCreatePublication}
              className="px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-xs font-semibold text-white cursor-pointer"
            >
              Nueva publicación
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((product) => {
            const added = justAddedId === product.id;
            return (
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
                    className="h-52"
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
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>{product.category}</span>
                      <span className="font-mono">{product.leadTime}</span>
                    </div>

                    <h2
                      onClick={() => onSelectProduct(product)}
                      className="text-lg font-semibold text-white group-hover:text-orange-300 transition-colors cursor-pointer leading-snug"
                    >
                      {product.title}
                    </h2>

                    <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                      {product.description ||
                        'Impresión 3D de alta precisión personalizada.'}
                    </p>

                    {product.colors.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {product.colors.slice(0, 3).map((color) => (
                          <span
                            key={color}
                            className="text-[11px] px-2 py-0.5 rounded bg-[#090D15] border border-slate-800 text-slate-300"
                          >
                            {color}
                          </span>
                        ))}
                        {product.colors.length > 3 && (
                          <span className="text-[11px] px-1.5 py-0.5 text-slate-500">
                            +{product.colors.length - 3}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="pt-3.5 border-t border-slate-800/80 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xl font-mono font-semibold text-white tabular-nums">
                        {formatCurrency(product.price)}
                      </p>
                      <p className="text-[11px] text-emerald-400">
                        {product.availability}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectProduct(product)}
                        className="px-3 py-2 rounded-lg bg-[#161E2F] hover:bg-[#1E2940] border border-slate-700/80 text-xs font-medium text-slate-200 cursor-pointer"
                      >
                        Detalle
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickAdd(product)}
                        className="px-3.5 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        {added ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            Listo
                          </>
                        ) : (
                          <>
                            <ShoppingBag className="w-3.5 h-3.5" />
                            Agregar
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
