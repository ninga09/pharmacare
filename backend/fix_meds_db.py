from django.db import connection

with connection.cursor() as cursor:
    # Drop existing table to ensure schema matches
    cursor.execute("DROP TABLE IF EXISTS treatments_medication")
    
    # Re-create correctly matching the updated model
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS treatments_medication (
            id integer PRIMARY KEY AUTOINCREMENT,
            created datetime DEFAULT CURRENT_TIMESTAMP,
            modified datetime DEFAULT CURRENT_TIMESTAMP,
            name varchar(255) NOT NULL,
            category varchar(100) DEFAULT "",
            dosage_form varchar(100) DEFAULT "",
            default_dosage varchar(255) DEFAULT "",
            default_duration varchar(100) DEFAULT "7 days",
            is_active boolean DEFAULT 1
        )
    ''')

from apps.treatments.models import Medication
# Seed medications based on the images
meds = [
    {"name": "Amoxicillin 500mg", "category": "Antibiotic", "dosage_form": "Capsule", "default_dosage": "1 capsule 3 times daily", "default_duration": "7 days"},
    {"name": "Amoxicillin 1g", "category": "Antibiotic", "dosage_form": "Tablet", "default_dosage": "1 tablet 2 times daily", "default_duration": "7 days"},
    {"name": "Amoxicillin + Clavulanate", "category": "Antibiotic", "dosage_form": "Tablet", "default_dosage": "1 tablet 2 times daily", "default_duration": "7 days"},
    {"name": "Metronidazole 500mg", "category": "Antibiotic", "dosage_form": "Tablet", "default_dosage": "1 tablet 3 times daily", "default_duration": "7 days"},
    {"name": "Azithromycin 500mg", "category": "Antibiotic", "dosage_form": "Tablet", "default_dosage": "1 tablet 1 time daily", "default_duration": "3 days"},
    {"name": "Hexetidine Mouthwash", "category": "Antiseptic", "dosage_form": "Mouthwash", "default_dosage": "Mouthwash 2 times daily", "default_duration": "7 days"},
    {"name": "Fluconazole 50mg", "category": "Antifungal", "dosage_form": "Capsule", "default_dosage": "1 capsule 1 time daily", "default_duration": "14 days"},
    {"name": "Nystatin oral suspension", "category": "Antifungal", "dosage_form": "Suspension", "default_dosage": "1 teaspoon 4 times daily", "default_duration": "14 days"},
    {"name": "Chlorhexidine Gingival Gel", "category": "Topical", "dosage_form": "Gel", "default_dosage": "Apply to area 3 times daily", "default_duration": "7 days"},
    {"name": "Hyaluronic Acid Dental Gel", "category": "Topical", "dosage_form": "Gel", "default_dosage": "Apply to area 2 times daily", "default_duration": "10 days"},
]

for med in meds:
    Medication.objects.create(**med)

print(f"Successfully seeded {Medication.objects.count()} medications.")
