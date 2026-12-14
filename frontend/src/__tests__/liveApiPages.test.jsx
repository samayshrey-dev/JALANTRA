import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import apiClient, {
  getDataSourceStatus,
  requestWithMockFallback,
} from '../services/apiClient';
import { PreferencesProvider } from '../context/PreferencesContext';
import { ToastProvider } from '../context/ToastContext';
import { FilterProvider } from '../context/FilterContext';
import { AlertProvider } from '../context/AlertContext';
import MockDataBanner from '../components/common/MockDataBanner';
import DashboardPage from '../pages/DashboardPage';
import GroundwaterPage from '../pages/GroundwaterPage';
import ScarcityPage from '../pages/ScarcityPage';
import FloodingPage from '../pages/FloodingPage';
import ContaminationPage from '../pages/ContaminationPage';
import RiskMapPage from '../pages/RiskMapPage';
import ReportsPage from '../pages/ReportsPage';
import ComparePage from '../pages/ComparePage';

vi.mock('recharts', async () => {
  const actual = await vi.importActual('recharts');
  return {
    ...actual,
    ResponsiveContainer: ({ children }) => <div style={{ width: 600, height: 240 }}>{children}</div>,
  };
});

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }) => <div data-testid="leaflet-map">{children}</div>,
  TileLayer: () => <div data-testid="leaflet-tiles" />,
  GeoJSON: () => <div data-testid="leaflet-geojson" />,
  CircleMarker: ({ children }) => <div data-testid="leaflet-marker">{children}</div>,
  Tooltip: ({ children }) => <span>{children}</span>,
  Popup: ({ children }) => <div>{children}</div>,
  useMap: () => ({ setView: vi.fn(), zoomIn: vi.fn(), zoomOut: vi.fn() }),
  useMapEvents: () => null,
}));

