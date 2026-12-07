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
      className={`w-full text-left rounded-lg border border-slate-800 bg-[#0B1528] p-4 shadow-sm transition-colors ${
        interactive ? 'hover:border-cyan-500/40 hover:bg-[#0E1B33] focus:outline-none focus:ring-2 focus:ring-cyan-500/40' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
          {title}
        </span>
        {Icon && (
          <span className="rounded border border-slate-800 bg-[#071020] p-1.5 text-cyan-400">
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
        )}
      </div>

      <div className="mt-3 flex items-baseline gap-1.5 tabular-nums">
        <span className="text-2xl font-semibold tracking-tight text-slate-50">{value}</span>
        {unit && <span className="text-xs font-medium text-slate-400">{unit}</span>}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-2.5">
        <div className="flex items-center gap-2">
          {riskLevel && <RiskBadge level={riskLevel} score={riskScore} />}
          {!riskLevel && subtitle && <span className="text-xs text-slate-400">{subtitle}</span>}
        </div>
        <div className="flex items-center gap-1.5 font-mono text-[10px] text-slate-400">
          {resolution && (
            <span className="rounded border border-slate-700/80 bg-slate-900 px-1.5 py-0.5">
              res: {resolution}
            </span>
          )}
          {isMock && (
            <span className="rounded border border-cyan-500/30 bg-cyan-500/10 px-1.5 py-0.5 text-cyan-300">
              MOCK
            </span>
          )}
        </div>
      </div>
    </Wrapper>
  );
}
