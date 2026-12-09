import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import apiClient from '../services/apiClient';
import { mapService } from '../services/mapService';
import { PreferencesProvider } from '../context/PreferencesContext';
import LandingPage from '../pages/LandingPage';
import DocumentarySceneMedia from '../components/story/DocumentarySceneMedia';
import { DOCUMENTARY_MEDIA } from '../data/storyMedia';

const mockFlyTo = vi.fn();
const mockFlyToBounds = vi.fn();

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }) => <div data-testid="leaflet-map">{children}</div>,
  TileLayer: () => <div data-testid="leaflet-tiles" />,
  GeoJSON: ({ data }) => (
    <div data-testid="leaflet-geojson" data-count={data?.features?.length ?? 0} />
  ),
  CircleMarker: ({ children }) => <div data-testid="leaflet-marker">{children}</div>,
  Popup: ({ children }) => <div>{children}</div>,
  Tooltip: ({ children }) => <span>{children}</span>,
  useMap: () => ({
    flyTo: mockFlyTo,
    flyToBounds: mockFlyToBounds,
    setView: vi.fn(),
    zoomIn: vi.fn(),
    zoomOut: vi.fn(),
    invalidateSize: vi.fn(),
    getZoom: () => 11,
  }),
  useMapEvents: () => null,
}));

