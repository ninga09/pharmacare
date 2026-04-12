from django.db import models
from django.utils.translation import gettext_lazy as _
from model_utils.models import TimeStampedModel
from django.conf import settings

class ProcedureCategory(TimeStampedModel):
    name = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return self.name

    class Meta:
        verbose_name_plural = "Procedure Categories"
        ordering = ['name']

class Procedure(TimeStampedModel):
    code = models.CharField(max_length=20, unique=True)
    name = models.CharField(max_length=255)
    category = models.ForeignKey(ProcedureCategory, on_delete=models.SET_NULL, null=True, related_name='procedures')
    description = models.TextField(blank=True)
    price_kes = models.DecimalField(max_digits=12, decimal_places=2)
    duration_minutes = models.PositiveIntegerField(default=30)
    tax_category = models.CharField(max_length=20, default='A')
    
    # KRA eTIMS Fields
    etims_code = models.CharField(max_length=50, blank=True, null=True, help_text="eTIMS Item Code")
    etims_name = models.CharField(max_length=255, blank=True, null=True, help_text="eTIMS Item Name")
    unspsc_code = models.CharField(max_length=20, blank=True, null=True, help_text="UNSPSC Class Code (KRA)")
    color = models.CharField(max_length=20, default='#00A8E8', help_text="Hex color for clinical charts")
    
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return f"[{self.code}] {self.name}"

    class Meta:
        ordering = ['category', 'name']

class Diagnosis(TimeStampedModel):
    code = models.CharField(max_length=20, unique=True) # ICD-10 or custom
    name = models.CharField(max_length=255)
    category = models.CharField(max_length=100, blank=True, null=True) # e.g. Infectious, Traumatic, etc.
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return f"[{self.code}] {self.name}"

    class Meta:
        verbose_name_plural = "Diagnoses"

from django.utils import timezone

class Medication(TimeStampedModel):
    name = models.CharField(max_length=255)
    category = models.CharField(max_length=100, blank=True) # e.g. Antibiotic, Antifungal, Topical
    dosage_form = models.CharField(max_length=100, blank=True) # Tablet, Capsule, Syrup, etc.
    default_dosage = models.CharField(max_length=255, blank=True) # e.g. 1 capsule 3 times daily
    default_duration = models.CharField(max_length=100, blank=True, default="7 days")
    price_kes = models.DecimalField(max_digits=12, decimal_places=2, default='0.00')
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.name} ({self.category})"

class Prescription(TimeStampedModel):
    patient = models.ForeignKey('patients.Patient', related_name='prescriptions', on_delete=models.CASCADE)
    doctor = models.ForeignKey(settings.AUTH_USER_MODEL, related_name='prescriptions', on_delete=models.SET_NULL, null=True)
    date = models.DateField(default=timezone.now)
    notes = models.TextField(blank=True, null=True)
    
    def __str__(self):
        return f"Prescription for {self.patient.last_name} - {self.date}"

class PrescriptionItem(TimeStampedModel):
    prescription = models.ForeignKey(Prescription, related_name='items', on_delete=models.CASCADE)
    medication = models.ForeignKey(Medication, on_delete=models.CASCADE)
    dosage = models.CharField(max_length=255) # e.g. 1 tablet 2 times/day
    duration = models.CharField(max_length=100) # e.g. 7 days
    instructions = models.TextField(blank=True, null=True)
    
    def __str__(self):
        return f"{self.medication.name} in {self.prescription.id}"



class TreatmentPlan(TimeStampedModel):
    STATUS_CHOICES = [
        ('Proposed', 'Proposed'),
        ('In Progress', 'In Progress'),
        ('Completed', 'Completed'),
        ('Cancelled', 'Cancelled'),
    ]

    patient = models.ForeignKey('patients.Patient', related_name='treatment_plans', on_delete=models.CASCADE)
    dentist = models.ForeignKey(settings.AUTH_USER_MODEL, related_name='dentist_plans', on_delete=models.CASCADE)
    title = models.CharField(max_length=255, default="General Treatment Plan")
    total_cost = models.DecimalField(max_digits=12, decimal_places=2, default='0.00')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='Proposed')
    notes = models.TextField(blank=True)

    def update_totals(self):
        total = sum(item.cost for item in self.items.all())
        self.total_cost = total
        self.save()

    def __str__(self):
        return f"{self.patient.last_name} - {self.title}"

class PlanItem(TimeStampedModel):
    plan = models.ForeignKey(TreatmentPlan, related_name='items', on_delete=models.CASCADE)
    procedure = models.ForeignKey(Procedure, on_delete=models.CASCADE)
    tooth_number = models.CharField(max_length=10, blank=True, null=True, help_text="ISO/FDI (e.g. 11, 48)")
    surface = models.CharField(max_length=20, blank=True, null=True, help_text="M, D, O, L, F, etc.")
    cost = models.DecimalField(max_digits=12, decimal_places=2)
    completed_date = models.DateField(blank=True, null=True)
    status = models.CharField(max_length=20, default='Pending') # Pending, Completed
    diagnosis = models.CharField(max_length=255, blank=True, null=True)
    diagnosis_code = models.CharField(max_length=20, blank=True, null=True)

    def __str__(self):
        return f"{self.procedure.name} - {self.tooth_number}"

class DentalChart(TimeStampedModel):
    """Stores the current state of a tooth for a patient."""
    patient = models.ForeignKey('patients.Patient', related_name='dental_charts', on_delete=models.CASCADE)
    tooth_number = models.CharField(max_length=10)
    diagnosis = models.CharField(max_length=255, blank=True, null=True)
    diagnosis_code = models.CharField(max_length=20, blank=True, null=True)
    condition = models.CharField(max_length=255, blank=True, null=True) # Summary condition name
    severity = models.CharField(max_length=20, choices=[('Mild', 'Mild'), ('Moderate', 'Moderate'), ('Severe', 'Severe')], default='Mild')
    color = models.CharField(max_length=20, default='#FFFFFF', help_text="Hex color for clinical charts")
    notes = models.TextField(blank=True, null=True)
    date = models.DateField(auto_now_add=True, null=True)
    last_updated_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)

    class Meta:
        unique_together = ('patient', 'tooth_number')

    def __str__(self):
        return f"Patient: {self.patient.last_name} | Tooth: {self.tooth_number} | Condition: {self.condition}"
