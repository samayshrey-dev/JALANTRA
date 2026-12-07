export function formatNumber(value, decimals = 2) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '—';
  }
  return Number(value).toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatUnitValue(value, unit = '', decimals = 2) {
  const formatted = formatNumber(value, decimals);
  if (formatted === '—') return '—';
  return unit ? `${formatted} ${unit}` : formatted;
}

/**
 * Never invent or display a placeholder percentage for confidence_score.
 * Shows "Not provided by model" whenever the model does not supply a validated estimate.
 */
export function formatConfidence(confidenceScore) {
  if (confidenceScore === null || confidenceScore === undefined || Number.isNaN(Number(confidenceScore))) {
    return 'Not provided by model';
  }
  return `${(Number(confidenceScore) * 100).toFixed(1)}%`;
}

export function formatDateTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return String(isoString);
  return date.toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function formatDateOnly(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return String(isoString);
  return date.toLocaleDateString('en-IN', { dateStyle: 'medium' });
}
