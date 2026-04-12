import os
import sys
sys.path.append(os.getcwd())
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'smileflow.settings')
import django
django.setup()

from apps.treatments.models import Procedure, ProcedureCategory

def seed_data():
    print("Seeding Treatment Categories...")
    categories = [
        {"name": "Consultation", "description": "Initial exams and follow-ups"},
        {"name": "Preventive", "description": "Cleanings, sealants, and fluoride"},
        {"name": "Restorative", "description": "Fillings, crowns, and bridges"},
        {"name": "Endodontics", "description": "Root canal therapy"},
        {"name": "Oral Surgery", "description": "Extractions and minor surgeries"},
    ]
    
    cat_objs = {}
    for cat in categories:
        obj, created = ProcedureCategory.objects.get_or_create(
            name=cat["name"],
            defaults={"description": cat["description"]}
        )
        cat_objs[cat["name"]] = obj
        if created:
            print(f"Created category: {cat['name']}")
        else:
            print(f"Category already exists: {cat['name']}")

    print("\nSeeding Procedures...")
    procedures = [
        {
            "code": "CONS001",
            "name": "Comprehensive Oral Exam",
            "category": cat_objs["Consultation"],
            "price_kes": 2500.00,
            "duration_minutes": 30,
            "color": "#4A90E2",
            "etims_code": "DENT-EXAM-01",
            "tax_category": "A"
        },
        {
            "code": "CLEAN001",
            "name": "Scaling and Polishing (Full Mouth)",
            "category": cat_objs["Preventive"],
            "price_kes": 5000.00,
            "duration_minutes": 45,
            "color": "#2ECC71",
            "etims_code": "DENT-CLEAN-01",
            "tax_category": "A"
        },
        {
            "code": "FILL001",
            "name": "Composite Filling - 1 Surface",
            "category": cat_objs["Restorative"],
            "price_kes": 3500.00,
            "duration_minutes": 40,
            "color": "#F1C40F",
            "etims_code": "DENT-FILL-01",
            "tax_category": "A"
        },
        {
            "code": "EXT001",
            "name": "Simple Extraction",
            "category": cat_objs["Oral Surgery"],
            "price_kes": 3000.00,
            "duration_minutes": 30,
            "color": "#E74C3C",
            "etims_code": "DENT-EXT-01",
            "tax_category": "A"
        },
    ]

    for proc in procedures:
        obj, created = Procedure.objects.get_or_create(
            code=proc["code"],
            defaults={
                "name": proc["name"],
                "category": proc["category"],
                "price_kes": proc["price_kes"],
                "duration_minutes": proc["duration_minutes"],
                "color": proc["color"],
                "etims_code": proc["etims_code"],
                "tax_category": proc["tax_category"]
            }
        )
        if created:
            print(f"Created procedure: {proc['name']} ({proc['code']})")
        else:
            print(f"Procedure already exists: {proc['name']} ({proc['code']})")

if __name__ == "__main__":
    seed_data()
