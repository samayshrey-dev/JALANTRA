from django.urls import path
from .views import ScarcityAssessmentsView, ScarcityPredictView, ScarcityReservoirsView

urlpatterns = [
    path('assessments/', ScarcityAssessmentsView.as_view(), name='scarcity-assessments'),
    path('reservoirs/', ScarcityReservoirsView.as_view(), name='scarcity-reservoirs'),
    path('predict/', ScarcityPredictView.as_view(), name='scarcity-predict'),
]
