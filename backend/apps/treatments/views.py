# Triggering server reload
from rest_framework import viewsets, filters, status, permissions
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import Procedure, TreatmentPlan, PlanItem, DentalChart, Diagnosis, Medication, ProcedureCategory, Prescription, PrescriptionItem
from .serializers import (
    ProcedureSerializer, TreatmentPlanSerializer, PlanItemSerializer, 
    DentalChartSerializer, DiagnosisSerializer, MedicationSerializer,
    ProcedureCategorySerializer, PrescriptionSerializer, PrescriptionItemSerializer
)

class ProcedureCategoryViewSet(viewsets.ModelViewSet):
    queryset = ProcedureCategory.objects.all()
    serializer_class = ProcedureCategorySerializer
    permission_classes = [permissions.IsAuthenticated]

class DiagnosisViewSet(viewsets.ModelViewSet):
    queryset = Diagnosis.objects.all()
    serializer_class = DiagnosisSerializer
    permission_classes = [permissions.IsAuthenticated]

class MedicationViewSet(viewsets.ModelViewSet):
    queryset = Medication.objects.all()
    serializer_class = MedicationSerializer
    permission_classes = [permissions.IsAuthenticated]

class ProcedureViewSet(viewsets.ModelViewSet):
    queryset = Procedure.objects.filter(is_active=True)
    serializer_class = ProcedureSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    search_fields = ['name', 'code']
    filterset_fields = ['tax_category']

class TreatmentPlanViewSet(viewsets.ModelViewSet):
    queryset = TreatmentPlan.objects.prefetch_related('items', 'items__procedure').all()
    serializer_class = TreatmentPlanSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ['patient', 'dentist', 'status']
    search_fields = ['title', 'notes']

    @action(detail=True, methods=['post'], url_path='add-item')
    def add_item(self, request, pk=None):
        plan = self.get_object()
        serializer = PlanItemSerializer(data={**request.data, 'plan': plan.id})
        serializer.is_valid(raise_exception=True)
        serializer.save()
        plan.update_totals()
        return Response(TreatmentPlanSerializer(plan).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['delete'], url_path='remove-item/(?P<item_id>\\d+)')
    def remove_item(self, request, pk=None, item_id=None):
        plan = self.get_object()
        try:
            item = plan.items.get(id=item_id)
            item.delete()
            plan.update_totals()
        except PlanItem.DoesNotExist:
            return Response({'error': 'Item not found'}, status=status.HTTP_404_NOT_FOUND)
        return Response(TreatmentPlanSerializer(plan).data)

class PlanItemViewSet(viewsets.ModelViewSet):
    queryset = PlanItem.objects.select_related('procedure').all()
    serializer_class = PlanItemSerializer
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['plan', 'status']

    def perform_create(self, serializer):
        item = serializer.save()
        item.plan.update_totals()

    def perform_update(self, serializer):
        item = serializer.save()
        item.plan.update_totals()

    def perform_destroy(self, instance):
        plan = instance.plan
        instance.delete()
        plan.update_totals()

class PrescriptionViewSet(viewsets.ModelViewSet):
    queryset = Prescription.objects.prefetch_related('items', 'items__medication').all()
    serializer_class = PrescriptionSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ['patient', 'doctor']
    search_fields = ['notes']

    def perform_create(self, serializer):
        serializer.save(doctor=self.request.user if self.request.user.is_authenticated else None)

    @action(detail=True, methods=['post'], url_path='add-item')
    def add_item(self, request, pk=None):
        prescription = self.get_object()
        serializer = PrescriptionItemSerializer(data={**request.data, 'prescription': prescription.id})
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(PrescriptionSerializer(prescription).data, status=status.HTTP_201_CREATED)

class DentalChartViewSet(viewsets.ModelViewSet):
    queryset = DentalChart.objects.all()
    serializer_class = DentalChartSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ['patient', 'tooth_number']

    def perform_create(self, serializer):
        serializer.save(last_updated_by=self.request.user if self.request.user.is_authenticated else None)

    @action(detail=False, methods=['get'], url_path='patient/(?P<patient_id>\d+)')
    def by_patient(self, request, patient_id=None):
        charts = self.queryset.filter(patient_id=patient_id)
        serializer = self.get_serializer(charts, many=True)
        return Response(serializer.data)
