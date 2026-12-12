import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import apiClient from '../services/apiClient';
import { mapService } from '../services/mapService';
import { PreferencesProvider } from '../context/PreferencesContext';
import LandingPage from '../pages/LandingPage';
import DocumentarySceneMedia from '../components/story/DocumentarySceneMedia';
import { DOCUMENTARY_MEDIA } from '../data/storyMedia';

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
    flyTo: vi.fn(),
    flyToBounds: vi.fn(),
    setView: vi.fn(),
    zoomIn: vi.fn(),
    zoomOut: vi.fn(),
    invalidateSize: vi.fn(),
    getZoom: () => 11,
    getSize: () => ({ x: 800, y: 480 }),
  }),
  useMapEvents: () => null,
}));

function setupLiveLandingMock() {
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
              latest_recorded_at: '2024-05-30T00:00:00Z',
            },
            {
              location_id: 'gw-st-2',
              location_name: 'Taramani',
              latest_depth_m: 6.12,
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
            { reservoir: 'KANNANKOTTAI', storage_mcft: 224, full_capacity_mcft: 500, storage_pct: 44.8 },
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
              historical_hotspot_count: 380,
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
      return { data: { count: 12, is_mock: false, results: [] } };
    }
    if (url === '/analytics/risk-map/') {
      return {
        data: {
          type: 'FeatureCollection',
          crs: 'EPSG:4326',
          module: params.module || 'groundwater',
          is_mock: false,
          features: [
            {
              type: 'Feature',
              id: 'gw-st-1',
              geometry: { type: 'Point', coordinates: [80.2627, 13.0089] },
              properties: {
                location_id: 'gw-st-1',
                name: 'Adayar_1',
                dataset_source: 'CGWB',
                dataset_date: '2024-05-30',
              },
            },
          ],
        },
      };
    }
    return { data: {} };
  });
}

describe('JALNETRA Cinematic 11-Section Storytelling Landing Page', () => {
  afterEach(() => {
    globalThis.__JALNETRA_TEST_LIVE_API__ = false;
    mapService.clearLayerCache();
    vi.restoreAllMocks();
  });

  it('renders all 11 editorial sections with live verified data, interactive map, cards, steps, and comparison slider', async () => {
    globalThis.__JALNETRA_TEST_LIVE_API__ = true;
    setupLiveLandingMock();
    const user = userEvent.setup();

    render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <PreferencesProvider>
          <LandingPage />
        </PreferencesProvider>
      </MemoryRouter>
    );

    // Opening Hero
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: /Understanding Chennai's Water Challenges\./i,
      })
    ).toBeInTheDocument();
    expect(screen.getByText(/See how water, weather and the city connect/i)).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /Explore Chennai/i }).length).toBeGreaterThan(0);

    // Story 1 — The City (#F4F1EA)
    expect(
      screen.getByRole('heading', { level: 2, name: /Every city has a relationship with water\./i })
    ).toBeInTheDocument();

    // The Four Water Challenges — Strict 4-Card Section
    expect(
      screen.getByRole('heading', { level: 2, name: /Four water challenges shaping Chennai\./i })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Beneath the Surface' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Our Water Supply' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'When Water Rises' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: "What's in Our Water?" })).toBeInTheDocument();

    // Stories 2-5 with interactive station records and authentic guardrails
    expect(
      screen.getByRole('heading', {
        level: 3,
        name: /Much of Chennai's water lies beneath our feet\./i,
      })
    ).toBeInTheDocument();
    expect(screen.getAllByText(/3\.56 m below ground/i).length).toBeGreaterThan(0);
    await user.click(screen.getByRole('button', { name: 'Taramani' }));
    expect(await screen.findByText(/6\.12 m below ground/i)).toBeInTheDocument();

    expect(
      screen.getByRole('heading', { level: 3, name: /Every drop has a journey\./i })
    ).toBeInTheDocument();
    expect(screen.getByText('POONDI')).toBeInTheDocument();
    expect(screen.getByText('CHEMBARAMBAKKAM')).toBeInTheDocument();

    expect(
      screen.getByRole('heading', { level: 3, name: /Rain changes the way a city moves\./i })
    ).toBeInTheDocument();
    expect(screen.getByText(/not a real-time rainfall or flood forecast/i)).toBeInTheDocument();

    expect(
      screen.getByRole('heading', {
        level: 3,
        name: /Water is not just about how much we have\./i,
      })
    ).toBeInTheDocument();
    expect(screen.getAllByText(/1120 mg\/L TDS/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/never certify drinking-water potability/i)).toBeInTheDocument();

    // Story 6 — Bringing It Together: Interactive Chennai Map
    expect(
      screen.getByRole('heading', { level: 2, name: /One city\. A clearer picture\./i })
    ).toBeInTheDocument();
    expect(screen.getByTestId('leaflet-map')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Open Full Map/i })).toHaveAttribute('href', '/map');

    // Comparison Slider
    expect(
      screen.getByRole('heading', { level: 2, name: /See how Chennai's datasets overlap\./i })
    ).toBeInTheDocument();
    const slider = screen.getByRole('slider', { name: /Compare Chennai environmental data layers/i });
    fireEvent.change(slider, { target: { value: '70' } });
    expect(screen.getByText((_, node) => node?.textContent === 'Comparison blend: 70% / 30%')).toBeInTheDocument();

    // How JALNETRA Works, Chennai at a Glance, Provenance, About, Final CTA
    expect(
      screen.getByRole('heading', { level: 2, name: /From information to understanding\./i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: /Measured records, clearly stated\./i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: /Built on real information\./i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: /Understanding water\. Understanding our city\./i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: /Chennai's water story is still unfolding\./i })
    ).toBeInTheDocument();
  });

  it('lazy-mounts documentary video sources and falls back cleanly on playback error or reduced motion', () => {
    const { container, rerender } = render(
      <DocumentarySceneMedia
        media={DOCUMENTARY_MEDIA.opening}
        isActive
        isNext={false}
        reducedMotion={false}
      />
    );
    const activeVideo = container.querySelector('video');
    expect(activeVideo).not.toBeNull();
    expect(activeVideo.getAttribute('preload')).toBe('auto');

    fireEvent.error(activeVideo);
    expect(container.querySelector('video')).toBeNull();
    expect(screen.getByAltText(DOCUMENTARY_MEDIA.opening.title)).toBeInTheDocument();

    rerender(
      <DocumentarySceneMedia
        media={DOCUMENTARY_MEDIA.scarcity}
        isActive
        isNext={false}
        reducedMotion
      />
    );
    expect(container.querySelector('video')).toBeNull();
  });
});
