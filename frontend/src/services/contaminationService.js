import apiClient, { requestWithMockFallback } from './apiClient';
import { mockDataService } from './mockDataService';

export const contaminationService = {
  getMeasurements(arg = {}) {
    const opts = typeof arg === 'string' ? { locationId: arg } : arg || {};
    const params = {};
    if (opts.locationId) params.location_id = opts.locationId;
    if (opts.sourceType && opts.sourceType !== 'all') params.source_type = opts.sourceType;
    if (opts.page) params.page = opts.page;
    if (opts.pageSize) params.page_size = opts.pageSize;

    return requestWithMockFallback(
      () => apiClient.get('/contamination/measurements/', { params }),
      () => mockDataService.getContaminationData(opts.locationId)
    );
  },
  assess(payload) {
    return requestWithMockFallback(
      () => apiClient.post('/contamination/assess/', payload),
      () => mockDataService.runContaminationAssessment(payload)
    );
  },
};
