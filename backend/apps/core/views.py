from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import User, Role, ClinicSetting, PasswordResetToken
from .serializers import (
    UserSerializer, UserCreateSerializer, 
    ClinicSettingSerializer, RoleSerializer
)
import random
import string
from django.core.mail import send_mail
from django.conf import settings

from django.core import serializers
import io
import zipfile
from django.http import HttpResponse

class BackupViewSet(viewsets.ViewSet):
    permission_classes = [permissions.IsAuthenticated]

    @action(detail=False, methods=['get'], url_path='export-all')
    def export_all(self, request):
        # Check permissions — both custom role based and staff fallback
        can_access = getattr(request.user, 'is_staff', False)
        if not can_access and hasattr(request.user, 'role_data'):
            can_access = getattr(request.user.role_data, 'can_access_backup', False)

        if not can_access:
            return Response({'detail': 'You do not have permission to perform this action.'}, status=status.HTTP_403_FORBIDDEN)

        # Create a ZIP file in memory
        buffer = io.BytesIO()
        with zipfile.ZipFile(buffer, 'w', zipfile.ZIP_DEFLATED) as zf:
            # 1. CORE DATA
            zf.writestr('core/roles.json', serializers.serialize('json', Role.objects.all(), indent=2))
            zf.writestr('core/users.json', serializers.serialize('json', User.objects.all(), indent=2))
            zf.writestr('core/clinic_settings.json', serializers.serialize('json', ClinicSetting.objects.all(), indent=2))
            
            # 2. PATIENTS APP
            try:
                from apps.patients.models import Patient, PatientDocument
                zf.writestr('patients/patients.json', serializers.serialize('json', Patient.objects.all(), indent=2))
                zf.writestr('patients/documents.json', serializers.serialize('json', PatientDocument.objects.all(), indent=2))
            except ImportError: pass

            # 3. APPOINTMENTS APP
            try:
                from apps.appointments.models import Appointment
                zf.writestr('appointments/appointments.json', serializers.serialize('json', Appointment.objects.all(), indent=2))
            except ImportError: pass

            # 4. FINANCES APP
            try:
                from apps.finances.models import Invoice, Payment, Expense, BankAccount, BankTransaction
                zf.writestr('finances/invoices.json', serializers.serialize('json', Invoice.objects.all(), indent=2))
                zf.writestr('finances/payments.json', serializers.serialize('json', Payment.objects.all(), indent=2))
                zf.writestr('finances/expenses.json', serializers.serialize('json', Expense.objects.all(), indent=2))
                zf.writestr('finances/bank_accounts.json', serializers.serialize('json', BankAccount.objects.all(), indent=2))
                zf.writestr('finances/bank_transactions.json', serializers.serialize('json', BankTransaction.objects.all(), indent=2))
            except ImportError: pass

            # 5. TREATMENTS APP
            try:
                from apps.treatments.models import Procedure, ProcedureCategory, TreatmentPlan, Prescription
                zf.writestr('treatments/procedure_categories.json', serializers.serialize('json', ProcedureCategory.objects.all(), indent=2))
                zf.writestr('treatments/procedures.json', serializers.serialize('json', Procedure.objects.all(), indent=2))
                zf.writestr('treatments/treatment_plans.json', serializers.serialize('json', TreatmentPlan.objects.all(), indent=2))
                zf.writestr('treatments/prescriptions.json', serializers.serialize('json', Prescription.objects.all(), indent=2))
            except ImportError: pass

        buffer.seek(0)
        from django.utils import timezone
        timestamp = timezone.now().strftime('%Y%m%d_%H%M%S')
        response = HttpResponse(buffer.getvalue(), content_type='application/zip')
        response['Content-Disposition'] = f'attachment; filename="smartdental_backup_{timestamp}.zip"'
        return response