function setupLiveStoryMock() {
  return vi.spyOn(apiClient, 'get').mockImplementation(async (url, config = {}) => {
    const params = config?.params || {};
    if (url === '/analytics/dashboard/') {
      return {
        data: {
          study_city: 'Chennai',
          is_mock: false,
          summary: {
            locations_monitored: 329,
            active_alerts: 12,
            module_statuses: {},
          },
          groundwater_trend: [],
          supply_demand_trend: [],
          risk_distribution: [],
          recent_alerts: [],
          recent_predictions: [],
        },
      };
    }
    if (url === '/analytics/provenance/') {
      return {
        data: {
          count: 8,
          is_mock: false,
          results: [{ id: 'ds-1', name: 'GCC 2022 Wards', is_mock: false }],
        },
      };
    }
    if (url === '/groundwater/measurements/') {
      return {
        data: {
          study_city: 'Chennai',
          spatial_resolution: 'station',
          latest_depth_m: 3.56,
          is_mock: false,
          data_source: 'CGWB via NWIC',
          comparisons: [
            {
              location_id: 'gw-st-1',
              location_name: 'Adayar_1',
              latest_depth_m: 3.56,
              net_change_m: -0.42,
              latest_recorded_at: '2024-05-30T00:00:00Z',
            },
            {
              location_id: 'gw-st-2',
              location_name: 'Taramani',
              latest_depth_m: 6.12,
              net_change_m: 0.18,
              latest_recorded_at: '2024-05-30T00:00:00Z',
            },
          ],
          trend: [],
        },
      };
    }
    if (url === '/scarcity/reservoirs/') {
      return {
        data: {
          study_city: 'Chennai',
          spatial_resolution: 'city',
          data_source: 'CMWSSB',
          is_mock: false,
          summary: {
            reservoir_count: 6,
            total_storage_mcft: 4740.08,
            total_capacity_mcft: 13222.0,
            storage_pct: 35.85,
            total_outflow_mld: 1653.88,
          },
          reservoirs: [
            { reservoir: 'POONDI', storage_mcft: 512, full_capacity_mcft: 3231, storage_pct: 15.85 },
            { reservoir: 'CHOLAVARAM', storage_mcft: 195, full_capacity_mcft: 1081, storage_pct: 18.04 },
            { reservoir: 'PUZHAL', storage_mcft: 2120, full_capacity_mcft: 3300, storage_pct: 64.24 },
            { reservoir: 'KANNANKOTTAI THERVOY KANDIGAI', storage_mcft: 224, full_capacity_mcft: 500, storage_pct: 44.8 },
            { reservoir: 'CHEMBARAMBAKKAM', storage_mcft: 1105, full_capacity_mcft: 3645, storage_pct: 30.32 },
            { reservoir: 'VEERANAM', storage_mcft: 584.08, full_capacity_mcft: 1465, storage_pct: 39.87 },
          ],
        },
      };
    }
    if (url === '/flooding/factors/') {
      return {
        data: {
          study_city: 'Chennai',
          resolution: 'zone',
          is_mock: false,
          factors: [
            {
              location_id: 'fl-z13',
              location_name: 'Zone 13 Adyar',
              elevation_m: 5.8,
              drainage_density_km_per_sq_km: 5.71,
              cflows_hazard_overlap_pct: 22.4,
              historical_hotspot_count: 29,
            },
          ],
        },
      };
    }
    if (url === '/contamination/measurements/') {
      return {
        data: {
          study_city: 'Chennai',
          spatial_resolution: 'station',
          is_mock: false,
          data_source: 'Tamil Nadu SW GW Data Centre via NWIC',
          samples: [
            {
              id: 'wq-1',
              location_id: 'wq-st-1',
              location_name: 'Velachery Monitoring Station',
              tds_mg_l: 1120,
              nitrate_mg_l: 56.4,
              sampled_at: '2024-05-20T08:30:00Z',
            },
          ],
        },
      };
    }
    if (url === '/alerts/') {
      return {
        data: {
          count: 12,
          is_mock: false,
          results: [],
        },
      };
    }
    if (url === '/analytics/risk-map/') {
      if (params.module === 'groundwater') {
        return {
          data: {
            type: 'FeatureCollection',
            is_mock: false,
            features: [
              {
                type: 'Feature',
                id: 'gw-st-1',
                geometry: { type: 'Point', coordinates: [80.2627, 13.0089] },
                properties: { location_id: 'gw-st-1', name: 'Adayar_1', dataset_source: 'CGWB' },
              },
              {
                type: 'Feature',
                id: 'gw-st-2',
                geometry: { type: 'Point', coordinates: [80.245, 12.991] },
                properties: { location_id: 'gw-st-2', name: 'Taramani', dataset_source: 'CGWB' },
              },
            ],
          },
        };
      }
      if (params.module === 'flooding') {
        return {
          data: {
            type: 'FeatureCollection',
            is_mock: false,
            features: [
              {
                type: 'Feature',
                id: 'fl-z13',
                geometry: {
                  type: 'Polygon',
                  coordinates: [
                    [
                      [80.22, 12.98],
                      [80.27, 12.98],
                      [80.27, 13.02],
                      [80.22, 13.02],
                      [80.22, 12.98],
                    ],
                  ],
                },
                properties: { location_id: 'fl-z13', name: 'Zone 13 Adyar', dataset_source: 'GCC' },
              },
            ],
          },
        };
      }
      return {
        data: {
          type: 'FeatureCollection',
          is_mock: false,
          features: [
            {
              type: 'Feature',
              id: `feat-${params.module}`,
              geometry: { type: 'Point', coordinates: [80.24, 13.05] },
              properties: { location_id: 'wq-st-1', name: 'Chennai Node', dataset_source: 'Verified' },
            },
          ],
        },
      };
    }
    return { data: {} };
  });
}

