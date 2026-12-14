import { classifyRiskScore } from '../utils/riskHelpers';

/**
 * Centralized Phase 2 Mock Data Service.
 * All records are explicitly tagged with `is_mock: true` and `data_source: "mock"`.
 * No fabricated ward polygons or hardcoded real Chennai coordinates are stored here.
 * Responses align with `ml_integration/contracts/prediction_response.schema.json`.
 */

const MOCK_PROVENANCE = {
  source: 'JALNETRA Phase 2 Mock Adapter (Placeholder)',
  date: '2026-12-07',
  licence: 'Synthetic UI Placeholder — Not Real Environmental Data',
};

const MOCK_LOCATIONS = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    code: 'GCC-Z04-TONDIARPET',
    name: 'North Chennai Reference Zone (Mock)',
    location_type: 'zone',
    city: 'Chennai',
    state: 'Tamil Nadu',
    country: 'India',
    population: 485000,
    elevation_m: 4.8,
    supported_modules: ['groundwater', 'scarcity', 'flooding', 'contamination'],
    is_mock: true,
    data_source: 'mock',
  },
  {
    id: '11111111-1111-4111-8111-111111111102',
    code: 'GCC-Z09-TEYNAMPET',
    name: 'Central Chennai Reference Zone (Mock)',
    location_type: 'zone',
    city: 'Chennai',
    state: 'Tamil Nadu',
    country: 'India',
    population: 612000,
    elevation_m: 6.4,
    supported_modules: ['groundwater', 'scarcity', 'flooding', 'contamination'],
    is_mock: true,
    data_source: 'mock',
  },
  {
    id: '11111111-1111-4111-8111-111111111103',
    code: 'GCC-Z13-ADYAR',
    name: 'Adyar Basin Reference Zone (Mock)',
    location_type: 'zone',
    city: 'Chennai',
    state: 'Tamil Nadu',
    country: 'India',
    population: 528000,
    elevation_m: 5.2,
    supported_modules: ['scarcity', 'flooding', 'contamination'],
    is_mock: true,
    data_source: 'mock',
  },
  {
    id: '11111111-1111-4111-8111-111111111104',
    code: 'GCC-Z15-SHOLINGANALLUR',
    name: 'South Coastal Reference Zone (Mock)',
    location_type: 'zone',
    city: 'Chennai',
    state: 'Tamil Nadu',
    country: 'India',
    population: 440000,
    elevation_m: 3.1,
    supported_modules: ['groundwater', 'flooding'],
    is_mock: true,
    data_source: 'mock',
  },
  {
    id: '22222222-2222-4222-8222-222222222201',
    code: 'STN-GW-01',
    name: 'Observation Station Alpha (Mock)',
    location_type: 'station',
    city: 'Chennai',
    state: 'Tamil Nadu',
    country: 'India',
    population: null,
    elevation_m: 5.9,
    supported_modules: ['groundwater', 'contamination'],
    is_mock: true,
    data_source: 'mock',
  },
  {
    id: '22222222-2222-4222-8222-222222222202',
    code: 'STN-GW-02',
    name: 'Observation Station Beta (Mock)',
    location_type: 'station',
    city: 'Chennai',
    state: 'Tamil Nadu',
    country: 'India',
    population: null,
    elevation_m: 3.6,
    supported_modules: ['groundwater', 'contamination'],
    is_mock: true,
    data_source: 'mock',
  },
];