function buildRealRoutesMock() {
  const realLocations = [
    {
      id: '10000000-0000-4000-8000-000000000001',
      code: 'GCC-CITY',
      name: 'Greater Chennai Corporation',
      location_type: 'city',
      city: 'Chennai',
      elevation_m: 6.5,
      supported_modules: ['scarcity'],
      is_mock: false,
      data_source: 'GCC 2022',
      dataset_date: '2022-01-01',
    },
    {
      id: '10000000-0000-4000-8000-000000000002',
      code: 'GCC-Z13',
      name: 'Zone 13 Adyar',
      location_type: 'zone',
      city: 'Chennai',
      elevation_m: 5.8,
      supported_modules: ['flooding'],
      is_mock: false,
      data_source: 'GCC 2022',
      dataset_date: '2022-01-01',
    },
    {
      id: '10000000-0000-4000-8000-000000000003',
      code: 'CGWB-ADAYAR_1',
      name: 'Adayar_1 (CGWB Well)',
      location_type: 'station',
      city: 'Chennai',
      elevation_m: 5.2,
      supported_modules: ['groundwater', 'contamination'],
      is_mock: false,
      data_source: 'CGWB via NWIC',
      dataset_date: '2025-01-30',
    },
  ];

  return vi.spyOn(apiClient, 'get').mockImplementation(async (url, config = {}) => {
    const params = config?.params || {};
    if (url === '/locations/') {
      return {
        data: {
          count: realLocations.length,
          total_pages: 1,
          results: realLocations,
          is_mock: false,
          data_source: 'database',
        },
      };
    }
    if (url === '/alerts/') {
      return {
        data: { count: 0, total_pages: 1, results: [], is_mock: false, data_source: 'database' },
      };
    }
    if (url === '/analytics/dashboard/') {
      return {
        data: {
          study_city: 'Chennai',
          is_mock: false,
          data_source: 'database',
          provenance: { source: 'CGWB + GCC + CMWSSB', date: '2026-12-07', licence: 'Open Data' },
          summary: {
            locations_monitored: 329,
            active_alerts: 0,
            module_statuses: {
              groundwater: { title: 'Groundwater Depletion', metric: '3.56 m bgl', risk_score: null, risk_level: null, observation_only: true, spatial_resolution: 'station' },
              scarcity: { title: 'Water Scarcity', metric: '1653.88 vs 1230 MLD', risk_score: null, risk_level: null, observation_only: true, spatial_resolution: 'city' },
              flooding: { title: 'Flood Susceptibility', metric: '215 wards/zones', risk_score: null, risk_level: null, observation_only: true, spatial_resolution: 'ward' },
              contamination: { title: 'Water Contamination', metric: '680 mg/L TDS', risk_score: null, risk_level: null, observation_only: true, spatial_resolution: 'station' },
            },
          },
          groundwater_trend: [{ month: 'Jan 25', depth_m_bgl: 3.56 }],
          supply_demand_trend: [{ period: '07 Dec 26', supply_mld: 1653.88, demand_mld: 1230, gap_mld: 0 }],
          risk_distribution: [
            { band: 'Low (0.00–0.29)', count: 0, key: 'low' },
            { band: 'Moderate (0.30–0.49)', count: 0, key: 'moderate' },
            { band: 'High (0.50–0.74)', count: 0, key: 'high' },
            { band: 'Critical (0.75–1.00)', count: 0, key: 'critical' },
          ],
          recent_alerts: [],
          recent_predictions: [],
        },
      };
    }
    if (url === '/groundwater/measurements/') {
      return {
        data: {
          location_id: realLocations[2].id,
          spatial_resolution: 'station',
          range_applied: params.range || '5y',
          is_extrapolated: false,
          latest_depth_m: 3.56,
          seasonal_change_m: -0.42,
          descriptive_stats: {
            station_count: 33,
            observation_count: 196,
            min_depth_m: 0.09,
            max_depth_m: 9.0,
            median_depth_m: 2.87,
            mean_depth_m: 3.04,
            net_observed_change_m: -0.42,
            observation_start_date: '2020-08-25',
            observation_end_date: '2025-01-30',
          },
          rainfall_correlation: {
            pearson_r: -0.147,
            paired_months: 154,
            temporal_overlap_only: true,
            rainfall_source: 'TN SW GW Telemetry',
            note: 'Co-occurring months only',
          },
          trend: [{ month: 'Jan 25', recorded_at: '2025-01-30', depth_m_bgl: 3.56, pre_monsoon: 3.56, post_monsoon: null, rainfall_mm: 12.4 }],
          station_series: [{ location_id: realLocations[2].id, location_name: 'Adayar_1 (CGWB Well)', series: [{ recorded_at: '2025-01-30', depth_m_bgl: 3.56 }] }],
          comparisons: [
            { location_id: realLocations[2].id, location_name: 'Adayar_1 (CGWB Well)', latest_depth_m: 3.56, min_depth_m: 1.2, median_depth_m: 2.9, max_depth_m: 5.4, net_observed_change_m: -0.42, pre_monsoon_m: 4.1, post_monsoon_m: 2.6, record_count: 24, risk_score: null, observation_only: true },
          ],
          alias_groups: [],
          unverified_name_pairs: [
            {
              candidate_key: 'cgwb-adyar-pair',
              candidate_label: 'Adyar / ADAYAR_1 (CGWB)',
              merged: false,
              reason: '965.7 m apart; 2 shared date(s) show conflicting depths — kept strictly separate.',
              stations: [
                { location_id: realLocations[2].id, code: 'CGWB-ADAYAR_1', raw_station_label: 'ADAYAR_1', observation_count: 4 },
                { location_id: '10000000-0000-4000-8000-000000000088', code: 'CGWB-ADYAR', raw_station_label: 'Adyar', observation_count: 5 },
              ],
            },
          ],
          is_mock: false,
          provenance: { source: 'CGWB via NWIC', date: '2025-12-31', licence: 'other-open' },
        },
      };
    }
    if (url === '/scarcity/assessments/') {
      return {
        data: {
          location_id: realLocations[0].id,
          spatial_resolution: 'city',
          unit: 'MLD',
          latest_supply_mld: 1653.88,
          latest_demand_mld: 1230,
          latest_gap_mld: 0,
          trend: [{ period: '07 Dec 26', supply_mld: 1653.88, demand_mld: 1230, gap_mld: 0 }],
          zone_breakdown: [],
          reservoirs: [],
          reservoir_summary: {},
          resolution_limitation: 'Macro city / six-reservoir resolution only. Public ward consumption logs do not exist.',
          is_mock: false,
          provenance: { source: 'CMWSSB', date: '2026-12-07' },
        },
      };
    }
    if (url === '/scarcity/reservoirs/') {
      return {
        data: {
          study_city: 'Chennai',
          spatial_resolution: 'city',
          is_mock: false,
          resolution_limitation: 'Macro city / six-reservoir resolution only. Public ward consumption logs do not exist.',
          summary: {
            observation_date: '2026-12-07',
            reservoir_count: 6,
            total_storage_mcft: 4740.08,
            total_capacity_mcft: 13222.0,
            storage_pct: 35.85,
            total_inflow_cusecs: 0,
            total_outflow_cusecs: 676,
            reservoir_outflow_mld: 1653.88,
            wtp_total_installed_capacity_mld: 1687,
            wtp_utilization_pct: 98.0,
            city_demand_reference_mld: 1230,
            net_supply_balance_mld: 423.88,
            estimated_days_of_storage_at_current_outflow: 81.2,
          },
          reservoirs: [
            { reservoir: 'POONDI', full_capacity_mcft: 3231, storage_mcft: 512, storage_pct: 15.85, storage_share_pct: 10.8, inflow_cusecs: 0, outflow_mld: 660.58, rainfall_mm: 0 },
            { reservoir: 'PUZHAL', full_capacity_mcft: 3300, storage_mcft: 2120, storage_pct: 64.24, storage_share_pct: 44.7, inflow_cusecs: 0, outflow_mld: 474.64, rainfall_mm: 0 },
            { reservoir: 'CHEMBARAMBAKKAM', full_capacity_mcft: 3645, storage_mcft: 1105, storage_pct: 30.32, storage_share_pct: 23.3, inflow_cusecs: 0, outflow_mld: 327.84, rainfall_mm: 0 },
            { reservoir: 'CHOLAVARAM', full_capacity_mcft: 1081, storage_mcft: 195, storage_pct: 18.04, storage_share_pct: 4.1, inflow_cusecs: 0, outflow_mld: 19.57, rainfall_mm: 0 },
            { reservoir: 'KANNANKOTTAI THERVOY KANDIGAI', full_capacity_mcft: 500, storage_mcft: 224, storage_pct: 44.8, storage_share_pct: 4.7, inflow_cusecs: 0, outflow_mld: 34.25, rainfall_mm: 0 },
            { reservoir: 'VEERANAM', full_capacity_mcft: 1465, storage_mcft: 584.08, storage_pct: 39.87, storage_share_pct: 12.3, inflow_cusecs: 0, outflow_mld: 137.01, rainfall_mm: 0 },
          ],
        },
      };
    }
    if (url === '/flooding/factors/') {
      const resMode = params.resolution || 'zone';
      return {
        data: {
          study_city: 'Chennai',
          resolution: resMode,
          is_real_time_forecast: false,
          disclaimer: 'Static flood susceptibility mapping only; not a real-time flood forecast.',
          susceptibility_summary: {
            unit_count: resMode === 'ward' ? 200 : 15,
            total_historical_hotspots: 380,
            total_cflows_high_hazard_sq_km: 43.41,
            median_elevation_m: 7.55,
            mean_drainage_density_km_per_sq_km: 7.21,
          },
          factors: [
            {
              location_id: realLocations[1].id,
              location_name: resMode === 'ward' ? 'Ward 177 (Adyar)' : 'Zone 13 Adyar',
              elevation_m: 5.9,
              drainage_density_km_per_sq_km: 9.14,
              drainage_capacity_index: 0.44,
              cflows_hazard_overlap_pct: 26.2,
              historical_hotspot_count: 17,
              susceptibility_score: null,
              risk_level: null,
              observation_only: true,
            },
          ],
          distribution: [{ band: 'Moderate Elevation (5–10m MSL)', zones: resMode === 'ward' ? 200 : 15 }],
          is_mock: false,
        },
      };
    }
    if (url === '/contamination/measurements/') {
      if (params.source_type === 'surface_cpcb') {
        return {
          data: {
            count: 0,
            total_pages: 1,
            results: [],
            samples: [],
            trends: [],
            completeness: {},
            station_stats: [],
            reference_standards: {},
            evidence_notice: 'Water is never declared safe or unsafe without validated laboratory evidence.',
            potability_assessment_supported: false,
            is_mock: false,
          },
        };
      }
      return {
        data: {
          count: 169,
          total_pages: 7,
          potability_assessment_supported: false,
          evidence_notice: 'Water is never declared safe or unsafe without validated laboratory evidence.',
          reference_standards: { ph: { standard: 'BIS IS 10500:2012' } },
          completeness: {
            tds_mg_l: { non_null_count: 160, total_count: 169, completeness_pct: 94.7 },
            dissolved_oxygen_mg_l: { non_null_count: 50, total_count: 169, completeness_pct: 29.6 },
          },
          station_stats: [
            { location_id: realLocations[2].id, location_name: 'PORUR LAKE (CPCB)', dataset_name: 'CPCB NWMP', sample_count: 12, latest_sample: '2024-12-01', parameters: { tds_mg_l: { min: 410, median: 560, max: 720, latest: 610 } } },
          ],
          results: [
            { id: 'wq-1', location_id: realLocations[2].id, location_name: 'PORUR LAKE (CPCB)', sampled_at: '2024-12-01T00:00:00Z', ph: 7.3, tds_mg_l: 610, turbidity_ntu: null, dissolved_oxygen_mg_l: 6.4, nitrate_mg_l: null, fecal_coliform_cfu: null, lab_verified: true, bis_reference_exceedances: ['tds_above_500_mg_l'], potability_status: 'lab_record_available', is_mock: false },
          ],
          samples: [
            { id: 'wq-1', location_id: realLocations[2].id, location_name: 'PORUR LAKE (CPCB)', sampled_at: '2024-12-01T00:00:00Z', ph: 7.3, tds_mg_l: 610, turbidity_ntu: null, dissolved_oxygen_mg_l: 6.4, nitrate_mg_l: null, fecal_coliform_cfu: null, lab_verified: true, bis_reference_exceedances: ['tds_above_500_mg_l'], potability_status: 'lab_record_available', is_mock: false },
          ],
          trends: [{ month: 'Dec 24', ph: 7.3, tds_mg_l: 610, dissolved_oxygen_mg_l: 6.4, turbidity_ntu: null, nitrate_mg_l: null }],
          is_mock: false,
        },
      };
    }
    if (url === '/analytics/trends/') {
      return {
        data: {
          study_city: 'Chennai',
          is_mock: false,
          provenance: { source: 'CGWB / GCC / CMWSSB / CPCB', date: '2026-12-07', licence: 'Open Data' },
          dataset_count: 8,
          historical_observations: [
            { id: 'h-1', module: 'groundwater', location_name: 'Adayar_1 (CGWB Well)', spatial_resolution: 'station', observation_date: '2025-01-30', metric_summary: '3.56 m bgl', dataset_source: 'CGWB via NWIC', licence: 'other-open', is_mock: false },
          ],
          historical_vs_predicted: [],
        },
      };
    }
    if (url === '/analytics/provenance/') {
      return {
        data: {
          count: 8,
          results: Array.from({ length: 8 }, (_, idx) => ({
            id: `ds-${idx + 1}`,
            name: `Verified Chennai Dataset ${idx + 1}`,
            module: idx === 7 ? 'contamination' : idx === 6 ? 'flooding' : 'groundwater',
            source_organization: 'Official Chennai / NWIC Registry',
            dataset_date: '2023-07-13',
            publication_date: idx === 6 ? '2023-06-01' : null,
            source_updated_date: '2023-07-13',
            ingested_at: '2026-12-08T08:00:00Z',
            geographic_coverage: 'Chennai Study Area',
            data_classification: idx === 6 ? 'derived' : 'real',
            temporal_start: '1972-08-01',
            temporal_end: '2023-07-13',
            update_frequency: 'Half-Yearly (Manual)',
            observation_date_range: { start: '1972-08-01', end: '2023-07-13' },
            observed_range: { min_date: '1972-08-01', max_date: '2023-07-13' },
            parameter_completeness: idx === 7 ? { ph: 97.4, tds_mg_l: 89.9 } : {},
            spatial_resolution: 'station',
            licence: 'other-open',
            total_record_count: 180,
            record_counts: { locations: 10, groundwater: 100, environmental: 20, water_quality: 50 },
          })),
        },
      };
    }
    if (url.endsWith('/profile/')) {
      return {
        data: {
          location: {
            id: realLocations[1].id,
            code: realLocations[1].code,
            name: realLocations[1].name,
            location_type: 'zone',
            area_sq_km: 19.8,
            elevation_m: 5.8,
          },
          terrain_and_infrastructure: {
            spatial_resolution: 'zone',
            area_sq_km: 19.8,
            elevation_m: 5.8,
            elevation_tier: 'Moderate Elevation (5–10m MSL)',
            drain_segments_count: 340,
            drain_length_km: 82.4,
            drainage_density_km_per_sq_km: 4.16,
            cflows_high_hazard_sq_km: 2.1,
            cflows_hazard_overlap_pct: 10.6,
            historical_hotspot_count: 17,
          },
          monitoring_stations: {
            spatial_resolution: 'station',
            ward_average_computed: false,
            inside_ward: {
              groundwater: [
                { location_id: realLocations[2].id, location_name: 'Inside Boundary Well', latest_depth_m: 3.56, distance_km: 0.4 },
              ],
              water_quality: [],
            },
            nearby_within_5km: {
              search_radius_km: 5.0,
              groundwater: [
                { location_id: '10000000-0000-4000-8000-000000000077', location_name: 'Outside 5km Well', latest_depth_m: 6.12, distance_km: 2.3 },
              ],
              water_quality: [],
            },
          },
          scarcity_resolution_notice: {
            ward_level_available: false,
            note: 'Water scarcity applies strictly at city / six-reservoir macro resolution.',
          },
          is_mock: false,
        },
      };
    }
    if (url === '/analytics/compare/') {
      return {
        data: {
          comparability: {
            same_granularity: true,
            periods_comparable: true,
            units_verified: true,
            is_scientifically_comparable: true,
            granularity_a: 'zone',
            granularity_b: 'zone',
            incompatibility_reasons: [],
            skipped_comparisons: [
              { domain: 'water_quality', reason: 'Only one station holds lab water-quality readings.' },
            ],
            note: 'Direct metric deltas reflect observed records at identical spatial granularity.',
          },
          location_a: { location: realLocations[1], terrain_and_infrastructure: { elevation_m: 5.8, drainage_density_km_per_sq_km: 4.16 } },
          location_b: { location: { ...realLocations[1], id: '10000000-0000-4000-8000-000000000099', name: 'Zone 09 Teynampet' }, terrain_and_infrastructure: { elevation_m: 7.4, drainage_density_km_per_sq_km: 6.12 } },
          comparable_metrics: [
            { key: 'elevation_m', label: 'Mean Elevation', unit: 'm MSL', value_a: 5.8, value_b: 7.4, delta_b_minus_a: 1.6, period_a: 'static', period_b: 'static' },
          ],
          is_mock: false,
        },
      };
    }
    return { data: {} };
  });
}

