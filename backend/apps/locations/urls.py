from django.urls import path
from .views import LocationDetailView, LocationGeoJSONView, LocationListView

urlpatterns = [
    path('', LocationListView.as_view(), name='location-list'),
    path('geojson/', LocationGeoJSONView.as_view(), name='location-geojson'),
    path('<uuid:pk>/', LocationDetailView.as_view(), name='location-detail'),
]
