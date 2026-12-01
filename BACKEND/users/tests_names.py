"""Partout où une personne est nommée : prénom et nom, jamais l'adresse e-mail ni l'identifiant."""
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient
from breakdowns.models import Breakdown
from evaluations.models import Evaluation
from users.models import User

NO_NAME = "Nom non renseigné"


class DisplayNameTests(TestCase):
    def setUp(self):
        self.anonymous = self.user("sans.nom@example.com", "+22896000001")
        self.driver = self.user("ama@example.com", "+22896000002", first_name="Ama", last_name="Kodjo")
        self.mechanic = self.user("garage@example.com", "+22896000003", role="MECANICIEN", first_name="Kofi", last_name="Mensah")
        self.admin = self.user("chef@example.com", "+22896000004", role="ADMINISTRATEUR", is_staff=True)

    def user(self, email, telephone, **extra):
        return User.objects.create_user(username=email, email=email, password="Password123", telephone=telephone, **extra)

    def api(self, user):
        api = APIClient()
        api.force_authenticate(user=user)
        return api

    def breakdown(self, client):
        return Breakdown.objects.create(client=client, mechanic=self.mechanic, status='COMPLETED',
                                        latitude=6.1, longitude=1.2, description="x")

    def test_breakdowns_name_people(self):
        self.breakdown(self.driver)
        item = self.api(self.driver).get(reverse('breakdown-history')).data['results'][0]
        self.assertEqual((item['client_full_name'], item['client_nom'], item['mechanic_name']),
                         ("Ama Kodjo", "Ama Kodjo", "Kofi Mensah"))

    def test_missing_name_never_shows_the_email(self):
        breakdown = self.breakdown(self.anonymous)
        item = self.api(self.anonymous).get(reverse('breakdown-history')).data['results'][0]
        self.assertEqual(item['client_full_name'], NO_NAME)
        Evaluation.objects.create(breakdown=breakdown, client=self.anonymous, mechanic=self.mechanic, rating=5)
        admin = self.api(self.admin)
        self.assertEqual(admin.get(reverse('admin-breakdowns')).data['results'][0]['client_name'], NO_NAME)
        self.assertEqual(admin.get(reverse('admin-payments')).data['results'][0]['client_name'], NO_NAME)
        self.assertEqual(admin.get(reverse('admin-reviews')).data['results'][0]['client_name'], NO_NAME)
        names = [u['full_name'] for u in admin.get(reverse('admin-users')).data['results']]
        self.assertFalse([n for n in names if '@' in n])
        data = APIClient().post(reverse('token_obtain_pair'), {"email": "sans.nom@example.com", "password": "Password123"}, format='json').data
        self.assertEqual(data['user']['full_name'], NO_NAME)

    def test_mechanic_without_name_in_directory(self):
        self.user("autre@example.com", "+22896000005", role="MECANICIEN")
        names = [m['full_name'] for m in self.api(self.driver).get(reverse('mechanic_directory')).data['results']]
        self.assertEqual(sorted(names), ["Kofi Mensah", NO_NAME])

    def test_a_person_can_fill_in_their_name(self):
        api = self.api(self.anonymous)
        response = api.patch(reverse('user_profile'), {"first_name": "Yao", "last_name": "Doe"}, format='json')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(api.get(reverse('user_profile')).data['full_name'], "Yao Doe")
