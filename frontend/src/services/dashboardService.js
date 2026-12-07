import apiClient, { requestWithMockFallback } from './apiClient';
import { mockDataService } from './mockDataService';

export const dashboardService = {
  getSummary(params = {}) {
    return requestWithMockFallback(
      () => apiClient.get('/analytics/dashboard/', { params }),
      () => mockDataService.getDashboardSummary(params)
    );
  },
};