const MOCK_GROUNDWATER_SERIES = {
  '11111111-1111-4111-8111-111111111101': [
    { month: 'Jul', depth_m_bgl: 9.4, pre_monsoon: 10.2, post_monsoon: 8.6, rainfall_mm: 92 },
    { month: 'Aug', depth_m_bgl: 9.8, pre_monsoon: 10.5, post_monsoon: 8.9, rainfall_mm: 118 },
    { month: 'Sep', depth_m_bgl: 10.1, pre_monsoon: 10.9, post_monsoon: 9.0, rainfall_mm: 144 },
    { month: 'Oct', depth_m_bgl: 8.9, pre_monsoon: 10.8, post_monsoon: 8.1, rainfall_mm: 275 },
    { month: 'Nov', depth_m_bgl: 7.8, pre_monsoon: 10.4, post_monsoon: 7.4, rainfall_mm: 340 },
    { month: 'Dec', depth_m_bgl: 8.1, pre_monsoon: 10.1, post_monsoon: 7.6, rainfall_mm: 162 },
  ],
  '11111111-1111-4111-8111-111111111102': [
    { month: 'Jul', depth_m_bgl: 12.1, pre_monsoon: 13.0, post_monsoon: 11.1, rainfall_mm: 88 },
    { month: 'Aug', depth_m_bgl: 12.6, pre_monsoon: 13.4, post_monsoon: 11.4, rainfall_mm: 112 },
    { month: 'Sep', depth_m_bgl: 12.9, pre_monsoon: 13.8, post_monsoon: 11.6, rainfall_mm: 136 },
    { month: 'Oct', depth_m_bgl: 11.4, pre_monsoon: 13.5, post_monsoon: 10.4, rainfall_mm: 262 },
    { month: 'Nov', depth_m_bgl: 10.2, pre_monsoon: 12.9, post_monsoon: 9.6, rainfall_mm: 318 },
    { month: 'Dec', depth_m_bgl: 10.6, pre_monsoon: 12.5, post_monsoon: 9.9, rainfall_mm: 149 },
  ],
  default: [
    { month: 'Jul', depth_m_bgl: 11.2, pre_monsoon: 12.1, post_monsoon: 10.2, rainfall_mm: 90 },
    { month: 'Aug', depth_m_bgl: 11.7, pre_monsoon: 12.5, post_monsoon: 10.5, rainfall_mm: 115 },
    { month: 'Sep', depth_m_bgl: 12.0, pre_monsoon: 12.8, post_monsoon: 10.7, rainfall_mm: 140 },
    { month: 'Oct', depth_m_bgl: 10.7, pre_monsoon: 12.6, post_monsoon: 9.7, rainfall_mm: 268 },
    { month: 'Nov', depth_m_bgl: 9.5, pre_monsoon: 12.1, post_monsoon: 8.9, rainfall_mm: 330 },
    { month: 'Dec', depth_m_bgl: 9.9, pre_monsoon: 11.8, post_monsoon: 9.2, rainfall_mm: 155 },
  ],
};

const MOCK_SCARCITY_SERIES = [
  { period: 'Jul', supply_mld: 810, demand_mld: 985, gap_mld: 175 },
  { period: 'Aug', supply_mld: 830, demand_mld: 995, gap_mld: 165 },
  { period: 'Sep', supply_mld: 860, demand_mld: 990, gap_mld: 130 },
  { period: 'Oct', supply_mld: 915, demand_mld: 970, gap_mld: 55 },
  { period: 'Nov', supply_mld: 945, demand_mld: 960, gap_mld: 15 },
  { period: 'Dec', supply_mld: 925, demand_mld: 965, gap_mld: 40 },
];

const MOCK_FLOOD_FACTORS = [
  {
    location_id: '11111111-1111-4111-8111-111111111104',
    location_name: 'South Coastal Reference Zone (Mock)',
    elevation_m: 3.1,
    slope_deg: 0.8,
    drainage_capacity_index: 0.38,
    impervious_surface_pct: 74,
    rainfall_mm: 185,
    susceptibility_score: 0.78,
    risk_level: 'critical',
    resolution: 'zone',
  },
  {
    location_id: '11111111-1111-4111-8111-111111111101',
    location_name: 'North Chennai Reference Zone (Mock)',
    elevation_m: 4.8,
    slope_deg: 1.2,
    drainage_capacity_index: 0.45,
    impervious_surface_pct: 81,
    rainfall_mm: 165,
    susceptibility_score: 0.64,
    risk_level: 'high',
    resolution: 'zone',
  },
  {
    location_id: '11111111-1111-4111-8111-111111111103',
    location_name: 'Adyar Basin Reference Zone (Mock)',
    elevation_m: 5.2,
    slope_deg: 1.5,
    drainage_capacity_index: 0.52,
    impervious_surface_pct: 69,
    rainfall_mm: 155,
    susceptibility_score: 0.54,
    risk_level: 'high',
    resolution: 'zone',
  },
  {
    location_id: '11111111-1111-4111-8111-111111111102',
    location_name: 'Central Chennai Reference Zone (Mock)',
    elevation_m: 6.4,
    slope_deg: 2.1,
    drainage_capacity_index: 0.63,
    impervious_surface_pct: 77,
    rainfall_mm: 142,
    susceptibility_score: 0.42,
    risk_level: 'moderate',
    resolution: 'zone',
  },
];

