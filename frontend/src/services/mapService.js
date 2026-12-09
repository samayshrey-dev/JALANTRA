import apiClient from './apiClient';

/**
 * In-memory cache and in-flight deduplication for verified EPSG:4326 GeoJSON layers
 * fetched from Django/PostGIS (`/analytics/risk-map/`).
 * Eliminates redundant spatial downloads during layer transitions and scrollytelling scenes.
 */
const layerCache = new Map();
const inFlightRequests = new Map();

function buildLayerCacheKey({ module = 'groundwater', locationType = 'all', parentId = '', includeMock = false } = {}) {
  return JSON.stringify({
    module,
    locationType: locationType || 'all',
    parentId: parentId || '',
    includeMock: Boolean(includeMock),
  });
}

function isVitestOfflineMode() {
  return (
    (Boolean(import.meta.env.VITEST) || import.meta.env.MODE === 'test') &&
    !globalThis.__JALNETRA_TEST_LIVE_API__
  );
}

export const mapService = {
  clearLayerCache() {
    layerCache.clear();
    inFlightRequests.clear();
  },

  getCachedLayer(opts = {}) {
    return layerCache.get(buildLayerCacheKey(opts)) || null;
  },

  getCacheStats() {
    return {
      cachedEntries: layerCache.size,
      inFlightCount: inFlightRequests.size,
    };
  },

  async getRiskMapLayer({
    module = 'groundwater',
    locationType,
    parentId,
    includeMock = false,
    forceRefresh = false,
  } = {}) {
    if (isVitestOfflineMode()) {
      return {
        type: 'FeatureCollection',
        crs: 'EPSG:4326',
        module,
        is_mock: true,
        fallback_reason: 'test_environment',
        features: [],
      };
    }

    const opts = { module, locationType, parentId, includeMock };
    const cacheKey = buildLayerCacheKey(opts);

    if (!forceRefresh && layerCache.has(cacheKey)) {
      return layerCache.get(cacheKey);
    }

    if (!forceRefresh && inFlightRequests.has(cacheKey)) {
      return inFlightRequests.get(cacheKey);
    }

    const params = { module };
    if (locationType && locationType !== 'all') {
      params.location_type = locationType;
    }
    if (parentId) {
      params.parent_id = parentId;
    }
    if (includeMock) {
      params.include_mock = 'true';
    }

    const reqPromise = apiClient
      .get('/analytics/risk-map/', {
        params,
        timeout: 10000,
      })
      .then((res) => {
        const normalized = {
          ...res.data,
          fallback_reason: null,
        };
        if (!normalized.is_mock) {
          layerCache.set(cacheKey, normalized);
        }
        return normalized;
      })
      .catch((err) => ({
        type: 'FeatureCollection',
        crs: 'EPSG:4326',
        module,
        is_mock: true,
        fallback_reason: err?.message || 'Backend API unreachable — displaying labeled mock pins.',
        features: [],
      }))
      .finally(() => {
        inFlightRequests.delete(cacheKey);
      });

    inFlightRequests.set(cacheKey, reqPromise);
    return reqPromise;
  },

  async preloadLayers(specs = []) {
    if (!Array.isArray(specs) || specs.length === 0) return [];
    return Promise.all(specs.map((spec) => this.getRiskMapLayer(spec)));
  },
};
