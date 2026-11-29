"""
Réaligne une base modifiée par des migrations absentes du dépôt (users 0003 à 0008).
Ne supprime aucune donnée et ne fait rien sur une base déjà conforme.
"""
from django.db import migrations


def repair(apps, schema_editor):
    connection = schema_editor.connection
    Profile = apps.get_model('users', 'MechanicProfile')
    table = Profile._meta.db_table
    with connection.cursor() as cursor:
        columns = {c.name for c in connection.introspection.get_table_description(cursor, table)}

    for name in ['latitude', 'longitude', 'est_disponible']:
        if name not in columns:
            schema_editor.add_field(Profile, Profile._meta.get_field(name))

    quote = schema_editor.quote_name
    # Reprend la disponibilité enregistrée sous l'ancien nom de colonne
    if 'est_disponible' not in columns and 'is_available' in columns:
        schema_editor.execute(f'UPDATE {quote(table)} SET est_disponible = is_available')

    # Colonnes inconnues du code : rendues facultatives pour ne pas bloquer les insertions
    for name in ['base_rate', 'experience_level', 'is_available']:
        if name in columns:
            schema_editor.execute(f'ALTER TABLE {quote(table)} ALTER COLUMN {quote(name)} DROP NOT NULL')


class Migration(migrations.Migration):

    dependencies = [
        ('users', '0002_mechanicprofile'),
    ]

    operations = [
        migrations.RunPython(repair, migrations.RunPython.noop),
    ]
