from django.db import models
from django.utils.translation import gettext_lazy as _
from model_utils.models import TimeStampedModel
from django.conf import settings

class AppointmentStatus(models.TextChoices):
    SCHEDULED = 'SCHEDULED', _('Scheduled/Pending')
    CONFIRMED = 'CONFIRMED', _('Confirmed')
    ARRIVED = 'ARRIVED', _('Arrived/In Waiting Room')
    IN_PROGRESS = 'IN_PROGRESS', _('In Progress/With Dentist')
    COMPLETED = 'COMPLETED', _('Completed')
    NO_SHOW = 'NO_SHOW', _('No-Show')
    CANCELLED = 'CANCELLED', _('Cancelled')

class Appointment(TimeStampedModel):
    patient = models.ForeignKey('patients.Patient', related_name='appointments', on_delete=models.CASCADE)
    dentist = models.ForeignKey(settings.AUTH_USER_MODEL, related_name='dentist_appointments', on_delete=models.CASCADE)
    start_time = models.DateTimeField()
    end_time = models.DateTimeField()
    status = models.CharField(max_length=20, choices=AppointmentStatus.choices, default=AppointmentStatus.SCHEDULED)
    reason = models.TextField(blank=True, null=True, help_text="e.g. Toothache, Regular Checkup, Follow-up")
    notes = models.TextField(blank=True, null=True)
    is_reminder_sent = models.BooleanField(default=False)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, related_name='created_appointments', on_delete=models.SET_NULL, null=True)

    from django.core.exceptions import ValidationError

    def clean(self):
        # Prevent double booking for the same dentist
        conflicts = Appointment.objects.filter(
            dentist=self.dentist,
            start_time__lt=self.end_time,
            end_time__gt=self.start_time
        ).exclude(pk=self.pk)
        
        if conflicts.exists():
            raise ValidationError(f"This dentist already has an appointment during this time.")

    def __str__(self):
        return f"{self.patient.last_name} with {self.dentist.get_full_name()} on {self.start_time.strftime('%Y-%m-%d %H:%M')}"

    class Meta:
        ordering = ['start_time']

class WaitingRoomStatus(models.TextChoices):
    WAITING = 'WAITING', _('Waiting')
    CALLED = 'CALLED', _('Called')
    IN_CONSULTATION = 'IN_CONSULTATION', _('In Consultation')
    X_RAY = 'X_RAY', _('X-Ray')
    LAB = 'LAB', _('Lab')
    COMPLETED = 'COMPLETED', _('Completed')

class WaitingRoomEntry(TimeStampedModel):
    patient = models.ForeignKey('patients.Patient', on_delete=models.CASCADE)
    appointment = models.OneToOneField(Appointment, on_delete=models.SET_NULL, null=True, blank=True)
    status = models.CharField(max_length=20, choices=WaitingRoomStatus.choices, default=WaitingRoomStatus.WAITING)
    arrival_time = models.DateTimeField(auto_now_add=True)
    called_at = models.DateTimeField(blank=True, null=True)
    completed_at = models.DateTimeField(blank=True, null=True)
    notes = models.CharField(max_length=255, blank=True)

    def __str__(self):
        return f"Waiting: {self.patient.last_name} - {self.status}"

    class Meta:
        verbose_name_plural = "Waiting Room Entries"
        ordering = ['arrival_time']
