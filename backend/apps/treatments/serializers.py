from rest_framework import serializers
from .models import Procedure, TreatmentPlan, PlanItem, DentalChart, Diagnosis, Medication, ProcedureCategory, Prescription, PrescriptionItem

class ProcedureCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = ProcedureCategory
        fields = '__all__'

class DiagnosisSerializer(serializers.ModelSerializer):
    class Meta:
        model = Diagnosis
        fields = '__all__'

class MedicationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Medication
        fields = '__all__'

class ProcedureSerializer(serializers.ModelSerializer):
    category_name = serializers.ReadOnlyField(source='category.name')
    
    class Meta:
        model = Procedure
        fields = '__all__'

class PlanItemSerializer(serializers.ModelSerializer):
    procedure_name = serializers.ReadOnlyField(source='procedure.name')
    procedure_code = serializers.ReadOnlyField(source='procedure.code')
    procedure_color = serializers.ReadOnlyField(source='procedure.color')

    class Meta:
        model = PlanItem
        fields = ('id', 'plan', 'procedure', 'procedure_name', 'procedure_code', 'procedure_color', 'tooth_number', 'surface', 'cost', 'completed_date', 'status', 'diagnosis', 'diagnosis_code')

class TreatmentPlanSerializer(serializers.ModelSerializer):
    items = PlanItemSerializer(many=True, read_only=True)
    patient_name = serializers.ReadOnlyField(source='patient.__str__')
    dentist_name = serializers.ReadOnlyField(source='dentist.get_full_name')

    class Meta:
        model = TreatmentPlan
        fields = ('id', 'patient', 'patient_name', 'dentist', 'dentist_name', 'title', 'total_cost', 'status', 'notes', 'items', 'created')

class PrescriptionItemSerializer(serializers.ModelSerializer):
    medication_name = serializers.ReadOnlyField(source='medication.name')
    
    class Meta:
        model = PrescriptionItem
        fields = ('id', 'prescription', 'medication', 'medication_name', 'dosage', 'duration', 'instructions')

class PrescriptionSerializer(serializers.ModelSerializer):
    items = PrescriptionItemSerializer(many=True, read_only=True)
    patient_name = serializers.ReadOnlyField(source='patient.__str__')
    doctor_name = serializers.ReadOnlyField(source='doctor.get_full_name')

    class Meta:
        model = Prescription
        fields = ('id', 'patient', 'patient_name', 'doctor', 'doctor_name', 'date', 'notes', 'items', 'created')

class DentalChartSerializer(serializers.ModelSerializer):
    class Meta:
        model = DentalChart
        fields = '__all__'
