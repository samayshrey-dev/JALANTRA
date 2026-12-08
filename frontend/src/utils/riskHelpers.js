/**
 * Provisional common risk-score scale (0.00 - 1.00).
 * These bands are for UI display grouping ONLY and are NOT scientifically
 * calibrated thresholds. Module-specific calibration will be applied in Phase 5.
 */
export const PROVISIONAL_RISK_BANDS = [
  { key: 'low', label: 'Low', min: 0.0, max: 0.29 },
  { key: 'moderate', label: 'Moderate', min: 0.3, max: 0.49 },
  { key: 'high', label: 'High', min: 0.5, max: 0.74 },
  { key: 'critical', label: 'Critical', min: 0.75, max: 1.0 },
];

export const PROVISIONAL_THRESHOLD_NOTICE =
  'Provisional display bands (0.00–1.00) for easy visual grouping; not scientifically calibrated thresholds.';

export const RISK_STYLES = {
  low: {
    label: 'Low',
    badgeClass: 'bg-emerald-500/12 text-emerald-300 border-emerald-400/30',
    dotClass: 'bg-emerald-400',
    hex: '#34D399',
  },
  moderate: {
    label: 'Moderate',
    badgeClass: 'bg-amber-500/12 text-amber-300 border-amber-400/30',
    dotClass: 'bg-amber-400',
    hex: '#FBBF24',
  },
  high: {
    label: 'High',
    badgeClass: 'bg-orange-500/12 text-orange-300 border-orange-400/30',
    dotClass: 'bg-orange-400',
    hex: '#FB923C',
  },
  critical: {
    label: 'Critical',
    badgeClass: 'bg-rose-500/12 text-rose-300 border-rose-400/30',
    dotClass: 'bg-rose-500',
    hex: '#FB7185',
  },
  unknown: {
    label: 'Unknown',
    badgeClass: 'bg-slate-800 text-slate-300 border-slate-700',
    dotClass: 'bg-slate-400',
    hex: '#94A3B8',
  },
};

export function classifyRiskScore(score) {
  if (typeof score !== 'number' || Number.isNaN(score)) {
    return 'unknown';
  }
  const clamped = Math.max(0, Math.min(1, score));
  if (clamped <= 0.29) return 'low';
  if (clamped <= 0.49) return 'moderate';
  if (clamped <= 0.74) return 'high';
  return 'critical';
}

export function getRiskStyle(levelOrScore) {
  const level =
    typeof levelOrScore === 'number'
      ? classifyRiskScore(levelOrScore)
      : String(levelOrScore || 'unknown').toLowerCase();
  return RISK_STYLES[level] || RISK_STYLES.unknown;
}
