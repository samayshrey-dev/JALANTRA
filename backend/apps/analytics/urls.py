from django.urls import path
from .views import (
    AnalyticsTrendsView,
    DashboardAnalyticsView,
    ReportsExportView,
    RiskMapGeoJSONView,
)

urlpatterns = [
    path('dashboard/', DashboardAnalyticsView.as_view(), name='analytics-dashboard'),
    path('risk-map/', RiskMapGeoJSONView.as_view(), name='analytics-risk-map'),
    path('trends/', AnalyticsTrendsView.as_view(), name='analytics-trends'),
    path('reports/export/', ReportsExportView.as_view(), name='analytics-reports-export'),
]
