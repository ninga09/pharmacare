from datetime import date
from dateutil.relativedelta import relativedelta
from django.db import models
from django.utils.translation import gettext_lazy as _
from model_utils.models import TimeStampedModel

class Patient(TimeStampedModel):
    GENDER_CHOICES = [
        ('Male', 'Male'),
        ('Female', 'Female'),
        ('Other', 'Other'),
    ]

    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    date_of_birth = models.DateField()
    gender = models.CharField(max_length=10, choices=GENDER_CHOICES)
    phone_number = models.CharField(max_length=20)
    email = models.EmailField(blank=True, null=True)
    address = models.TextField(blank=True, null=True)
    photo = models.ImageField(upload_to='patients/photos/', blank=True, null=True)
    
    # Medical/Dental History
    medical_history = models.TextField(blank=True, null=True, help_text="Chronic illnesses, surgeries, etc.")
    dental_history = models.TextField(blank=True, null=True, help_text="Past dental treatments, orthodontic work, etc.")
    allergies = models.TextField(blank=True, null=True, help_text="Medication allergies, latex, etc.")
    blood_group = models.CharField(max_length=5, blank=True, null=True)
    
    # KRA Details (eTIMS potentially)
    kra_pin = models.CharField(max_length=20, blank=True, null=True)
    id_number = models.CharField(max_length=50, blank=True, null=True)
    
    # New Fields based on PharmaCare design
    residence = models.CharField(max_length=100, blank=True, null=True)
    insurance_name = models.CharField(max_length=100, blank=True, null=True, help_text="e.g., AAR, NHIF, Jubilee")
    insurance_number = models.CharField(max_length=100, blank=True, null=True)
    
    # Next of Kin
    nok_name = models.CharField(max_length=200, blank=True, null=True)
    nok_phone = models.CharField(max_length=20, blank=True, null=True)
    nok_relationship = models.CharField(max_length=50, blank=True, null=True)
    
    # Additional Notes
    notes = models.TextField(blank=True, null=True)
    
    # Status
    is_archived = models.BooleanField(default=False)



    @property
    def age(self):
        if self.date_of_birth:
            return relativedelta(date.today(), self.date_of_birth).years
        return None

    def __str__(self):
        return f"{self.first_name} {self.last_name}"

    class Meta:
        ordering = ['-created']

class PatientDocument(TimeStampedModel):
    patient = models.ForeignKey(Patient, related_name='documents', on_delete=models.CASCADE)
    title = models.CharField(max_length=255, blank=True)
    document_type = models.CharField(max_length=50) # X-Ray, Panoramic, Intraoral Photo, Scanner, Medical Report, Lab Result, Discharge Summary, Other
    file = models.FileField(upload_to='patients/documents/')
    date_taken = models.DateField(null=True, blank=True)
    description = models.TextField(blank=True, null=True)

    def __str__(self):
        return f"{self.patient.last_name} - {self.document_type} ({self.title})"

class ClinicalRecord(TimeStampedModel):
    patient = models.OneToOneField(Patient, related_name='clinical_record', on_delete=models.CASCADE)
    
    # Presenting Complaints
    chief_complaint = models.TextField(blank=True, null=True)
    
    # Medical History - Checkboxes (Boolean)
    heart_problems = models.BooleanField(default=False)
    blood_disorders = models.BooleanField(default=False)
    diabetes = models.BooleanField(default=False)
    epilepsy = models.BooleanField(default=False)
    tuberculosis = models.BooleanField(default=False)
    kidney_problems = models.BooleanField(default=False)
    asthma = models.BooleanField(default=False)
    anemia = models.BooleanField(default=False)
    liver_conditions = models.BooleanField(default=False)
    pneumonia = models.BooleanField(default=False)
    rheumatism = models.BooleanField(default=False)
    
    under_medical_supervision = models.BooleanField(default=False)
    current_prescriptions = models.TextField(blank=True, null=True)
    
    taking_medications_dental = models.BooleanField(default=False)
    dental_prescriptions = models.TextField(blank=True, null=True)
    
    is_pregnant = models.BooleanField(default=False)
    expected_delivery_date = models.DateField(blank=True, null=True)
    
    # Allergies
    allergy_antibiotics = models.BooleanField(default=False)
    allergy_anesthetics = models.BooleanField(default=False)
    allergy_aspirin = models.BooleanField(default=False)
    allergy_barbiturates = models.BooleanField(default=False)
    allergy_iodine = models.BooleanField(default=False)
    allergy_maois = models.BooleanField(default=False)
    allergy_sulphur = models.BooleanField(default=False)
    other_allergies = models.TextField(blank=True, null=True)
    
    # Dental History
    visited_dentist_before = models.BooleanField(default=False)
    facial_injuries = models.BooleanField(default=False)
    thumb_sucking = models.CharField(max_length=20, default='No') # Yes, No, Non-sucker
    thumb_sucking_age = models.CharField(max_length=50, blank=True, null=True)
    dental_hygiene = models.CharField(max_length=50, blank=True, null=True) # Healthy, Fair, Poor
    cavities = models.CharField(max_length=50, blank=True, null=True) # Low, Moderate, High
    attitude_towards_treatment = models.CharField(max_length=50, blank=True, null=True)
    
    # Occlusion
    occlusion_crossbite = models.BooleanField(default=False)
    occlusion_overbite = models.BooleanField(default=False)
    occlusion_overjet = models.BooleanField(default=False)
    
    speech_problem = models.CharField(max_length=50, blank=True, null=True)
    orthodontist_consulted = models.CharField(max_length=255, blank=True, null=True)
    tmj_observations = models.TextField(blank=True, null=True)
    tongue_size = models.CharField(max_length=50, blank=True, null=True)
    presenting_complaints = models.TextField(blank=True, null=True)
    initial_notes = models.TextField(blank=True, null=True)
    clinical_notes = models.TextField(blank=True, null=True)

    def __str__(self):
        return f"Clinical Record: {self.patient}"
