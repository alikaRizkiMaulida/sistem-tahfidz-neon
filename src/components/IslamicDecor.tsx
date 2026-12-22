/**
 * Komponen ornamen geometris Islami (Rub el Hizb 8-sudut, bingkai nomor surat, dan pembatas Mushaf).
 */

export function RubElHizbEmblem({
  className = 'w-8 h-8',
  spin = false,
}: {
  className?: string;
  spin?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`${className} ${spin ? 'animate-spin-slow' : ''}`}
    >
      <rect
        x="16"
        y="16"
        width="32"
        height="32"
        stroke="currentColor"
        strokeWidth="2.5"
        rx="2"
      />
      <rect
        x="16"
        y="16"
        width="32"
        height="32"
        stroke="currentColor"
        strokeWidth="2.5"
        rx="2"
        transform="rotate(45 32 32)"
      />
      <circle cx="32" cy="32" r="5" fill="currentColor" />
    </svg>
  );
}

export function ArabesqueDivider({
  label,
  className = '',
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div className={`flex items-center gap-3 ${className}`} aria-hidden="true">
      <div className="h-px flex-1 bg-gradient-to-r from-transparent via-[#E89B5B]/60 to-[#E89B5B]/80" />
      <div className="flex items-center gap-2 text-[#E89B5B]">
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
          <path d="M12 1l2.8 5.2L20 5l-1.2 5.2L24 12l-5.2 2.8L20 20l-5.2-1.2L12 24l-2.8-5.2L4 20l1.2-5.2L0 12l5.2-2.8L4 4l5.2 1.2L12 1z" />
        </svg>
        {label && (
          <span className="font-arabic text-base text-[#2F5D7C] dark:text-[#F3C794] leading-none">
            {label}
          </span>
        )}
      </div>
      <div className="h-px flex-1 bg-gradient-to-l from-transparent via-[#E89B5B]/60 to-[#E89B5B]/80" />
    </div>
  );
}

export function SurahOctagonBadge({ number }: { number: number }) {
  return (
    <div className="relative w-11 h-11 shrink-0 flex items-center justify-center">
      <svg
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
        className="absolute inset-0 w-full h-full text-[#2F5D7C] dark:text-[#E89B5B]/85 transition-transform duration-500 group-hover:rotate-45"
      >
        <rect
          x="10"
          y="10"
          width="28"
          height="28"
          stroke="currentColor"
          strokeWidth="1.6"
          fill="currentColor"
          fillOpacity="0.08"
          rx="2"
        />
        <rect
          x="10"
          y="10"
          width="28"
          height="28"
          stroke="currentColor"
          strokeWidth="1.6"
          fill="currentColor"
          fillOpacity="0.06"
          rx="2"
          transform="rotate(45 24 24)"
        />
      </svg>
      <span className="relative z-10 text-xs font-bold tabular-nums text-[#1E3A52] dark:text-slate-100">
        {number}
      </span>
    </div>
  );
}
