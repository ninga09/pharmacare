from django.http import Http404
from rest_framework import viewsets, permissions, filters
from django_filters.rest_framework import DjangoFilterBackend
from .models import Patient, PatientDocument, ClinicalRecord
from .serializers import PatientSerializer, PatientDocumentSerializer, ClinicalRecordSerializer

from rest_framework.pagination import PageNumberPagination

class StandardResultsSetPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = 'page_size'
    max_page_size = 100

from rest_framework.decorators import action
from rest_framework.response import Response
from django.db import transaction
from django.utils import timezone
from apps.treatments.models import Procedure, Diagnosis, TreatmentPlan, PlanItem, DentalChart
from apps.finances.models import Invoice, InvoiceItem, InvoiceStatus

class PatientViewSet(viewsets.ModelViewSet):
    queryset = Patient.objects.all()
    serializer_class = PatientSerializer
    pagination_class = StandardResultsSetPagination
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['gender', 'blood_group']
    search_fields = ['first_name', 'last_name', 'phone_number', 'email', 'id_number', 'residence', 'insurance_name']
    ordering_fields = ['created', 'last_name']

    @action(detail=True, methods=['post'], url_path='bulk-procedures')
    def bulk_procedures(self, request, pk=None):
        patient = self.get_object()
        procedures_data = request.data.get('procedures', [])
        
        if not procedures_data:
            return Response({"error": "No procedures provided"}, status=400)

        with transaction.atomic():
            # 1. Create/Get a Treatment Plan for this session
            plan = TreatmentPlan.objects.create(
                patient=patient,
                dentist=request.user,
                title=f"Session - {timezone.now().strftime('%d/%m/%Y %H:%M')}",
                status='Completed'
            )
            
            # 2. Create Invoice
            invoice = Invoice.objects.create(
                patient=patient,
                treatment_plan=plan,
                invoice_number=Invoice.generate_invoice_number(),
                due_date=timezone.now().date(),
                status=InvoiceStatus.UNPAID
            )
            
            for item_data in procedures_data:
                proc_id = item_data.get('procedure_id')
                diag_id = item_data.get('diagnosis_id')
                teeth = item_data.get('tooth_numbers', [])
                price = item_data.get('price')
                notes = item_data.get('notes', '')
                status = item_data.get('status', 'Completed')
                
                procedure = Procedure.objects.get(id=proc_id)
                diagnosis = Diagnosis.objects.filter(id=diag_id).first() if diag_id else None
                
                # Tooth-level logic (FDI)
                # If multiple teeth are selected, we usually create an entry for each or one with comma-separated numbers
                tooth_str = ",".join(map(str, teeth))
                
                # 3. Create Plan Item
                PlanItem.objects.create(
                    plan=plan,
                    procedure=procedure,
                    tooth_number=tooth_str if teeth else None,
                    cost=price,
                    status=status,
                    completed_date=timezone.now().date() if status == 'Completed' else None,
                    diagnosis=diagnosis.name if diagnosis else item_data.get('diagnosis_name'),
                    diagnosis_code=diagnosis.code if diagnosis else None
                )
                
                # 4. Update Dental Chart for each tooth
                for t in teeth:
                    chart, _ = DentalChart.objects.get_or_create(patient=patient, tooth_number=str(t))
                    chart.condition = procedure.name
                    chart.diagnosis = diagnosis.name if diagnosis else None
                    chart.diagnosis_code = diagnosis.code if diagnosis else None
                    chart.color = procedure.color
                    chart.notes = notes
                    chart.last_updated_by = request.user
                    chart.save()
                
                # 5. Create Invoice Item
                InvoiceItem.objects.create(
                    invoice=invoice,
                    procedure=procedure,
                    procedure_code=procedure.code,
                    tooth_number=tooth_str if teeth else None,
                    description=procedure.name,
                    quantity=1,
                    unit_price=price,
                    tax_category=procedure.tax_category,
                    tax_rate=0.16 if procedure.tax_category == 'A' else 0,
                    subtotal=price
                )
            
            # 6. Finalize Invoice Totals
            invoice.calculate_totals()
            plan.update_totals()

        return Response({"message": "Procedures processed successfully", "invoice_id": invoice.id})

class PatientDocumentViewSet(viewsets.ModelViewSet):
    queryset = PatientDocument.objects.all()
    serializer_class = PatientDocumentSerializer
    filterset_fields = ['patient']

class ClinicalRecordViewSet(viewsets.ModelViewSet):
    queryset = ClinicalRecord.objects.all()
    serializer_class = ClinicalRecordSerializer
    filterset_fields = ['patient']

    def get_queryset(self):
        patient_id = self.request.query_params.get('patient')
        if patient_id:
            try:
                patient = Patient.objects.get(id=patient_id)
                ClinicalRecord.objects.get_or_create(patient=patient)
            except (Patient.DoesNotExist, ValueError):
                return self.queryset.none()
            return self.queryset.filter(patient_id=patient_id)
        return self.queryset

    def retrieve(self, request, *args, **kwargs):
        """Custom retrieve: auto-create patient clinical record if missing"""
        try:
            patient_id = self.request.query_params.get('patient') or kwargs.get('pk')
            if not patient_id:
                return super().retrieve(request, *args, **kwargs)
            
            # Ensure patient exists before creating record
            if not Patient.objects.filter(id=patient_id).exists():
                return Response({"error": f"Patient with ID {patient_id} does not exist"}, status=404)

            record, _ = ClinicalRecord.objects.get_or_create(patient=Patient.objects.get(id=patient_id))
            serializer = self.get_serializer(record)
            return Response(serializer.data)
        except Exception as e:
            return Response({"error": str(e)}, status=400)

    def get_object(self):
        pk = self.kwargs.get('pk')
        
        # 1. Try to find by ClinicalRecord ID
        try:
            return ClinicalRecord.objects.get(id=pk)
        except (ClinicalRecord.DoesNotExist, ValueError):
            pass

        # 2. Try to find/create by Patient ID
        try:
            patient = Patient.objects.get(id=pk)
            obj, _ = ClinicalRecord.objects.get_or_create(patient=patient)
            return obj
        except Patient.DoesNotExist:
            raise Http404(f"No patient found with ID {pk}")
        except Exception as e:
            # Fallback to standard behavior if all else fails
            return super().get_object()
