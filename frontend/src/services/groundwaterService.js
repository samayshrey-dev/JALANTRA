import apiClient, { requestWithMockFallback } from './apiClient';
import { mockDataService } from './mockDataService';

export const groundwaterService = {
  getMeasurements(locationId) {
    return requestWithMockFallback(
      () => apiClient.get('/groundwater/measurements/', { params: { location_id: locationId } }),
      () => mockDataService.getGroundwaterData(locationId)
    );
  },
  predict(payload) {
    return requestWithMockFallback(
      () => apiClient.post('/groundwater/predict/', payload),
      () => mockDataService.runGroundwaterPrediction(payload)
    );
  },
};

