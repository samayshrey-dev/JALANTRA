import { getRiskStyle } from '../../utils/riskHelpers';

export default function RiskBadge({
  level,
  score,
  showScore = false,
  observationOnly = false,
  observationLabel = 'Observation Only',
}) {
  if (observationOnly || (level == null && (score == null || Number.isNaN(score)))) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded border border-white/15 bg-[#0B172C] px-2 py-0.5 text-xs font-medium text-[#A8BCD6]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#28D7FF]" aria-hidden="true" />
        <span>{observationLabel}</span>
      </span>
    );
  }

  const style = getRiskStyle(level ?? score);
  const formattedScore =
    typeof score === 'number' && !Number.isNaN(score) ? score.toFixed(2) : null;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-xs font-medium tabular-nums ${style.badgeClass}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dotClass}`} aria-hidden="true" />
      <span>{style.label}</span>
      {showScore && formattedScore !== null && (
        <span className="font-mono text-[11px] opacity-80">({formattedScore})</span>
      )}
    </span>
  );
}
