import { useMemo, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { ProductVisual } from '../../../components/ui/ProductVisual';
import { formatCurrency } from '../../../lib/formatters';
import type {
  CartItem,
  OrderDeliveryMethod,
  ProductRecord,
  StoreOrder,
  StoreOrderItem,
} from '../../../types/domain';

interface CartDrawerProps {
  open: boolean;
  cart: CartItem[];
  products: ProductRecord[];
  onClose: () => void;
  onUpdateQuantity: (productId: string, color: string, quantity: number) => void;
  onRemoveItem: (productId: string, color: string) => void;
  onClearCart: () => void;
  onPlaceOrder: (payload: {
    customerName: string;
    customerContact: string;
    deliveryMethod: OrderDeliveryMethod;
    notes: string;
    items: StoreOrderItem[];
  }) => StoreOrder;
}

export function CartDrawer({
  open,
  cart,
  products,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onPlaceOrder,
}: CartDrawerProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerContact, setCustomerContact] = useState('');
  const [deliveryMethod, setDeliveryMethod] =
    useState<OrderDeliveryMethod>('Retiro en taller');
  const [notes, setNotes] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<StoreOrder | null>(null);
  const [error, setError] = useState<string | null>(null);

  const enrichedItems = useMemo(() => {
    return cart
      .map((item) => {
        const product = products.find((p) => p.id === item.productId);
        if (!product) return null;
        return { ...item, product };
      })
      .filter((x): x is CartItem & { product: ProductRecord } => x !== null);
  }, [cart, products]);

  const subtotal = useMemo(
    () =>
      enrichedItems.reduce(
        (sum, item) => sum + item.product.price * item.quantity,
        0
      ),
    [enrichedItems]
  );

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!customerName.trim() || !customerContact.trim()) {
      setError('Ingresá tu nombre y un medio de contacto (WhatsApp o email).');
      return;
    }
    if (enrichedItems.length === 0) return;

    const orderItems: StoreOrderItem[] = enrichedItems.map((item) => ({
      productId: item.product.id,
      title: item.product.title,
      material: item.product.material,
      color: item.color,
      quantity: item.quantity,
      unitPrice: item.product.price,
      unitCost: item.product.productionCost,
    }));

    const order = onPlaceOrder({
      customerName,
      customerContact,
      deliveryMethod,
      notes,
      items: orderItems,
    });
    setConfirmedOrder(order);
    setCustomerName('');
    setCustomerContact('');
    setNotes('');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs">
      <div className="w-full max-w-md bg-[#0E1420] border-l border-slate-800 h-full flex flex-col shadow-2xl animate-view-enter">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-orange-400" />
            <h2 className="text-base font-display font-bold text-white">
              Tu pedido · Kurogane 3D
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setConfirmedOrder(null);
              onClose();
            }}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            aria-label="Cerrar carrito"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {confirmedOrder ? (
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-5 space-y-4">
              <div className="flex items-center gap-2.5 text-emerald-300">
                <CheckCircle2 className="w-6 h-6 shrink-0" />
                <div>
                  <h3 className="text-base font-semibold text-white">
                    Pedido #{confirmedOrder.id} registrado
                  </h3>
                  <p className="text-xs text-emerald-300/90">
                    También quedó visible en Publicaciones → Pedidos del
                    dashboard.
                  </p>
                </div>
              </div>

              <div className="bg-[#090D15] border border-slate-800 rounded-lg p-3.5 space-y-2 text-xs">
                <div className="flex justify-between text-slate-300">
                  <span>Cliente:</span>
                  <span className="font-medium text-white">
                    {confirmedOrder.customerName}
                  </span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Contacto:</span>
                  <span className="font-mono text-white">
                    {confirmedOrder.customerContact}
                  </span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Modalidad:</span>
                  <span className="text-white">
                    {confirmedOrder.deliveryMethod}
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-800 flex justify-between text-sm font-semibold">
                  <span className="text-slate-200">Total estimado</span>
                  <span className="font-mono text-orange-400">
                    {formatCurrency(confirmedOrder.total)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setConfirmedOrder(null);
                  onClose();
                }}
                className="w-full py-2.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-sm font-semibold cursor-pointer"
              >
                Seguir explorando la tienda
              </button>
            </div>
          ) : enrichedItems.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <ShoppingBag className="w-10 h-10 text-slate-600 mx-auto" />
              <p className="text-sm font-medium text-slate-300">
                Tu carrito está vacío
              </p>
              <p className="text-xs text-slate-500 max-w-xs mx-auto">
                Explorá las piezas impresas en 3D y agregá las que necesites.
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {enrichedItems.map((item) => (
                  <div
                    key={`${item.productId}_${item.color}`}
                    className="flex gap-3 p-3 rounded-xl bg-[#121826] border border-slate-800/90"
                  >
                    <div className="w-16 h-16 rounded-lg overflow-hidden shrink-0">
                      <ProductVisual
                        title={item.product.title}
                        imageUrl={item.product.imageUrl}
                        category={item.product.category}
                        material={item.product.material}
                        className="h-16"
                      />
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-medium text-white truncate">
                          {item.product.title}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            onRemoveItem(item.productId, item.color)
                          }
                          className="text-slate-500 hover:text-rose-400 cursor-pointer"
                          aria-label="Quitar producto"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-xs text-slate-400">
                        {item.product.material} · {item.color}
                      </p>
                      <div className="flex items-center justify-between pt-1">
                        <div className="inline-flex items-center bg-[#090D15] border border-slate-800 rounded-md">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateQuantity(
                                item.productId,
                                item.color,
                                item.quantity - 1
                              )
                            }
                            className="p-1 text-slate-300 hover:text-white cursor-pointer"
                            aria-label="Menos"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2 text-xs font-mono text-white">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateQuantity(
                                item.productId,
                                item.color,
                                item.quantity + 1
                              )
                            }
                            className="p-1 text-slate-300 hover:text-white cursor-pointer"
                            aria-label="Más"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <span className="text-sm font-mono font-semibold text-white tabular-nums">
                          {formatCurrency(item.product.price * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={onClearCart}
                  className="text-xs text-slate-400 hover:text-rose-300 cursor-pointer"
                >
                  Vaciar carrito
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3 pt-3 border-t border-slate-800">
                <h3 className="text-sm font-semibold text-white">
                  Confirmar solicitud de pedido
                </h3>

                {error && (
                  <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded-lg px-3 py-2">
                    {error}
                  </p>
                )}

                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Tu nombre o empresa"
                  maxLength={120}
                  className="w-full h-10 px-3 bg-[#090D15] border border-slate-800 focus:border-orange-500 rounded-lg text-sm text-white placeholder:text-slate-500 outline-none"
                />

                <input
                  type="text"
                  value={customerContact}
                  onChange={(e) => setCustomerContact(e.target.value)}
                  placeholder="WhatsApp o email de contacto"
                  maxLength={120}
                  className="w-full h-10 px-3 bg-[#090D15] border border-slate-800 focus:border-orange-500 rounded-lg text-sm text-white placeholder:text-slate-500 outline-none"
                />

                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      'Retiro en taller',
                      'Envío a domicilio',
                    ] as OrderDeliveryMethod[]
                  ).map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setDeliveryMethod(method)}
                      className={`py-2 px-2.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                        deliveryMethod === method
                          ? 'bg-orange-600/20 border-orange-500 text-orange-200'
                          : 'bg-[#090D15] border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {method}
                    </button>
                  ))}
                </div>

                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Notas (ej. medidas especiales, dirección, color)..."
                  maxLength={300}
                  className="w-full p-3 bg-[#090D15] border border-slate-800 focus:border-orange-500 rounded-lg text-xs text-white placeholder:text-slate-500 outline-none resize-none"
                />

                <div className="pt-2 flex items-center justify-between text-sm">
                  <span className="text-slate-400">Total del pedido</span>
                  <span className="text-lg font-mono font-bold text-white tabular-nums">
                    {formatCurrency(subtotal)}
                  </span>
                </div>

                <button
                  type="submit"
                  className="w-full h-11 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  Enviar pedido al taller
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
