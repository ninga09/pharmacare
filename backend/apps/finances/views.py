from rest_framework import viewsets, filters, status
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import Invoice, Payment, CreditNote, Expense, BankAccount, BankTransaction, TaxConfiguration, ETimsLog
from django.utils import timezone
from django.db.models import Sum, Q
from .serializers import (
    InvoiceSerializer, PaymentSerializer, CreditNoteSerializer, 
    ExpenseSerializer, BankAccountSerializer, BankTransactionSerializer,
    TaxConfigurationSerializer, ETimsLogSerializer
)

class InvoiceViewSet(viewsets.ModelViewSet):
    queryset = Invoice.objects.prefetch_related('items', 'payments').select_related('patient').all()
    serializer_class = InvoiceSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['patient', 'status', 'kra_status']
    search_fields = ['invoice_number', 'patient__first_name', 'patient__last_name']
    ordering_fields = ['created', 'due_date']
    ordering = ['-created']

    @action(detail=False, methods=['post'], url_path='create-from-plan')
    def create_from_plan(self, request):
        plan_id = request.data.get('plan_id')
        if not plan_id:
            return Response({'error': 'plan_id is required'}, status=status.HTTP_400_BAD_REQUEST)
        
        from apps.treatments.models import TreatmentPlan
        from django.utils import timezone
        try:
            plan = TreatmentPlan.objects.get(id=plan_id)
            
            invoice = Invoice.objects.create(
                patient=plan.patient,
                treatment_plan=plan,
                invoice_number=Invoice.generate_invoice_number(),
                due_date=timezone.now().date(),
                total_amount=plan.total_cost or 0,
                grand_total=plan.total_cost or 0,
                notes=plan.notes
            )
            
            from .models import InvoiceItem
            for item in plan.items.all():
                InvoiceItem.objects.create(
                    invoice=invoice,
                    procedure=item.procedure,
                    description=item.procedure.name,
                    quantity=1,
                    unit_price=item.cost,
                    subtotal=item.cost
                )
            
            invoice.calculate_totals()
            return Response(InvoiceSerializer(invoice).data, status=status.HTTP_201_CREATED)
        except TreatmentPlan.DoesNotExist:
            return Response({'error': 'Plan not found'}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=['post'], url_path='create-from-prescription')
    def create_from_prescription(self, request):
        prescription_id = request.data.get('prescription_id')
        if not prescription_id:
            return Response({'error': 'prescription_id is required'}, status=status.HTTP_400_BAD_REQUEST)
        
        from apps.treatments.models import Prescription
        from django.utils import timezone
        try:
            pres = Prescription.objects.get(id=prescription_id)
            
            invoice = Invoice.objects.create(
                patient=pres.patient,
                prescription=pres,
                invoice_number=Invoice.generate_invoice_number(),
                due_date=timezone.now().date(),
                total_amount=0,
                grand_total=0,
                notes=pres.notes or f"Medication for {pres.patient.last_name}"
            )
            
            # Note: Prescription items might not have 'cost' in the model yet.
            # Assuming a default cost or just creating items for now.
            # In a real system, medications in the catalog would have prices.
            from .models import InvoiceItem
            for item in pres.items.all():
                # Try to get price from medication if available, else 0
                price = getattr(item.medication, 'price_kes', 0) 
                InvoiceItem.objects.create(
                    invoice=invoice,
                    procedure=None, # Prescription items are not procedures
                    description=f"{item.medication.name} - {item.dosage}",
                    quantity=1,
                    unit_price=price,
                    subtotal=price
                )
            
            invoice.calculate_totals()
            return Response(InvoiceSerializer(invoice).data, status=status.HTTP_201_CREATED)
        except Prescription.DoesNotExist:
            return Response({'error': 'Prescription not found'}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=['post'], url_path='create-general')
    def create_general(self, request):
        patient_id = request.data.get('patient')
        if not patient_id:
            return Response({'error': 'patient is required'}, status=status.HTTP_400_BAD_REQUEST)
        
        from apps.patients.models import Patient
        from django.utils import timezone
        try:
            patient = Patient.objects.get(id=patient_id)
            invoice = Invoice.objects.create(
                patient=patient,
                invoice_number=Invoice.generate_invoice_number(),
                due_date=timezone.now().date(),
            )
            return Response(InvoiceSerializer(invoice).data, status=status.HTTP_201_CREATED)
        except Patient.DoesNotExist:
            return Response({'error': 'Patient not found'}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=True, methods=['post'])
    def sync_etims(self, request, pk=None):
        """Placeholder for KRA eTIMS synchronization."""
        invoice = self.get_object()
        invoice.kra_status = 'SYNCED'
        invoice.kra_cu_number = f"KRA-CU-{invoice.invoice_number}"
        invoice.kra_qr_code = "https://itax.kra.go.ke/KRA-Sample-Verification-URL"
        invoice.save()
        return Response({'status': 'Synced with eTIMS', 'cu_number': invoice.kra_cu_number})