const MOCK_WATER_QUALITY_SAMPLES = [
  {
    id: 'wq-001',
    location_id: '22222222-2222-4222-8222-222222222201',
    location_name: 'Observation Station Alpha (Mock)',
    sampled_at: '2026-12-06T09:30:00Z',
    ph: 7.2,
    tds_mg_l: 640,
    turbidity_ntu: 3.4,
    dissolved_oxygen_mg_l: 6.1,
    nitrate_mg_l: 18.5,
    fecal_coliform_cfu: 0,
    lab_verified: false,
    risk_score: 0.36,
    risk_level: 'moderate',
    spatial_resolution: 'station',
    is_mock: true,
    data_source: 'mock',
  },
  {
    id: 'wq-002',
    location_id: '22222222-2222-4222-8222-222222222202',
    location_name: 'Observation Station Beta (Mock)',
    sampled_at: '2026-12-06T10:15:00Z',
    ph: 8.1,
    tds_mg_l: 1280,
    turbidity_ntu: 6.8,
    dissolved_oxygen_mg_l: 4.3,
    nitrate_mg_l: 48.2,
    fecal_coliform_cfu: 14,
    lab_verified: false,
    risk_score: 0.68,
    risk_level: 'high',
    spatial_resolution: 'station',
    is_mock: true,
    data_source: 'mock',
  },
  {
    id: 'wq-003',
    location_id: '11111111-1111-4111-8111-111111111101',
    location_name: 'North Chennai Reference Zone (Mock)',
    sampled_at: '2026-12-05T14:00:00Z',
    ph: 7.4,
    tds_mg_l: 890,
    turbidity_ntu: 4.9,
    dissolved_oxygen_mg_l: 5.2,
    nitrate_mg_l: 31.0,
    fecal_coliform_cfu: 4,
    lab_verified: false,
    risk_score: 0.51,
    risk_level: 'high',
    spatial_resolution: 'zone',
    is_mock: true,
    data_source: 'mock',
  },
];

const MOCK_QUALITY_TRENDS = [
  { month: 'Jul', ph: 7.3, tds_mg_l: 790, turbidity_ntu: 4.1, dissolved_oxygen_mg_l: 5.8, nitrate_mg_l: 26 },
  { month: 'Aug', ph: 7.4, tds_mg_l: 840, turbidity_ntu: 4.6, dissolved_oxygen_mg_l: 5.5, nitrate_mg_l: 29 },
  { month: 'Sep', ph: 7.2, tds_mg_l: 810, turbidity_ntu: 5.0, dissolved_oxygen_mg_l: 5.4, nitrate_mg_l: 31 },
  { month: 'Oct', ph: 7.1, tds_mg_l: 720, turbidity_ntu: 6.2, dissolved_oxygen_mg_l: 5.9, nitrate_mg_l: 24 },
  { month: 'Nov', ph: 7.0, tds_mg_l: 680, turbidity_ntu: 6.9, dissolved_oxygen_mg_l: 6.2, nitrate_mg_l: 21 },
  { month: 'Dec', ph: 7.3, tds_mg_l: 760, turbidity_ntu: 4.8, dissolved_oxygen_mg_l: 5.7, nitrate_mg_l: 25 },
];

const MOCK_ALERTS = [
  {
    id: 'alt-001',
    module: 'flooding',
    location_id: '11111111-1111-4111-8111-111111111104',
    location_name: 'South Coastal Reference Zone (Mock)',
    severity: 'critical',
    status: 'active',
    title: 'Elevated terrain susceptibility index (Mock)',
    message:
      'Low drainage index (0.38) combined with high impervious cover (74%) places sample zone in the provisional Critical susceptibility band.',
    created_at: '2026-12-06T16:40:00Z',
    is_mock: true,
    data_source: 'mock',
  },
  {
    id: 'alt-002',
    module: 'groundwater',
    location_id: '11111111-1111-4111-8111-111111111102',
    location_name: 'Central Chennai Reference Zone (Mock)',
    severity: 'high',
    status: 'active',
    title: 'Seasonal groundwater depth decline observed (Mock)',
    message:
      'Sample borewell reading indicates 10.6 m bgl with elevated extraction pressure relative to pre-monsoon baseline.',
    created_at: '2026-12-06T11:20:00Z',
    is_mock: true,
    data_source: 'mock',
  },
  {
    id: 'alt-003',
    module: 'contamination',
    location_id: '22222222-2222-4222-8222-222222222202',
    location_name: 'Observation Station Beta (Mock)',
    severity: 'high',
    status: 'acknowledged',
    title: 'TDS & nitrate indicator threshold exceeded (Mock)',
    message:
      'Mock sample indicates TDS 1,280 mg/L and Nitrate 48.2 mg/L; requires lab verification before formal classification.',
    created_at: '2026-12-05T18:10:00Z',
    is_mock: true,
    data_source: 'mock',
  },
  {
    id: 'alt-004',
    module: 'scarcity',
    location_id: '11111111-1111-4111-8111-111111111101',
    location_name: 'North Chennai Reference Zone (Mock)',
    severity: 'warning',
    status: 'resolved',
    title: 'Supply-demand deficit narrowed post-rainfall (Mock)',
    message:
      'Mock supply-demand gap decreased from 175 MLD to 40 MLD across the simulated seasonal cycle.',
    created_at: '2026-12-03T08:05:00Z',
    is_mock: true,
    data_source: 'mock',
  },
];

