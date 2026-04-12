import random
from datetime import datetime, timedelta
from django.core.management.base import BaseCommand
from django.utils import timezone
from apps.core.models import User, UserRole
from apps.patients.models import Patient
from apps.treatments.models import Procedure
from apps.appointments.models import Appointment

class Command(BaseCommand):
    help = 'Seed the database with realistic Kenyan dental clinic data'

    def handle(self, *args, **options):
        self.stdout.write('Seeding data...')

        # 1. Create Users
        admin, _ = User.objects.get_or_create(
            username='admin',
            defaults={
                'first_name': 'Sarah',
                'last_name': 'Wambui',
                'email': 'admin@smileflow.co.ke',
                'role': UserRole.CLINIC_ADMIN,
                'is_staff': True,
                'is_superuser': True
            }
        )
        admin.set_password('admin123')
        admin.save()

        dentist, _ = User.objects.get_or_create(
            username='dentist_john',
            defaults={
                'first_name': 'Dr. John',
                'last_name': 'Ochieng',
                'email': 'john.ochieng@smileflow.co.ke',
                'role': UserRole.DENTIST,
                'license_number': 'KMPDB-D001'
            }
        )
        dentist.set_password('dentist123')
        dentist.save()

        receptionist, _ = User.objects.get_or_create(
            username='reception_mary',
            defaults={
                'first_name': 'Mary',
                'last_name': 'Njeri',
                'email': 'mary.njeri@smileflow.co.ke',
                'role': UserRole.RECEPTIONIST
            }
        )
        receptionist.set_password('reception123')
        receptionist.save()

        # 2. Create Procedures
        procedures_data = [
            {'code': 'CONS01', 'name': 'Consultation', 'price': 2000, 'category': 'A'},
            {'code': 'SCAL01', 'name': 'Scaling & Polishing', 'price': 5000, 'category': 'A'},
            {'code': 'EXT01', 'name': 'Extraction (Simple)', 'price': 4000, 'category': 'A'},
            {'code': 'ROOT01', 'name': 'Root Canal Treatment', 'price': 25000, 'category': 'A'},
            {'code': 'FILL01', 'name': 'Composite Filling', 'price': 6000, 'category': 'A'},
            {'code': 'XRAY01', 'name': 'Periapical X-Ray', 'price': 1500, 'category': 'A'},
        ]

        for p_data in procedures_data:
            Procedure.objects.get_or_create(
                code=p_data['code'],
                defaults={
                    'name': p_data['name'],
                    'price_kes': p_data['price'],
                    'tax_category': p_data['category']
                }
            )

        # 3. Create Patients
        patients_data = [
            {'first': 'David', 'last': 'Kamau', 'phone': '0712345678', 'email': 'david.kamau@gmail.com'},
            {'first': 'Lilian', 'last': 'Atieno', 'phone': '0722345678', 'email': 'lilian.atieno@outlook.com'},
            {'first': 'Samuel', 'last': 'Mutua', 'phone': '0732345678', 'email': 'samuel.mutua@yahoo.com'},
            {'first': 'Fatima', 'last': 'Hassan', 'phone': '0742345678', 'email': 'fatima.hassan@gmail.com'},
        ]

        for p_data in patients_data:
            patient, created = Patient.objects.get_or_create(
                phone_number=p_data['phone'],
                defaults={
                    'first_name': p_data['first'],
                    'last_name': p_data['last'],
                    'email': p_data['email'],
                    'date_of_birth': timezone.now().date() - timedelta(days=random.randint(7000, 20000)),
                    'gender': 'Male' if random.random() > 0.5 else 'Female',
                }
            )

            # 4. Create Appointments
            Appointment.objects.create(
                patient=patient,
                dentist=dentist,
                start_time=timezone.now() + timedelta(days=random.randint(-5, 5), hours=random.randint(9, 16)),
                end_time=timezone.now() + timedelta(days=random.randint(-5, 5), hours=random.randint(10, 17)),
                status='SCHEDULED',
                reason='Regular Checkup'
            )

        self.stdout.write(self.style.SUCCESS('Successfully seeded development data!'))
