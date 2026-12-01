"""Étape 1 du panneau administrateur : droits d'accès et compte administrateur."""
from io import StringIO
from unittest.mock import patch
from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient
from breakdowns.models import Breakdown
from interventions.models import Intervention
from .models import User, MechanicProfile


def make_user(username, telephone, role="USAGER", **extra):
    return User.objects.create_user(
        username=username, password="Password123", email=f"{username}@example.com",
        telephone=telephone, role=role, **extra
    )


def api_for(user):
    api = APIClient()
    api.force_authenticate(user=user)
    return api


class PublicRegistrationTests(TestCase):
    def register(self, **extra):
        data = {"username": "intrus", "email": "intrus@example.com", "telephone": "+22894000001",
                "password": "SecurePassword123", **extra}
        response = APIClient().post(reverse('register'), data, format='json')
        self.assertEqual(response.status_code, 201)
        return User.objects.get(username="intrus")

    def test_cannot_choose_to_be_administrator(self):
        user = self.register(role="ADMINISTRATEUR", is_staff=True, is_superuser=True)
        self.assertEqual((user.role, user.is_staff, user.is_superuser), ("USAGER", False, False))

    def test_cannot_choose_to_be_mechanic(self):
        user = self.register(role="MECANICIEN", mechanic_profile={"specialite": "Moteur"})
        self.assertEqual(user.role, "USAGER")
        self.assertFalse(MechanicProfile.objects.filter(user=user).exists())

    def test_profile_update_cannot_grant_rights(self):
        user = make_user("simple", "+22894000002")
        api_for(user).patch(reverse('user_profile'), {"role": "ADMINISTRATEUR", "is_staff": True}, format='json')
        user.refresh_from_db()
        self.assertEqual((user.role, user.is_staff), ("USAGER", False))


class BreakdownAccessTests(TestCase):
    def setUp(self):
        self.driver = make_user("driver", "+22894000011")
        self.mechanic = make_user("meca", "+22894000012", "MECANICIEN")
        self.other = make_user("autre", "+22894000013", "MECANICIEN")
        self.mine = self.breakdown(self.mechanic, 'ACCEPTED')
        self.theirs = self.breakdown(self.other, 'ACCEPTED')
        self.pending = self.breakdown(None, 'PENDING')

    def breakdown(self, mechanic, state):
        return Breakdown.objects.create(client=self.driver, mechanic=mechanic, status=state,
                                        latitude=6.1, longitude=1.2, description=state)

    def url(self, item, name='breakdown-detail'):
        return reverse(name, args=[item.id])

    def test_mechanic_sees_pending_and_own_only(self):
        ids = {b['id'] for b in api_for(self.mechanic).get(reverse('breakdown-list')).data['results']}
        self.assertEqual(ids, {self.mine.id, self.pending.id})
        self.assertEqual(api_for(self.mechanic).get(self.url(self.theirs)).status_code, 404)

    def test_nobody_can_edit_or_delete_directly(self):
        for user in [self.mechanic, self.driver]:
            api = api_for(user)
            self.assertEqual(api.patch(self.url(self.mine), {"description": "x"}, format='json').status_code, 405)
            self.assertEqual(api.put(self.url(self.mine), {}, format='json').status_code, 405)
            self.assertEqual(api.delete(self.url(self.mine)).status_code, 405)
        self.assertEqual(Breakdown.objects.count(), 3)

    def test_planned_actions_still_work(self):
        api = api_for(self.mechanic)
        self.assertEqual(api.patch(self.url(self.pending, 'breakdown-accept')).status_code, 200)
        self.assertEqual(api.post(self.url(self.pending, 'breakdown-in-progress')).status_code, 200)
        self.assertEqual(api.post(self.url(self.pending, 'breakdown-complete')).status_code, 200)

    def test_taking_an_already_taken_job_explains_why(self):
        response = api_for(self.mechanic).patch(self.url(self.theirs, 'breakdown-statut'), {"statut": "ACCEPTEE"}, format='json')
        self.assertEqual(response.status_code, 400)
        self.theirs.refresh_from_db()
        self.assertEqual(self.theirs.mechanic, self.other)

    def test_mechanic_cannot_touch_someone_elses_job(self):
        api = api_for(self.mechanic)
        for action in ['breakdown-cancel', 'breakdown-complete', 'breakdown-in-progress']:
            self.assertEqual(api.post(self.url(self.theirs, action)).status_code, 404)
        self.theirs.refresh_from_db()
        self.assertEqual(self.theirs.status, 'ACCEPTED')

    def test_intervention_cannot_hijack_another_mechanics_job(self):
        response = api_for(self.mechanic).post(reverse('intervention-start-intervention'), {"breakdown": self.theirs.id}, format='json')
        self.assertEqual(response.status_code, 403)
        self.theirs.refresh_from_db()
        self.assertEqual(self.theirs.mechanic, self.other)

    def test_interventions_are_private_and_not_editable(self):
        intervention = Intervention.objects.create(breakdown=self.theirs, mechanic=self.other)
        api = api_for(self.mechanic)
        self.assertEqual(api.get(reverse('intervention-list')).data['results'], [])
        url = reverse('intervention-detail', args=[intervention.id])
        self.assertEqual(api.get(url).status_code, 404)
        owner = api_for(self.other)
        self.assertEqual(owner.delete(url).status_code, 405)
        self.assertEqual(owner.patch(url, {"status": "COMPLETED"}, format='json').status_code, 405)
        self.assertEqual(owner.post(reverse('intervention-list'), {}, format='json').status_code, 405)


class AdminAccountTests(TestCase):
    def create_admin(self, answers, passwords):
        out = StringIO()
        with patch('builtins.input', side_effect=answers), patch('getpass.getpass', side_effect=passwords):
            call_command('creer_admin', stdout=out)
        return out.getvalue()

    def test_command_creates_an_administrator_who_can_log_in(self):
        self.create_admin(["Awa", "Admin", "+22894000099", "admin@example.com"], ["MotDePasse!2026", "MotDePasse!2026"])
        admin = User.objects.get(email="admin@example.com")
        self.assertEqual((admin.role, admin.is_staff, admin.is_active), ("ADMINISTRATEUR", True, True))
        data = APIClient().post(reverse('token_obtain_pair'), {"email": "admin@example.com", "password": "MotDePasse!2026"}, format='json').data
        self.assertIs(data['user']['is_staff'], True)
        api = APIClient()
        api.credentials(HTTP_AUTHORIZATION=f"Bearer {data['access']}")
        self.assertIs(api.get(reverse('user_profile')).data['is_staff'], True)

    def test_command_refuses_bad_input(self):
        make_user("pris", "+22894000098")
        cases = [
            (["A", "B", "+22894000098", "neuf@example.com"], ["MotDePasse!2026"] * 2),   # téléphone pris
            (["A", "B", "+22894000097", "pris@example.com"], ["MotDePasse!2026"] * 2),   # e-mail pris
            (["A", "B", "+22894000097", "pas-un-email"], ["MotDePasse!2026"] * 2),
            (["A", "B", "+22894000097", "neuf@example.com"], ["court", "court"]),
            (["A", "B", "+22894000097", "neuf@example.com"], ["MotDePasse!2026", "Different!2026"]),
        ]
        for answers, passwords in cases:
            with self.assertRaises(CommandError):
                self.create_admin(answers, passwords)
        self.assertFalse(User.objects.filter(is_staff=True).exists())