const MOCK_RECENT_PREDICTIONS = [
  {
    id: 'pred-001',
    module: 'groundwater',
    location_id: '11111111-1111-4111-8111-111111111102',
    location_name: 'Central Chennai Reference Zone (Mock)',
    city: 'Chennai',
    analysis_resolution: 'station',
    predicted_value: 11.4,
    unit: 'm_bgl',
    risk_score: 0.58,
    risk_level: 'high',
    provisional_thresholds: true,
    confidence_score: null,
    model_version: 'mock-stub-v0',
    is_mock: true,
    created_at: '2026-12-06T15:00:00Z',
    warnings: ['Mock adapter output — pending Member 1 trained model.'],
  },
  {
    id: 'pred-002',
    module: 'scarcity',
    location_id: '11111111-1111-4111-8111-111111111101',
    location_name: 'North Chennai Reference Zone (Mock)',
    city: 'Chennai',
    analysis_resolution: 'zone',
    predicted_value: 62.5,
    unit: 'MLD',
    risk_score: 0.44,
    risk_level: 'moderate',
    provisional_thresholds: true,
    confidence_score: null,
    model_version: 'mock-stub-v0',
    is_mock: true,
    created_at: '2026-12-06T14:25:00Z',
    warnings: ['Mock adapter output — pending Member 1 trained model.'],
  },
  {
    id: 'pred-003',
    module: 'flooding',
    location_id: '11111111-1111-4111-8111-111111111104',
    location_name: 'South Coastal Reference Zone (Mock)',
    city: 'Chennai',
    analysis_resolution: 'zone',
    predicted_value: 0.78,
    unit: 'index_0_1',
    risk_score: 0.78,
    risk_level: 'critical',
    provisional_thresholds: true,
    confidence_score: null,
    model_version: 'mock-stub-v0',
    is_mock: true,
    created_at: '2026-12-06T13:10:00Z',
    warnings: [
      'Flood susceptibility mapping only; not a real-time flood forecast.',
      'Mock adapter output — pending Member 1 trained model.',
    ],
  },
  {
    id: 'pred-004',
    module: 'contamination',
    location_id: '22222222-2222-4222-8222-222222222202',
    location_name: 'Observation Station Beta (Mock)',
    city: 'Chennai',
    analysis_resolution: 'station',
    predicted_value: 0.68,
    unit: 'index_0_1',
    risk_score: 0.68,
    risk_level: 'high',
    provisional_thresholds: true,
    confidence_score: null,
    model_version: 'mock-stub-v0',
    is_mock: true,
    created_at: '2026-12-06T11:45:00Z',
    warnings: [
      'Indicator screening only; not a certified potability determination.',
      'Mock adapter output — pending Member 1 trained model.',
    ],
  },
];

