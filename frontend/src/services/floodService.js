import apiClient, { requestWithMockFallback } from './apiClient';
import { mockDataService } from './mockDataService';

export const floodService = {
  getFactors(locationId) {
    return requestWithMockFallback(
      () => apiClient.get('/flooding/factors/', { params: { location_id: locationId } }),
      () => mockDataService.getFloodSusceptibilityData(locationId)
    );
  },
  assessSusceptibility(payload) {
    return requestWithMockFallback(
      () => apiClient.post('/flooding/susceptibility/', payload),
      () => mockDataService.runFloodSusceptibility(payload)
    );
  },
};

