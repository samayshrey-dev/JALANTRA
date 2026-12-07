const VARIANTS = {
  primary:
    'border border-[#0B1F3A] bg-[#0B1F3A] text-white hover:bg-[#1677FF] hover:border-[#1677FF] active:translate-y-px',
  secondary:
    'border border-[#CBD5E1] bg-white text-[#0B1F3A] hover:border-[#1677FF] hover:text-[#1677FF] active:translate-y-px',
  ghost:
    'border border-transparent bg-transparent text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0B1F3A]',
  danger:
    'border border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100 active:translate-y-px',
};

const SIZES = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2 text-xs',
  lg: 'px-5 py-2.5 text-xs',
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
      className={`inline-flex items-center justify-center gap-1.5 rounded font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-[#1677FF]/40 disabled:cursor-not-allowed disabled:opacity-50 ${
        VARIANTS[variant] || VARIANTS.primary
      } ${SIZES[size] || SIZES.md} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
