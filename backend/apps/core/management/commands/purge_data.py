from django.core.management.base import BaseCommand
from apps.patients.models import Patient
from apps.appointments.models import Appointment, WaitingRoomEntry
from apps.finances.models import Invoice, Payment, Expense, BankTransaction, BankAccount
from apps.treatments.models import TreatmentPlan, PlanItem, DentalChart, Prescription, PrescriptionItem

class Command(BaseCommand):
    help = 'Purge all transactional and patient data from the system'

    def handle(self, *args, **options):
        self.stdout.write('Purging clinical and financial data...')
        
        # Order matters due to FKs
        WaitingRoomEntry.objects.all().delete()
        Appointment.objects.all().delete()
        Payment.objects.all().delete()
        BankTransaction.objects.all().delete()
        Invoice.objects.all().delete()
        Expense.objects.all().delete()
        PrescriptionItem.objects.all().delete()
        Prescription.objects.all().delete()
        DentalChart.objects.all().delete()
        PlanItem.objects.all().delete()
        TreatmentPlan.objects.all().delete()
        Patient.objects.all().delete()
        
        self.stdout.write(self.style.SUCCESS('Successfully purged all transactional data. Dashboard should now reflect a clean slate.'))
