from django.urls import path
from .views import ContaminationAssessView, ContaminationMeasurementsView

urlpatterns = [
    path('measurements/', ContaminationMeasurementsView.as_view(), name='contamination-measurements'),
    path('assess/', ContaminationAssessView.as_view(), name='contamination-assess'),
]
