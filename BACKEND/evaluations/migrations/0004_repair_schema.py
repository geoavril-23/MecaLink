"""
Recrée la table des évaluations si une migration absente du dépôt l'a supprimée.
Ne fait rien sur une base déjà conforme.
"""
from django.db import migrations


def repair(apps, schema_editor):
    Evaluation = apps.get_model('evaluations', 'Evaluation')
    if Evaluation._meta.db_table not in schema_editor.connection.introspection.table_names():
        schema_editor.create_model(Evaluation)


class Migration(migrations.Migration):

    dependencies = [
        ('evaluations', '0001_initial'),
    ]

    operations = [
        migrations.RunPython(repair, migrations.RunPython.noop),
    ]
