import apiClient, { requestWithMockFallback } from './apiClient';
import { mockDataService } from './mockDataService';

export const locationService = {
  list(filters = {}) {
    return requestWithMockFallback(
      () => apiClient.get('/locations/', { params: filters }),
      () => mockDataService.getLocations(filters)
    );
  },
};

