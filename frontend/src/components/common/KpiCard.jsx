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
      className={`w-full rounded border border-[#E2E8F0] bg-white p-4 text-left transition-colors ${
        interactive
          ? 'hover:border-[#1677FF] focus:outline-none focus:ring-2 focus:ring-[#1677FF]/30'
          : ''
      }`}
    >
      <span className="block text-[11px] font-medium uppercase tracking-[0.06em] text-[#64748B]">
        {title}
      </span>

      <div className="mt-2.5 flex items-baseline gap-1.5 tabular-nums">
        <span className="text-2xl font-normal tracking-[-0.03em] text-[#0B1F3A] sm:text-[1.75rem]">
          {value}
        </span>
        {unit && <span className="font-mono text-xs text-[#64748B]">{unit}</span>}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#F1F5F9] pt-2.5">
        <div className="flex items-center gap-2">
          {riskLevel && <RiskBadge level={riskLevel} score={riskScore} />}
          {!riskLevel && subtitle && <span className="text-xs text-[#64748B]">{subtitle}</span>}
        </div>
        {resolution && (
          <span className="font-mono text-[10px] text-[#64748B]">
            res: {resolution}
          </span>
        )}
      </div>
    </Wrapper>
  );
}
