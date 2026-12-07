import { describe, expect, it } from 'vitest';
import { classifyRiskScore } from '../utils/riskHelpers';
import { formatConfidence, formatUnitValue } from '../utils/formatters';
import { validatePredictionPayload } from '../utils/validators';
import { mockDataService } from '../services/mockDataService';

describe('riskHelpers', () => {
  it('classifies provisional 0.00-1.00 risk bands accurately', () => {
    expect(classifyRiskScore(0.0)).toBe('low');
    expect(classifyRiskScore(0.29)).toBe('low');
    expect(classifyRiskScore(0.3)).toBe('moderate');
    expect(classifyRiskScore(0.49)).toBe('moderate');
    expect(classifyRiskScore(0.5)).toBe('high');
    expect(classifyRiskScore(0.74)).toBe('high');
    expect(classifyRiskScore(0.75)).toBe('critical');
    expect(classifyRiskScore(1.0)).toBe('critical');
  });
});

describe('formatters', () => {
  it('never fabricates confidence scores when null or undefined', () => {
    expect(formatConfidence(null)).toBe('Not provided by model');
    expect(formatConfidence(undefined)).toBe('Not provided by model');
    expect(formatConfidence(0.84)).toBe('84.0%');
  });

  it('formats unit values cleanly', () => {
    expect(formatUnitValue(10.6, 'm_bgl', 1)).toBe('10.6 m_bgl');
    expect(formatUnitValue(null, 'MLD')).toBe('—');
  });
});

describe('validators', () => {
  it('validates groundwater and contamination boundaries', () => {
    const invalidGw = validatePredictionPayload('groundwater', {
      location_id: 'loc-1',
      horizon_days: 500,
      overrides: { current_depth_m: -2 },
    });
    expect(invalidGw.isValid).toBe(false);
    expect(invalidGw.errors.horizon_days).toBeDefined();
    expect(invalidGw.errors.current_depth_m).toBeDefined();

    const invalidPh = validatePredictionPayload('contamination', {
      location_id: 'loc-1',
      overrides: { ph: 16 },
    });
    expect(invalidPh.isValid).toBe(false);
    expect(invalidPh.errors.ph).toBeDefined();
  });
});

describe('mockDataService contract alignment', () => {
  it('marks all dashboard and prediction outputs with is_mock: true and null confidence', async () => {
    const summary = await mockDataService.getDashboardSummary();
    expect(summary.is_mock).toBe(true);
    expect(summary.study_city).toBe('Chennai');

    const pred = await mockDataService.runGroundwaterPrediction({
      location_id: '11111111-1111-4111-8111-111111111101',
      horizon_days: 30,
      overrides: { current_depth_m: 11.2, rainfall_mm: 120, extraction_rate_mld: 14 },
    });
    expect(pred.is_mock).toBe(true);
    expect(pred.confidence_score).toBeNull();
    expect(pred.unit).toBe('m_bgl');
    expect(pred.provisional_thresholds).toBe(true);
  });
});

