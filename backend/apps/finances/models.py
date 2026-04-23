from django.db import models
from django.utils.translation import gettext_lazy as _
from model_utils.models import TimeStampedModel
from django.conf import settings
from django.utils import timezone
import uuid

class InvoiceStatus(models.TextChoices):
    UNPAID = 'UNPAID', _('Unpaid')
    PARTIALLY_PAID = 'PARTIALLY_PAID', _('Partially Paid')
    PAID = 'PAID', _('Paid')
    CANCELLED = 'CANCELLED', _('Cancelled')

class PaymentMethod(models.TextChoices):
    CASH = 'CASH', _('Cash')
    MPESA = 'MPESA', _('M-Pesa')
    CARD = 'CARD', _('Card/Visa')
    BANK_TRANSFER = 'BANK', _('Bank Transfer')
    INSURANCE = 'INSURANCE', _('Insurance/Scheme')

class Invoice(TimeStampedModel):
    invoice_number = models.CharField(max_length=50, unique=True, unique_for_date="created") # e.g. INV-2026-0001
    patient = models.ForeignKey('patients.Patient', related_name='invoices', on_delete=models.CASCADE)
    treatment_plan = models.ForeignKey('treatments.TreatmentPlan', related_name='invoices', on_delete=models.SET_NULL, null=True, blank=True)
    prescription = models.ForeignKey('treatments.Prescription', related_name='invoices', on_delete=models.SET_NULL, null=True, blank=True)
    status = models.CharField(max_length=20, choices=InvoiceStatus.choices, default=InvoiceStatus.UNPAID)
    due_date = models.DateField()
    total_amount = models.DecimalField(max_digits=12, decimal_places=2, default='0.00')
    tax_amount = models.DecimalField(max_digits=12, decimal_places=2, default='0.00')
    grand_total = models.DecimalField(max_digits=12, decimal_places=2, default='0.00')
    discount = models.DecimalField(max_digits=12, decimal_places=2, default='0.00')
    notes = models.TextField(blank=True)
    
    # KRA eTIMS Fields
    kra_cu_number = models.CharField(max_length=100, blank=True, null=True, help_text="KRA Control Unit Number")
    kra_qr_code = models.TextField(blank=True, null=True, help_text="KRA QR Code String/Base64")
    kra_status = models.CharField(max_length=20, default='PENDING', help_text="KRA Sync Status")
    kra_response_msg = models.TextField(blank=True, null=True)

    def calculate_totals(self):
        from decimal import Decimal
        self.total_amount = sum(Decimal(str(item.subtotal)) for item in self.items.all())
        # Example KRA Tax Calculation (Simplified)
        self.tax_amount = sum(Decimal(str(item.subtotal)) * Decimal(str(item.tax_rate)) for item in self.items.all())
        self.grand_total = Decimal(str(self.total_amount)) + Decimal(str(self.tax_amount)) - Decimal(str(self.discount))
        self.save()

    @staticmethod
    def generate_invoice_number():
        from django.utils import timezone
        import random
        date_str = timezone.now().strftime('%Y%m%d')
        rand_str = ''.join(random.choices('0123456789', k=4))
        return f"INV-{date_str}-{rand_str}"

    def __str__(self):
        return f"Invoice {self.invoice_number} ({self.patient.last_name})"

    class Meta:
        ordering = ['-created']

class InvoiceItem(TimeStampedModel):
    invoice = models.ForeignKey(Invoice, related_name='items', on_delete=models.CASCADE)
    procedure = models.ForeignKey('treatments.Procedure', on_delete=models.CASCADE, null=True, blank=True)
    procedure_code = models.CharField(max_length=50, blank=True, null=True)
    tooth_number = models.CharField(max_length=50, blank=True, null=True)
    diagnosis = models.CharField(max_length=255, blank=True, null=True)
    description = models.CharField(max_length=255) # Populated from procedure name
    quantity = models.PositiveIntegerField(default=1)
    unit_price = models.DecimalField(max_digits=12, decimal_places=2)
    tax_category = models.CharField(max_length=20, default='A')
    tax_rate = models.DecimalField(max_digits=5, decimal_places=2, default='0.16')
    subtotal = models.DecimalField(max_digits=12, decimal_places=2)

    def __str__(self):
        return f"{self.invoice.invoice_number} - {self.description}"

class Payment(TimeStampedModel):
    invoice = models.ForeignKey(Invoice, related_name='payments', on_delete=models.SET_NULL, null=True, blank=True)
    treatment_plan = models.ForeignKey('treatments.TreatmentPlan', related_name='payments', on_delete=models.SET_NULL, null=True, blank=True)
    prescription = models.ForeignKey('treatments.Prescription', related_name='payments', on_delete=models.SET_NULL, null=True, blank=True)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    method = models.CharField(max_length=20, choices=PaymentMethod.choices, default=PaymentMethod.CASH)
    transaction_id = models.CharField(max_length=100, blank=True, null=True, help_text="M-Pesa reference code, Card txn ID, etc.")
    date = models.DateTimeField(default=timezone.now)
    received_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    notes = models.CharField(max_length=255, blank=True)

    def __str__(self):
        dest = ""
        if self.invoice: dest = f"Invoice {self.invoice.invoice_number}"
        elif self.treatment_plan: dest = f"Plan {self.treatment_plan.id}"
        elif self.prescription: dest = f"Prescription {self.prescription.id}"
        return f"Payment {self.amount} for {dest}"

    class Meta:
        ordering = ['-date']

