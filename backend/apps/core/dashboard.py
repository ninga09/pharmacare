from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.utils import timezone
from django.db.models import Sum
from apps.patients.models import Patient
from apps.appointments.models import Appointment, WaitingRoomEntry
from apps.finances.models import Payment

class DashboardSummaryView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        today = timezone.now().date()
        start_of_month = today.replace(day=1)
        
        # Stats
        total_patients = Patient.objects.filter(is_archived=False).count()
        today_appointments = Appointment.objects.filter(start_time__date=today).count()
        
        # Truly "Waiting" count (excludes those in consultation or finished)
        waiting_count = WaitingRoomEntry.objects.filter(
            status__in=['WAITING', 'CALLED', 'X_RAY', 'LAB']
        ).count()
        
        revenue = Payment.objects.filter(
            date__date__gte=start_of_month
        ).aggregate(total=Sum('amount'))['total'] or 0

        # Data for sections
        recent_patients = Patient.objects.filter(is_archived=False).order_by('-created')[:5]
        today_appts_list = Appointment.objects.filter(start_time__date=today).select_related('patient').order_by('start_time')[:10]
        waiting_list = WaitingRoomEntry.objects.filter(
            status__in=['WAITING', 'CALLED', 'X_RAY', 'LAB', 'IN_CONSULTATION']
        ).select_related('patient').order_by('arrival_time')[:10]

        return Response({
            'stats': {
                'total_patients': total_patients,
                'today_appointments': today_appointments,
                'waiting_count': waiting_count,
                'monthly_revenue': f"{revenue:,.0f}"
            },
            'recent_patients': [
                {
                    'id': p.id,
                    'no': f"P-{p.id:05d}",
                    'name': str(p),
                    'phone': p.phone_number or '-',
                    'city': p.address.split(',')[0] if p.address else '-',
                    'created_on': p.created.strftime('%d/%m/%Y')
                } for p in recent_patients
            ],
            'today_appointments_list': [
                {
                    'id': a.id,
                    'patient': str(a.patient),
                    'time': timezone.localtime(a.start_time).strftime('%H:%M'),
                    'status': a.status,
                    'reason': a.reason or 'General Checkup'
                } for a in today_appts_list
            ],
            'waiting_list': [
                {
                    'id': w.id,
                    'patient_id': w.patient.id,
                    'name': str(w.patient),
                    'arrived_at': timezone.localtime(w.arrival_time).strftime('%H:%M'),
                    'status': w.status
                } for w in waiting_list
            ]
        })

