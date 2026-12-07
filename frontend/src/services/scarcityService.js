import apiClient, { requestWithMockFallback } from './apiClient';
import { mockDataService } from './mockDataService';

export const scarcityService = {
  getAssessments(locationId) {
    return requestWithMockFallback(
      () => apiClient.get('/scarcity/assessments/', { params: { location_id: locationId } }),
      () => mockDataService.getScarcityData(locationId)
    );
  },
  predict(payload) {
    return requestWithMockFallback(
      () => apiClient.post('/scarcity/predict/', payload),
      () => mockDataService.runScarcityPrediction(payload)
    );
  },
};

