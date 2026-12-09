import { createRef } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import apiClient from '../services/apiClient';
import { mapService } from '../services/mapService';
import {
  animateMapCamera,
  extractFeatureBounds,
  extractFeatureCollectionBounds,
  findFeatureByLocationId,
} from '../components/map/mapCamera';
import { PreferencesProvider } from '../context/PreferencesContext';
import ChennaiRiskMap from '../components/map/ChennaiRiskMap';

const mockFlyTo = vi.fn();
const mockFlyToBounds = vi.fn();
const mockSetView = vi.fn();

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
    setView: mockSetView,
    zoomIn: vi.fn(),
    zoomOut: vi.fn(),
    invalidateSize: vi.fn(),
    getZoom: () => 12,
  }),
  useMapEvents: () => null,
}));

describe('Phase M2 Map Choreography Engine & GIS Layer Cache', () => {
  afterEach(() => {
    globalThis.__JALNETRA_TEST_LIVE_API__ = false;
    mapService.clearLayerCache();
    mockFlyTo.mockClear();
    mockFlyToBounds.mockClear();
    mockSetView.mockClear();
    vi.restoreAllMocks();
  });

  it('caches verified GIS layers in memory and deduplicates concurrent requests', async () => {
    globalThis.__JALNETRA_TEST_LIVE_API__ = true;
    const getSpy = vi.spyOn(apiClient, 'get').mockImplementation(async (url, { params }) => {
      await new Promise((r) => setTimeout(r, 15));
      return {
        data: {
          type: 'FeatureCollection',
          crs: 'EPSG:4326',
          module: params.module,
          is_mock: false,
          features: [{ id: `f-${params.module}`, type: 'Feature', geometry: null, properties: {} }],
        },
      };
    });

    const first = await mapService.getRiskMapLayer({ module: 'groundwater' });
    const second = await mapService.getRiskMapLayer({ module: 'groundwater' });
    expect(first.module).toBe('groundwater');
    expect(second).toBe(first);
    expect(getSpy).toHaveBeenCalledTimes(1);
    expect(mapService.getCacheStats().cachedEntries).toBe(1);

    // Concurrent calls for the same uncached layer collapse into one API request
    const [a, b] = await Promise.all([
      mapService.getRiskMapLayer({ module: 'flooding' }),
      mapService.getRiskMapLayer({ module: 'flooding' }),
    ]);
    expect(a.module).toBe('flooding');
    expect(b).toBe(a);
    expect(getSpy).toHaveBeenCalledTimes(2);

    // Preloading additional layers populates cache cleanly
    await mapService.preloadLayers([{ module: 'rivers' }, { module: 'hotspots' }]);
    expect(mapService.getCacheStats().cachedEntries).toBe(4);
    expect(mapService.getCachedLayer({ module: 'rivers' })?.module).toBe('rivers');

    mapService.clearLayerCache();
    expect(mapService.getCacheStats().cachedEntries).toBe(0);
  });

  it('computes verified EPSG:4326 bounds and enforces reduced-motion camera transitions', () => {
    const pt = {
      id: 'st-1',
      geometry: { type: 'Point', coordinates: [80.2627, 13.0089] },
      properties: { location_id: 'loc-1' },
    };
    const poly = {
      id: 'z-1',
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [80.2, 13.0],
            [80.3, 13.0],
            [80.3, 13.1],
            [80.2, 13.1],
            [80.2, 13.0],
          ],
        ],
      },
      properties: { location_id: 'loc-2' },
    };

    const ptBounds = extractFeatureBounds(pt);
    expect(ptBounds).toEqual({
      center: [13.0089, 80.2627],
      bounds: [
        [13.0089, 80.2627],
        [13.0089, 80.2627],
      ],
      isPoint: true,
    });

    const collBounds = extractFeatureCollectionBounds([pt, poly]);
    expect(collBounds.bounds).toEqual([
      [13.0, 80.2],
      [13.1, 80.3],
    ]);
    expect(extractFeatureBounds({ geometry: null })).toBeNull();
    expect(findFeatureByLocationId([pt, poly], 'loc-2')?.id).toBe('z-1');

    const mapStub = { flyTo: vi.fn(), flyToBounds: vi.fn(), setView: vi.fn(), fitBounds: vi.fn() };
    animateMapCamera(mapStub, { center: [13.0089, 80.2627], zoom: 13 }, { reducedMotion: false });
    expect(mapStub.flyTo).toHaveBeenCalledTimes(1);
    expect(mapStub.setView).not.toHaveBeenCalled();

    animateMapCamera(mapStub, { center: [13.0089, 80.2627], zoom: 13 }, { reducedMotion: true });
    expect(mapStub.setView).toHaveBeenCalledWith([13.0089, 80.2627], 13, { animate: false });

    animateMapCamera(mapStub, { bounds: collBounds.bounds }, { reducedMotion: false });
    expect(mapStub.flyToBounds).toHaveBeenCalledTimes(1);

    // Graceful fallback when mock lacks flyTo
    const setViewOnlyMap = { setView: vi.fn() };
    expect(animateMapCamera(setViewOnlyMap, { bounds: collBounds.bounds })).toBe(true);
    expect(setViewOnlyMap.setView).toHaveBeenCalledTimes(1);

    // Zero-size / hidden container guard prevents Leaflet Invalid LatLng (NaN, NaN) crash
    const hiddenMap = {
      getSize: () => ({ x: 0, y: 0 }),
      invalidateSize: vi.fn(),
      flyToBounds: vi.fn(),
    };
    expect(animateMapCamera(hiddenMap, { bounds: collBounds.bounds })).toBe(false);
    expect(hiddenMap.flyToBounds).not.toHaveBeenCalled();

    // Non-finite coordinate guard
    expect(animateMapCamera(mapStub, { center: [NaN, 80.2] })).toBe(false);
  });

  it('renders multiple cached GIS layers concurrently and executes imperative & declarative camera targets', async () => {
    globalThis.__JALNETRA_TEST_LIVE_API__ = true;
    const onLayersLoaded = vi.fn();

    vi.spyOn(apiClient, 'get').mockImplementation(async (_url, { params }) => {
      if (params.module === 'groundwater') {
        return {
          data: {
            type: 'FeatureCollection',
            crs: 'EPSG:4326',
            module: 'groundwater',
            is_mock: false,
            features: [
              {
                type: 'Feature',
                id: 'gw-adayar',
                geometry: { type: 'Point', coordinates: [80.2627, 13.0089] },
                properties: {
                  location_id: 'gw-adayar',
                  name: 'Adayar_1',
                  metric_label: '3.56 m bgl',
                  dataset_source: 'CGWB via NWIC',
                  dataset_date: '2024-05-30',
                  spatial_resolution: 'station',
                  is_mock: false,
                  risk_score: null,
                },
              },
            ],
          },
        };
      }
      if (params.module === 'rivers') {
        return {
          data: {
            type: 'FeatureCollection',
            crs: 'EPSG:4326',
            module: 'rivers',
            is_mock: false,
            features: [
              {
                type: 'Feature',
                id: 'riv-cooum',
                geometry: {
                  type: 'LineString',
                  coordinates: [
                    [80.2, 13.07],
                    [80.28, 13.07],
                  ],
                },
                properties: {
                  river_name: 'Cooum River',
                  dataset_source: 'OpenStreetMap Chennai Waterways',
                  spatial_resolution: 'waterway_line',
                  is_mock: false,
                  risk_score: null,
                },
              },
            ],
          },
        };
      }
      return {
        data: {
          type: 'FeatureCollection',
          crs: 'EPSG:4326',
          module: params.module,
          is_mock: false,
          features: [
            {
              type: 'Feature',
              id: 'hs-1',
              geometry: { type: 'Point', coordinates: [80.24, 13.04] },
              properties: {
                name: 'T. Nagar Hotspot',
                dataset_source: 'GCC 2015 & 2020 Flood Hotspots',
                spatial_resolution: 'point_observation',
                is_mock: false,
                risk_score: null,
              },
            },
          ],
        },
      };
    });

    const mapRef = createRef();
    const cameraTarget = { center: [13.0089, 80.2627], zoom: 13, key: 'scene-gw' };

    render(
      <PreferencesProvider>
        <ChennaiRiskMap
          ref={mapRef}
          visibleModules={['groundwater', 'rivers', 'hotspots']}
          layerOpacities={{ groundwater: 1, rivers: 0.75, hotspots: 0.6 }}
          cameraTarget={cameraTarget}
          onLayersLoaded={onLayersLoaded}
        />
      </PreferencesProvider>
    );

    expect(await screen.findByText(/Verified Chennai GIS \(3 features\)/i)).toBeInTheDocument();
    expect(screen.getAllByTestId('leaflet-marker')).toHaveLength(2);
    expect(screen.getAllByTestId('leaflet-geojson')).toHaveLength(1);
    expect(onLayersLoaded).toHaveBeenCalledWith(
      expect.objectContaining({
        isMock: false,
        allFeatures: expect.arrayContaining([
          expect.objectContaining({ id: 'gw-adayar' }),
          expect.objectContaining({ id: 'riv-cooum' }),
          expect.objectContaining({ id: 'hs-1' }),
        ]),
      })
    );

    await waitFor(() => {
      expect(mockFlyTo).toHaveBeenCalledWith([13.0089, 80.2627], 13, expect.any(Object));
    });

    mapRef.current.resetViewport();
    expect(mockFlyTo).toHaveBeenCalledWith([13.0827, 80.2707], 11, expect.any(Object));
  });
});
