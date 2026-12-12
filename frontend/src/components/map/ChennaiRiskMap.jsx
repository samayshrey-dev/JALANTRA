import 'leaflet/dist/leaflet.css';
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  CircleMarker,
  GeoJSON,
  MapContainer,
  Popup,
  TileLayer,
  Tooltip as LeafletTooltip,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import { AlertTriangle, Compass, Layers, Loader2, Minus, Navigation, Plus } from 'lucide-react';
import { mapService } from '../../services/mapService';
import { usePreferences } from '../../context/PreferencesContext';
import { isReducedMotionPreferred } from '../../motion/motionTokens';
import { getRiskStyle } from '../../utils/riskHelpers';
import {
  CHENNAI_DEFAULT_CENTER,
  CHENNAI_DEFAULT_ZOOM,
  LAYER_STYLE_PALETTE,
  animateMapCamera,
  extractFeatureBounds,
  findFeatureByLocationId,
} from './mapCamera';

const SUPPORTED_MODULES = [
  'groundwater',
  'scarcity',
  'flooding',
  'contamination',
  'hotspots',
  'rivers',
  'gwr_blocks',
];

const BASEMAPS = {
  satellite: {
    label: 'Satellite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri World Imagery',
  },
  voyager: {
    label: 'Map',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri, HERE, Garmin, OpenStreetMap contributors',
  },
  osm: {
    label: 'Streets',
    url:
      import.meta.env.VITE_MAP_TILE_URL ||
      'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  },
  dark: {
    label: 'Night',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri, HERE, Garmin, OpenStreetMap contributors',
  },
};

// Demo placeholder viewport pins strictly retained as labeled synthetic fallback (`is_mock: true`)
const DEMO_VIEWPORT_MARKERS = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    label: 'North Chennai Reference (Mock Placeholder)',
    coords: [13.128, 80.285],
    groundwater: 0.45,
    scarcity: 0.42,
    flooding: 0.64,
    contamination: 0.51,
  },
  {
    id: '11111111-1111-4111-8111-111111111102',
    label: 'Central Chennai Reference (Mock Placeholder)',
    coords: [13.052, 80.25],
    groundwater: 0.58,
    scarcity: 0.51,
    flooding: 0.42,
    contamination: 0.36,
  },
  {
    id: '11111111-1111-4111-8111-111111111103',
    label: 'Adyar Basin Reference (Mock Placeholder)',
    coords: [13.005, 80.256],
    groundwater: 0.41,
    scarcity: 0.22,
    flooding: 0.54,
    contamination: 0.38,
  },
  {
    id: '11111111-1111-4111-8111-111111111104',
    label: 'South Coastal Reference (Mock Placeholder)',
    coords: [12.912, 80.228],
    groundwater: 0.49,
    scarcity: 0.44,
    flooding: 0.78,
    contamination: 0.46,
  },
];

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function MapChoreographyBridge({
  containerRef,
  mapInstanceRef,
  cameraTarget,
  reducedMotion,
  onTelemetryChange,
}) {
  const map = useMap();

  useEffect(() => {
    mapInstanceRef.current = map;
    return () => {
      if (mapInstanceRef.current === map) {
        mapInstanceRef.current = null;
      }
    };
  }, [map, mapInstanceRef]);

  useEffect(() => {
    const refreshSize = () => map?.invalidateSize?.();
    const timer = setTimeout(refreshSize, 120);
    window.addEventListener('resize', refreshSize);

    let observer = null;
    if (typeof ResizeObserver !== 'undefined' && containerRef?.current) {
      observer = new ResizeObserver(refreshSize);
      observer.observe(containerRef.current);
    }

    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', refreshSize);
      observer?.disconnect();
    };
  }, [map, containerRef]);

  useEffect(() => {
    if (!cameraTarget) return;
    animateMapCamera(map, cameraTarget, { reducedMotion });
  }, [map, cameraTarget, reducedMotion]);

  useMapEvents({
    mousemove(e) {
      onTelemetryChange?.({
        lat: e.latlng.lat.toFixed(4),
        lng: e.latlng.lng.toFixed(4),
        zoom: typeof map.getZoom === 'function' ? map.getZoom() : CHENNAI_DEFAULT_ZOOM,
      });
    },
    zoomend() {
      onTelemetryChange?.((prev) => ({
        ...prev,
        zoom: typeof map.getZoom === 'function' ? map.getZoom() : prev.zoom,
      }));
    },
  });

  return null;
}

