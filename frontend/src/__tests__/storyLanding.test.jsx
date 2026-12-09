import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import apiClient from '../services/apiClient';
import { PreferencesProvider } from '../context/PreferencesContext';
import LandingPage from '../pages/LandingPage';
import DocumentarySceneMedia from '../components/story/DocumentarySceneMedia';
import { DOCUMENTARY_MEDIA } from '../data/storyMedia';

function setupLiveStoryMock() {
  return vi.spyOn(apiClient, 'get').mockImplementation(async (url) => {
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
    return { data: {} };
  });
}

describe('Phase M3 Documentary Storytelling Landing Page (Map-Free Fast Scroll)', () => {
  afterEach(() => {
    globalThis.__JALNETRA_TEST_LIVE_API__ = false;
    vi.restoreAllMocks();
  });

  it('hydrates all 6 documentary chapters with live backend data and keeps maps exclusively inside console routes', async () => {
    globalThis.__JALNETRA_TEST_LIVE_API__ = true;
    const apiSpy = setupLiveStoryMock();
    const user = userEvent.setup();

    const { container } = render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <PreferencesProvider>
          <LandingPage />
        </PreferencesProvider>
      </MemoryRouter>
    );

    // Ensure no Leaflet map or risk-map GeoJSON payload is rendered/fetched on LandingPage
    expect(container.querySelector('.leaflet-container')).toBeNull();
    expect(screen.queryByTestId('leaflet-map')).toBeNull();

    // Chapter 00 — Chennai
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: /See how water shapes daily life across Chennai/i,
      })
    ).toBeInTheDocument();
    expect((await screen.findAllByText('329 sites')).length).toBeGreaterThan(0);
    expect(await screen.findByText('8 sources')).toBeInTheDocument();

    const riskMapCalls = apiSpy.mock.calls.filter(([url]) => url === '/analytics/risk-map/');
    expect(riskMapCalls).toHaveLength(0);

    // Chapter 01 — Groundwater real station switch
    expect(await screen.findByText(/Water sits 3\.56 metres underground at Adayar_1/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Taramani' }));
    expect(await screen.findByText(/Water sits 6\.12 metres underground at Taramani/i)).toBeInTheDocument();

    // Chapter 02 — Scarcity all 6 real reservoirs & city-level caveat
    expect(screen.getByText(/Together, the 6 main lakes are 35\.9% full/i)).toBeInTheDocument();
    expect(screen.getByText('POONDI')).toBeInTheDocument();
    expect(screen.getByText('CHEMBARAMBAKKAM')).toBeInTheDocument();
    expect(screen.getByText(/Tracked for the whole city across its 6 reservoirs/i)).toBeInTheDocument();

    // Chapter 03 — Flooding static susceptibility disclaimer
    expect(screen.getByText(/Zone 13 Adyar: Flood Exposure/i)).toBeInTheDocument();
    expect(screen.getByText(/this is NOT a live rain or storm forecast/i)).toBeInTheDocument();

    // Chapter 04 — Contamination station readings & potability boundary
    expect(screen.getByText(/Velachery Monitoring Station: Test Reading/i)).toBeInTheDocument();
    expect(screen.getByText('1120 mg/L')).toBeInTheDocument();
    expect(screen.getByText('56.4 mg/L')).toBeInTheDocument();
    expect(screen.getByText(/never proves water is safe to drink without full certified/i)).toBeInTheDocument();

    // Chapter 05 — Unified Console entry point & media attribution
    expect(screen.getByRole('link', { name: /Open Interactive Chennai Map/i })).toHaveAttribute('href', '/map');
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
