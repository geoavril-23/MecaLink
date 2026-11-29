"""
Rend facultative la colonne `price`, inconnue du code, qui bloquerait la création d'interventions.
Ne supprime aucune donnée et ne fait rien sur une base déjà conforme.
"""
from django.db import migrations


def repair(apps, schema_editor):
    connection = schema_editor.connection
    table = apps.get_model('interventions', 'Intervention')._meta.db_table
    with connection.cursor() as cursor:
        columns = {c.name for c in connection.introspection.get_table_description(cursor, table)}
    if 'price' in columns:
        quote = schema_editor.quote_name
        schema_editor.execute(f'ALTER TABLE {quote(table)} ALTER COLUMN {quote("price")} DROP NOT NULL')


class Migration(migrations.Migration):

    dependencies = [
        ('interventions', '0001_initial'),
    ]

    operations = [
        migrations.RunPython(repair, migrations.RunPython.noop),
    ]
