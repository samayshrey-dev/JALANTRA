import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'border border-[#62B6C9] bg-[#62B6C9] text-[#071725] hover:bg-[#7bc5d6] active:scale-[0.985]',
  secondary:
    'border border-white/20 bg-[#102A3A] text-white hover:border-[#62B6C9] hover:text-[#62B6C9] active:scale-[0.985]',
  ghost:
    'border border-transparent bg-transparent text-[#A6AFB5] hover:bg-[#102A3A] hover:text-white active:scale-[0.985]',
  danger:
    'border border-rose-400/40 bg-rose-950/60 text-rose-100 hover:bg-rose-900/70 active:scale-[0.985]',
};

const SIZES = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2 text-xs',
  lg: 'px-6 py-2.5 text-sm',
};

export default function Button({
  variant = 'primary',
  size = 'md',
  type = 'button',
  className = '',
  disabled = false,
  loading = false,
  children,
  ...rest
}) {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center gap-1.5 rounded-sm font-medium transition-[background-color,border-color,color,transform] duration-150 focus:outline-none focus:ring-2 focus:ring-[#62B6C9]/50 disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 ${
        VARIANTS[variant] || VARIANTS.primary
      } ${SIZES[size] || SIZES.md} ${className}`}
      {...rest}
    >
      {loading && <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}
