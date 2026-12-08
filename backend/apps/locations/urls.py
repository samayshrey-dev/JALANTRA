from django.urls import path
from .views import DatasetSourceListView, LocationDetailView, LocationGeoJSONView, LocationListView

urlpatterns = [
    path('', LocationListView.as_view(), name='location-list'),
    path('datasets/', DatasetSourceListView.as_view(), name='location-datasets'),
    path('geojson/', LocationGeoJSONView.as_view(), name='location-geojson'),
    path('<uuid:pk>/', LocationDetailView.as_view(), name='location-detail'),
]
