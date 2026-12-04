import { useEffect, useState } from 'react';
import { Check, Clock, Layers, Scale, ShoppingBag, X } from 'lucide-react';
import { ProductVisual } from '../../../components/ui/ProductVisual';
import { formatCurrency, formatDuration } from '../../../lib/formatters';
import type { ProductRecord } from '../../../types/domain';

interface ProductDetailModalProps {
  product: ProductRecord | null;
  onClose: () => void;
  onAddToCart: (product: ProductRecord, color: string, quantity: number) => void;
}

export function ProductDetailModal({
  product,
  onClose,
  onAddToCart,
}: ProductDetailModalProps) {
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (!product) return;
    setSelectedColor(product.colors[0] ?? 'Estándar');
    setQuantity(1);
    setAdded(false);
  }, [product]);

  if (!product) return null;

  const handleAdd = () => {
    onAddToCart(product, selectedColor || 'Estándar', quantity);
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-view-enter"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-product-title"
    >
      <div className="relative w-full max-w-3xl bg-[#101624] border border-slate-800 rounded-2xl overflow-hidden shadow-2xl grid grid-cols-1 md:grid-cols-2">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3.5 right-3.5 z-10 w-9 h-9 rounded-lg bg-[#080B11]/85 hover:bg-[#080B11] border border-slate-700 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
          aria-label="Cerrar detalle"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="relative bg-[#090D15]">
          <ProductVisual
            title={product.title}
            imageUrl={product.imageUrl}
            category={product.category}
            material={product.material}
            className="h-64 md:h-full min-h-[260px]"
          />
          {product.badge && (
            <span className="absolute top-3.5 left-3.5 px-2.5 py-1 rounded-md bg-[#080B11]/85 border border-orange-500/35 text-xs font-medium text-orange-300">
              {product.badge}
            </span>
          )}
        </div>

        <div className="p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                {product.category}
              </span>
              <span className="px-2 py-0.5 rounded bg-orange-500/10 border border-orange-500/25 text-orange-300 font-mono">
                {product.material}
              </span>
              <span className="text-emerald-400 font-medium">
                {product.availability}
              </span>
            </div>

            <div>
              <h2
                id="modal-product-title"
                className="text-xl font-display font-bold text-white"
              >
                {product.title}
              </h2>
              <p className="mt-1 text-2xl font-mono font-semibold text-orange-400 tabular-nums">
                {formatCurrency(product.price)}
              </p>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed">
              {product.description ||
                'Pieza fabricada en impresión 3D de alta precisión por Kurogane 3D.'}
            </p>

            {/* Technical specs */}
            <div className="grid grid-cols-3 gap-2 pt-1">
              <div className="p-2.5 rounded-lg bg-[#090D15] border border-slate-800/80">
                <div className="flex items-center gap-1 text-[11px] text-slate-400">
                  <Clock className="w-3 h-3 text-orange-400" />
                  Entrega
                </div>
                <p className="mt-0.5 text-xs font-mono text-white">
                  {product.leadTime}
                </p>
              </div>
              <div className="p-2.5 rounded-lg bg-[#090D15] border border-slate-800/80">
                <div className="flex items-center gap-1 text-[11px] text-slate-400">
                  <Scale className="w-3 h-3 text-sky-400" />
                  Peso
                </div>
                <p className="mt-0.5 text-xs font-mono text-white">
                  {product.weightGrams > 0 ? `${product.weightGrams} g` : 'Estándar'}
                </p>
              </div>
              <div className="p-2.5 rounded-lg bg-[#090D15] border border-slate-800/80">
                <div className="flex items-center gap-1 text-[11px] text-slate-400">
                  <Layers className="w-3 h-3 text-emerald-400" />
                  Impresión
                </div>
                <p className="mt-0.5 text-xs font-mono text-white">
                  {product.printMinutes > 0
                    ? formatDuration(product.printMinutes)
                    : 'Bajo pedido'}
                </p>
              </div>
            </div>

            {/* Color Selection */}
            {product.colors.length > 0 && (
              <div className="space-y-2">
                <span className="block text-xs font-medium text-slate-400">
                  Color / Acabado
                </span>
                <div className="flex flex-wrap gap-2">
                  {product.colors.map((color) => {
                    const active = selectedColor === color;
                    return (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setSelectedColor(color)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                          active
                            ? 'bg-orange-600/20 border-orange-500 text-orange-200'
                            : 'bg-[#090D15] border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        {color}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-slate-800/80 flex items-center gap-3">
            <div className="flex items-center bg-[#090D15] border border-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="px-3 py-2 text-sm text-slate-300 hover:text-white cursor-pointer"
                aria-label="Restar unidad"
              >
                -
              </button>
              <span className="px-2 text-sm font-mono tabular-nums text-white">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                className="px-3 py-2 text-sm text-slate-300 hover:text-white cursor-pointer"
                aria-label="Sumar unidad"
              >
                +
              </button>
            </div>

            <button
              type="button"
              onClick={handleAdd}
              className="flex-1 h-11 px-4 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {added ? (
                <>
                  <Check className="w-4 h-4" />
                  Agregado al carrito
                </>
              ) : (
                <>
                  <ShoppingBag className="w-4 h-4" />
                  Agregar ({formatCurrency(product.price * quantity)})
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
