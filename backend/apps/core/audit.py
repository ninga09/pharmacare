from django.db import models
from django.conf import settings
from model_utils.models import TimeStampedModel

class AuditLog(TimeStampedModel):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    action = models.CharField(max_length=255) # Created Patient, Updated Invoice, Deleted Record
    model_name = models.CharField(max_length=100)
    object_id = models.CharField(max_length=50)
    changes = models.JSONField(blank=True, null=True)
    ip_address = models.GenericIPAddressField(blank=True, null=True)

    def __str__(self):
        return f"{self.user} - {self.action} on {self.model_name} ({self.object_id})"

    class Meta:
        ordering = ['-created']