function renderLivePage(ui) {
  return render(
    <MemoryRouter>
      <PreferencesProvider>
        <ToastProvider>
          <FilterProvider>
            <AlertProvider>{ui}</AlertProvider>
          </FilterProvider>
        </ToastProvider>
      </PreferencesProvider>
    </MemoryRouter>
  );
}

describe('Phase 4D Live API Integration & Offline Fallback', () => {
  afterEach(() => {
    delete globalThis.__JALNETRA_TEST_LIVE_API__;
    vi.restoreAllMocks();
  });

  it('uses live Django API first, falls back only on network failure, and never silently mocks HTTP 400 errors', async () => {
    globalThis.__JALNETRA_TEST_LIVE_API__ = true;
    const mockFn = vi.fn(async () => ({ is_mock: true, ok: 'mock' }));

    // 1) Live API returns real data without calling mockFn
    const liveData = await requestWithMockFallback(
      async () => ({ data: { is_mock: false, locations_monitored: 329 } }),
      mockFn
    );
    expect(liveData.locations_monitored).toBe(329);
    expect(liveData._fallback_active).toBe(false);
    expect(getDataSourceStatus().mode).toBe('live');
    expect(mockFn).not.toHaveBeenCalled();

    // 2) Network failure triggers explicit offline_fallback
    const fallbackRes = await requestWithMockFallback(
      async () => {
        throw { status: 0, message: 'Network Error' };
      },
      mockFn
    );
    expect(fallbackRes._fallback_active).toBe(true);
    expect(fallbackRes.is_mock).toBe(true);
    expect(getDataSourceStatus().mode).toBe('offline_fallback');
    expect(mockFn).toHaveBeenCalledTimes(1);

    // 3) HTTP 400 validation error does NOT silently substitute mock data
    await expect(
      requestWithMockFallback(
        async () => {
          throw { status: 400, message: 'Invalid UUID' };
        },
        mockFn
      )
    ).rejects.toMatchObject({ status: 400, message: 'Invalid UUID' });
    expect(mockFn).toHaveBeenCalledTimes(1);
  });

  it('renders live DashboardPage with VERIFIED POSTGIS DATA banner and no fabricated scores', async () => {
    globalThis.__JALNETRA_TEST_LIVE_API__ = true;
    buildRealRoutesMock();

    renderLivePage(
      <>
        <MockDataBanner />
        <DashboardPage />
      </>
    );

    expect((await screen.findAllByText(/329/)).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/VERIFIED POSTGIS DATA/i)).toBeInTheDocument();
    expect(screen.getByText(/ML Inference Pending Member 1 Models/i)).toBeInTheDocument();
    expect(screen.getAllByText(/res: city/i).length).toBeGreaterThanOrEqual(1);
  });

  it('renders GroundwaterPage timeframe filters, min/median/max stats, and rainfall correlation', async () => {
    globalThis.__JALNETRA_TEST_LIVE_API__ = true;
    buildRealRoutesMock();

    renderLivePage(<GroundwaterPage />);
    expect(await screen.findByRole('button', { name: '1Y' })).toBeInTheDocument();
    expect(screen.getByText(/Min 0.09 m · Max 9 m/i)).toBeInTheDocument();
    expect(screen.getByText(/Co-occurring TN gauge months only/i)).toBeInTheDocument();
  });

  it('renders all 6 reservoirs on ScarcityPage and hides zone breakdown at city level', async () => {
    globalThis.__JALNETRA_TEST_LIVE_API__ = true;
    buildRealRoutesMock();

    renderLivePage(<ScarcityPage />);
    expect(await screen.findByText(/POONDI/)).toBeInTheDocument();
    expect(screen.getByText(/CHEMBARAMBAKKAM/)).toBeInTheDocument();
    expect(screen.getByText(/VEERANAM/)).toBeInTheDocument();
    expect(screen.getByText(/Static outflow basis/i)).toBeInTheDocument();
    expect(screen.queryByText(/Zone Supply–Demand Breakdown/i)).not.toBeInTheDocument();
  });

  it('renders FloodingPage with zone/ward toggle and real SWD/CFLOWS/hotspot metrics', async () => {
    globalThis.__JALNETRA_TEST_LIVE_API__ = true;
    const spy = buildRealRoutesMock();
    const user = userEvent.setup();

    renderLivePage(<FloodingPage />);
    expect(await screen.findByText(/380/)).toBeInTheDocument();
    expect(screen.queryByText(/Rainfall vs\. Impervious Surface/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /GCC Wards \(200\)/i }));
    await waitFor(() => {
      expect(spy).toHaveBeenCalledWith('/flooding/factors/', {
        params: expect.objectContaining({ resolution: 'ward' }),
      });
    });
  });

  it('renders ContaminationPage completeness & pagination and avoids crashes on empty samples', async () => {
    globalThis.__JALNETRA_TEST_LIVE_API__ = true;
    buildRealRoutesMock();
    const user = userEvent.setup();

    renderLivePage(<ContaminationPage />);
    expect(await screen.findByText(/Page 1 of 7/i)).toBeInTheDocument();
    expect(screen.getByText(/94\.7%/i)).toBeInTheDocument();

    // Switch to surface_cpcb mocked empty array -> verify EmptyState instead of TypeError crash
    await user.click(screen.getByRole('button', { name: /Dataset Source/i }));
    await user.click(screen.getByRole('button', { name: /CPCB Surface River/i }));
    expect(
      await screen.findByText(/No water-quality samples match the active filter/i)
    ).toBeInTheDocument();
  });

  it('renders RiskMapPage with GWR blocks & zone drilldown, and ReportsPage with 8 provenance records', async () => {
    globalThis.__JALNETRA_TEST_LIVE_API__ = true;
    buildRealRoutesMock();
    const user = userEvent.setup();

    renderLivePage(<RiskMapPage />);
    expect(await screen.findByRole('button', { name: /CGWB GWR Blocks \(16\)/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Drilldown Zone to Child Wards/i })).toBeInTheDocument();
    expect(await screen.findByTestId('ward-profile-drawer')).toBeInTheDocument();
    expect(screen.getByTestId('stations-inside-ward')).toHaveTextContent(/Inside Boundary Well/i);
    expect(screen.getByTestId('stations-nearby-outside')).toHaveTextContent(/Outside 5km Well/i);
    expect(screen.getByText(/82\.4 km \(340\)/i)).toBeInTheDocument();

    renderLivePage(<ReportsPage />);
    await user.click(await screen.findByRole('tab', { name: /Dataset Explorer & Provenance/i }));
    expect(await screen.findByText(/Verified Chennai Dataset 8/i)).toBeInTheDocument();
    expect(screen.getByText(/97\.4%/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Not separately published/i).length).toBeGreaterThanOrEqual(1);

    // Filter Dataset Explorer by classification (Derived -> dataset 7 only)
    await user.click(screen.getByRole('button', { name: 'Derived' }));
    expect(screen.getByText(/Verified Chennai Dataset 7/i)).toBeInTheDocument();
    expect(screen.queryByText(/Verified Chennai Dataset 8/i)).not.toBeInTheDocument();
  });

  it('renders ComparePage skipped/comparable checks and GroundwaterPage kept-separate pairs', async () => {
    globalThis.__JALNETRA_TEST_LIVE_API__ = true;
    buildRealRoutesMock();
    const user = userEvent.setup();

    renderLivePage(<ComparePage />);
    expect(await screen.findByText(/Comparable Spatial Granularity \(zone vs zone\)/i)).toBeInTheDocument();
    expect(screen.getByText(/\+1\.6/)).toBeInTheDocument();
    expect(screen.getByText(/Skipped \/ Non-Comparable Domains/i)).toBeInTheDocument();

    renderLivePage(<GroundwaterPage />);
    const aliasTab = await screen.findByRole('tab', { name: /Alias & Pair Audit/i });
    await user.click(aliasTab);
    expect(await screen.findByText(/Name-Similar Wells Kept Strictly Separate/i)).toBeInTheDocument();
    expect(screen.getByText(/NOT MERGED/i)).toBeInTheDocument();
  });
});
