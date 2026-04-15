from django.contrib.auth.models import AbstractUser
from django.db import models
from django.utils.translation import gettext_lazy as _

class Role(models.Model):
    name = models.CharField(max_length=100, unique=True)
    is_admin = models.BooleanField(default=False)
    
    # Page Permissions
    can_access_dashboard = models.BooleanField(default=True)
    can_access_patients = models.BooleanField(default=True)
    can_access_patient_details = models.BooleanField(default=True)
    can_access_appointments = models.BooleanField(default=True)
    can_access_waiting_room = models.BooleanField(default=True)
    can_access_invoices = models.BooleanField(default=True)
    can_access_payments = models.BooleanField(default=True)
    can_access_treatments = models.BooleanField(default=True)
    can_access_statistics = models.BooleanField(default=True)
    can_access_finances = models.BooleanField(default=True)
    can_access_kra = models.BooleanField(default=True)
    can_access_settings = models.BooleanField(default=True)
    can_access_backup = models.BooleanField(default=True)
    can_access_support = models.BooleanField(default=True)
    
    def __str__(self):
        return self.name

class User(AbstractUser):
    # Role-based system
    user_role = models.ForeignKey(Role, on_delete=models.SET_NULL, null=True, blank=True)
    
    # Legacy role field (kept for backward compatibility during migration)
    role = models.CharField(
        max_length=20,
        default='RECEPTIONIST'
    )
    phone_number = models.CharField(max_length=20, blank=True, null=True)
    avatar = models.ImageField(upload_to='avatars/', blank=True, null=True)
    license_number = models.CharField(max_length=50, blank=True, null=True, help_text="For Dentists")
    
    @property
    def role_data(self):
        if self.user_role:
            return {
                'id': self.user_role.id,
                'name': self.user_role.name,
                'is_admin': self.user_role.is_admin,
                'can_access_dashboard': self.user_role.can_access_dashboard,
                'can_access_patients': self.user_role.can_access_patients,
                'can_access_patient_details': self.user_role.can_access_patient_details,
                'can_access_appointments': self.user_role.can_access_appointments,
                'can_access_waiting_room': self.user_role.can_access_waiting_room,
                'can_access_invoices': self.user_role.can_access_invoices,
                'can_access_payments': self.user_role.can_access_payments,
                'can_access_treatments': self.user_role.can_access_treatments,
                'can_access_statistics': self.user_role.can_access_statistics,
                'can_access_finances': self.user_role.can_access_finances,
                'can_access_kra': self.user_role.can_access_kra,
                'can_access_settings': self.user_role.can_access_settings,
                'can_access_backup': self.user_role.can_access_backup,
                'can_access_support': self.user_role.can_access_support,
            }
        return None

    def __str__(self):
        return f"{self.get_full_name()} ({self.role})"


class ClinicSetting(models.Model):
    name = models.CharField(max_length=255, default='Kenya Dental Clinic')
    logo = models.ImageField(upload_to='clinic/logos/', blank=True, null=True)
    address = models.TextField(blank=True, null=True)
    city = models.CharField(max_length=100, blank=True, null=True)
    phone = models.CharField(max_length=20, blank=True, null=True)
    email = models.EmailField(blank=True, null=True)
    whatsapp = models.CharField(max_length=20, blank=True, null=True)
    
    # Tax Information
    ice = models.CharField(max_length=50, blank=True, null=True)
    if_tax = models.CharField(max_length=50, blank=True, null=True)
    rc = models.CharField(max_length=50, blank=True, null=True)
    vat_number = models.CharField(max_length=50, blank=True, null=True)
    kra_pin = models.CharField(max_length=50, blank=True, null=True)
    
    # Appointments
    default_duration = models.PositiveIntegerField(default=45)
    opening_time = models.TimeField(default='08:00:00')
    closing_time = models.TimeField(default='18:00:00')
    
    # Security
    allow_patient_deletion = models.BooleanField(default=True)
    
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.name

    class Meta:
        verbose_name = _('Clinic Setting')
        verbose_name_plural = _('Clinic Settings')
class PasswordResetToken(models.Model):
    email = models.EmailField()
    code = models.CharField(max_length=6)
    created_at = models.DateTimeField(auto_now_add=True)
    is_used = models.BooleanField(default=False)

    @property
    def is_valid(self):
        from django.utils import timezone
        from datetime import timedelta
        return not self.is_used and self.created_at >= timezone.now() - timedelta(minutes=15)

    def __str__(self):
        return f"{self.email} - {self.code}"
