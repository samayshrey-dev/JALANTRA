import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'border border-[#1677FF] bg-[#1677FF] text-white hover:bg-[#2B85FF] shadow-[0_4px_14px_rgba(22,119,255,0.22)] active:scale-[0.985]',
  secondary:
    'border border-white/15 bg-[#081529] text-[#F4F8FF] hover:border-[#28D7FF]/55 hover:text-[#28D7FF] active:scale-[0.985]',
  ghost:
    'border border-transparent bg-transparent text-[#A8BCD6] hover:bg-white/[0.06] hover:text-white active:scale-[0.985]',
  danger:
    'border border-rose-500/35 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25 active:scale-[0.985]',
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
      className={`inline-flex items-center justify-center gap-1.5 rounded-full font-medium transition-[background-color,border-color,color,transform] duration-150 focus:outline-none focus:ring-2 focus:ring-[#28D7FF]/50 disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 ${
        VARIANTS[variant] || VARIANTS.primary
      } ${SIZES[size] || SIZES.md} ${className}`}
      {...rest}
    >
      {loading && <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}
