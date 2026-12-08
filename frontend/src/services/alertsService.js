import apiClient, { requestWithMockFallback } from './apiClient';
import { mockDataService } from './mockDataService';

export const alertsService = {
  list(params = {}) {
    return requestWithMockFallback(
      () => apiClient.get('/alerts/', { params }),
      async () => {
        const mock = await mockDataService.getAlerts();
        const allItems = mock?.results || [];
        const statusCounts = {
          total: allItems.length,
          active: allItems.filter((a) => a.status === 'active').length,
          acknowledged: allItems.filter((a) => a.status === 'acknowledged').length,
          resolved: allItems.filter((a) => a.status === 'resolved').length,
        };
        const filtered = allItems.filter((a) => {
          if (params.status && params.status !== 'all' && a.status !== params.status) return false;
          if (params.severity && params.severity !== 'all' && a.severity !== params.severity) return false;
          if (params.module && params.module !== 'all' && a.module !== params.module) return false;
          if (params.location_id && a.location_id !== params.location_id) return false;
          if (params.from && a.created_at && a.created_at.slice(0, 10) < params.from) return false;
          if (params.to && a.created_at && a.created_at.slice(0, 10) > params.to) return false;
          return true;
        });
        return {
          count: filtered.length,
          next: null,
          previous: null,
          results: filtered,
          status_counts: statusCounts,
          is_mock: true,
          data_source: 'mock',
        };
      }
    );
  },

  getDetail(id) {
    return requestWithMockFallback(
      () => apiClient.get(`/alerts/${id}/`),
      async () => {
        const mock = await mockDataService.getAlerts();
        const item = (mock?.results || []).find((a) => a.id === id);
        if (!item) return null;
        return {
          ...item,
          source_type: item.source_type || 'demo_fixture',
          source_reference: item.source_reference || 'MOCK-DEMO',
          audit_history: item.audit_history || [],
          is_mock: true,
          data_source: 'mock',
        };
      }
    );
  },

  acknowledge(id, note = '') {
    return requestWithMockFallback(
      () => apiClient.patch(`/alerts/${id}/acknowledge/`, { note }),
      async () => ({
        id,
        status: 'acknowledged',
        acknowledged_at: new Date().toISOString(),
        audit_history: [
          {
            id: `mock-ack-${Date.now()}`,
            action: 'acknowledged',
            actor_username: null,
            actor_role: null,
            previous_status: 'active',
            new_status: 'acknowledged',
            note,
            created_at: new Date().toISOString(),
          },
        ],
        is_mock: true,
        data_source: 'mock',
      })
    );
  },

  resolve(id, note = '') {
    return requestWithMockFallback(
      () => apiClient.patch(`/alerts/${id}/resolve/`, { note }),
      async () => ({
        id,
        status: 'resolved',
        resolved_at: new Date().toISOString(),
        audit_history: [
          {
            id: `mock-res-${Date.now()}`,
            action: 'resolved',
            actor_username: null,
            actor_role: null,
            previous_status: 'active',
            new_status: 'resolved',
            note,
            created_at: new Date().toISOString(),
          },
        ],
        is_mock: true,
        data_source: 'mock',
      })
    );
  },

  async syncObservations(city = 'Chennai') {
    const res = await apiClient.post('/alerts/sync-observations/', { city });
    return res.data;
  },
};
