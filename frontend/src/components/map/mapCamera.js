/**
 * JALNETRA Spatial Camera & Layer Styling Choreography Utilities
 * Strictly computes viewport targets from verified EPSG:4326 GeoJSON coordinates.
 */

export const CHENNAI_DEFAULT_CENTER = [13.0827, 80.2707];
export const CHENNAI_DEFAULT_ZOOM = 11;
export const CHENNAI_OVERVIEW_BOUNDS = [
  [12.852, 80.14],
  [13.236, 80.332],
];

export const LAYER_STYLE_PALETTE = {
  groundwater: {
    stroke: '#28D7FF',
    fill: '#28D7FF',
    label: 'CGWB Groundwater',
  },
  scarcity: {
    stroke: '#38BDF8',
    fill: '#0EA5E9',
    label: 'City Supply Context',
  },
  flooding: {
    stroke: '#1677FF',
    fill: '#1677FF',
    label: 'GCC Terrain / SWD',
  },
  contamination: {
    stroke: '#A78BFA',
    fill: '#A78BFA',
    label: 'Water Quality Stations',
  },
  rivers: {
    stroke: '#28D7FF',
    fill: '#28D7FF',
    label: 'Chennai Waterways',
  },
  gwr_blocks: {
    stroke: '#34D399',
    fill: '#10B981',
    label: 'CGWB GWR Blocks',
  },
  hotspots: {
    stroke: '#F97316',
    fill: '#F97316',
    label: '2015/2020 Hotspots',
  },
};

function walkCoordinates(coords, visit) {
  if (!Array.isArray(coords) || coords.length === 0) return;
  if (typeof coords[0] === 'number' && typeof coords[1] === 'number') {
    visit(coords[0], coords[1]);
    return;
  }
  for (const child of coords) {
    walkCoordinates(child, visit);
  }
}

/**
 * Extract [minLat, minLng], [maxLat, maxLng] and centroid from an EPSG:4326 GeoJSON feature.
 */
export function extractFeatureBounds(feature) {
  const geom = feature?.geometry;
  if (!geom || !geom.coordinates) return null;

  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;
  let count = 0;

  walkCoordinates(geom.coordinates, (lng, lat) => {
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
    count += 1;
  });

  if (count === 0) return null;

  return {
    center: [(minLat + maxLat) / 2, (minLng + maxLng) / 2],
    bounds: [
      [minLat, minLng],
      [maxLat, maxLng],
    ],
    isPoint: geom.type === 'Point' || (minLat === maxLat && minLng === maxLng),
  };
}

export function extractFeatureCollectionBounds(features = []) {
  if (!Array.isArray(features) || features.length === 0) return null;

  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;
  let count = 0;

  for (const feat of features) {
    const b = extractFeatureBounds(feat);
    if (!b) continue;
    minLat = Math.min(minLat, b.bounds[0][0]);
    minLng = Math.min(minLng, b.bounds[0][1]);
    maxLat = Math.max(maxLat, b.bounds[1][0]);
    maxLng = Math.max(maxLng, b.bounds[1][1]);
    count += 1;
  }

  if (count === 0) return null;

  return {
    center: [(minLat + maxLat) / 2, (minLng + maxLng) / 2],
    bounds: [
      [minLat, minLng],
      [maxLat, maxLng],
    ],
    isPoint: minLat === maxLat && minLng === maxLng,
  };
}

export function findFeatureByLocationId(features = [], locationId) {
  if (!locationId || !Array.isArray(features)) return null;
  return (
    features.find(
      (f) => f?.id === locationId || f?.properties?.location_id === locationId
    ) || null
  );
}

/**
 * Choreograph Leaflet camera safely across real Leaflet instances and test mocks.
 */
export function animateMapCamera(map, target, { reducedMotion = false } = {}) {
  if (!map || !target) return false;

  // Prevent Leaflet Invalid LatLng (NaN, NaN) when map sits in a hidden/zero-size container
  if (typeof map.getSize === 'function') {
    const size = map.getSize();
    if (!size || size.x <= 0 || size.y <= 0) {
      map.invalidateSize?.();
      const refreshed = map.getSize();
      if (!refreshed || refreshed.x <= 0 || refreshed.y <= 0) {
        return false;
      }
    }
  }

  const duration = reducedMotion ? 0 : (target.duration ?? 1.15);
  const padding = target.padding || [36, 36];
  const maxZoom = target.maxZoom ?? 14;

  try {
    if (target.bounds) {
      const [[lat1, lng1], [lat2, lng2]] = target.bounds;
      if (![lat1, lng1, lat2, lng2].every((v) => typeof v === 'number' && Number.isFinite(v))) {
        return false;
      }
      if (!reducedMotion && typeof map.flyToBounds === 'function') {
        map.flyToBounds(target.bounds, {
          padding,
          maxZoom,
          duration,
          easeLinearity: 0.25,
        });
        return true;
      }
      if (typeof map.fitBounds === 'function') {
        map.fitBounds(target.bounds, {
          padding,
          maxZoom,
          animate: !reducedMotion,
        });
        return true;
      }
      if (typeof map.setView === 'function') {
        map.setView([(lat1 + lat2) / 2, (lng1 + lng2) / 2], target.zoom ?? 12);
        return true;
      }
    }

    if (Array.isArray(target.center) && target.center.length === 2) {
      const [lat, lng] = target.center;
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
      const zoom = target.zoom ?? CHENNAI_DEFAULT_ZOOM;
      if (!reducedMotion && typeof map.flyTo === 'function') {
        map.flyTo(target.center, zoom, {
          duration,
          easeLinearity: 0.25,
        });
        return true;
      }
      if (typeof map.setView === 'function') {
        map.setView(target.center, zoom, reducedMotion ? { animate: false } : undefined);
        return true;
      }
    }
  } catch {
    return false;
  }

  return false;
}