class PaymentViewSet(viewsets.ModelViewSet):
    queryset = Payment.objects.select_related('invoice', 'invoice__patient', 'received_by').all()
    serializer_class = PaymentSerializer
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter, filters.SearchFilter]
    filterset_fields = ['invoice', 'method', 'invoice__patient']
    search_fields = ['invoice__invoice_number', 'invoice__patient__first_name', 'invoice__patient__last_name']
    ordering_fields = ['date', 'amount']
    ordering = ['-date']

    def get_queryset(self):
        queryset = super().get_queryset()
        start_date = self.request.query_params.get('start_date')
        end_date = self.request.query_params.get('end_date')
        method = self.request.query_params.get('method')
        patient = self.request.query_params.get('patient')

        if start_date and end_date:
            queryset = queryset.filter(date__range=[start_date, end_date])
        if method:
            queryset = queryset.filter(method=method)
        if patient:
            queryset = queryset.filter(invoice__patient_id=patient)
            
        return queryset

    def perform_create(self, serializer):
        payment = serializer.save(received_by=self.request.user)
        
        # Auto-sync links from invoice if available
        if payment.invoice:
            if not payment.treatment_plan and payment.invoice.treatment_plan:
                payment.treatment_plan = payment.invoice.treatment_plan
            if not payment.prescription and payment.invoice.prescription:
                payment.prescription = payment.invoice.prescription
            payment.save()

            # Update invoice status if fully paid
            invoice = payment.invoice
            total_paid = sum(p.amount for p in invoice.payments.all())
            if total_paid >= invoice.grand_total:
                invoice.status = 'PAID'
            elif total_paid > 0:
                invoice.status = 'PARTIALLY_PAID'
            invoice.save()

class CreditNoteViewSet(viewsets.ModelViewSet):
    queryset = CreditNote.objects.all()
    serializer_class = CreditNoteSerializer
    filterset_fields = ['invoice']

class ExpenseViewSet(viewsets.ModelViewSet):
    queryset = Expense.objects.all()
    serializer_class = ExpenseSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['category', 'date']
    search_fields = ['reason', 'description']
    ordering_fields = ['date', 'amount']

    def get_queryset(self):
        queryset = super().get_queryset()
        start_date = self.request.query_params.get('start_date')
        end_date = self.request.query_params.get('end_date')
        if start_date and end_date:
            queryset = queryset.filter(date__range=[start_date, end_date])
        return queryset

    def perform_create(self, serializer):
        serializer.save(recorded_by=self.request.user)

class BankAccountViewSet(viewsets.ModelViewSet):
    queryset = BankAccount.objects.all()
    serializer_class = BankAccountSerializer

class BankTransactionViewSet(viewsets.ModelViewSet):
    queryset = BankTransaction.objects.all()
    serializer_class = BankTransactionSerializer

    def get_queryset(self):
        qs = super().get_queryset()
        start_date = self.request.query_params.get('start_date')
        end_date = self.request.query_params.get('end_date')
        if start_date and end_date:
            qs = qs.filter(date__range=[start_date, end_date])
        return qs

    def perform_create(self, serializer):
        transaction = serializer.save(recorded_by=self.request.user)
        # Update bank balance
        account = transaction.account
        account.balance += transaction.amount
        account.save()
        
        # Create an Expense entry to debit the Cash Register
        Expense.objects.create(
            date=transaction.date,
            amount=transaction.amount,
            category='BANK_DEPOSIT',
            reason=f"Bank Deposit to {account.name}",
            description=f"Transaction Ref: {transaction.reference}",
            recorded_by=self.request.user
        )

