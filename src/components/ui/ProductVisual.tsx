import { Box, Cpu, Layers, Sparkles, Wrench } from 'lucide-react';
import type { ProductCategory } from '../../types/domain';

interface ProductVisualProps {
  title: string;
  imageUrl: string;
  category: ProductCategory;
  material: string;
  className?: string;
}

const CATEGORY_STYLE: Record<
  ProductCategory,
  { accent: string; glow: string; Icon: typeof Box }
> = {
  Decoración: {
    accent: 'text-amber-300 border-amber-500/30 bg-amber-500/10',
    glow: 'from-amber-500/20 via-orange-500/10 to-transparent',
    Icon: Sparkles,
  },
  'Gaming & Setup': {
    accent: 'text-orange-300 border-orange-500/30 bg-orange-500/10',
    glow: 'from-orange-500/25 via-rose-500/10 to-transparent',
    Icon: Cpu,
  },
  Accesorios: {
    accent: 'text-sky-300 border-sky-500/30 bg-sky-500/10',
    glow: 'from-sky-500/20 via-indigo-500/10 to-transparent',
    Icon: Layers,
  },
  Repuestos: {
    accent: 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10',
    glow: 'from-emerald-500/20 via-teal-500/10 to-transparent',
    Icon: Wrench,
  },
  Figuras: {
    accent: 'text-violet-300 border-violet-500/30 bg-violet-500/10',
    glow: 'from-violet-500/20 via-fuchsia-500/10 to-transparent',
    Icon: Box,
  },
  Personalizado: {
    accent: 'text-orange-300 border-orange-500/30 bg-orange-500/10',
    glow: 'from-orange-500/20 via-slate-500/10 to-transparent',
    Icon: Box,
  },
};

export function ProductVisual({
  title,
  imageUrl,
  category,
  material,
  className = 'h-52',
}: ProductVisualProps) {
  if (imageUrl) {
    return (
      <div
        className={`relative w-full overflow-hidden bg-[#090D15] ${className}`}
      >
        <img
          src={imageUrl}
          alt={title}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0F17]/75 via-transparent to-transparent pointer-events-none" />
      </div>
    );
  }

  const style = CATEGORY_STYLE[category] ?? CATEGORY_STYLE.Decoración;
  const Icon = style.Icon;

  return (
    <div
      className={`relative w-full overflow-hidden bg-[#0B101A] kurogane-grid-bg flex items-center justify-center ${className}`}
    >
      <div
        className={`absolute inset-0 bg-gradient-to-br ${style.glow} pointer-events-none`}
      />
      <div className="relative flex flex-col items-center gap-3 px-4 text-center">
        <div
          className={`w-16 h-16 rounded-2xl border ${style.accent} flex items-center justify-center shadow-lg backdrop-blur-xs transition-transform duration-300 group-hover:scale-105`}
        >
          <Icon className="w-8 h-8" />
        </div>
        <div className="space-y-0.5">
          <span className="inline-block text-[10px] font-mono uppercase tracking-[0.2em] text-slate-400">
            Kurogane Forge · {material}
          </span>
        </div>
      </div>
    </div>
  );
}
