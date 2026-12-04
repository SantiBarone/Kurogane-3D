interface BrandLogoProps {
  showTagline?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function BrandLogo({
  showTagline = false,
  size = 'md',
}: BrandLogoProps) {
  const iconSize =
    size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-10 h-10' : 'w-8 h-8';
  const titleSize =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-xl' : 'text-lg';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${iconSize} rounded-xl bg-gradient-to-br from-[#1C2333] to-[#0E131D] border border-orange-500/35 shadow-[0_0_18px_rgba(249,115,22,0.18)] flex items-center justify-center shrink-0`}
      >
        <svg
          viewBox="0 0 32 32"
          className="w-5 h-5"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M16 3L27 9.5V22.5L16 29L5 22.5V9.5L16 3Z"
            stroke="#FB923C"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M16 16L27 9.5M16 16L5 9.5M16 16V29"
            stroke="#64748B"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <polygon
            points="16,9 21.5,12.2 16,15.5 10.5,12.2"
            fill="#F97316"
          />
        </svg>
      </div>

      <div className="leading-none">
        <div className="flex items-center gap-1.5">
          <span
            className={`${titleSize} font-display font-bold tracking-tight text-white whitespace-nowrap`}
          >
            Kurogane <span className="text-orange-400">3D</span>
          </span>
        </div>
        {showTagline && (
          <p className="text-[11px] text-slate-400 tracking-wide mt-0.5 whitespace-nowrap">
            Ideas que toman forma
          </p>
        )}
      </div>
    </div>
  );
}
