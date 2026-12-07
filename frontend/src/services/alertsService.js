import apiClient, { requestWithMockFallback } from './apiClient';
import { mockDataService } from './mockDataService';

export const alertsService = {
  list(params = {}) {
    return requestWithMockFallback(
      () => apiClient.get('/alerts/', { params }),
      () => mockDataService.getAlerts(params)
    );
  },
  acknowledge(id) {
    return requestWithMockFallback(
      () => apiClient.patch(`/alerts/${id}/acknowledge/`),
      async () => ({ id, status: 'acknowledged', is_mock: true })
    );
  },
  resolve(id) {
    return requestWithMockFallback(
      () => apiClient.patch(`/alerts/${id}/resolve/`),
      async () => ({ id, status: 'resolved', is_mock: true })
    );
  },
};

