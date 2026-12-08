from django.urls import path
from .views import ScarcityAssessmentsView, ScarcityPredictView

urlpatterns = [
    path('assessments/', ScarcityAssessmentsView.as_view(), name='scarcity-assessments'),
    path('predict/', ScarcityPredictView.as_view(), name='scarcity-predict'),
]
