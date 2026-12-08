import apiClient, { requestWithMockFallback } from './apiClient';
import { mockDataService } from './mockDataService';

export const floodService = {
  getFactors(arg = {}) {
    const opts = typeof arg === 'string' ? { locationId: arg } : arg || {};
    const params = {};
    if (opts.locationId) params.location_id = opts.locationId;
    if (opts.resolution) params.resolution = opts.resolution;

    return requestWithMockFallback(
      () => apiClient.get('/flooding/factors/', { params }),
      () => mockDataService.getFloodSusceptibilityData(opts.locationId)
    );
  },
  assessSusceptibility(payload) {
    return requestWithMockFallback(
      () => apiClient.post('/flooding/susceptibility/', payload),
      () => mockDataService.runFloodSusceptibility(payload)
    );
  },
};
