from django.urls import path
from .views import (
    AlertAcknowledgeView,
    AlertDetailView,
    AlertListView,
    AlertResolveView,
    AlertSyncObservationsView,
)

urlpatterns = [
    path('', AlertListView.as_view(), name='alert-list'),
    path('sync-observations/', AlertSyncObservationsView.as_view(), name='alert-sync-observations'),
    path('<uuid:pk>/', AlertDetailView.as_view(), name='alert-detail'),
    path('<uuid:pk>/acknowledge/', AlertAcknowledgeView.as_view(), name='alert-acknowledge'),
    path('<uuid:pk>/resolve/', AlertResolveView.as_view(), name='alert-resolve'),
]