describe('Phase M3 Documentary + Geospatial Storytelling Landing Page', () => {
  afterEach(() => {
    globalThis.__JALNETRA_TEST_LIVE_API__ = false;
    mapService.clearLayerCache();
    mockFlyTo.mockClear();
    mockFlyToBounds.mockClear();
    vi.restoreAllMocks();
  });

  it('hydrates all 6 documentary chapters with verified live backend records & camera moves', async () => {
    globalThis.__JALNETRA_TEST_LIVE_API__ = true;
    setupLiveStoryMock();
    const user = userEvent.setup();

    render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <PreferencesProvider>
          <LandingPage />
        </PreferencesProvider>
      </MemoryRouter>
    );

    // Chapter 00 — Chennai
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: /Understand Chennai’s water systems through its geography/i,
      })
    ).toBeInTheDocument();
    expect(await screen.findByText('329 Chennai sites')).toBeInTheDocument();
    expect(await screen.findByText('8 verified sources')).toBeInTheDocument();

    // Chapter 01 — Groundwater real station & camera flight on station click
    expect(await screen.findByText(/Water sits 3\.56 metres below ground level/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Taramani' }));
    await waitFor(() => {
      expect(mockFlyTo).toHaveBeenCalledWith([12.991, 80.245], 13, expect.any(Object));
    });

    // Chapter 02 — Scarcity all 6 real reservoirs & city-level caveat
    expect(screen.getByText(/stored water currently stands at 35\.9%/i)).toBeInTheDocument();
    expect(screen.getByText('POONDI')).toBeInTheDocument();
    expect(screen.getByText('CHEMBARAMBAKKAM')).toBeInTheDocument();
    expect(screen.getByText(/six-reservoir resolution/i)).toBeInTheDocument();

    // Chapter 03 — Flooding static susceptibility disclaimer
    expect(screen.getByText(/Zone 13 Adyar: Terrain & Drainage Profile/i)).toBeInTheDocument();
    expect(screen.getByText(/Static susceptibility mapping only/i)).toBeInTheDocument();

    // Chapter 04 — Contamination station readings & potability boundary
    expect(screen.getByText(/Velachery Monitoring Station: Station Screening/i)).toBeInTheDocument();
    expect(screen.getByText('1120 mg/L')).toBeInTheDocument();
    expect(screen.getByText('56.4 mg/L')).toBeInTheDocument();
    expect(screen.getByText(/never claims drinking water is potable or safe/i)).toBeInTheDocument();

    // Chapter 05 — Unified Chennai interactive basin layer toggles
    const hotspotsToggle = screen.getByRole('button', { name: /2015\/2020 Hotspots/i });
    await user.click(hotspotsToggle);
    expect(hotspotsToggle).toBeInTheDocument();

    // Media provenance & documentary framing notice
    expect(screen.getAllByText(/CC BY-SA 4\.0/i).length).toBeGreaterThan(0);
  });

  it('lazy-mounts documentary video sources and preloads only the active and immediate next chapter', () => {
    const { container, rerender } = render(
      <DocumentarySceneMedia
        media={DOCUMENTARY_MEDIA.groundwater}
        isActive
        isNext={false}
        reducedMotion={false}
      />
    );

    const activeVideo = container.querySelector('video');
    expect(activeVideo).not.toBeNull();
    expect(activeVideo.getAttribute('preload')).toBe('auto');

    rerender(
      <DocumentarySceneMedia
        media={DOCUMENTARY_MEDIA.scarcity}
        isActive={false}
        isNext
        reducedMotion={false}
      />
    );
    const nextVideo = container.querySelector('video');
    expect(nextVideo).not.toBeNull();
    expect(nextVideo.getAttribute('preload')).toBe('metadata');

    rerender(
      <DocumentarySceneMedia
        media={DOCUMENTARY_MEDIA.flooding}
        isActive={false}
        isNext={false}
        reducedMotion={false}
      />
    );
    expect(container.querySelector('video')).toBeNull();
  });

  it('falls back gracefully to verified poster image if video playback fails', () => {
    const { container } = render(
      <DocumentarySceneMedia
        media={DOCUMENTARY_MEDIA.contamination}
        isActive
        isNext={false}
        reducedMotion={false}
      />
    );

    const videoEl = container.querySelector('video');
    expect(videoEl).not.toBeNull();
    fireEvent.error(videoEl);

    expect(container.querySelector('video')).toBeNull();
    expect(screen.getByAltText(DOCUMENTARY_MEDIA.contamination.title)).toBeInTheDocument();
    expect(screen.getByText(/Poster fallback/i)).toBeInTheDocument();
  });

  it('respects reduced-motion preference by disabling autoplay video while keeping navigation intact', async () => {
    localStorage.setItem('jalnetra_user_preferences_v1', JSON.stringify({ reducedMotion: true }));
    const { container } = render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <PreferencesProvider>
          <LandingPage />
        </PreferencesProvider>
      </MemoryRouter>
    );

    expect(
      await screen.findByText(/India Water Intelligence Initiative/i)
    ).toBeInTheDocument();
    expect(screen.getByLabelText('WATER IS OUR FUTURE.')).toBeInTheDocument();
    expect(container.querySelector('video')).toBeNull();
    localStorage.clear();
  });
});
