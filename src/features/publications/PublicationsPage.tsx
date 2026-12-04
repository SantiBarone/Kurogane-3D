import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Megaphone,
  Package,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Store,
  Trash2,
} from 'lucide-react';
import { ProductVisual } from '../../components/ui/ProductVisual';
import { formatCurrency } from '../../lib/formatters';
import type {
  NewProductPayload,
  ProductPrefill,
  ProductRecord,
  SalePrefill,
  StoreOrder,
} from '../../types/domain';
import { PublicationFormPanel } from './components/PublicationFormPanel';

interface PublicationsPageProps {
  products: ProductRecord[];
  orders: StoreOrder[];
  prefillProduct: ProductPrefill | null;
  onClearPrefill: () => void;
  onAddProduct: (payload: NewProductPayload) => Promise<void>;
  onUpdateProduct: (id: string, payload: NewProductPayload) => Promise<void>;
  onDeleteProduct: (id: string) => Promise<void>;
  onSeedStarterProducts: () => Promise<void>;
  onRegisterAsSale: (prefill: SalePrefill) => void;
  onMarkOrderRegistered: (orderId: string) => void;
  onDeleteOrder: (orderId: string) => void;
  onViewStore: () => void;
}

type PubFilter = 'todos' | 'publicados' | 'borradores';
type PubTab = 'catalog' | 'orders';

