from django.urls import path
from .views import FloodFactorsView, FloodSusceptibilityPredictView

urlpatterns = [
    path('factors/', FloodFactorsView.as_view(), name='flooding-factors'),
    path('susceptibility/', FloodSusceptibilityPredictView.as_view(), name='flooding-susceptibility'),
]
