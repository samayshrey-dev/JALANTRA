from django.urls import path
from .views import GroundwaterMeasurementsView, GroundwaterPredictView

urlpatterns = [
    path('measurements/', GroundwaterMeasurementsView.as_view(), name='groundwater-measurements'),
    path('predict/', GroundwaterPredictView.as_view(), name='groundwater-predict'),
]
