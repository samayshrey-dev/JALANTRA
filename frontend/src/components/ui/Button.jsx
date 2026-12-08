const VARIANTS = {
  primary:
    'border border-[#1677FF] bg-[#1677FF] text-white hover:bg-[#2B85FF] shadow-[0_6px_20px_rgba(22,119,255,0.28)] active:translate-y-px',
  secondary:
    'border border-white/15 bg-[#0B172C] text-[#F4F8FF] hover:border-[#28D7FF]/60 hover:text-[#28D7FF] active:translate-y-px',
  ghost:
    'border border-transparent bg-transparent text-[#A8BCD6] hover:bg-white/5 hover:text-white',
  danger:
    'border border-rose-500/35 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25 active:translate-y-px',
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
  children,
  ...rest
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-1.5 rounded-full font-medium transition-all focus:outline-none focus:ring-2 focus:ring-[#28D7FF]/50 disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant] || VARIANTS.primary
        } ${SIZES[size] || SIZES.md} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
