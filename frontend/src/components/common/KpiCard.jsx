import RiskBadge from './RiskBadge';

export default function KpiCard({
  title,
  value,
  unit,
  subtitle,
  icon: Icon,
  riskLevel,
  riskScore,
  resolution,
  isMock = true,
  onClick,
}) {
  const interactive = typeof onClick === 'function';
  const Wrapper = interactive ? 'button' : 'div';

  return (
    <Wrapper
      type={interactive ? 'button' : undefined}
      onClick={onClick}
      className={`tech-panel w-full rounded p-4 text-left transition-colors ${
        interactive
          ? 'hover:border-[#28D7FF]/50 focus:outline-none focus:ring-1 focus:ring-[#28D7FF]'
          : ''
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#91A4BC]">
          {title}
        </span>
        {Icon && (
          <span className="rounded border border-[#24466D] bg-[#0B1F3A] p-1.5 text-[#28D7FF]">
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
        )}
      </div>

      <div className="mt-3 flex items-baseline gap-1.5 tabular-nums">
        <span className="font-display text-2xl font-semibold tracking-tight text-[#F5F8FF]">
          {value}
        </span>
        {unit && <span className="font-mono text-xs text-[#91A4BC]">{unit}</span>}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#183052] pt-2.5">
        <div className="flex items-center gap-2">
          {riskLevel && <RiskBadge level={riskLevel} score={riskScore} />}
          {!riskLevel && subtitle && <span className="text-xs text-[#91A4BC]">{subtitle}</span>}
        </div>
        <div className="flex items-center gap-1.5 font-mono text-[10px] text-[#91A4BC]">
          {resolution && (
            <span className="rounded border border-[#183052] bg-[#050B16] px-1.5 py-0.5">
              res: {resolution}
            </span>
          )}
          {isMock && (
            <span className="rounded border border-[#24466D] bg-[#1677FF]/15 px-1.5 py-0.5 text-[#28D7FF]">
              MOCK
            </span>
          )}
        </div>
      </div>
    </Wrapper>
  );
}
