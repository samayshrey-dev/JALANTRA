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
  'Provisional display bands (0.00–1.00) for UI grouping only; not scientifically calibrated thresholds.';

export const RISK_STYLES = {
  low: {
    label: 'Low',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    dotClass: 'bg-emerald-500',
    hex: '#10B981',
  },
  moderate: {
    label: 'Moderate',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    dotClass: 'bg-amber-500',
    hex: '#F59E0B',
  },
  high: {
    label: 'High',
    badgeClass: 'bg-orange-50 text-orange-800 border-orange-200',
    dotClass: 'bg-orange-500',
    hex: '#F97316',
  },
  critical: {
    label: 'Critical',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
    dotClass: 'bg-rose-600',
    hex: '#E11D48',
  },
  unknown: {
    label: 'Unknown',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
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
