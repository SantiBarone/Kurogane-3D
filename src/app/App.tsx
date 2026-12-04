import { useMemo, useState } from 'react';
import { LogIn, LogOut } from 'lucide-react';
import { PublicNavbar } from '../components/layout/PublicNavbar';
import { Sidebar } from '../components/layout/Sidebar';
import { TopBar } from '../components/layout/TopBar';
import { AnalyticsPage } from '../features/analytics/AnalyticsPage';
import { LandingPage } from '../features/landing/LandingPage';
import { LedgerPage } from '../features/ledger/LedgerPage';
import { PublicationsPage } from '../features/publications/PublicationsPage';
import { QuoterPage } from '../features/quoter/QuoterPage';
import { StorePage } from '../features/store/StorePage';
import { CartDrawer } from '../features/store/components/CartDrawer';
import { ProductDetailModal } from '../features/store/components/ProductDetailModal';
import { useWorkspaceStore } from '../hooks/useWorkspaceStore';
import type {
  AppView,
  ProductPrefill,
  ProductRecord,
  SalePrefill,
  WorkspaceSection,
} from '../types/domain';
import { ErrorBoundary } from './ErrorBoundary';

function AppShell() {
  const [activeView, setActiveView] = useState<AppView>('landing');
  const [activeSection, setActiveSection] =
    useState<WorkspaceSection>('quoter');
  const [prefillSale, setPrefillSale] = useState<SalePrefill | null>(null);
  const [prefillProduct, setPrefillProduct] = useState<ProductPrefill | null>(
    null
  );
  const [selectedProduct, setSelectedProduct] = useState<ProductRecord | null>(
    null
  );
  const [cartOpen, setCartOpen] = useState(false);

  const {
    user,
    authReady,
    loadingData,
    authError,
    sales,
    costs,
    quotes,
    products,
    cart,
    orders,
    handleLogin,
    handleLogout,
    addSale,
    updateSale,
    deleteSale,
    addCost,
    updateCost,
    deleteCost,
    addQuote,
    deleteQuote,
    addProduct,
    updateProduct,
    deleteProduct,
    seedStarterProducts,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    placeOrder,
    markOrderRegistered,
    deleteOrder,
  } = useWorkspaceStore();

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const publishedCount = useMemo(
    () => products.filter((p) => p.published).length,
    [products]
  );

  const pendingOrdersCount = useMemo(
    () => orders.filter((o) => o.status === 'Pendiente').length,
    [orders]
  );

  const handleOpenDashboardSection = (section: WorkspaceSection) => {
    setActiveSection(section);
    setActiveView('dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateView = (view: AppView) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRegisterFromQuoteOrPub = (prefill: SalePrefill) => {
    setPrefillSale(prefill);
    setActiveSection('ledger');
    setActiveView('dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePublishFromQuote = (prefill: ProductPrefill) => {
    setPrefillProduct(prefill);
    setActiveSection('publications');
    setActiveView('dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickAddToCart = (product: ProductRecord) => {
    addToCart(product.id, product.colors[0] ?? 'Estándar', 1);
  };

  return (
    <>
      {activeView === 'dashboard' ? (
        <div className="min-h-screen bg-[#080B11] text-slate-100 flex">
          <Sidebar
            activeSection={activeSection}
            onSelectSection={setActiveSection}
            onNavigateView={handleNavigateView}
            publishedCount={publishedCount}
            pendingOrdersCount={pendingOrdersCount}
            user={user}
            authReady={authReady}
            authError={authError}
            onLogin={() => void handleLogin()}
            onLogout={() => void handleLogout()}
          />

          <div className="flex-1 min-w-0 flex flex-col">
            <TopBar
              activeSection={activeSection}
              onSelectSection={setActiveSection}
              onNavigateView={handleNavigateView}
            />

            <div className="lg:hidden px-4 sm:px-6 py-2.5 border-b border-slate-800/80 bg-[#0C111B] flex items-center justify-between gap-4">
              <span className="text-xs text-slate-400 truncate">
                {authReady && user
                  ? user.email || user.displayName
                  : 'Almacenamiento local'}
              </span>
              {authReady && user ? (
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="text-xs font-medium text-slate-300 hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Salir
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleLogin()}
                  className="text-xs font-medium text-orange-400 hover:text-orange-300 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Conectar Google
                </button>
              )}
            </div>

            <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
              {activeSection === 'quoter' && (
                <QuoterPage
                  quotes={quotes}
                  loading={loadingData}
                  onSaveQuote={addQuote}
                  onDeleteQuote={deleteQuote}
                  onRegisterAsSale={handleRegisterFromQuoteOrPub}
                  onPublishToStore={handlePublishFromQuote}
                />
              )}

              {activeSection === 'publications' && (
                <PublicationsPage
                  products={products}
                  orders={orders}
                  prefillProduct={prefillProduct}
                  onClearPrefill={() => setPrefillProduct(null)}
                  onAddProduct={addProduct}
                  onUpdateProduct={updateProduct}
                  onDeleteProduct={deleteProduct}
                  onSeedStarterProducts={seedStarterProducts}
                  onRegisterAsSale={handleRegisterFromQuoteOrPub}
                  onMarkOrderRegistered={markOrderRegistered}
                  onDeleteOrder={deleteOrder}
                  onViewStore={() => handleNavigateView('store')}
                />
              )}

              {activeSection === 'ledger' && (
                <LedgerPage
                  sales={sales}
                  costs={costs}
                  loading={loadingData}
                  prefillSale={prefillSale}
                  onClearPrefill={() => setPrefillSale(null)}
                  onAddSale={addSale}
                  onUpdateSale={updateSale}
                  onDeleteSale={deleteSale}
                  onAddCost={addCost}
                  onUpdateCost={updateCost}
                  onDeleteCost={deleteCost}
                />
              )}

              {activeSection === 'analytics' && (
                <AnalyticsPage
                  sales={sales}
                  costs={costs}
                  loading={loadingData}
                  onGoToLedger={() => setActiveSection('ledger')}
                />
              )}
            </main>
          </div>
        </div>
      ) : (
        <div className="min-h-screen bg-[#080B11] text-slate-100 flex flex-col">
          <PublicNavbar
            activeView={activeView}
            cartCount={cartCount}
            onNavigateView={handleNavigateView}
            onOpenDashboardSection={handleOpenDashboardSection}
            onOpenCart={() => setCartOpen(true)}
          />

          <main className="flex-1">
            {activeView === 'landing' ? (
              <LandingPage
                products={products}
                onNavigateView={handleNavigateView}
                onOpenDashboardSection={handleOpenDashboardSection}
                onSelectProduct={setSelectedProduct}
                onAddToCart={handleQuickAddToCart}
              />
            ) : (
              <StorePage
                products={products}
                onSelectProduct={setSelectedProduct}
                onAddToCart={handleQuickAddToCart}
                onGoToCreatePublication={() =>
                  handleOpenDashboardSection('publications')
                }
              />
            )}
          </main>
        </div>
      )}

      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={(product, color, quantity) =>
          addToCart(product.id, color, quantity)
        }
      />

      <CartDrawer
        open={cartOpen}
        cart={cart}
        products={products}
        onClose={() => setCartOpen(false)}
        onUpdateQuantity={updateCartQuantity}
        onRemoveItem={removeFromCart}
        onClearCart={clearCart}
        onPlaceOrder={placeOrder}
      />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppShell />
    </ErrorBoundary>
  );
}
