from django.urls import path
from .views import (
    AnalyticsProvenanceView,
    AnalyticsTrendsView,
    DashboardAnalyticsView,
    LocationCompareView,
    ReportsExportView,
    RiskMapGeoJSONView,
)

urlpatterns = [
    path('dashboard/', DashboardAnalyticsView.as_view(), name='analytics-dashboard'),
    path('risk-map/', RiskMapGeoJSONView.as_view(), name='analytics-risk-map'),
    path('compare/', LocationCompareView.as_view(), name='analytics-compare'),
    path('trends/', AnalyticsTrendsView.as_view(), name='analytics-trends'),
    path('provenance/', AnalyticsProvenanceView.as_view(), name='analytics-provenance'),
    path('reports/export/', ReportsExportView.as_view(), name='analytics-reports-export'),
]
