import apiClient from './apiClient';

/**
 * Fetches verified EPSG:4326 GeoJSON spatial layers from Django/PostGIS (`/analytics/risk-map/`).
 * Falls back gracefully to explicit mock mode metadata ONLY on network error or Vitest harness.
 */
export const mapService = {
  async getRiskMapLayer({ module = 'groundwater', locationType, parentId, includeMock = false } = {}) {
    const isTestEnv =
      (Boolean(import.meta.env.VITEST) || import.meta.env.MODE === 'test') &&
      !globalThis.__JALNETRA_TEST_LIVE_API__;
    if (isTestEnv) {
      return {
        type: 'FeatureCollection',
        crs: 'EPSG:4326',
        module,
        is_mock: true,
        fallback_reason: 'test_environment',
        features: [],
      };
    }

    try {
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
      const res = await apiClient.get('/analytics/risk-map/', {
        params,
        timeout: 8000,
      });
      return {
        ...res.data,
        fallback_reason: null,
      };
    } catch (err) {
      return {
        type: 'FeatureCollection',
        crs: 'EPSG:4326',
        module,
        is_mock: true,
        fallback_reason: err?.message || 'Backend API unreachable — displaying labeled mock pins.',
        features: [],
      };
    }
  },
};
