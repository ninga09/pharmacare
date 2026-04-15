from rest_framework import serializers
from .models import Invoice, InvoiceItem, Payment, CreditNote, Expense, BankAccount, BankTransaction, TaxConfiguration, ETimsLog

class InvoiceItemSerializer(serializers.ModelSerializer):
    procedure_name = serializers.ReadOnlyField(source='procedure.name')
    procedure_code_orig = serializers.ReadOnlyField(source='procedure.code')

    class Meta:
        model = InvoiceItem
        fields = '__all__'

class PaymentSerializer(serializers.ModelSerializer):
    received_by_name = serializers.ReadOnlyField(source='received_by.get_full_name')
    patient = serializers.ReadOnlyField(source='invoice.patient.id')
    patient_name = serializers.ReadOnlyField(source='invoice.patient.__str__')
    doctor_name = serializers.ReadOnlyField(source='invoice.treatment_plan.dentist.get_full_name')
    invoice_number = serializers.ReadOnlyField(source='invoice.invoice_number')
    method_display = serializers.CharField(source='get_method_display', read_only=True)

    class Meta:
        model = Payment
        fields = (
            'id', 'invoice', 'invoice_number', 'patient', 'patient_name', 'doctor_name', 'amount', 
            'method', 'method_display', 'transaction_id', 'date', 
            'received_by', 'received_by_name', 'notes', 'treatment_plan', 'prescription'
        )

class InvoiceSerializer(serializers.ModelSerializer):
    items = InvoiceItemSerializer(many=True, read_only=True)
    payments = PaymentSerializer(many=True, read_only=True)
    patient_name = serializers.ReadOnlyField(source='patient.__str__')

    class Meta:
        model = Invoice
        fields = (
            'id', 'invoice_number', 'patient', 'patient_name', 'treatment_plan', 'prescription', 'status', 
            'due_date', 'total_amount', 'tax_amount', 'grand_total', 'discount', 
            'notes', 'kra_cu_number', 'kra_qr_code', 'kra_status', 'items', 'payments', 'created'
        )

class CreditNoteSerializer(serializers.ModelSerializer):
    class Meta:
        model = CreditNote
        fields = '__all__'

class ExpenseSerializer(serializers.ModelSerializer):
    recorded_by_name = serializers.ReadOnlyField(source='recorded_by.get_full_name')
    payment_method_display = serializers.CharField(source='get_payment_method_display', read_only=True)

    class Meta:
        model = Expense
        fields = [
            'id', 'date', 'amount', 'category', 'reason', 
            'beneficiary', 'payment_method', 'payment_method_display',
            'description', 'recorded_by', 'recorded_by_name', 'created'
        ]

class BankAccountSerializer(serializers.ModelSerializer):
    class Meta:
        model = BankAccount
        fields = '__all__'

class BankTransactionSerializer(serializers.ModelSerializer):
    account_name = serializers.ReadOnlyField(source='account.name')
    recorded_by_name = serializers.ReadOnlyField(source='recorded_by.get_full_name')

    class Meta:
        model = BankTransaction
        fields = '__all__'

class TaxConfigurationSerializer(serializers.ModelSerializer):
    class Meta:
        model = TaxConfiguration
        fields = '__all__'

class ETimsLogSerializer(serializers.ModelSerializer):
    created_display = serializers.DateTimeField(source='created', format="%d/%m %H:%M", read_only=True)
    
    class Meta:
        model = ETimsLog
        fields = ('id', 'endpoint', 'result_code', 'message', 'created', 'created_display')
