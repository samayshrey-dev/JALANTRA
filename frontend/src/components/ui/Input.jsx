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
        <span className="flex items-center justify-between font-medium text-[#C8D6E8]">
          <span>{label}</span>
          {unit && <span className="font-mono text-[10px] text-[#91A4BC]">{unit}</span>}
        </span>
      )}
      <div className="relative">
        {Icon && (
          <Icon
            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#91A4BC]"
            aria-hidden="true"
          />
        )}
        <input
          id={id}
          className={`w-full rounded border bg-[#050B16] py-2 text-xs text-[#F5F8FF] placeholder:text-[#647A96] transition-colors focus:border-[#28D7FF] focus:outline-none focus:ring-1 focus:ring-[#28D7FF]/50 disabled:opacity-60 ${
            Icon ? 'pl-8 pr-3' : 'px-3'
          } ${error ? 'border-rose-500/60' : 'border-[#183052]'}`}
          {...rest}
        />
      </div>
      {error && <span className="text-[11px] text-rose-400">{error}</span>}
    </label>
  );
}
