import apiClient, { requestWithMockFallback } from './apiClient';
import { mockDataService } from './mockDataService';

export const contaminationService = {
  getMeasurements(locationId) {
    return requestWithMockFallback(
      () => apiClient.get('/contamination/measurements/', { params: { location_id: locationId } }),
      () => mockDataService.getContaminationData(locationId)
    );
  },
  assess(payload) {
    return requestWithMockFallback(
      () => apiClient.post('/contamination/assess/', payload),
      () => mockDataService.runContaminationAssessment(payload)
    );
  },
};