export const mockDataService = {
  getProvenance() {
    return { ...MOCK_PROVENANCE, is_mock: true };
  },

  async getLocations(filters = {}) {
    let items = [...MOCK_LOCATIONS];
    if (filters.type && filters.type !== 'all') {
      items = items.filter((loc) => loc.location_type === filters.type);
    }
    if (filters.search) {
      const q = filters.search.toLowerCase();
      items = items.filter(
        (loc) =>
          loc.name.toLowerCase().includes(q) || loc.code.toLowerCase().includes(q)
      );
    }
    return {
      study_city: 'Chennai',
      reference_authority: 'Greater Chennai Corporation',
      count: items.length,
      results: items,
      is_mock: true,
      data_source: 'mock',
    };
  },

  async getDashboardSummary() {
    return {
      study_city: 'Chennai',
      study_region: 'Tamil Nadu, India',
      reference_authority: 'Greater Chennai Corporation',
      is_mock: true,
      data_source: 'mock',
      provenance: MOCK_PROVENANCE,
      summary: {
        locations_monitored: MOCK_LOCATIONS.length,
        active_alerts: MOCK_ALERTS.filter((a) => a.status === 'active').length,
        module_statuses: {
          groundwater: {
            title: 'Groundwater Depletion',
            metric: '10.6 m bgl',
            risk_score: 0.58,
            risk_level: 'high',
            spatial_resolution: 'station',
          },
          scarcity: {
            title: 'Water Scarcity',
            metric: '40 MLD gap',
            risk_score: 0.44,
            risk_level: 'moderate',
            spatial_resolution: 'zone',
          },
          flooding: {
            title: 'Flood Susceptibility',
            metric: '0.78 index',
            risk_score: 0.78,
            risk_level: 'critical',
            spatial_resolution: 'zone',
          },
          contamination: {
            title: 'Water Contamination',
            metric: '760 mg/L TDS',
            risk_score: 0.51,
            risk_level: 'high',
            spatial_resolution: 'station',
          },
        },
      },
      groundwater_trend: MOCK_GROUNDWATER_SERIES.default,
      supply_demand_trend: MOCK_SCARCITY_SERIES,
      risk_distribution: [
        { band: 'Low (0.00–0.29)', count: 2, key: 'low' },
        { band: 'Moderate (0.30–0.49)', count: 4, key: 'moderate' },
        { band: 'High (0.50–0.74)', count: 5, key: 'high' },
        { band: 'Critical (0.75–1.00)', count: 2, key: 'critical' },
      ],
      recent_alerts: MOCK_ALERTS.slice(0, 3),
      recent_predictions: MOCK_RECENT_PREDICTIONS,
    };
  },

  async getGroundwaterData(locationId) {
    const series =
      MOCK_GROUNDWATER_SERIES[locationId] || MOCK_GROUNDWATER_SERIES.default;
    const latest = series[series.length - 1];
    const earliest = series[0];
    const delta = Number((latest.depth_m_bgl - earliest.depth_m_bgl).toFixed(2));
    return {
      location_id: locationId || MOCK_LOCATIONS[0].id,
      spatial_resolution: 'station',
      unit: 'm_bgl',
      latest_depth_m: latest.depth_m_bgl,
      seasonal_change_m: delta,
      trend: series,
      comparisons: [
        {
          location_id: '11111111-1111-4111-8111-111111111101',
          location_name: 'North Chennai Reference Zone (Mock)',
          resolution: 'station',
          latest_depth_m: 8.1,
          pre_monsoon_m: 10.1,
          post_monsoon_m: 7.6,
          risk_score: 0.45,
          risk_level: 'moderate',
        },
        {
          location_id: '11111111-1111-4111-8111-111111111102',
          location_name: 'Central Chennai Reference Zone (Mock)',
          resolution: 'station',
          latest_depth_m: 10.6,
          pre_monsoon_m: 12.5,
          post_monsoon_m: 9.9,
          risk_score: 0.58,
          risk_level: 'high',
        },
        {
          location_id: '22222222-2222-4222-8222-222222222201',
          location_name: 'Observation Station Alpha (Mock)',
          alias_group_id: 'mock-alpha',
          canonical_station_name: 'Observation Station Alpha (Mock Cluster)',
          is_aliased_group: false,
          grouped_raw_names: ['Observation Station Alpha (Mock)'],
          resolution: 'station',
          latest_depth_m: 9.9,
          pre_monsoon_m: 11.8,
          post_monsoon_m: 9.2,
          risk_score: 0.55,
          risk_level: 'high',
        },
      ],
      alias_groups: [],
      unverified_name_pairs: [
        {
          candidate_key: 'mock-distinct-stations',
          candidate_label: 'Observation Station Alpha vs Beta (Mock)',
          merged: false,
          evidence_status: 'divergent_simultaneous_readings',
          divergent_shared_dates: 6,
          reason: 'Distinct monitoring stations kept strictly separate (never merged).',
          stations: [
            { location_id: '22222222-2222-4222-8222-222222222201', code: 'STN-GW-01', location_name: 'Observation Station Alpha (Mock)', raw_station_label: 'Observation Station Alpha (Mock)', observation_count: 6 },
            { location_id: '22222222-2222-4222-8222-222222222202', code: 'STN-GW-02', location_name: 'Observation Station Beta (Mock)', raw_station_label: 'Observation Station Beta (Mock)', observation_count: 6 },
          ],
        },
      ],
      alias_policy: 'Original station identifiers preserved untouched; distinct stations never merged.',
      is_mock: true,
      data_source: 'mock',
      provenance: MOCK_PROVENANCE,
    };
  },

  async runGroundwaterPrediction(payload) {
    const overrides = payload?.overrides || {};
    const baseDepth = Number(overrides.current_depth_m ?? 10.6);
    const rainfall = Number(overrides.rainfall_mm ?? 140);
    const extraction = Number(overrides.extraction_rate_mld ?? 12.5);
    const horizon = Number(payload?.horizon_days ?? 30);

    // Deterministic mock stub formula solely for UI flow demonstration
    const delta = ((extraction * 0.08 - rainfall * 0.012) * (horizon / 30));
    const predictedDepth = Number(Math.max(0.5, baseDepth + delta).toFixed(2));
    const riskScore = Number(Math.min(1, Math.max(0.05, predictedDepth / 18)).toFixed(2));

    return {
      id: `mock-gw-${Date.now()}`,
      module: 'groundwater',
      city: 'Chennai',
      location_id: payload.location_id,
      analysis_resolution: 'station',
      predicted_value: predictedDepth,
      unit: 'm_bgl',
      risk_score: riskScore,
      risk_level: classifyRiskScore(riskScore),
      provisional_thresholds: true,
      confidence_score: null,
      model_version: 'mock-stub-v0',
      is_mock: true,
      horizon_days: horizon,
      created_at: new Date().toISOString(),
      warnings: [
        'Simulated mock adapter response — not produced by a trained ML model.',
      ],
    };
  },

  async getScarcityData(locationId) {
    const latest = MOCK_SCARCITY_SERIES[MOCK_SCARCITY_SERIES.length - 1];
    return {
      location_id: locationId || MOCK_LOCATIONS[0].id,
      spatial_resolution: 'zone',
      unit: 'MLD',
      latest_supply_mld: latest.supply_mld,
      latest_demand_mld: latest.demand_mld,
      latest_gap_mld: latest.gap_mld,
      trend: MOCK_SCARCITY_SERIES,
      zone_breakdown: [
        {
          location_id: '11111111-1111-4111-8111-111111111101',
          location_name: 'North Chennai Reference Zone (Mock)',
          supply_mld: 295,
          demand_mld: 325,
          gap_mld: 30,
          risk_score: 0.42,
          risk_level: 'moderate',
        },
        {
          location_id: '11111111-1111-4111-8111-111111111102',
          location_name: 'Central Chennai Reference Zone (Mock)',
          supply_mld: 340,
          demand_mld: 385,
          gap_mld: 45,
          risk_score: 0.51,
          risk_level: 'high',
        },
        {
          location_id: '11111111-1111-4111-8111-111111111103',
          location_name: 'Adyar Basin Reference Zone (Mock)',
          supply_mld: 290,
          demand_mld: 255,
          gap_mld: 0,
          risk_score: 0.22,
          risk_level: 'low',
        },
      ],
      is_mock: true,
      data_source: 'mock',
      provenance: MOCK_PROVENANCE,
    };
  },

  async runScarcityPrediction(payload) {
    const overrides = payload?.overrides || {};
    const supply = Number(overrides.water_supply_mld ?? 925);
    const demand = Number(overrides.water_demand_mld ?? 965);
    const gap = Number(Math.max(0, demand - supply).toFixed(2));
    const ratio = demand > 0 ? gap / demand : 0;
    const riskScore = Number(Math.min(1, Math.max(0.05, ratio * 2.2)).toFixed(2));

    return {
      id: `mock-sc-${Date.now()}`,
      module: 'scarcity',
      city: 'Chennai',
      location_id: payload.location_id,
      analysis_resolution: 'zone',
      predicted_value: gap,
      unit: 'MLD',
      risk_score: riskScore,
      risk_level: classifyRiskScore(riskScore),
      provisional_thresholds: true,
      confidence_score: null,
      model_version: 'mock-stub-v0',
      is_mock: true,
      horizon_days: Number(payload?.horizon_days ?? 30),
      created_at: new Date().toISOString(),
      warnings: [
        'Simulated mock adapter response — not produced by a trained ML model.',
      ],
    };
  },

  async getFloodSusceptibilityData() {
    return {
      study_city: 'Chennai',
      disclaimer:
        'Urban flood susceptibility mapping identifies terrain and drainage vulnerability under rainfall scenarios. It is NOT a real-time flood forecasting system.',
      factors: MOCK_FLOOD_FACTORS,
      distribution: [
        { band: 'Low', zones: 0 },
        { band: 'Moderate', zones: 1 },
        { band: 'High', zones: 2 },
        { band: 'Critical', zones: 1 },
      ],
      is_mock: true,
      data_source: 'mock',
      provenance: MOCK_PROVENANCE,
    };
  },

  async runFloodSusceptibility(payload) {
    const overrides = payload?.overrides || {};
    const rainfall = Number(overrides.rainfall_mm ?? 160);
    const drainage = Number(overrides.drainage_capacity_index ?? 0.45);
    const impervious = Number(overrides.impervious_surface_pct ?? 74);

    const score = Number(
      Math.min(
        1,
        Math.max(0.05, (rainfall / 300) * 0.45 + (1 - drainage) * 0.35 + (impervious / 100) * 0.2)
      ).toFixed(2)
    );

    return {
      id: `mock-fl-${Date.now()}`,
      module: 'flooding',
      city: 'Chennai',
      location_id: payload.location_id,
      analysis_resolution: 'zone',
      predicted_value: score,
      unit: 'index_0_1',
      risk_score: score,
      risk_level: classifyRiskScore(score),
      provisional_thresholds: true,
      confidence_score: null,
      model_version: 'mock-stub-v0',
      is_mock: true,
      created_at: new Date().toISOString(),
      warnings: [
        'Flood susceptibility mapping only — NOT real-time flood forecasting.',
        'Simulated mock adapter response — not produced by a trained ML model.',
      ],
    };
  },

  async getContaminationData() {
    return {
      study_city: 'Chennai',
      evidence_notice:
        'Displays water-quality indicators only. Water is never declared safe or unsafe without validated laboratory evidence.',
      samples: MOCK_WATER_QUALITY_SAMPLES,
      trends: MOCK_QUALITY_TRENDS,
      is_mock: true,
      data_source: 'mock',
      provenance: MOCK_PROVENANCE,
    };
  },

  async runContaminationAssessment(payload) {
    const overrides = payload?.overrides || {};
    const tds = Number(overrides.tds_mg_l ?? 760);
    const turbidity = Number(overrides.turbidity_ntu ?? 4.8);
    const nitrate = Number(overrides.nitrate_mg_l ?? 28);
    const riskScore = Number(
      Math.min(1, Math.max(0.08, (tds / 2000) * 0.45 + (turbidity / 15) * 0.3 + (nitrate / 100) * 0.25)).toFixed(2)
    );

    return {
      id: `mock-wq-${Date.now()}`,
      module: 'contamination',
      city: 'Chennai',
      location_id: payload.location_id,
      analysis_resolution: 'station',
      predicted_value: riskScore,
      unit: 'index_0_1',
      risk_score: riskScore,
      risk_level: classifyRiskScore(riskScore),
      provisional_thresholds: true,
      confidence_score: null,
      model_version: 'mock-stub-v0',
      is_mock: true,
      created_at: new Date().toISOString(),
      warnings: [
        'Indicator screening only — requires lab-verified evidence before potability conclusions.',
        'Simulated mock adapter response — not produced by a trained ML model.',
      ],
    };
  },

  async getAlerts() {
    return {
      count: MOCK_ALERTS.length,
      results: MOCK_ALERTS.map((a) => ({ ...a })),
      is_mock: true,
      data_source: 'mock',
    };
  },

  async getDatasets(params = {}) {
    const mockDatasets = [
      {
        id: 'mock-ds-1',
        name: 'JALNETRA Mock Reference Dataset',
        module: 'geography',
        source_organization: MOCK_PROVENANCE.source,
        source_url: '',
        dataset_date: MOCK_PROVENANCE.date,
        publication_date: null,
        source_updated_date: MOCK_PROVENANCE.date,
        temporal_start: '2026-07-01',
        temporal_end: '2026-12-07',
        update_frequency: 'Synthetic Offline Placeholder',
        last_synced_at: '2026-12-07T00:00:00Z',
        ingested_at: '2026-12-07T00:00:00Z',
        geographic_coverage: 'Chennai Synthetic Reference Zones',
        data_classification: 'mock',
        observation_date_range: { start: '2026-07-01', end: '2026-12-07' },
        observed_range: { min_date: '2026-07-01', max_date: '2026-12-07' },
        parameter_completeness: { ph: 100, tds_mg_l: 100, nitrate_mg_l: 100 },
        spatial_resolution: 'zone',
        licence: MOCK_PROVENANCE.licence,
        is_mock: true,
        notes: 'Displayed only when backend API is unavailable or inside Vitest offline mode.',
        total_record_count: MOCK_LOCATIONS.length + 15,
        record_counts: {
          locations: MOCK_LOCATIONS.length,
          groundwater: 6,
          environmental: 6,
          water_quality: 3,
        },
      },
    ];
    const mod = params.module;
    const filtered = mod && mod !== 'all' ? mockDatasets.filter((d) => d.module === mod) : mockDatasets;
    return {
      count: filtered.length,
      include_mock: true,
      is_mock: true,
      results: filtered,
    };
  },

  async getLocationProfile(locationId) {
    const loc = MOCK_LOCATIONS.find((l) => l.id === locationId) || MOCK_LOCATIONS[0];
    const flood = MOCK_FLOOD_FACTORS.find((f) => f.location_id === loc.id);
    return {
      location: {
        ...loc,
        area_sq_km: 12.4,
        elevation_tier: loc.elevation_m < 5 ? 'Low-Lying (< 5m MSL)' : 'Moderate Elevation (5–10m MSL)',
        has_geometry: false,
        parent: null,
        child_wards_count: 0,
        dataset_source: MOCK_PROVENANCE.source,
        dataset_date: MOCK_PROVENANCE.date,
        licence: MOCK_PROVENANCE.licence,
      },
      terrain_and_infrastructure: flood
        ? {
            spatial_resolution: flood.resolution,
            recorded_at: '2026-12-07',
            area_sq_km: 12.4,
            elevation_m: flood.elevation_m,
            elevation_tier: flood.elevation_m < 5 ? 'Low-Lying (< 5m MSL)' : 'Moderate Elevation (5–10m MSL)',
            slope_deg: flood.slope_deg,
            drainage_capacity_index: flood.drainage_capacity_index,
            drain_segments_count: 84,
            drain_length_km: 18.2,
            drainage_density_km_per_sq_km: 1.47,
            cflows_high_hazard_sq_km: 1.8,
            cflows_hazard_overlap_pct: 14.5,
            historical_hotspot_count: 5,
            source_reference: 'MOCK-SWD',
            is_real_time_forecast: false,
            observation_only: true,
            risk_score: null,
            provenance: MOCK_PROVENANCE,
          }
        : null,
      groundwater_station:
        loc.location_type === 'station'
          ? {
              location_id: loc.id,
              code: loc.code,
              location_name: loc.name,
              latest_depth_m: 9.9,
              median_depth_m: 10.1,
              min_depth_m: 8.6,
              max_depth_m: 11.8,
              net_observed_change_m: 1.3,
              observation_count: 6,
              earliest_recorded_at: '2026-07-01',
              latest_recorded_at: '2026-12-01',
              series: MOCK_GROUNDWATER_SERIES.default,
            }
          : null,
      water_quality_station: null,
      monitoring_stations: {
        spatial_resolution: 'station',
        ward_average_computed: false,
        disclaimer: 'Point station observations only. Outside <= 5 km stations are never averaged into ward values.',
        inside_ward: {
          groundwater: [],
          water_quality: [],
        },
        nearby_within_5km: {
          search_radius_km: 5.0,
          groundwater: [
            {
              location_id: '22222222-2222-4222-8222-222222222201',
              location_name: 'Observation Station Alpha (Mock)',
              latest_depth_m: 9.9,
              latest_recorded_at: '2026-12-01',
              spatial_relation: 'nearby_within_5km',
              distance_km: 1.8,
              resolution_note: 'Point observation OUTSIDE boundary; never treated as a ward average.',
            },
          ],
          water_quality: [],
        },
      },
      scarcity_resolution_notice: {
        ward_level_available: false,
        applicable_resolution: 'city',
        note: 'Water scarcity applies strictly at city / six-reservoir macro resolution.',
      },
      limitations: [
        'Offline mock fallback dataset displayed because backend API is unreachable.',
      ],
      is_mock: true,
      data_source: 'mock',
    };
  },

  async compareLocations(locationAId, locationBId) {
    const profA = await this.getLocationProfile(locationAId);
    const profB = await this.getLocationProfile(locationBId);
    const same = profA.location.location_type === profB.location.location_type;
    const comparable_metrics = [];
    if (same && profA.terrain_and_infrastructure && profB.terrain_and_infrastructure) {
      comparable_metrics.push(
        {
          key: 'elevation_m',
          label: 'Mean Elevation',
          unit: 'm MSL',
          value_a: profA.terrain_and_infrastructure.elevation_m,
          value_b: profB.terrain_and_infrastructure.elevation_m,
          delta_b_minus_a: Number(
            (
              profB.terrain_and_infrastructure.elevation_m -
              profA.terrain_and_infrastructure.elevation_m
            ).toFixed(2)
          ),
        },
        {
          key: 'drainage_capacity_index',
          label: 'Structural Drainage Indicator',
          unit: '0–1 index',
          value_a: profA.terrain_and_infrastructure.drainage_capacity_index,
          value_b: profB.terrain_and_infrastructure.drainage_capacity_index,
          delta_b_minus_a: Number(
            (
              profB.terrain_and_infrastructure.drainage_capacity_index -
              profA.terrain_and_infrastructure.drainage_capacity_index
            ).toFixed(3)
          ),
        }
      );
    }
    return {
      comparability: {
        same_granularity: same,
        periods_comparable: same,
        units_verified: true,
        is_scientifically_comparable: same && comparable_metrics.length > 0,
        granularity_a: profA.location.location_type,
        granularity_b: profB.location.location_type,
        incompatibility_reasons: same
          ? []
          : ['Different spatial granularities selected; cross-scale deltas withheld.'],
        skipped_comparisons: [],
        note: same
          ? 'Offline mock comparison at identical spatial granularity.'
          : 'Different spatial granularities selected; raw side-by-side profiles preserved.',
      },
      location_a: profA,
      location_b: profB,
      comparable_metrics,
      is_mock: true,
      data_source: 'mock',
    };
  },

  async getReportsSummary() {
    return {
      study_city: 'Chennai',
      generated_at: new Date().toISOString(),
      is_mock: true,
      data_source: 'mock',
      provenance: MOCK_PROVENANCE,
      historical_vs_predicted: MOCK_RECENT_PREDICTIONS.map((p) => ({
        ...p,
        historical_baseline:
          p.module === 'groundwater'
            ? '10.6 m bgl'
            : p.module === 'scarcity'
            ? '40 MLD gap'
            : p.module === 'flooding'
            ? '0.64 index'
            : '0.51 index',
      })),
    };
  },
};

