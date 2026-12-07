import apiClient, { requestWithMockFallback } from './apiClient';
import { mockDataService } from './mockDataService';

export const reportsService = {
  getSummary(params = {}) {
    return requestWithMockFallback(
      () => apiClient.get('/analytics/trends/', { params }),
      () => mockDataService.getReportsSummary(params)
    );
  },
};

