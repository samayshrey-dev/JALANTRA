from django.urls import path
from .views import MLHealthView, PredictionDetailView, PredictionListView

urlpatterns = [
    path('predictions/', PredictionListView.as_view(), name='prediction-list'),
    path('predictions/<uuid:pk>/', PredictionDetailView.as_view(), name='prediction-detail'),
    path('ml/health/', MLHealthView.as_view(), name='ml-health'),
]
