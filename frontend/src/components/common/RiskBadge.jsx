import { getRiskStyle } from '../../utils/riskHelpers';

export default function RiskBadge({ level, score, showScore = false }) {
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

