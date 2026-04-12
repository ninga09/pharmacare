from rest_framework import serializers
from .models import Appointment, WaitingRoomEntry

class AppointmentSerializer(serializers.ModelSerializer):
    patient_name = serializers.ReadOnlyField(source='patient.__str__')
    dentist_name = serializers.ReadOnlyField(source='dentist.get_full_name')

    class Meta:
        model = Appointment
        fields = ('id', 'patient', 'patient_name', 'dentist', 'dentist_name', 'start_time', 'end_time', 'status', 'reason', 'notes', 'created_by')

class WaitingRoomEntrySerializer(serializers.ModelSerializer):
    patient_name = serializers.ReadOnlyField(source='patient.__str__')
    patient_phone = serializers.ReadOnlyField(source='patient.phone_number')
    arrived_at = serializers.DateTimeField(source='arrival_time', read_only=True)
    
    class Meta:
        model = WaitingRoomEntry
        fields = ('id', 'patient', 'patient_name', 'patient_phone', 'appointment', 'status', 'arrived_at', 'called_at', 'completed_at', 'notes')
