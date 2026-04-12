from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import (
    ProcedureViewSet, TreatmentPlanViewSet, PlanItemViewSet, 
    DentalChartViewSet, DiagnosisViewSet, MedicationViewSet,
    ProcedureCategoryViewSet, PrescriptionViewSet
)

router = DefaultRouter()
router.register(r'procedures', ProcedureViewSet)
router.register(r'categories', ProcedureCategoryViewSet)
router.register(r'plans', TreatmentPlanViewSet)
router.register(r'plan-items', PlanItemViewSet)
router.register(r'charts', DentalChartViewSet)
router.register(r'diagnoses', DiagnosisViewSet)
router.register(r'medications', MedicationViewSet)
router.register(r'prescriptions', PrescriptionViewSet)

urlpatterns = [
    path('', include(router.urls)),
]
