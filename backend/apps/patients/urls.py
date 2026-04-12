from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import PatientViewSet, PatientDocumentViewSet, ClinicalRecordViewSet

router = DefaultRouter()
router.register(r'documents', PatientDocumentViewSet, basename='patient-documents')
router.register(r'clinical-records', ClinicalRecordViewSet, basename='clinical-records')
router.register(r'', PatientViewSet, basename='patients')

urlpatterns = [
    path('', include(router.urls)),
]