function MapViewportControls({ reducedMotion }) {
  const map = useMap();

  return (
    <div className="pointer-events-auto absolute right-3 top-3 z-[400] flex flex-col overflow-hidden rounded border border-white/15 bg-[#040914]/90 shadow-lg backdrop-blur-md">
      <button
        type="button"
        onClick={() => map.zoomIn?.()}
        aria-label="Zoom in map"
        className="p-2 text-[#E2ECFA] transition-colors duration-150 hover:bg-[#12284A] hover:text-[#28D7FF]"
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={() => map.zoomOut?.()}
        aria-label="Zoom out map"
        className="border-t border-white/10 p-2 text-[#E2ECFA] transition-colors duration-150 hover:bg-[#12284A] hover:text-[#28D7FF]"
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={() =>
          animateMapCamera(
            map,
            { center: CHENNAI_DEFAULT_CENTER, zoom: CHENNAI_DEFAULT_ZOOM, duration: 0.9 },
            { reducedMotion }
          )
        }
        aria-label="Reset Chennai viewport"
        title="Reset Chennai viewport"
        className="border-t border-white/10 p-2 text-[#E2ECFA] transition-colors duration-150 hover:bg-[#12284A] hover:text-[#28D7FF]"
      >
        <Compass className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

const ChennaiRiskMap = forwardRef(function ChennaiRiskMap(
  {
    activeModule = 'groundwater',
    visibleModules,
    layerOpacities = {},
    locationType = 'all',
    parentId = '',
    heightPx = 420,
    heightClass = '',
    selectedLocation,
    onSelectLocationId,
    cameraTarget = null,
    autoFocusSelected = true,
    focusBasemap,
    interactive = true,
    scrollWheelZoom,
    allowDataModeSwitch = true,
    hideControls = false,
    onLayersLoaded,
  },
  ref
) {
  let prefReduced = false;
  try {
    const prefCtx = usePreferences();
    prefReduced = Boolean(prefCtx?.prefs?.reducedMotion);
  } catch {
    prefReduced = false;
  }
  const reducedMotion = isReducedMotionPreferred(prefReduced);

  const containerRef = useRef(null);
  const mapInstanceRef = useRef(null);

  const [basemap, setBasemap] = useState(focusBasemap || 'satellite');
  const [tileErrorCount, setTileErrorCount] = useState(0);
  const [forceDemoFallback, setForceDemoFallback] = useState(false);
  const [loadingLayer, setLoadingLayer] = useState(false);
  const [layersByModule, setLayersByModule] = useState({});
  const [layerFadeIn, setLayerFadeIn] = useState(1);
  const [telemetry, setTelemetry] = useState({
    lat: CHENNAI_DEFAULT_CENTER[0].toFixed(4),
    lng: CHENNAI_DEFAULT_CENTER[1].toFixed(4),
    zoom: CHENNAI_DEFAULT_ZOOM,
  });

  useEffect(() => {
    if (focusBasemap && BASEMAPS[focusBasemap]) {
      setBasemap(focusBasemap);
    }
  }, [focusBasemap]);

  const requestedModules = useMemo(() => {
    if (Array.isArray(visibleModules) && visibleModules.length > 0) {
      return [...new Set(visibleModules.filter((m) => SUPPORTED_MODULES.includes(m)))];
    }
    return [SUPPORTED_MODULES.includes(activeModule) ? activeModule : 'groundwater'];
  }, [activeModule, visibleModules]);

  const primaryModule = requestedModules[0] || 'groundwater';
  const modulesSignature = requestedModules.join(',');

  useEffect(() => {
    let cancelled = false;
    if (forceDemoFallback) {
      setLayersByModule({});
      return undefined;
    }

    setLoadingLayer(true);
    Promise.all(
      requestedModules.map(async (modKey) => {
        const res = await mapService.getRiskMapLayer({
          module: modKey,
          locationType,
          parentId,
        });
        return [modKey, res];
      })
    )
      .then((entries) => {
        if (cancelled) return;
        const mapObj = Object.fromEntries(entries);
        setLayersByModule(mapObj);
        setLoadingLayer(false);
        const allFeats = entries.flatMap(([, res]) =>
          res && !res.is_mock ? res.features || [] : []
        );
        const allMock = entries.every(([, res]) => !res || res.is_mock);
        onLayersLoaded?.({ layersByModule: mapObj, allFeatures: allFeats, isMock: allMock });
      })
      .catch(() => {
        if (!cancelled) {
          setLoadingLayer(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [modulesSignature, locationType, parentId, forceDemoFallback]);

  // Smooth fade-in whenever active layer composition updates cleanly (instant under reduced motion)
  useEffect(() => {
    if (reducedMotion) {
      setLayerFadeIn(1);
      return undefined;
    }
    setLayerFadeIn(0.25);
    const frame = requestAnimationFrame(() => setLayerFadeIn(1));
    return () => cancelAnimationFrame(frame);
  }, [modulesSignature, locationType, parentId, reducedMotion]);

  const realLayers = useMemo(() => {
    if (forceDemoFallback) return [];
    return requestedModules
      .map((modKey) => {
        const res = layersByModule[modKey];
        const features = res && !res.is_mock ? res.features || [] : [];
        const shapeFeatures = features.filter((f) =>
          ['Polygon', 'MultiPolygon', 'LineString', 'MultiLineString'].includes(f?.geometry?.type)
        );
        const pointFeatures = features.filter((f) => f?.geometry?.type === 'Point');
        const modOpacity = (layerOpacities[modKey] ?? 1) * layerFadeIn;
        return {
          module: modKey,
          response: res,
          features,
          shapeFeatures,
          pointFeatures,
          opacity: modOpacity,
        };
      })
      .filter((layer) => layer.features.length > 0);
  }, [forceDemoFallback, requestedModules, layersByModule, layerOpacities, layerFadeIn]);

  const allRealFeatures = useMemo(
    () => realLayers.flatMap((l) => l.features),
    [realLayers]
  );

  // Selected location auto-pan/spotlight when verified geometry is present
  const selectedCameraTarget = useMemo(() => {
    if (!autoFocusSelected || !selectedLocation?.id || allRealFeatures.length === 0) {
      return null;
    }
    const feat = findFeatureByLocationId(allRealFeatures, selectedLocation.id);
    if (!feat) return null;
    const computed = extractFeatureBounds(feat);
    if (!computed) return null;
    return computed.isPoint
      ? { center: computed.center, zoom: 13, duration: 0.95, _key: `sel-${selectedLocation.id}` }
      : { bounds: computed.bounds, padding: [44, 44], maxZoom: 13, duration: 0.95, _key: `sel-${selectedLocation.id}` };
  }, [autoFocusSelected, selectedLocation?.id, allRealFeatures]);

  const effectiveCameraTarget = cameraTarget || selectedCameraTarget;

  useImperativeHandle(
    ref,
    () => ({
      flyTo: (center, zoom = CHENNAI_DEFAULT_ZOOM, duration = 1.1) =>
        animateMapCamera(mapInstanceRef.current, { center, zoom, duration }, { reducedMotion }),
      flyToBounds: (bounds, options = {}) =>
        animateMapCamera(mapInstanceRef.current, { bounds, ...options }, { reducedMotion }),
      focusLocation: (locationId) => {
        const feat = findFeatureByLocationId(allRealFeatures, locationId);
        const b = extractFeatureBounds(feat);
        if (!b) return false;
        return animateMapCamera(
          mapInstanceRef.current,
          b.isPoint ? { center: b.center, zoom: 13 } : { bounds: b.bounds, maxZoom: 13 },
          { reducedMotion }
        );
      },
      resetViewport: () =>
        animateMapCamera(
          mapInstanceRef.current,
          { center: CHENNAI_DEFAULT_CENTER, zoom: CHENNAI_DEFAULT_ZOOM, duration: 0.9 },
          { reducedMotion }
        ),
      getMap: () => mapInstanceRef.current,
    }),
    [allRealFeatures, reducedMotion]
  );

  const showingRealData = !forceDemoFallback && allRealFeatures.length > 0;
  const activeTile = BASEMAPS[basemap] || BASEMAPS.satellite;
  const moduleKey = ['groundwater', 'scarcity', 'flooding', 'contamination'].includes(
    primaryModule
  )
    ? primaryModule
    : 'groundwater';

  const primaryResponse = layersByModule[primaryModule];
  const firstRealProps = allRealFeatures[0]?.properties || {};
  const realSourceSummary =
    requestedModules.length > 1
      ? `${requestedModules.length} active GIS layers`
      : firstRealProps.dataset_source || 'Verified PostGIS Dataset';
  const realDateSummary = firstRealProps.dataset_date || 'Archived';
  const realResSummary =
    requestedModules.length > 1
      ? 'multi-scale (EPSG:4326)'
      : firstRealProps.analysis_resolution || firstRealProps.spatial_resolution || locationType;

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden rounded border border-white/[0.11] bg-[#040914] shadow-2xl ${heightPx ? '' : 'h-full w-full'
        }`}
    >
      <div
        className={`w-full ${heightClass}`}
        style={
          heightPx
            ? { height: `${heightPx}px`, minHeight: `${Math.min(heightPx, 240)}px` }
            : { minHeight: '280px' }
        }
      >
        <MapContainer
          center={CHENNAI_DEFAULT_CENTER}
          zoom={CHENNAI_DEFAULT_ZOOM}
          zoomControl={false}
          scrollWheelZoom={scrollWheelZoom ?? interactive}
          dragging={interactive}
          style={{ height: '100%', width: '100%' }}
        >
          <MapChoreographyBridge
            containerRef={containerRef}
            mapInstanceRef={mapInstanceRef}
            cameraTarget={effectiveCameraTarget}
            reducedMotion={reducedMotion}
            onTelemetryChange={setTelemetry}
          />
          <TileLayer
            key={basemap}
            attribution={activeTile.attribution}
            url={activeTile.url}
            eventHandlers={{
              tileerror: () => setTileErrorCount((c) => c + 1),
              load: () => setTileErrorCount(0),
            }}
          />

          {/* Verified Real GeoJSON Polygons, Blocks & Waterways per active layer */}
          {showingRealData &&
            realLayers.map((layer) =>
              layer.shapeFeatures.length > 0 ? (
                <GeoJSON
                  key={`${layer.module}-${locationType}-${parentId}-${layer.shapeFeatures.length}`}
                  data={{ type: 'FeatureCollection', features: layer.shapeFeatures }}
                  style={(feature) => {
                    const opacityScale = layer.opacity;
                    if (layer.module === 'rivers') {
                      return {
                        color: LAYER_STYLE_PALETTE.rivers.stroke,
                        weight: 2.5,
                        opacity: 0.85 * opacityScale,
                      };
                    }
                    if (layer.module === 'gwr_blocks') {
                      return {
                        color: LAYER_STYLE_PALETTE.gwr_blocks.stroke,
                        weight: 1.8,
                        opacity: 0.9 * opacityScale,
                        fillColor: LAYER_STYLE_PALETTE.gwr_blocks.fill,
                        fillOpacity: 0.2 * opacityScale,
                      };
                    }
                    const props = feature?.properties || {};
                    const strokeHex =
                      props.risk_score != null
                        ? getRiskStyle(props.risk_score).hex
                        : LAYER_STYLE_PALETTE[layer.module]?.stroke || '#1677FF';
                    const isSelected = selectedLocation?.id === props.location_id;
                    return {
                      color: isSelected ? '#FFFFFF' : strokeHex,
                      weight: isSelected ? 2.5 : 1.4,
                      opacity: 0.9 * opacityScale,
                      fillColor: strokeHex,
                      fillOpacity: (isSelected ? 0.42 : 0.2) * opacityScale,
                    };
                  }}
                  onEachFeature={(feature, leafletLayer) => {
                    const props = feature?.properties || {};
                    const title = escapeHtml(props.name || props.river_name || 'Chennai Spatial Feature');
                    const extra = [
                      props.metric_label ? escapeHtml(props.metric_label) : null,
                      props.area_sq_km ? `${escapeHtml(props.area_sq_km)} km²` : null,
                      props.dataset_source ? `Source: ${escapeHtml(props.dataset_source)}` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ');
                    leafletLayer.bindTooltip(
                      `<strong>${title}</strong>${extra ? `<br/>${extra}` : ''}`,
                      { sticky: true }
                    );
                    if (props.location_id) {
                      leafletLayer.on('click', () => onSelectLocationId?.(props.location_id));
                    }
                  }}
                />
              ) : null
            )}

          {/* Verified Real Monitoring Stations & Flood Hotspot Points */}
          {showingRealData &&
            realLayers.flatMap((layer) =>
              layer.pointFeatures.map((feat, idx) => {
                const [lon, lat] = feat.geometry.coordinates;
                const props = feat.properties || {};
                const isHotspot = layer.module === 'hotspots';
                const hasNumericRisk = props.risk_score != null;
                const markerColor = isHotspot
                  ? LAYER_STYLE_PALETTE.hotspots.fill
                  : hasNumericRisk
                    ? getRiskStyle(props.risk_score).hex
                    : LAYER_STYLE_PALETTE[layer.module]?.fill || '#28D7FF';
                const isSelected = props.location_id && selectedLocation?.id === props.location_id;

                return (
                  <CircleMarker
                    key={`${layer.module}-${feat.id ?? 'pt'}-${idx}`}
                    center={[lat, lon]}
                    radius={isSelected ? 10.5 : isHotspot ? 5 : 6.5}
                    pathOptions={{
                      color: isSelected ? '#FFFFFF' : markerColor,
                      weight: isSelected ? 2.5 : 1.5,
                      opacity: 0.95 * layer.opacity,
                      fillColor: markerColor,
                      fillOpacity: (isSelected ? 0.88 : 0.72) * layer.opacity,
                    }}
                    eventHandlers={{
                      click: () => {
                        if (props.location_id) onSelectLocationId?.(props.location_id);
                      },
                    }}
                  >
                    <LeafletTooltip direction="top" offset={[0, -6]}>
                      <span className="text-xs font-medium">
                        {props.name || props.location || 'Chennai Observation Point'}
                      </span>
                    </LeafletTooltip>
                    <Popup>
                      <div className="space-y-1 text-xs">
                        <p className="font-semibold text-[#F4F8FF]">
                          {props.name || props.location}
                        </p>
                        {props.metric_label && (
                          <p className="font-mono text-[11px] text-[#28D7FF]">
                            {props.metric_label}
                          </p>
                        )}
                        {props.vulnerability && (
                          <p className="text-[11px] text-amber-300">
                            {props.event_year} Event · {props.vulnerability}
                          </p>
                        )}
                        <p className="font-mono text-[10px] text-emerald-300">
                          Verified GIS · res: {props.analysis_resolution || props.spatial_resolution || 'point'} · {props.dataset_source}
                        </p>
                      </div>
                    </Popup>
                  </CircleMarker>
                );
              })
            )}

          {/* Explicit Mock Demo Viewport Pins (rendered ONLY when Demo Mode is active or backend unreachable) */}
          {!showingRealData &&
            DEMO_VIEWPORT_MARKERS.map((marker) => {
              const score = marker[moduleKey] ?? 0.5;
              const style = getRiskStyle(score);
              const isSelected = selectedLocation?.id === marker.id;

              return (
                <CircleMarker
                  key={marker.id}
                  center={marker.coords}
                  radius={isSelected ? 13 : 9}
                  pathOptions={{
                    color: isSelected ? '#FFFFFF' : style.hex,
                    weight: isSelected ? 2.5 : 1.8,
                    fillColor: style.hex,
                    fillOpacity: 0.45,
                  }}
                  eventHandlers={{
                    click: () => onSelectLocationId?.(marker.id),
                  }}
                >
                  <LeafletTooltip direction="top" offset={[0, -8]}>
                    <span className="text-xs font-medium">{marker.label}</span>
                  </LeafletTooltip>
                  <Popup>
                    <div className="space-y-1.5 text-xs">
                      <p className="font-semibold text-[#F4F8FF]">{marker.label}</p>
                      <p className="text-[11px] text-[#A8BCD6]">
                        {activeModule} provisional score:{' '}
                        <span className="font-mono font-semibold text-[#28D7FF]">
                          {score.toFixed(2)} ({style.label})
                        </span>
                      </p>
                      <p className="font-mono text-[10px] text-amber-300">
                        is_mock: true · Demo viewport marker only
                      </p>
                    </div>
                  </Popup>
                </CircleMarker>
              );
            })}

          {interactive && !hideControls && <MapViewportControls reducedMotion={reducedMotion} />}
        </MapContainer>
      </div>

      {/* Top-Left Basemap Style & Real/Mock Source Toggle */}
      {!hideControls && (
        <div className="pointer-events-auto absolute left-3 top-3 z-[400] flex flex-wrap items-center gap-1.5">
          <div className="flex items-center gap-1 rounded border border-white/15 bg-[#040914]/90 p-1 text-[11px] shadow-lg backdrop-blur-md">
            {Object.entries(BASEMAPS).map(([key, cfg]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setTileErrorCount(0);
                  setBasemap(key);
                }}
                className={`rounded px-2.5 py-1 font-medium transition-colors duration-150 ${basemap === key
                    ? 'bg-[#1677FF] text-white'
                    : 'text-[#A8BCD6] hover:bg-white/5 hover:text-white'
                  }`}
              >
                {cfg.label}
              </button>
            ))}
          </div>

          {allowDataModeSwitch && (
            <button
              type="button"
              onClick={() => setForceDemoFallback((prev) => !prev)}
              className={`rounded border px-2.5 py-1.5 font-mono text-[10px] backdrop-blur-md transition-colors duration-150 ${showingRealData
                  ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                  : 'border-amber-400/40 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
                }`}
              title="Switch between Verified Chennai PostGIS GIS layers and Demo Mock pins"
            >
              {showingRealData ? 'VERIFIED GIS · Click for Demo' : 'DEMO MOCK · Try Verified GIS'}
            </button>
          )}

          {loadingLayer && (
            <span className="inline-flex items-center gap-1 rounded border border-white/15 bg-[#040914]/90 px-2 py-1 text-[10px] text-[#28D7FF]">
              <Loader2 className="h-3 w-3 animate-spin" />
              Loading layer...
            </span>
          )}
        </div>
      )}

      {tileErrorCount > 3 && (
        <div className="pointer-events-none absolute inset-x-3 top-14 z-[400] flex items-center gap-2 rounded border border-amber-400/40 bg-[#040914]/95 px-3 py-1.5 text-xs text-amber-200">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          <span>Tiles from {activeTile.label} could not load. Switch basemap above.</span>
        </div>
      )}

      {/* Live Map Provenance, Resolution & Telemetry Strip */}
      <div className="pointer-events-none absolute inset-x-3 bottom-3 z-[400] flex flex-wrap items-center justify-between gap-2 rounded border border-white/15 bg-[#040914]/90 px-3 py-2 text-xs text-[#F4F8FF] backdrop-blur-md">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 shrink-0 text-[#28D7FF]" aria-hidden="true" />
          {showingRealData ? (
            <span>
              <strong className="font-medium text-emerald-300">
                Verified Chennai GIS ({allRealFeatures.length} features):
              </strong>{' '}
              <span className="text-[#C8D6E8]">
                res: {realResSummary} · {realSourceSummary} ({realDateSummary}) · Not live sensors
              </span>
            </span>
          ) : (
            <span>
              <strong className="font-medium text-amber-300">Demo Mock Viewport (`is_mock: true`):</strong>{' '}
              <span className="text-[#C8D6E8]">
                {primaryResponse?._fallback_reason ||
                  primaryResponse?.fallback_reason ||
                  'Synthetic placeholder pins shown'}
              </span>
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 font-mono text-[11px] text-[#A8BCD6] tabular-nums">
          <Navigation className="h-3 w-3 text-[#28D7FF]" aria-hidden="true" />
          <span>
            {telemetry.lat}°, {telemetry.lng}° · z{telemetry.zoom}
          </span>
        </div>
      </div>
    </div>
  );
});

export default ChennaiRiskMap;
