import apiClient, { requestWithMockFallback } from './apiClient';
import { mockDataService } from './mockDataService';

export const reportsService = {
  getSummary(params = {}) {
    const cleanParams = {};
    if (params.module && params.module !== 'all') cleanParams.module = params.module;
    if (params.report_type) cleanParams.report_type = params.report_type;
    if (params.from) cleanParams.from = params.from;
    if (params.to) cleanParams.to = params.to;

    return requestWithMockFallback(
      () => apiClient.get('/analytics/trends/', { params: cleanParams }),
      () => mockDataService.getReportsSummary(cleanParams)
    );
  },
  getProvenance(params = {}) {
    return requestWithMockFallback(
      () => apiClient.get('/analytics/provenance/', { params }),
      async () => ({
        count: 0,
        include_mock: true,
        is_mock: true,
        results: [],
      })
    );
  },
  exportReport(params = {}) {
    const cleanParams = { format: params.format || 'csv', report_type: params.reportType || 'historical' };
    if (params.module && params.module !== 'all') cleanParams.module = params.module;
    if (params.from) cleanParams.from = params.from;
    if (params.to) cleanParams.to = params.to;

    return requestWithMockFallback(
      () =>
        apiClient.get('/analytics/reports/export/', {
          params: cleanParams,
          responseType: cleanParams.format === 'csv' ? 'blob' : 'json',
        }),
      async () => {
        const fallback = await mockDataService.getReportsSummary(cleanParams);
        if (cleanParams.format === 'csv') {
          const rows = fallback.historical_vs_predicted || [];
          const header = 'ID,City,Module,Location,Resolution,Historical Baseline,Predicted Value,Unit,Risk Score,Risk Level,Confidence Score,Model Version,Is Mock,Created At';
          const lines = rows.map((r) =>
            [
              r.id,
              r.city,
              r.module,
              `"${r.location_name}"`,
              r.analysis_resolution,
              `"${r.historical_baseline}"`,
              r.predicted_value ?? '',
              r.unit,
              r.risk_score,
              r.risk_level,
              r.confidence_score ?? 'null',
              r.model_version,
              r.is_mock,
              r.created_at,
            ].join(',')
          );
          return new Blob([[header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
        }
        return fallback;
      }
    );
  },
};
