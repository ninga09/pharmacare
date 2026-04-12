from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.utils import timezone
from django.db.models import Sum, Count, F
from django.db.models.functions import TruncDay, TruncMonth
from apps.patients.models import Patient
from apps.appointments.models import Appointment
from apps.finances.models import Invoice, Payment
from apps.treatments.models import PlanItem, Procedure, ProcedureCategory
from dateutil.relativedelta import relativedelta
from datetime import datetime, date

class StatisticsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        period = request.query_params.get('period', 'month')
        start_date_str = request.query_params.get('start_date')
        end_date_str = request.query_params.get('end_date')
        selected_month = request.query_params.get('month') # 1-12
        selected_year = request.query_params.get('year')

        now = timezone.now()
        
        if start_date_str and end_date_str:
            start_date = datetime.strptime(start_date_str, '%Y-%m-%d').date()
            end_date = datetime.strptime(end_date_str, '%Y-%m-%d').date()
        elif selected_month and selected_year:
            month = int(selected_month)
            year = int(selected_year)
            start_date = date(year, month, 1)
            if month == 12:
                end_date = date(year + 1, 1, 1) - timezone.timedelta(days=1)
            else:
                end_date = date(year, month + 1, 1) - timezone.timedelta(days=1)
        else:
            if period == 'day':
                start_date = now.date()
                end_date = now.date()
            elif period == 'week':
                start_date = (now - timezone.timedelta(days=now.weekday())).date()
                end_date = now.date()
            elif period == 'year':
                year = int(selected_year) if selected_year else now.year
                start_date = date(year, 1, 1)
                end_date = date(year, 12, 31)
            else: # month
                month = int(selected_month) if selected_month else now.month
                year = int(selected_year) if selected_year else now.year
                start_date = date(year, month, 1)
                if month == 12:
                    end_date = date(year + 1, 1, 1) - timezone.timedelta(days=1)
                else:
                    end_date = date(year, month + 1, 1) - timezone.timedelta(days=1)

        # Filtering
        invoices = Invoice.objects.filter(created__date__range=[start_date, end_date])
        payments = Payment.objects.filter(date__date__range=[start_date, end_date])
        plan_items = PlanItem.objects.filter(completed_date__range=[start_date, end_date], status='Completed')
        appointments = Appointment.objects.filter(start_time__date__range=[start_date, end_date])

        # Summary
        revenue = invoices.aggregate(total=Sum('grand_total'))['total'] or 0
        collected = payments.aggregate(total=Sum('amount'))['total'] or 0
        pending = revenue - collected
        treatments_count = plan_items.count()

        # Revenue Evolution (Day by Day)
        if (end_date - start_date).days > 31:
             revenue_evolution = invoices.annotate(day=TruncMonth('created')).values('day').annotate(total=Sum('grand_total')).order_by('day')
        else:
             revenue_evolution = invoices.annotate(day=TruncDay('created')).values('day').annotate(total=Sum('grand_total')).order_by('day')

        # Distribution by Category
        categories = ProcedureCategory.objects.filter(is_active=True)
        dist_data = []
        for cat in categories:
            count = plan_items.filter(procedure__category=cat).count()
            if count > 0:
                dist_data.append({
                    'name': cat.name,
                    'count': count
                })

        # Top Treatments
        top_treatments = plan_items.values('procedure__name').annotate(
            count=Count('id'),
            total=Sum('cost')
        ).order_by('-total')[:5]

        # Top Patients
        top_patients = invoices.values('patient__first_name', 'patient__last_name', 'patient__id').annotate(
            count=Count('id'),
            total=Sum('grand_total')
        ).order_by('-total')[:5]

        # Payments by Method
        payments_by_method = payments.values('method').annotate(
            count=Count('id'),
            total=Sum('amount')
        ).order_by('-total')

        # New Patients List
        new_patients_list = Patient.objects.filter(created__date__range=[start_date, end_date], is_archived=False).order_by('-created')[:5]

        return Response({
            'period': {
                'start': start_date,
                'end': end_date
            },
            'summary': {
                'revenue': revenue,
                'collected': collected,
                'pending': pending,
                'treatments_performed': treatments_count,
            },
            'sub_stats': {
                'active_patients': Patient.objects.filter(is_archived=False).count(),
                'new_patients': Patient.objects.filter(created__date__range=[start_date, end_date]).count(),
                'appointments': appointments.count(),
                'completed_appointments': appointments.filter(status='COMPLETED').count(),
                'cancelled_appointments': appointments.filter(status='CANCELLED').count(),
                'noshow_appointments': appointments.filter(status='NO_SHOW').count(),
            },
            'charts': {
                'revenue_evolution': [
                    {
                        'date': entry['day'].strftime('%d %b' if (end_date - start_date).days <= 31 else '%b %Y'),
                        'total': float(entry['total'])
                    } for entry in revenue_evolution
                ],
                'category_distribution': dist_data
            },
            'tables': {
                'top_treatments': [
                    {
                        'name': t['procedure__name'],
                        'nb': t['count'],
                        'total': float(t['total'])
                    } for t in top_treatments
                ],
                'payments_by_method': [
                    {
                        'method': p['method'],
                        'nb': p['count'],
                        'total': float(p['total'])
                    } for p in payments_by_method
                ],
                'top_patients': [
                    {
                        'name': f"{p['patient__first_name']} {p['patient__last_name']}",
                        'id': f"P-{p['patient__id']:05d}",
                        'nb': p['count'],
                        'total': float(p['total'])
                    } for p in top_patients
                ],
                'new_patients': [
                    {
                        'name': f"{p.first_name} {p.last_name}",
                        'id': f"P-{p.id:05d}",
                        'inscription': p.created.date()
                    } for p in new_patients_list
                ]
            }
        })