class CreditNote(TimeStampedModel):
    invoice = models.ForeignKey(Invoice, related_name='credit_notes', on_delete=models.CASCADE)
    credit_number = models.CharField(max_length=50, unique=True)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    reason = models.TextField()
    kra_cu_number = models.CharField(max_length=100, blank=True, null=True)
    
    def __str__(self):
        return f"Credit Note {self.credit_number} for {self.invoice.invoice_number}"

class ExpenseCategory(models.TextChoices):
    BANK_TRANSFER = 'BANK_TRANSFER', _('Bank Transfer')
    DENTAL_SUPPLIES = 'DENTAL_SUPPLIES', _('Dental supplies')
    UTILITIES = 'UTILITIES', _('Electricity / Water')
    EQUIPMENT = 'EQUIPMENT', _('Equipment')
    INSURANCE = 'INSURANCE', _('Insurance')
    COMMUNICATION = 'COMMUNICATION', _('Internet / Phone')
    LABORATORY = 'LABORATORY', _('Laboratory')
    MAINTENANCE = 'MAINTENANCE', _('Maintenance')
    OFFICE_SUPPLIES = 'OFFICE_SUPPLIES', _('Office supplies')
    OTHER = 'OTHER', _('Other')
    RENT = 'RENT', _('Rent')
    SALARIES = 'SALARIES', _('Salaries')
    TAXES = 'TAXES', _('Taxes / Duties')
    TRANSPORT = 'TRANSPORT', _('Transport')
    BANK_DEPOSIT = 'BANK_DEPOSIT', _('Bank Deposit (Internal)')
    # Keep some legacy ones for compatibility if needed, but the UI will use the above.
    SALARY = 'SALARY', _('Salary & Payroll')
    SUPPLIES = 'SUPPLIES', _('Dental Supplies')
    TAX = 'TAX', _('Tax & Legal')
    MARKETING = 'MARKETING', _('Marketing & Ads')

class Expense(TimeStampedModel):
    class PaymentMethod(models.TextChoices):
        CASH = 'CASH', _('Cash')
        CHECK = 'CHECK', _('Check')
        TRANSFER = 'TRANSFER', _('Transfer')
        OTHER = 'OTHER', _('Other')

    date = models.DateField()
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    category = models.CharField(max_length=50, choices=ExpenseCategory.choices)
    reason = models.CharField(max_length=255)
    beneficiary = models.CharField(max_length=255, blank=True, null=True)
    payment_method = models.CharField(max_length=20, choices=PaymentMethod.choices, default=PaymentMethod.CASH)
    description = models.TextField(blank=True, null=True)
    recorded_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)

    def __str__(self):
        return f"{self.category}: {self.amount} ({self.date})"

    class Meta:
        ordering = ['-date', '-created']

class BankAccount(TimeStampedModel):
    name = models.CharField(max_length=100)
    bank_name = models.CharField(max_length=100, blank=True)
    account_number = models.CharField(max_length=100, blank=True)
    balance = models.DecimalField(max_digits=15, decimal_places=2, default='0.00')

    def __str__(self):
        return self.name

class BankTransaction(TimeStampedModel):
    account = models.ForeignKey(BankAccount, on_delete=models.CASCADE, related_name='transactions')
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    date = models.DateField()
    reference = models.CharField(max_length=100, blank=True)
    notes = models.TextField(blank=True)
    recorded_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)

    def __str__(self):
        return f"Bank Deposit: {self.amount} to {self.account.name}"

class TaxConfiguration(TimeStampedModel):
    ENVIRONMENT_CHOICES = [
        ('sandbox', 'Sandbox (Testing)'),
        ('production', 'Production'),
    ]

    business_name = models.CharField(max_length=255, default="Kenya Dental Clinic")
    vat_number = models.CharField(max_length=50, blank=True, null=True)
    kra_pin = models.CharField(max_length=50, default="P051234567A")
    branch_id = models.CharField(max_length=10, default="00")
    device_serial = models.CharField(max_length=100, default="TEST123456")
    env_mode = models.CharField(max_length=20, choices=ENVIRONMENT_CHOICES, default='sandbox')
    is_enabled = models.BooleanField(default=True)
    
    # CMS Key management (Mock for UI)
    cms_key_status = models.CharField(max_length=50, default="expired")
    last_connection_check = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"eTIMS Config: {self.business_name}"

class ETimsLog(TimeStampedModel):
    endpoint = models.CharField(max_length=100)
    result_code = models.CharField(max_length=10, default='000') # e.g. 000 for success, ERR for error
    message = models.TextField()
    
    class Meta:
        ordering = ['-created']

    def __str__(self):
        return f"{self.endpoint} - {self.result_code}"
