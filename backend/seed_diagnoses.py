import os
import sys
sys.path.append(os.getcwd())
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'smileflow.settings')
import django
django.setup()

from apps.treatments.models import Diagnosis

def seed_diagnoses():
    print("Seeding Dental Diagnoses...")
    diagnoses = [
        {"code": "K02.1", "name": "Dental Caries on dentine", "category": "Caries"},
        {"code": "K02.2", "name": "Dental Caries on cementum", "category": "Caries"},
        {"code": "K05.0", "name": "Acute Gingivitis", "category": "Periodontal"},
        {"code": "K05.3", "name": "Chronic Periodontitis", "category": "Periodontal"},
        {"code": "K04.0", "name": "Pulpitis", "category": "Pulp/Periapical"},
        {"code": "K04.1", "name": "Necrosis of pulp", "category": "Pulp/Periapical"},
        {"code": "K00.6", "name": "Impacted teeth", "category": "Developmental"},
        {"code": "K08.1", "name": "Loss of teeth due to accident/extraction", "category": "Tooth Loss"},
        {"code": "M27.2", "name": "Inflammatory conditions of jaws", "category": "Jaws"},
        {"code": "S02.5", "name": "Fracture of tooth", "category": "Trauma"},
        {"code": "K07.2", "name": "Anomalies of dental arch relationship", "category": "Orthodontic"},
        {"code": "K03.0", "name": "Excessive Attrition", "category": "Wear"},
        {"code": "K03.1", "name": "Abrasion of teeth", "category": "Wear"},
        {"code": "K03.2", "name": "Erosion of teeth", "category": "Wear"}
    ]
    
    for diag in diagnoses:
        obj, created = Diagnosis.objects.get_or_create(
            code=diag["code"],
            defaults={
                "name": diag["name"],
                "category": diag["category"]
            }
        )
        if created:
            print(f"Created diagnosis: {diag['name']} ({diag['code']})")
        else:
            print(f"Diagnosis already exists: {diag['name']} ({diag['code']})")

if __name__ == "__main__":
    seed_diagnoses()
