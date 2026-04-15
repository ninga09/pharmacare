from rest_framework import viewsets, filters, status
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.decorators import action
from rest_framework.response import Response
from django.utils import timezone
from .models import Appointment, WaitingRoomEntry
from .serializers import AppointmentSerializer, WaitingRoomEntrySerializer

from rest_framework.pagination import PageNumberPagination

class StandardResultsSetPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = 'page_size'
    max_page_size = 100

class AppointmentViewSet(viewsets.ModelViewSet):
    queryset = Appointment.objects.all()
    serializer_class = AppointmentSerializer
    pagination_class = StandardResultsSetPagination
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['patient', 'dentist', 'status']
    search_fields = ['patient__first_name', 'patient__last_name', 'dentist__first_name', 'dentist__last_name']
    ordering_fields = ['start_time', 'created']
    
    def perform_create(self, serializer):
        # Automatically set dentist to current user if not provided
        # This prevents 400 errors if user session is briefly unavailable on frontend
        dentist = serializer.validated_data.get('dentist')
        if not dentist and self.request.user.is_authenticated:
            dentist = self.request.user
            
        serializer.save(
            dentist=dentist,
            created_by=self.request.user if self.request.user.is_authenticated else None
        )

    @action(detail=False, methods=['get'])
    def daily(self, request):
        date = request.query_params.get('date', timezone.now().date())
        appointments = self.queryset.filter(start_time__date=date)
        serializer = self.get_serializer(appointments, many=True)
        return Response(serializer.data)

class WaitingRoomEntryViewSet(viewsets.ModelViewSet):
    queryset = WaitingRoomEntry.objects.all()
    serializer_class = WaitingRoomEntrySerializer
    pagination_class = StandardResultsSetPagination
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['status']
    search_fields = ['patient__first_name', 'patient__last_name', 'patient__phone_number']
    ordering_fields = ['arrival_time', 'created']

    def create(self, request, *args, **kwargs):
        patient_id = request.data.get('patient')
        if patient_id:
            existing = self.queryset.filter(patient_id=patient_id).exclude(status='COMPLETED').first()
            if existing:
                serializer = self.get_serializer(existing)
                return Response(serializer.data, status=status.HTTP_200_OK)
        return super().create(request, *args, **kwargs)

    @action(detail=False, methods=['get'])
    def current(self, request):
        """Get patients currently in the waiting room/clinic."""
        active_entries = self.queryset.exclude(status='COMPLETED')
        serializer = self.get_serializer(active_entries, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['post'])
    def call_patient(self, request, pk=None):
        entry = self.get_object()
        entry.status = 'CALLED'
        entry.called_at = timezone.now()
        entry.save()
        return Response({'status': 'Patient called'})

    def perform_update(self, serializer):
        if 'status' in serializer.validated_data:
            current_status = serializer.instance.status
            next_status = serializer.validated_data['status']
            if next_status == 'CALLED' and current_status != 'CALLED':
                serializer.validated_data['called_at'] = timezone.now()
            elif next_status == 'COMPLETED' and current_status != 'COMPLETED':
                serializer.validated_data['completed_at'] = timezone.now()
                # Sync appointment status
                if serializer.instance.appointment:
                    serializer.instance.appointment.status = 'COMPLETED'
                    serializer.instance.appointment.save()
            elif next_status == 'IN_CONSULTATION' and current_status != 'IN_CONSULTATION':
                # Sync appointment status
                if serializer.instance.appointment:
                    serializer.instance.appointment.status = 'IN_PROGRESS'
                    serializer.instance.appointment.save()
        serializer.save()
