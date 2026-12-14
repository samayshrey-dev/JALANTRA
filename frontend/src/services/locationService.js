import apiClient, { requestWithMockFallback } from './apiClient';
import { mockDataService } from './mockDataService';

export const locationService = {
  list(filters = {}) {
    return requestWithMockFallback(
      () => apiClient.get('/locations/', { params: filters }),
      () => mockDataService.getLocations(filters)
    );
  },
  async listAll(filters = {}) {
    return requestWithMockFallback(
      async () => {
        const page1 = await apiClient.get('/locations/', {
          params: { ...filters, page: 1, page_size: 200 },
        });
        const items = [...(page1.data?.results || [])];
        const totalPages = page1.data?.total_pages || 1;
        for (let p = 2; p <= Math.min(totalPages, 5); p += 1) {
          const nextRes = await apiClient.get('/locations/', {
            params: { ...filters, page: p, page_size: 200 },
          });
          items.push(...(nextRes.data?.results || []));
        }
        return {
          ...page1,
          data: {
            ...page1.data,
            count: page1.data?.count ?? items.length,
            results: items,
          },
        };
      },
      () => mockDataService.getLocations(filters)
    );
  },
  listDatasets(params = {}) {
    return requestWithMockFallback(
      () => apiClient.get('/locations/datasets/', { params }),
      () => mockDataService.getDatasets(params)
    );
  },
  getProfile(locationId, params = {}) {
    return requestWithMockFallback(
      () => apiClient.get(`/locations/${locationId}/profile/`, { params }),
      () => mockDataService.getLocationProfile(locationId)
    );
  },
  compareLocations(locationAId, locationBId, params = {}) {
    return requestWithMockFallback(
      () =>
        apiClient.get('/analytics/compare/', {
          params: { location_a: locationAId, location_b: locationBId, ...params },
        }),
      () => mockDataService.compareLocations(locationAId, locationBId)
    );
  },
};
