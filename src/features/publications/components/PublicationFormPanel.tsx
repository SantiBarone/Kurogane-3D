import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { ImagePlus, Sparkles, Upload, X } from 'lucide-react';
import { ProductVisual } from '../../../components/ui/ProductVisual';
import { formatCurrency } from '../../../lib/formatters';
import { compressImageFile } from '../../../lib/imageUtils';
import {
  MATERIAL_PRESETS,
  PRODUCT_AVAILABILITIES,
  PRODUCT_CATEGORIES,
  type NewProductPayload,
  type ProductAvailability,
  type ProductCategory,
  type ProductPrefill,
  type ProductRecord,
} from '../../../types/domain';

interface PublicationFormPanelProps {
  open: boolean;
  editingProduct: ProductRecord | null;
  prefillProduct: ProductPrefill | null;
  onClose: () => void;
  onSave: (
    payload: NewProductPayload,
    editingId: string | null
  ) => Promise<void>;
}

export function PublicationFormPanel({
  open,
  editingProduct,
  prefillProduct,
  onClose,
  onSave,
}: PublicationFormPanelProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ProductCategory>('Decoración');
  const [material, setMaterial] = useState('PLA');
  const [price, setPrice] = useState('');
  const [productionCost, setProductionCost] = useState('');
  const [weightGrams, setWeightGrams] = useState('');
  const [printMinutes, setPrintMinutes] = useState('');
  const [leadTime, setLeadTime] = useState('24-48 hs');
  const [availability, setAvailability] =
    useState<ProductAvailability>('En stock');
  const [colorsText, setColorsText] = useState('Negro Carbón, Naranja Forja');
  const [imageUrl, setImageUrl] = useState('');
  const [badge, setBadge] = useState('Nuevo');
  const [published, setPublished] = useState(true);
  const [featured, setFeatured] = useState(false);

  const [uploadingImage, setUploadingImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);

    if (editingProduct) {
      setTitle(editingProduct.title);
      setDescription(editingProduct.description);
      setCategory(editingProduct.category);
      setMaterial(editingProduct.material);
      setPrice(String(editingProduct.price));
      setProductionCost(
        editingProduct.productionCost
          ? String(editingProduct.productionCost)
          : ''
      );
      setWeightGrams(
        editingProduct.weightGrams ? String(editingProduct.weightGrams) : ''
      );
      setPrintMinutes(
        editingProduct.printMinutes ? String(editingProduct.printMinutes) : ''
      );
      setLeadTime(editingProduct.leadTime || '24-48 hs');
      setAvailability(editingProduct.availability);
      setColorsText(editingProduct.colors.join(', '));
      setImageUrl(editingProduct.imageUrl);
      setBadge(editingProduct.badge);
      setPublished(editingProduct.published);
      setFeatured(editingProduct.featured);
      return;
    }

    if (prefillProduct) {
      setTitle(prefillProduct.title);
      setDescription(prefillProduct.description);
      setCategory('Personalizado');
      setMaterial(prefillProduct.material || 'PLA');
      setPrice(String(Math.round(prefillProduct.price)));
      setProductionCost(String(Math.round(prefillProduct.productionCost)));
      setWeightGrams(String(Math.round(prefillProduct.weightGrams)));
      setPrintMinutes(String(Math.round(prefillProduct.printMinutes)));
      setLeadTime('24-48 hs');
      setAvailability('A pedido');
      setColorsText('Negro Carbón, Naranja Forja');
      setImageUrl('');
      setBadge('Cotizado');
      setPublished(true);
      setFeatured(false);
      return;
    }

    setTitle('');
    setDescription('');
    setCategory('Decoración');
    setMaterial('PLA');
    setPrice('');
    setProductionCost('');
    setWeightGrams('');
    setPrintMinutes('');
    setLeadTime('24-48 hs');
    setAvailability('En stock');
    setColorsText('Negro Carbón, Naranja Forja');
    setImageUrl('');
    setBadge('Nuevo');
    setPublished(true);
    setFeatured(false);
  }, [open, editingProduct, prefillProduct]);

  if (!open) return null;

  const numericPrice = Math.max(0, Number(price) || 0);
  const numericCost = Math.max(0, Number(productionCost) || 0);
  const estProfit = numericPrice - numericCost;
  const estMargin =
    numericPrice > 0 ? Math.round((estProfit / numericPrice) * 100) : 0;

  const parsedColors = colorsText
    .split(',')
    .map((c) => c.trim())
    .filter(Boolean)
    .slice(0, 8);

  const handleImageFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setError(null);
    try {
      const dataUrl = await compressImageFile(file);
      setImageUrl(dataUrl);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo cargar la imagen.'
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError('Ingresá un título para la publicación.');
      return;
    }
    if (numericPrice <= 0) {
      setError('Ingresá un precio de venta mayor a 0.');
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          title: title.trim(),
          description: description.trim(),
          category,
          material: material.trim() || 'PLA',
          price: numericPrice,
          productionCost: numericCost,
          weightGrams: Math.max(0, Number(weightGrams) || 0),
          printMinutes: Math.max(0, Number(printMinutes) || 0),
          leadTime: leadTime.trim() || '24-48 hs',
          availability,
          colors: parsedColors,
          imageUrl: imageUrl.trim(),
          badge: badge.trim(),
          published,
          featured,
        },
        editingProduct?.id ?? null
      );
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo guardar la publicación.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="bg-[#121824] border border-orange-500/35 rounded-2xl p-6 space-y-6 animate-view-enter">
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-wider text-orange-400">
            {editingProduct ? 'Editar publicación' : 'Nueva publicación para tienda'}
          </span>
          <h3 className="text-lg font-display font-bold text-white">
            {editingProduct
              ? editingProduct.title
              : 'Publicar producto en E-commerce'}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-2 rounded-lg bg-[#0B0F17] border border-slate-800 text-slate-400 hover:text-white cursor-pointer"
          aria-label="Cerrar formulario"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
          {error}
        </div>
      )}

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
        {/* Left Form */}
        <div className="lg:col-span-8 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                Nombre del producto *
              </label>
              <input
                type="text"
                maxLength={140}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej. Soporte articulado para monitor"
                className="w-full h-10 px-3 bg-[#0B0F17] border border-slate-800 focus:border-orange-500 rounded-lg text-sm text-white outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                Etiqueta (Badge)
              </label>
              <input
                type="text"
                maxLength={32}
                value={badge}
                onChange={(e) => setBadge(e.target.value)}
                placeholder="Nuevo / Top Ventas"
                className="w-full h-10 px-3 bg-[#0B0F17] border border-slate-800 focus:border-orange-500 rounded-lg text-sm text-white outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                Categoría
              </label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as ProductCategory)
                }
                className="w-full h-10 px-3 bg-[#0B0F17] border border-slate-800 focus:border-orange-500 rounded-lg text-sm text-white outline-none"
              >
                {PRODUCT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                Material
              </label>
              <select
                value={material}
                onChange={(e) => setMaterial(e.target.value)}
                className="w-full h-10 px-3 bg-[#0B0F17] border border-slate-800 focus:border-orange-500 rounded-lg text-sm text-white outline-none"
              >
                {MATERIAL_PRESETS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
                <option value="Resina">Resina</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                Disponibilidad
              </label>
              <select
                value={availability}
                onChange={(e) =>
                  setAvailability(e.target.value as ProductAvailability)
                }
                className="w-full h-10 px-3 bg-[#0B0F17] border border-slate-800 focus:border-orange-500 rounded-lg text-sm text-white outline-none"
              >
                {PRODUCT_AVAILABILITIES.map((av) => (
                  <option key={av} value={av}>
                    {av}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                Precio venta ($) *
              </label>
              <input
                type="number"
                min={0}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="22000"
                className="w-full h-10 px-3 bg-[#0B0F17] border border-slate-800 focus:border-orange-500 rounded-lg text-sm font-mono text-white outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                Costo prod. (interno)
              </label>
              <input
                type="number"
                min={0}
                value={productionCost}
                onChange={(e) => setProductionCost(e.target.value)}
                placeholder="7500"
                className="w-full h-10 px-3 bg-[#0B0F17] border border-slate-800 focus:border-orange-500 rounded-lg text-sm font-mono text-white outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                Peso (g)
              </label>
              <input
                type="number"
                min={0}
                value={weightGrams}
                onChange={(e) => setWeightGrams(e.target.value)}
                placeholder="140"
                className="w-full h-10 px-3 bg-[#0B0F17] border border-slate-800 focus:border-orange-500 rounded-lg text-sm font-mono text-white outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                Entrega estimada
              </label>
              <input
                type="text"
                maxLength={60}
                value={leadTime}
                onChange={(e) => setLeadTime(e.target.value)}
                placeholder="24-48 hs"
                className="w-full h-10 px-3 bg-[#0B0F17] border border-slate-800 focus:border-orange-500 rounded-lg text-sm text-white outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-300">
              Descripción para clientes
            </label>
            <textarea
              rows={3}
              maxLength={600}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describí dimensiones, resistencia, usos recomendados y terminación..."
              className="w-full p-3 bg-[#0B0F17] border border-slate-800 focus:border-orange-500 rounded-lg text-sm text-white outline-none resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                Colores disponibles (separados por coma)
              </label>
              <input
                type="text"
                value={colorsText}
                onChange={(e) => setColorsText(e.target.value)}
                placeholder="Negro Carbón, Naranja Forja, Blanco"
                className="w-full h-10 px-3 bg-[#0B0F17] border border-slate-800 focus:border-orange-500 rounded-lg text-sm text-white outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                Imagen (URL o subir archivo)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={imageUrl.startsWith('data:') ? '' : imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder={
                    imageUrl.startsWith('data:')
                      ? 'Imagen local cargada ✓'
                      : 'https://... o subí una foto →'
                  }
                  className="flex-1 h-10 px-3 bg-[#0B0F17] border border-slate-800 focus:border-orange-500 rounded-lg text-xs text-white outline-none"
                />
                <label className="h-10 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                  <Upload className="w-3.5 h-3.5 text-orange-400" />
                  {uploadingImage ? '...' : 'Subir'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handleImageFile(e)}
                    className="sr-only"
                  />
                </label>
                {imageUrl && (
                  <button
                    type="button"
                    onClick={() => setImageUrl('')}
                    className="h-10 px-2.5 rounded-lg bg-[#0B0F17] border border-slate-800 text-slate-400 hover:text-rose-400 cursor-pointer"
                    title="Quitar imagen"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-4 pt-2">
            <label className="inline-flex items-center gap-2.5 text-sm text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={published}
                onChange={(e) => setPublished(e.target.checked)}
                className="w-4 h-4 accent-orange-500 rounded"
              />
              Publicar en Tienda E-commerce
            </label>

            <label className="inline-flex items-center gap-2.5 text-sm text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="w-4 h-4 accent-orange-500 rounded"
              />
              <span className="inline-flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-orange-400" />
                Destacar en el Landing
              </span>
            </label>
          </div>
        </div>

        {/* Right Live Preview */}
        <div className="lg:col-span-4 space-y-4">
          <p className="text-xs font-mono uppercase tracking-wider text-slate-400">
            Vista previa en tienda
          </p>

          <div className="bg-[#0B0F17] border border-slate-800 rounded-2xl overflow-hidden">
            <div className="relative">
              <ProductVisual
                title={title || 'Nueva pieza 3D'}
                imageUrl={imageUrl}
                category={category}
                material={material || 'PLA'}
                className="h-40"
              />
              {badge && (
                <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-[#080B11]/85 border border-orange-500/35 text-[10px] font-medium text-orange-300">
                  {badge}
                </span>
              )}
              <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded bg-[#080B11]/85 border border-slate-700 text-[10px] font-mono text-slate-300">
                {material || 'PLA'}
              </span>
            </div>

            <div className="p-4 space-y-2">
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>{category}</span>
                <span className="font-mono">{leadTime || '24-48 hs'}</span>
              </div>
              <h4 className="text-sm font-semibold text-white truncate">
                {title || 'Nombre del producto'}
              </h4>
              <p className="text-xs text-slate-400 line-clamp-2">
                {description || 'Descripción breve de tu pieza impresa en 3D.'}
              </p>
              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                <span className="text-base font-mono font-semibold text-white">
                  {formatCurrency(numericPrice)}
                </span>
                <span className="text-[11px] text-emerald-400">
                  {availability}
                </span>
              </div>
            </div>
          </div>

          {numericCost > 0 && numericPrice > 0 && (
            <div className="p-3.5 rounded-xl bg-[#0B0F17] border border-slate-800 space-y-1 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Ganancia unitaria estimada:</span>
                <span
                  className={`font-mono font-semibold ${
                    estProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {formatCurrency(estProfit)} ({estMargin}%)
                </span>
              </div>
            </div>
          )}

          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 h-11 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 h-11 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              {saving
                ? 'Guardando...'
                : editingProduct
                ? 'Guardar cambios'
                : 'Publicar producto'}
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