export function PublicationsPage({
  products,
  orders,
  prefillProduct,
  onClearPrefill,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onSeedStarterProducts,
  onRegisterAsSale,
  onMarkOrderRegistered,
  onDeleteOrder,
  onViewStore,
}: PublicationsPageProps) {
  const [activeTab, setActiveTab] = useState<PubTab>('catalog');
  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductRecord | null>(
    null
  );
  const [activePrefill, setActivePrefill] = useState<ProductPrefill | null>(
    null
  );
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<PubFilter>('todos');
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    if (!prefillProduct) return;
    setActiveTab('catalog');
    setEditingProduct(null);
    setActivePrefill(prefillProduct);
    setFormOpen(true);
    onClearPrefill();
  }, [prefillProduct, onClearPrefill]);

  const stats = useMemo(() => {
    const publishedCount = products.filter((p) => p.published).length;
    const draftCount = products.length - publishedCount;
    const featuredCount = products.filter(
      (p) => p.published && p.featured
    ).length;
    const pendingOrders = orders.filter((o) => o.status === 'Pendiente').length;
    return { publishedCount, draftCount, featuredCount, pendingOrders };
  }, [products, orders]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (statusFilter === 'publicados' && !p.published) return false;
      if (statusFilter === 'borradores' && p.published) return false;
      if (q) {
        const hay =
          `${p.title} ${p.category} ${p.material} ${p.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, search, statusFilter]);

  const handleTogglePublished = async (product: ProductRecord) => {
    await onUpdateProduct(product.id, {
      title: product.title,
      description: product.description,
      category: product.category,
      material: product.material,
      price: product.price,
      productionCost: product.productionCost,
      weightGrams: product.weightGrams,
      printMinutes: product.printMinutes,
      leadTime: product.leadTime,
      availability: product.availability,
      colors: product.colors,
      imageUrl: product.imageUrl,
      badge: product.badge,
      published: !product.published,
      featured: product.featured,
    });
  };

  const handleToggleFeatured = async (product: ProductRecord) => {
    await onUpdateProduct(product.id, {
      title: product.title,
      description: product.description,
      category: product.category,
      material: product.material,
      price: product.price,
      productionCost: product.productionCost,
      weightGrams: product.weightGrams,
      printMinutes: product.printMinutes,
      leadTime: product.leadTime,
      availability: product.availability,
      colors: product.colors,
      imageUrl: product.imageUrl,
      badge: product.badge,
      published: product.published,
      featured: !product.featured,
    });
  };

  const handleRegisterProductSale = (p: ProductRecord) => {
    onRegisterAsSale({
      name: p.title,
      price: p.price,
      ivaRate: 0,
      ivaAmount: 0,
      productionCost: p.productionCost,
      notes: `Venta tienda · ${p.material} · ${p.category}`,
    });
  };

  const handleRegisterOrderSale = (order: StoreOrder) => {
    const summaryTitle =
      order.items.length === 1
        ? `${order.items[0].title}${
            order.items[0].quantity > 1 ? ` ×${order.items[0].quantity}` : ''
          }`
        : `Pedido #${order.id} (${order.items.length} ítems)`;

    onMarkOrderRegistered(order.id);
    onRegisterAsSale({
      name: summaryTitle,
      price: order.total,
      ivaRate: 0,
      ivaAmount: 0,
      productionCost: order.totalCost,
      notes: `Cliente: ${order.customerName} (${order.customerContact}) · ${order.deliveryMethod}`,
    });
  };

  return (
    <div className="space-y-6 animate-view-enter">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-display font-bold text-white">
            Publicaciones del E-commerce
          </h2>
          <p className="text-sm text-slate-400">
            Creá, editá y destacá los productos visibles en la tienda y el
            landing de Kurogane 3D.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onViewStore}
            className="px-3.5 py-2 rounded-lg bg-[#121824] hover:bg-[#192233] border border-slate-700 text-xs font-medium text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Store className="w-3.5 h-3.5 text-orange-400" />
            Ver tienda pública
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('catalog');
              setEditingProduct(null);
              setActivePrefill(null);
              setFormOpen(true);
            }}
            className="px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Nueva publicación
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-[#121824] border border-slate-800/90 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-800/80">
        <div className="p-4 space-y-1">
          <p className="text-xs text-slate-400">Publicaciones totales</p>
          <p className="text-2xl font-mono font-semibold text-white tabular-nums">
            {products.length}{' '}
            {stats.draftCount > 0 && (
              <span className="text-xs text-slate-400 font-normal">
                ({stats.draftCount} borr.)
              </span>
            )}
          </p>
        </div>
        <div className="p-4 space-y-1">
          <p className="text-xs text-slate-400">Activas en tienda</p>
          <p className="text-2xl font-mono font-semibold text-emerald-400 tabular-nums">
            {stats.publishedCount}
          </p>
        </div>
        <div className="p-4 space-y-1">
          <p className="text-xs text-slate-400">Destacadas en Landing</p>
          <p className="text-2xl font-mono font-semibold text-orange-400 tabular-nums">
            {stats.featuredCount}
          </p>
        </div>
        <div className="p-4 space-y-1">
          <p className="text-xs text-slate-400">Pedidos recibidos</p>
          <p className="text-2xl font-mono font-semibold text-sky-400 tabular-nums">
            {orders.length}{' '}
            {stats.pendingOrders > 0 && (
              <span className="text-xs text-slate-400 font-normal">
                ({stats.pendingOrders} pend.)
              </span>
            )}
          </p>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800/90 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('catalog')}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
            activeTab === 'catalog'
              ? 'bg-orange-600/15 text-orange-300 border border-orange-500/30'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Megaphone className="w-3.5 h-3.5" />
          Catálogo ({products.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('orders')}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
            activeTab === 'orders'
              ? 'bg-orange-600/15 text-orange-300 border border-orange-500/30'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Package className="w-3.5 h-3.5" />
          Pedidos de tienda ({orders.length})
        </button>
      </div>

      {/* Create / Edit Form Panel */}
      <PublicationFormPanel
        open={formOpen}
        editingProduct={editingProduct}
        prefillProduct={activePrefill}
        onClose={() => {
          setFormOpen(false);
          setEditingProduct(null);
          setActivePrefill(null);
        }}
        onSave={async (payload, editingId) => {
          if (editingId) {
            await onUpdateProduct(editingId, payload);
          } else {
            await onAddProduct(payload);
          }
        }}
      />

      {activeTab === 'catalog' ? (
        <section className="space-y-4">
          {/* Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar publicación..."
                className="w-full h-10 pl-10 pr-3.5 bg-[#121824] border border-slate-800 focus:border-orange-500 rounded-lg text-sm text-white placeholder:text-slate-500 outline-none"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#121824] border border-slate-800 rounded-lg">
              {(
                [
                  { id: 'todos', label: 'Todos' },
                  { id: 'publicados', label: 'Publicados' },
                  { id: 'borradores', label: 'Borradores' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setStatusFilter(opt.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    statusFilter === opt.id
                      ? 'bg-orange-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {products.length === 0 ? (
            <div className="bg-[#121824] border border-dashed border-slate-800 rounded-xl p-10 text-center space-y-3">
              <p className="text-sm font-medium text-white">
                Todavía no tenés publicaciones creadas
              </p>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Creá una publicación manual, enviá una desde el Cotizador 3D o
                cargá el catálogo base de ejemplo.
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingProduct(null);
                    setActivePrefill(null);
                    setFormOpen(true);
                  }}
                  className="px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold cursor-pointer"
                >
                  Crear primera publicación
                </button>
                <button
                  type="button"
                  disabled={seeding}
                  onClick={() => {
                    setSeeding(true);
                    void onSeedStarterProducts().finally(() =>
                      setSeeding(false)
                    );
                  }}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium cursor-pointer disabled:opacity-50"
                >
                  {seeding ? 'Cargando...' : 'Cargar catálogo de ejemplo'}
                </button>
              </div>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="bg-[#121824] border border-slate-800 rounded-xl p-8 text-center text-sm text-slate-400">
              No hay publicaciones que coincidan con tu búsqueda.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredProducts.map((p) => (
                <article
                  key={p.id}
                  className={`bg-[#121824] border rounded-xl overflow-hidden flex flex-col transition-colors ${
                    p.published
                      ? 'border-slate-800/90'
                      : 'border-slate-800/60 opacity-80'
                  }`}
                >
                  <div className="relative">
                    <ProductVisual
                      title={p.title}
                      imageUrl={p.imageUrl}
                      category={p.category}
                      material={p.material}
                      className="h-36"
                    />
                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-medium border ${
                          p.published
                            ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                            : 'bg-slate-900/90 border-slate-700 text-slate-300'
                        }`}
                      >
                        {p.published ? 'Publicado' : 'Borrador'}
                      </span>
                      {p.featured && (
                        <span className="px-2 py-0.5 rounded bg-orange-500/20 border border-orange-500/40 text-orange-300 text-[11px] font-medium inline-flex items-center gap-1">
                          <Sparkles className="w-3 h-3" />
                          Landing
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span>{p.category}</span>
                        <span className="font-mono">{p.material}</span>
                      </div>
                      <h3 className="text-base font-semibold text-white">
                        {p.title}
                      </h3>
                      <div className="flex items-baseline justify-between pt-1">
                        <span className="text-lg font-mono font-semibold text-white tabular-nums">
                          {formatCurrency(p.price)}
                        </span>
                        {p.productionCost > 0 && (
                          <span className="text-xs font-mono text-slate-400">
                            Costo: {formatCurrency(p.productionCost)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleTogglePublished(p)}
                          title={
                            p.published
                              ? 'Pausar publicación'
                              : 'Publicar en tienda'
                          }
                          className="p-2 rounded-lg bg-[#0B0F17] border border-slate-800 text-slate-300 hover:text-white cursor-pointer"
                        >
                          {p.published ? (
                            <Eye className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5 text-slate-500" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleToggleFeatured(p)}
                          title="Destacar en Landing"
                          className={`p-2 rounded-lg bg-[#0B0F17] border border-slate-800 cursor-pointer ${
                            p.featured
                              ? 'text-orange-400 border-orange-500/40'
                              : 'text-slate-500 hover:text-slate-200'
                          }`}
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setActivePrefill(null);
                            setEditingProduct(p);
                            setFormOpen(true);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          title="Editar publicación"
                          className="p-2 rounded-lg bg-[#0B0F17] border border-slate-800 text-slate-300 hover:text-white cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => void onDeleteProduct(p.id)}
                          title="Eliminar publicación"
                          className="p-2 rounded-lg bg-[#0B0F17] border border-slate-800 text-slate-400 hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRegisterProductSale(p)}
                        className="px-2.5 py-1.5 rounded-lg bg-orange-600/15 hover:bg-orange-600/25 border border-orange-500/30 text-orange-300 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                      >
                        Venta
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      ) : (
        <section className="space-y-4">
          {orders.length === 0 ? (
            <div className="bg-[#121824] border border-dashed border-slate-800 rounded-xl p-10 text-center space-y-2">
              <p className="text-sm font-medium text-white">
                No hay pedidos recibidos todavía
              </p>
              <p className="text-xs text-slate-400">
                Cuando un cliente confirme un pedido desde el carrito de la
                tienda, aparecerá aquí para que puedas registrarlo en Cuentas.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map((order) => (
                <article
                  key={order.id}
                  className="bg-[#121824] border border-slate-800/90 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-xs font-semibold text-orange-400">
                        #{order.id}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                          order.status === 'Registrado en cuentas'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-sky-500/15 text-sky-300'
                        }`}
                      >
                        {order.status}
                      </span>
                      <span className="text-xs text-slate-400">
                        {new Date(order.createdAtMs).toLocaleString('es-AR')}
                      </span>
                    </div>

                    <p className="text-sm font-semibold text-white">
                      {order.customerName}{' '}
                      <span className="font-normal text-slate-400">
                        · {order.customerContact} · {order.deliveryMethod}
                      </span>
                    </p>

                    <div className="flex flex-wrap gap-2">
                      {order.items.map((item, idx) => (
                        <span
                          key={`${order.id}_${idx}`}
                          className="text-xs px-2.5 py-1 rounded-md bg-[#0B0F17] border border-slate-800 text-slate-300"
                        >
                          {item.quantity}× {item.title} ({item.color})
                        </span>
                      ))}
                    </div>

                    {order.notes && (
                      <p className="text-xs text-slate-400">
                        Notas: {order.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <div className="text-right mr-2">
                      <p className="text-xs text-slate-400">Total</p>
                      <p className="text-lg font-mono font-semibold text-white">
                        {formatCurrency(order.total)}
                      </p>
                    </div>

                    {order.status === 'Pendiente' ? (
                      <button
                        type="button"
                        onClick={() => handleRegisterOrderSale(order)}
                        className="px-3.5 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        Registrar en Cuentas
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs text-emerald-400 font-medium">
                        <CheckCircle2 className="w-4 h-4" />
                        Registrado
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => onDeleteOrder(order.id)}
                      className="p-2 rounded-lg bg-[#0B0F17] border border-slate-800 text-slate-400 hover:text-rose-400 cursor-pointer"
                      title="Eliminar pedido"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
