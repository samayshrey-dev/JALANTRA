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
      className={`ocean-panel w-full rounded-lg p-4 text-left transition-all ${interactive
          ? 'hover:border-[#28D7FF]/45 focus:outline-none focus:ring-2 focus:ring-[#28D7FF]/40'
          : ''
        }`}
    >
      <span className="block text-[11px] font-medium uppercase tracking-[0.06em] text-[#7E96B5]">
        {title}
      </span>

      <div className="mt-2.5 flex items-baseline gap-1.5 tabular-nums">
        <span className="text-2xl font-normal tracking-[-0.03em] text-[#F4F8FF] sm:text-[1.75rem]">
          {value !== null && value !== undefined && value !== '' ? value : '—'}
        </span>
        {unit && <span className="font-mono text-xs text-[#7E96B5]">{unit}</span>}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5">
        <div className="flex items-center gap-2">
          {riskLevel && <RiskBadge level={riskLevel} score={riskScore} />}
          {!riskLevel && subtitle && <span className="text-xs text-[#A8BCD6]">{subtitle}</span>}
        </div>
        {resolution && (
          <span className="font-mono text-[10px] text-[#7E96B5]">
            res: {resolution}
          </span>
        )}
      </div>
    </Wrapper>
  );
}
