import apiClient, { requestWithMockFallback } from './apiClient';
import { mockDataService } from './mockDataService';

export const scarcityService = {
  getAssessments(locationId) {
    const params = locationId ? { location_id: locationId } : {};
    return requestWithMockFallback(
      () => apiClient.get('/scarcity/assessments/', { params }),
      () => mockDataService.getScarcityData(locationId)
    );
  },
  getReservoirs() {
    return requestWithMockFallback(
      () => apiClient.get('/scarcity/reservoirs/'),
      async () => ({
        study_city: 'Chennai',
        spatial_resolution: 'city',
        is_mock: true,
        resolution_limitation: 'Offline mock preview — live CMWSSB six-reservoir telemetry unavailable offline.',
        summary: {
          reservoir_count: 0,
          total_storage_mcft: 0,
          total_capacity_mcft: 0,
          storage_pct: 0,
        },
        reservoirs: [],
      })
    );
  },
  predict(payload) {
    return requestWithMockFallback(
      () => apiClient.post('/scarcity/predict/', payload),
      () => mockDataService.runScarcityPrediction(payload)
    );
  },
};
