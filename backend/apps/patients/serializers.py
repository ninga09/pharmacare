from rest_framework import serializers
from .models import Patient, PatientDocument, ClinicalRecord

class PatientDocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = PatientDocument
        fields = ('id', 'patient', 'title', 'document_type', 'file', 'date_taken', 'description', 'created')

class ClinicalRecordSerializer(serializers.ModelSerializer):
    class Meta:
        model = ClinicalRecord
        fields = '__all__'

class PatientSerializer(serializers.ModelSerializer):
    documents = PatientDocumentSerializer(many=True, read_only=True)
    clinical_record = serializers.SerializerMethodField()
    full_name = serializers.ReadOnlyField(source='__str__')

    class Meta:
        model = Patient
        fields = (
            'id', 'first_name', 'last_name', 'full_name', 'date_of_birth', 'gender', 
            'phone_number', 'email', 'address', 'photo', 'medical_history', 
            'dental_history', 'allergies', 'blood_group', 'kra_pin', 'id_number', 
            'residence', 'insurance_name', 'insurance_number', 'is_archived',
            'nok_name', 'nok_phone', 'nok_relationship', 'notes',
            'documents', 'clinical_record', 'created', 'age'
        )

    def get_clinical_record(self, obj):
        try:
            return ClinicalRecordSerializer(obj.clinical_record).data
        except:
            return None
