import RiskBadge from './RiskBadge';

export default function KpiCard({
  title,
  value,
  unit,
  subtitle,
  riskLevel,
  riskScore,
  resolution,
  onClick,
}) {
  const interactive = typeof onClick === 'function';
  const Wrapper = interactive ? 'button' : 'div';

  return (
    <Wrapper
      type={interactive ? 'button' : undefined}
      onClick={onClick}
      className={`ocean-panel w-full rounded-sm p-4 text-left transition-colors ${interactive
        ? 'hover:border-[#62B6C9]/60 focus:outline-none focus:ring-2 focus:ring-[#62B6C9]/40'
        : ''
        }`}
    >
      <span className="block text-[11px] font-medium uppercase tracking-[0.06em] text-[#A6AFB5]">
        {title}
      </span>

      <div className="mt-2.5 flex items-baseline gap-1.5 tabular-nums">
        <span className="font-display text-2xl font-normal tracking-[-0.025em] text-white sm:text-[1.75rem]">
          {value !== null && value !== undefined && value !== '' ? value : '—'}
        </span>
        {unit && <span className="font-mono text-xs text-[#A6AFB5]">{unit}</span>}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5">
        <div className="flex items-center gap-2">
          {riskLevel && <RiskBadge level={riskLevel} score={riskScore} />}
          {!riskLevel && subtitle && <span className="text-xs text-[#A6AFB5]">{subtitle}</span>}
        </div>
        {resolution && (
          <span className="font-mono text-[10px] text-[#A6AFB5]">
            res: {resolution}
          </span>
        )}
      </div>
    </Wrapper>
  );
}
