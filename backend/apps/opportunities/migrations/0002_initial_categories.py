from django.db import migrations
from django.utils.text import slugify

# A starting list only. Administrators edit it in the admin site.
NAMES = [
    "Agriculture", "Arts and culture", "Business and finance", "Construction", "Consultancy",
    "Education", "Energy", "Engineering", "Environment", "Health", "Hospitality and tourism", "IT",
    "Legal", "Logistics and transport", "Media and communications", "Research", "Security",
    "Social development", "Supplies and equipment", "Water and sanitation",
]


def create(apps, schema_editor):
    Category = apps.get_model("opportunities", "Category")
    for name in NAMES:
        Category.objects.get_or_create(slug=slugify(name), defaults={"name": name})


class Migration(migrations.Migration):
    dependencies = [("opportunities", "0001_initial")]
    operations = [migrations.RunPython(create, migrations.RunPython.noop)]
