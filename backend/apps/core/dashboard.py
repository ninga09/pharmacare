from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.utils import timezone
from django.db.models import Sum
from apps.patients.models import Patient
from apps.appointments.models import Appointment, WaitingRoomEntry
from apps.finances.models import Invoice

class DashboardSummaryView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        today = timezone.now().date()
        start_of_month = today.replace(day=1)
        
        # Stats
        total_patients = Patient.objects.count()
        today_appointments = Appointment.objects.filter(start_time__date=today).count()
        waiting_count = WaitingRoomEntry.objects.exclude(status='COMPLETED').count()
        
        revenue = Invoice.objects.filter(
            created__date__gte=start_of_month
        ).aggregate(total=Sum('grand_total'))['total'] or 0

        # Data for sections
        recent_patients = Patient.objects.order_by('-created')[:5]
        today_appts_list = Appointment.objects.filter(start_time__date=today).order_by('start_time')[:5]
        waiting_list = WaitingRoomEntry.objects.exclude(status='COMPLETED').order_by('arrival_time')[:10]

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
                    'name': f"{p.first_name} {p.last_name}",
                    'phone': p.phone_number,
                    'city': p.address.split(',')[0] if p.address else '-',
                    'created_on': p.created.strftime('%d/%m/%Y')
                } for p in recent_patients
            ],
            'today_appointments_list': [
                {
                    'id': a.id,
                    'patient': f"{a.patient.first_name} {a.patient.last_name}",
                    'time': a.start_time.strftime('%H:%M'),
                    'status': a.status
                } for a in today_appts_list
            ],
            'waiting_list': [
                {
                    'id': w.id,
                    'patient_id': w.patient.id,
                    'name': f"{w.patient.first_name} {w.patient.last_name}",
                    'arrived_at': w.arrival_time.strftime('%H:%M'),
                    'status': w.status
                } for w in waiting_list
            ]
        })

