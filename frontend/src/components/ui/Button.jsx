const VARIANTS = {
  primary:
    'border border-[#1677FF] bg-[#1677FF] text-white hover:bg-[#2583FF] active:translate-y-px',
  secondary:
    'border border-[#24466D] bg-[#091426] text-[#F5F8FF] hover:border-[#28D7FF]/60 hover:text-[#28D7FF] active:translate-y-px',
  ghost:
    'border border-transparent bg-transparent text-[#91A4BC] hover:bg-[#0B1F3A] hover:text-[#F5F8FF]',
  danger:
    'border border-rose-500/40 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25 active:translate-y-px',
};

const SIZES = {
  sm: 'px-2.5 py-1.5 text-xs',
  md: 'px-3.5 py-2 text-xs',
  lg: 'px-5 py-2.5 text-xs uppercase tracking-wider',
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
      className={`inline-flex items-center justify-center gap-1.5 rounded font-medium transition-all focus:outline-none focus:ring-2 focus:ring-[#28D7FF]/50 disabled:cursor-not-allowed disabled:opacity-50 ${
        VARIANTS[variant] || VARIANTS.primary
      } ${SIZES[size] || SIZES.md} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
