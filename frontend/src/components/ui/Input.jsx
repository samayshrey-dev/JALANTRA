export default function Input({
  label,
  unit,
  error,
  icon: Icon,
  className = '',
  id,
  ...rest
}) {
  return (
    <label className={`flex flex-col gap-1.5 text-xs ${className}`} htmlFor={id}>
      {label && (
        <span className="flex items-center justify-between font-medium text-[#334155]">
          <span>{label}</span>
          {unit && <span className="font-mono text-[10px] text-[#64748B]">{unit}</span>}
        </span>
      )}
      <div className="relative">
        {Icon && (
          <Icon
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]"
            aria-hidden="true"
          />
        )}
        <input
          id={id}
          className={`w-full rounded border bg-white py-2 text-xs text-[#0B1F3A] placeholder:text-[#94A3B8] transition-colors focus:border-[#1677FF] focus:outline-none focus:ring-1 focus:ring-[#1677FF]/30 disabled:opacity-60 ${
            Icon ? 'pl-8 pr-3' : 'px-3'
          } ${error ? 'border-rose-400' : 'border-[#CBD5E1]'}`}
          {...rest}
        />
      </div>
      {error && <span className="text-[11px] text-rose-600">{error}</span>}
    </label>
  );
}
