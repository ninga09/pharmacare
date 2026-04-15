from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.utils import timezone
from django.db.models import Sum, Count, Avg, F, Q
from django.db.models.functions import TruncDay, TruncMonth
from apps.patients.models import Patient
from apps.appointments.models import Appointment, WaitingRoomEntry
from apps.finances.models import Invoice, Payment
from apps.treatments.models import PlanItem, Procedure, ProcedureCategory, Prescription
from dateutil.relativedelta import relativedelta
from datetime import datetime, date

class StatisticsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        period = request.query_params.get('period', 'month')
        start_date_str = request.query_params.get('start_date')
        end_date_str = request.query_params.get('end_date')
        selected_month = request.query_params.get('month')  # 1-12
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
            else:  # month
                month = int(selected_month) if selected_month else now.month
                year = int(selected_year) if selected_year else now.year
                start_date = date(year, month, 1)
                if month == 12:
                    end_date = date(year + 1, 1, 1) - timezone.timedelta(days=1)
                else:
                    end_date = date(year, month + 1, 1) - timezone.timedelta(days=1)

        # ── Base Querysets ────────────────────────────────────────────────────
        invoices    = Invoice.objects.filter(created__date__range=[start_date, end_date])
        payments    = Payment.objects.filter(date__date__range=[start_date, end_date])
        plan_items  = PlanItem.objects.filter(completed_date__range=[start_date, end_date], status='Completed')
        appointments= Appointment.objects.filter(start_time__date__range=[start_date, end_date])
        new_patients= Patient.objects.filter(created__date__range=[start_date, end_date], is_archived=False)

        # ── Summary ───────────────────────────────────────────────────────────
        revenue   = invoices.aggregate(total=Sum('grand_total'))['total'] or 0
        collected = payments.aggregate(total=Sum('amount'))['total'] or 0
        pending   = float(revenue) - float(collected)
        avg_invoice = invoices.aggregate(avg=Avg('grand_total'))['avg'] or 0
        invoice_count = invoices.count()
        treatments_count = plan_items.count()

        # Collection rate (avoid divide-by-zero)
        collection_rate = round((float(collected) / float(revenue) * 100), 1) if revenue else 0

        # ── Revenue Evolution (Day/Month) ─────────────────────────────────────
        if (end_date - start_date).days > 31:
            revenue_evolution = (
                invoices.annotate(day=TruncMonth('created'))
                .values('day').annotate(total=Sum('grand_total')).order_by('day')
            )
        else:
            revenue_evolution = (
                invoices.annotate(day=TruncDay('created'))
                .values('day').annotate(total=Sum('grand_total')).order_by('day')
            )

        # ── Category Distribution ─────────────────────────────────────────────
        dist_data = []
        for cat in ProcedureCategory.objects.filter(is_active=True):
            count = plan_items.filter(procedure__category=cat).count()
            if count > 0:
                dist_data.append({'name': cat.name, 'count': count})

        # ── Appointment Breakdown ─────────────────────────────────────────────
        appt_total     = appointments.count()
        appt_completed = appointments.filter(status='COMPLETED').count()
        appt_cancelled = appointments.filter(status='CANCELLED').count()
        appt_noshow    = appointments.filter(status='NO_SHOW').count()
        appt_scheduled = appointments.filter(status='SCHEDULED').count()
        appt_confirmed = appointments.filter(status='CONFIRMED').count()
        appt_arrived   = appointments.filter(status='ARRIVED').count()
        appt_inprog    = appointments.filter(status='IN_PROGRESS').count()
        completion_rate = round((appt_completed / appt_total * 100), 1) if appt_total else 0

        # ── Invoice Status Breakdown ──────────────────────────────────────────
        inv_paid       = invoices.filter(status='PAID').count()
        inv_partial    = invoices.filter(status='PARTIALLY_PAID').count()
        inv_unpaid     = invoices.filter(status='UNPAID').count()

        # ── Top Treatments ────────────────────────────────────────────────────
        top_treatments = (
            plan_items.values('procedure__name')
            .annotate(count=Count('id'), total=Sum('cost'))
            .order_by('-total')[:8]
        )

        # ── Top Patients by Revenue ───────────────────────────────────────────
        top_patients = (
            invoices.values('patient__first_name', 'patient__last_name', 'patient__id')
            .annotate(count=Count('id'), total=Sum('grand_total'))
            .order_by('-total')[:8]
        )

        # ── Payments by Method ────────────────────────────────────────────────
        payments_by_method = (
            payments.values('method')
            .annotate(count=Count('id'), total=Sum('amount'))
            .order_by('-total')
        )

        # ── New Patients List ─────────────────────────────────────────────────
        new_patients_list = new_patients.order_by('-created')[:8]

        # ── Prescriptions ─────────────────────────────────────────────────────
        prescriptions_count = Prescription.objects.filter(date__range=[start_date, end_date]).count()

        # ── Waiting Room ──────────────────────────────────────────────────────
        waiting_completed = WaitingRoomEntry.objects.filter(
            status='COMPLETED',
            completed_at__date__range=[start_date, end_date]
        ).count()

        # ── Scoped Active Patients ──────────────────────────────────────────
        # Patients who had any interaction: Appt, Invoice, Payment, or Procedure
        active_patient_ids = set()
        active_patient_ids.update(appointments.values_list('patient_id', flat=True))
        active_patient_ids.update(invoices.values_list('patient_id', flat=True))
        
        # Payments can be linked to Invoice, TreatmentPlan, or Prescription
        active_patient_ids.update(payments.filter(invoice__isnull=False).values_list('invoice__patient_id', flat=True))
        active_patient_ids.update(payments.filter(treatment_plan__isnull=False).values_list('treatment_plan__patient_id', flat=True))
        active_patient_ids.update(payments.filter(prescription__isnull=False).values_list('prescription__patient_id', flat=True))
        
        active_patient_ids.update(plan_items.values_list('plan__patient_id', flat=True))
        active_patients_count = len([pid for pid in active_patient_ids if pid])

        return Response({
            'period': {
                'start': start_date,
                'end': end_date,
                'label': f"{start_date.strftime('%d %b %Y')} – {end_date.strftime('%d %b %Y')}"
            },
            'summary': {
                'revenue': float(revenue or 0),
                'collected': float(collected or 0),
                'pending': float(pending or 0),
                'avg_invoice': float(avg_invoice or 0),
                'invoice_count': invoice_count,
                'treatments_performed': treatments_count,
                'collection_rate': collection_rate,
                'prescriptions': prescriptions_count,
                'consultations_completed': waiting_completed,
            },
            'sub_stats': {
                'active_patients': active_patients_count,
                'total_patients': Patient.objects.all().count(),
                'new_patients': new_patients.count(),
                'appointments': appt_total,
                'completed_appointments': appt_completed,
                'cancelled_appointments': appt_cancelled,
                'noshow_appointments': appt_noshow,
                'scheduled_appointments': appt_scheduled,
                'confirmed_appointments': appt_confirmed,
                'arrived_appointments': appt_arrived,
                'inprogress_appointments': appt_inprog,
                'completion_rate': completion_rate,
                'invoices_paid': inv_paid,
                'invoices_partial': inv_partial,
                'invoices_unpaid': inv_unpaid,
                'prescriptions': prescriptions_count,
            },
            'charts': {
                'revenue_evolution': [
                    {
                        'date': entry['day'].strftime('%d %b' if (end_date - start_date).days <= 31 else '%b %Y') if entry['day'] and hasattr(entry['day'], 'strftime') else str(entry['day']) if entry['day'] else 'Unknown',
                        'total': float(entry['total'] or 0)
                    } for entry in revenue_evolution
                ],
                'category_distribution': dist_data,
                'appointment_breakdown': [
                    {'name': 'Completed', 'count': appt_completed, 'color': '#10B981'},
                    {'name': 'Cancelled', 'count': appt_cancelled, 'color': '#EF4444'},
                    {'name': 'No-Show',   'count': appt_noshow,    'color': '#F59E0B'},
                    {'name': 'Scheduled', 'count': appt_scheduled, 'color': '#3B82F6'},
                    {'name': 'Confirmed', 'count': appt_confirmed, 'color': '#8B5CF6'},
                    {'name': 'Arrived',   'count': appt_arrived,   'color': '#06B6D4'},
                    {'name': 'In Progress','count': appt_inprog,   'color': '#F97316'},
                ],
                'invoice_status': [
                    {'name': 'Paid',     'count': inv_paid,    'color': '#10B981'},
                    {'name': 'Partial',  'count': inv_partial, 'color': '#F59E0B'},
                    {'name': 'Unpaid',   'count': inv_unpaid,  'color': '#EF4444'},
                ],
            },
            'tables': {
                'top_treatments': [
                    {
                        'name': t['procedure__name'],
                        'nb': t['count'],
                        'total': float(t['total'] or 0)
                    } for t in top_treatments
                ],
                'payments_by_method': [
                    {
                        'method': p['method'],
                        'nb': p['count'],
                        'total': float(p['total'] or 0)
                    } for p in payments_by_method
                ],
                'top_patients': [
                    {
                        'name': f"{p['patient__first_name']} {p['patient__last_name']}",
                        'id': f"P-{p['patient__id']:05d}" if p['patient__id'] else "N/A",
                        'nb': p['count'],
                        'total': float(p['total'] or 0)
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


