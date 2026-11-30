"""Crée un compte administrateur : python manage.py creer_admin"""
import getpass

from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError
from django.core.validators import validate_email

from users.models import User


class Command(BaseCommand):
    help = "Crée un compte administrateur MecaLink."

    def ask(self, label):
        value = input(f"{label} : ").strip()
        if not value:
            raise CommandError(f"{label} : ce champ est obligatoire.")
        return value

    def handle(self, *args, **options):
        first_name = self.ask("Prénom")
        last_name = self.ask("Nom")

        telephone = self.ask("Téléphone").replace(' ', '')
        if User.objects.filter(telephone=telephone).exists():
            raise CommandError("Ce numéro de téléphone est déjà utilisé par un autre compte.")

        email = self.ask("Adresse e-mail").lower()
        try:
            validate_email(email)
        except ValidationError:
            raise CommandError("Adresse e-mail invalide.")
        if User.objects.filter(email__iexact=email).exists() or User.objects.filter(username__iexact=email).exists():
            raise CommandError("Cette adresse e-mail est déjà utilisée par un autre compte.")

        password = getpass.getpass("Mot de passe (la saisie reste invisible) : ")
        if len(password) < 8:
            raise CommandError("Le mot de passe doit contenir au moins 8 caractères.")
        if password != getpass.getpass("Confirmez le mot de passe : "):
            raise CommandError("Les deux mots de passe ne correspondent pas.")

        user = User(
            username=email, email=email, telephone=telephone, first_name=first_name, last_name=last_name,
            role='ADMINISTRATEUR', is_staff=True,
        )
        try:
            validate_password(password, user)
        except ValidationError as error:
            raise CommandError(" ".join(error.messages))
        user.set_password(password)
        user.save()

        self.stdout.write(self.style.SUCCESS(f"Compte administrateur créé. Connectez-vous avec {email}."))