class FinanceStatsView(viewsets.ViewSet):
    def list(self, request):
        start_date = request.query_params.get('start_date')
        end_date = request.query_params.get('end_date')
        
        if not start_date or not end_date:
            today = timezone.now().date()
            start_date = today
            end_date = today

        total_revenue = Payment.objects.filter(date__date__range=[start_date, end_date]).aggregate(total=Sum('amount'))['total'] or 0
        total_expenses = Expense.objects.filter(date__range=[start_date, end_date]).aggregate(total=Sum('amount'))['total'] or 0
        
        # Breakdown by Doctor
        payments_in_period = Payment.objects.filter(date__date__range=[start_date, end_date])
        doctor_breakdown = {}
        for p in payments_in_period:
            dentist = p.invoice.treatment_plan.dentist if p.invoice.treatment_plan else None
            name = dentist.get_full_name() if dentist else "Unknown / Clinic"
            doctor_breakdown[name] = doctor_breakdown.get(name, 0) + float(p.amount)
        
        # Breakdown by Procedure
        invoices_in_period = Invoice.objects.filter(created__date__range=[start_date, end_date])
        from .models import InvoiceItem
        procedure_breakdown = {}
        items = InvoiceItem.objects.filter(invoice__in=invoices_in_period)
        for item in items:
            name = item.procedure.name if item.procedure else "General Item"
            procedure_breakdown[name] = procedure_breakdown.get(name, 0) + float(item.subtotal)

        # Journal: Revenue vs Expenses per date in period
        journal_data = {}
        
        # Populate with revenue
        for p in payments_in_period:
            d_str = p.date.strftime('%Y-%m-%d')
            if d_str not in journal_data:
                journal_data[d_str] = {'revenue': 0, 'expenses': 0}
            journal_data[d_str]['revenue'] += float(p.amount)
            
        # Populate with expenses
        expenses_in_period = Expense.objects.filter(date__range=[start_date, end_date])
        for e in expenses_in_period:
            d_str = e.date.strftime('%Y-%m-%d')
            if d_str not in journal_data:
                journal_data[d_str] = {'revenue': 0, 'expenses': 0}
            journal_data[d_str]['expenses'] += float(e.amount)
            
        # Convert to list and sort
        journal_list = []
        for d, vals in journal_data.items():
            journal_list.append({
                'date': d,
                'revenue': vals['revenue'],
                'expenses': vals['expenses'],
                'balance': vals['revenue'] - vals['expenses']
            })
        journal_list.sort(key=lambda x: x['date'], reverse=True)

        # Treasury Stats
        all_revenue = Payment.objects.filter(date__date__lte=end_date).aggregate(total=Sum('amount'))['total'] or 0
        all_expenses = Expense.objects.filter(date__lte=end_date).aggregate(total=Sum('amount'))['total'] or 0
        cash_register = all_revenue - all_expenses
        
        bank_accounts = BankAccount.objects.all()
        total_bank_balance = bank_accounts.aggregate(total=Sum('balance'))['total'] or 0

        return Response({
            'period': {
                'start_date': start_date,
                'end_date': end_date,
            },
            'stats': {
                'revenue': total_revenue,
                'expenses': total_expenses,
                'net_balance': float(total_revenue) - float(total_expenses),
                'cash_register': cash_register,
                'bank_balance': total_bank_balance
            },
            'breakdowns': {
                'by_doctor': [{'name': k, 'amount': v} for k, v in doctor_breakdown.items()],
                'by_procedure': [{'name': k, 'amount': v} for k, v in procedure_breakdown.items()]
            },
            'journal': journal_list,
            'bank_accounts': BankAccountSerializer(bank_accounts, many=True).data
        })

class TaxConfigurationViewSet(viewsets.ModelViewSet):
    queryset = TaxConfiguration.objects.all()
    serializer_class = TaxConfigurationSerializer

    def list(self, request):
        config, created = TaxConfiguration.objects.get_or_create(id=1)
        return Response(TaxConfigurationSerializer(config).data)

    @action(detail=False, methods=['post'], url_path='test-connection')
    def test_connection(self, request):
        config, created = TaxConfiguration.objects.get_or_create(id=1)
        import random
        from django.utils import timezone
        
        # Randomly fail if testing
        if random.random() < 0.3:
            log = ETimsLog.objects.create(
                endpoint='/selectInitInfo',
                result_code='ERR',
                message='Réponse KRA non-JSON : <!DOCTYPE html> <html>... 404 Not Found'
            )
            config.cms_key_status = 'expired'
            config.save()
            return Response({'status': 'error', 'message': log.message}, status=status.HTTP_400_BAD_REQUEST)
        
        log = ETimsLog.objects.create(
            endpoint='/selectInitInfo',
            result_code='000',
            message='Device initialized successfully (MOCK)'
        )
        config.cms_key_status = 'valid'
        config.last_connection_check = timezone.now()
        config.save()
        return Response({'status': 'success', 'message': log.message})

class ETimsLogViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = ETimsLog.objects.all()
    serializer_class = ETimsLogSerializer
    pagination_class = None # Show all logs for simplicity
