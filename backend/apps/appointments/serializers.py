from rest_framework import serializers
from django.conf import settings
from django.contrib.auth import get_user_model
from .models import Appointment, WaitingRoomEntry

class AppointmentSerializer(serializers.ModelSerializer):
    patient_name = serializers.ReadOnlyField(source='patient.__str__')
    dentist_name = serializers.ReadOnlyField(source='dentist.get_full_name')
    dentist = serializers.PrimaryKeyRelatedField(queryset=get_user_model().objects.all(), required=False)
    created_by = serializers.PrimaryKeyRelatedField(read_only=True)

    class Meta:
        model = Appointment
        fields = ('id', 'patient', 'patient_name', 'dentist', 'dentist_name', 'start_time', 'end_time', 'status', 'reason', 'notes', 'created_by')

    def validate(self, data):
        """Check for scheduling conflicts"""
        start_time = data.get('start_time')
        end_time = data.get('end_time')
        dentist = data.get('dentist') or (self.instance.dentist if self.instance else None)
        
        # Fallback to current user if dentist is not provided (matching perform_create logic)
        if not dentist and 'request' in self.context:
            dentist = self.context['request'].user

        if start_time and end_time:
            if start_time >= end_time:
                raise serializers.ValidationError("End time must be after start time.")
            
            if dentist:
                conflicts = Appointment.objects.filter(
                    dentist=dentist,
                    start_time__lt=end_time,
                    end_time__gt=start_time
                )
                if self.instance:
                    conflicts = conflicts.exclude(pk=self.instance.pk)
                
                if conflicts.exists():
                    raise serializers.ValidationError("This dentist already has an appointment during this time.")
        
        return data

class WaitingRoomEntrySerializer(serializers.ModelSerializer):
    patient_name = serializers.ReadOnlyField(source='patient.__str__')
    patient_phone = serializers.ReadOnlyField(source='patient.phone_number')
    arrived_at = serializers.DateTimeField(source='arrival_time', read_only=True)
    
    class Meta:
        model = WaitingRoomEntry
        fields = ('id', 'patient', 'patient_name', 'patient_phone', 'appointment', 'status', 'arrived_at', 'called_at', 'completed_at', 'notes')
