import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import MockDataBanner from '../components/common/MockDataBanner';
import RiskBadge from '../components/common/RiskBadge';
import PredictionCard from '../components/common/PredictionCard';

describe('Reusable common components', () => {
  it('renders MockDataBanner with explicit DEMO / MOCK DATA tag', () => {
    render(<MockDataBanner />);
    expect(screen.getByText(/DEMO \/ MOCK DATA/i)).toBeInTheDocument();
    expect(screen.getByText(/is_mock: true/i)).toBeInTheDocument();
  });

  it('renders RiskBadge for provisional bands with score', () => {
    render(<RiskBadge level="critical" score={0.82} showScore />);
    expect(screen.getByText('Critical')).toBeInTheDocument();
    expect(screen.getByText('(0.82)')).toBeInTheDocument();
  });

  it('renders PredictionCard with null confidence shown honestly', () => {
    render(
      <PredictionCard
        prediction={{
          module: 'groundwater',
          location_name: 'Central Chennai Reference Zone (Mock)',
          predicted_value: 11.4,
          unit: 'm_bgl',
          risk_score: 0.58,
          risk_level: 'high',
          confidence_score: null,
          analysis_resolution: 'station',
          model_version: 'mock-stub-v0',
          is_mock: true,
          warnings: ['Mock adapter output'],
          created_at: '2026-12-06T15:00:00Z',
        }}
      />
    );
    expect(screen.getByText('Not provided by model')).toBeInTheDocument();
    expect(screen.getByText('mock-stub-v0')).toBeInTheDocument();
    expect(screen.getByText('station')).toBeInTheDocument();
  });
});