class PasswordResetViewSet(viewsets.ViewSet):
    permission_classes = [permissions.AllowAny]

    @action(detail=False, methods=['post'], url_path='request-reset')
    def request_reset(self, request):
        email = request.data.get('email')
        if not email:
            return Response({'error': 'Email is required'}, status=status.HTTP_400_BAD_QUERY_PARAMETER if hasattr(status, 'HTTP_400_BAD_QUERY_PARAMETER') else 400)
        
        user = User.objects.filter(email=email).first()
        if not user:
            return Response({'error': 'No user found with this email'}, status=status.HTTP_404_NOT_FOUND)

        code = ''.join(random.choices(string.digits, k=6))
        PasswordResetToken.objects.filter(email=email).delete() # invalidate old ones
        PasswordResetToken.objects.create(email=email, code=code)

        # In a real app, send email
        subject = f"Your Password Reset Code"
        message = f"Your verification code is: {code}. It expires in 15 minutes."
        
        try:
            send_mail(subject, message, settings.DEFAULT_FROM_EMAIL, [email], fail_silently=False)
        except Exception as e:
            # Fallback to console if mail not configured or print for dev
            print("--- MAIL CONTENT ---")
            print(f"To: {email}")
            print(message)
            print("-------------------")

        return Response({'message': 'A code has been sent to your email.'})

    @action(detail=False, methods=['post'], url_path='verify-code')
    def verify_code(self, request):
        email = request.data.get('email')
        code = request.data.get('code')
        if not email or not code:
            return Response({'error': 'Email and code are required'}, status=400)
        
        token = PasswordResetToken.objects.filter(email=email, code=code).last()
        if not token or not token.is_valid:
            return Response({'error': 'Invalid or expired code'}, status=400)
        
        return Response({'message': 'Code verified successfully.'})

    @action(detail=False, methods=['post'], url_path='reset-password')
    def reset_password(self, request):
        email = request.data.get('email')
        code = request.data.get('code')
        password = request.data.get('password')
        if not email or not code or not password:
            return Response({'error': 'Email, code, and new password are required'}, status=400)
        
        token = PasswordResetToken.objects.filter(email=email, code=code).last()
        if not token or not token.is_valid:
            return Response({'error': 'Invalid or expired code'}, status=400)
        
        user = User.objects.filter(email=email).first()
        if not user:
            return Response({'error': 'User no longer exists'}, status=404)
        
        user.set_password(password)
        user.save()
        token.is_used = True
        token.save()
        
        return Response({'message': 'Password has been reset successfully.'})


class RoleViewSet(viewsets.ModelViewSet):
    queryset = Role.objects.all()
    serializer_class = RoleSerializer

class ClinicSettingViewSet(viewsets.ModelViewSet):
    queryset = ClinicSetting.objects.all()
    serializer_class = ClinicSettingSerializer

    def get_permissions(self):
        """
        Allow anyone to GET clinic settings (needed for login page branding).
        Require authentication for any write operations.
        """
        if self.request.method in ('GET', 'HEAD', 'OPTIONS'):
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated()]

    @action(detail=False, methods=['get', 'patch'])
    def current(self, request):
        obj, _ = ClinicSetting.objects.get_or_create(id=1)
        if request.method == 'PATCH':
            if not request.user.is_authenticated:
                return Response(
                    {'detail': 'Authentication credentials were not provided.'},
                    status=status.HTTP_401_UNAUTHORIZED
                )
            serializer = self.get_serializer(obj, data=request.data, partial=True)
            serializer.is_valid(raise_exception=True)
            serializer.save()
            return Response(serializer.data)
        serializer = self.get_serializer(obj)
        return Response(serializer.data)

class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all()
    serializer_class = UserSerializer

    def get_serializer_class(self):
        if self.action == 'create':
            return UserCreateSerializer
        return UserSerializer

    @action(detail=False, methods=['get'])
    def me(self, request):
        serializer = self.get_serializer(request.user)
        return Response(serializer.data)
