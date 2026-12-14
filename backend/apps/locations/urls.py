from django.urls import path
from .views import DatasetSourceListView, LocationDetailView, LocationGeoJSONView, LocationListView, LocationProfileView

urlpatterns = [
    path('', LocationListView.as_view(), name='location-list'),
    path('datasets/', DatasetSourceListView.as_view(), name='location-datasets'),
    path('geojson/', LocationGeoJSONView.as_view(), name='location-geojson'),
    path('<str:pk>/profile/', LocationProfileView.as_view(), name='location-profile'),
    path('<uuid:pk>/', LocationDetailView.as_view(), name='location-detail'),
]
