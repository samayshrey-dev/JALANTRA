import apiClient, { requestWithMockFallback } from './apiClient';
import { mockDataService } from './mockDataService';

export const groundwaterService = {
  getMeasurements(arg = {}) {
    const opts = typeof arg === 'string' ? { locationId: arg } : arg || {};
    const params = {};
    if (opts.locationId) params.location_id = opts.locationId;
    if (opts.locationIds?.length) params.location_ids = opts.locationIds.join(',');
    if (opts.range) params.range = opts.range;
    if (opts.from) params.from = opts.from;
    if (opts.to) params.to = opts.to;

    return requestWithMockFallback(
      () => apiClient.get('/groundwater/measurements/', { params }),
      () => mockDataService.getGroundwaterData(opts.locationId)
    );
  },
  predict(payload) {
    return requestWithMockFallback(
      () => apiClient.post('/groundwater/predict/', payload),
      () => mockDataService.runGroundwaterPrediction(payload)
    );
  },
};
