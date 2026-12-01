from django.test import TestCase
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient
from breakdowns.models import Breakdown
from evaluations.models import Evaluation
from .models import User, MechanicProfile

class UserAuthenticationTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.register_url = reverse('register')
        self.login_url = reverse('token_obtain_pair')

    def test_register_usager_success(self):
        data = {
            "username": "client1",
            "email": "client1@example.com",
            "telephone": "+2250102030405",
            "role": "USAGER",
            "password": "SecurePassword123"
        }
        response = self.client.post(self.register_url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(User.objects.filter(username="client1").exists())

    def test_public_registration_cannot_create_a_mechanic(self):
        data = {
            "username": "meca1",
            "email": "meca1@example.com",
            "telephone": "+2250708091011",
            "role": "MECANICIEN",
            "password": "SecurePassword123",
            "mechanic_profile": {
                "specialite": "Moteur & Freinage",
                "garage_name": "Garage AutoPro",
                "latitude": 5.3485,
                "longitude": -4.0305,
                "est_disponible": True
            }
        }
        response = self.client.post(self.register_url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        user = User.objects.get(username="meca1")
        self.assertEqual(user.role, "USAGER")
        self.assertFalse(MechanicProfile.objects.filter(user=user).exists())

    def test_login_success(self):
        User.objects.create_user(
            username="testuser",
            password="Password123",
            telephone="+2250000000000",
            role="USAGER"
        )
        response = self.client.post(self.login_url, {
            "username": "testuser",
            "password": "Password123"
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)


class SessionDurationTests(TestCase):
    def test_session_lasts_ninety_days_and_is_renewed_on_use(self):
        from django.conf import settings
        self.assertEqual(settings.SIMPLE_JWT['REFRESH_TOKEN_LIFETIME'].days, 90)
        User.objects.create_user(username="long", password="Password123", telephone="+22893000001")
        api = APIClient()
        tokens = api.post(reverse('token_obtain_pair'), {"username": "long", "password": "Password123"}, format='json').data
        refreshed = api.post(reverse('token_refresh'), {"refresh": tokens['refresh']}, format='json')
        self.assertEqual(refreshed.status_code, status.HTTP_200_OK)
        self.assertIn('refresh', refreshed.data)


class MechanicDirectoryTests(TestCase):
    def setUp(self):
        self.driver = User.objects.create_user(
            username="driver_dir", password="Password123",
            telephone="+22890000001", role="USAGER"
        )
        self.near = self._mechanic("near", "+22890000002", latitude=6.1400, longitude=1.2200)
        self.far = self._mechanic("far", "+22890000003", latitude=6.9000, longitude=1.2200)
        # Compte mécanicien sans profil : il doit tout de même apparaître
        self.bare = User.objects.create_user(
            username="bare", password="Password123", email="bare@example.com",
            telephone="+22890000004", role="MECANICIEN"
        )
        self.api = APIClient()
        self.api.force_authenticate(user=self.driver)

    def _mechanic(self, username, telephone, **profile):
        user = User.objects.create_user(
            username=username, password="Password123", email=f"{username}@example.com",
            telephone=telephone, role="MECANICIEN", first_name=username.title()
        )
        MechanicProfile.objects.create(user=user, specialite="Moteur", **profile)
        return user

    def _rate(self, mechanic, rating):
        breakdown = Breakdown.objects.create(
            client=self.driver, mechanic=mechanic, status='COMPLETED',
            latitude=6.1, longitude=1.2, description="ok"
        )
        Evaluation.objects.create(breakdown=breakdown, client=self.driver, mechanic=mechanic, rating=rating)

    def _list(self, query=""):
        response = self.api.get(reverse('mechanic_directory') + query)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        return response.data['results']

    def test_lists_every_mechanic_with_contacts_nearest_first(self):
        data = self._list("?lat=6.1375&lon=1.2123&sort=distance")
        self.assertEqual([m['username'] for m in data], ['near', 'far', 'bare'])
        self.assertEqual(data[0]['telephone'], "+22890000002")
        self.assertEqual(data[0]['email'], "near@example.com")
        self.assertEqual(data[0]['full_name'], "Near")
        self.assertLess(data[0]['distance_km'], 2)
        self.assertGreater(data[1]['distance_km'], 50)
        self.assertIsNone(data[2]['distance_km'])
        self.assertIsNone(data[2]['latitude'])

    def test_includes_average_rating_and_review_count(self):
        self._rate(self.far, 5)
        self._rate(self.far, 4)
        by_name = {m['username']: m for m in self._list()}
        self.assertEqual(by_name['far']['rating'], 4.5)
        self.assertEqual(by_name['far']['reviews_count'], 2)
        self.assertIsNone(by_name['near']['rating'])
        self.assertEqual(by_name['near']['reviews_count'], 0)

    def test_without_position_distance_is_empty(self):
        self.assertTrue(all(m['distance_km'] is None for m in self._list()))
        self.assertTrue(all(m['distance_km'] is None for m in self._list("?lat=abc&lon=1")))

    def test_requires_authentication(self):
        response = APIClient().get(reverse('mechanic_directory'))
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_mechanic_without_profile_can_share_position(self):
        api = APIClient()
        api.force_authenticate(user=self.bare)
        url = reverse('mechanic_profile_update')
        response = api.put(url, {"latitude": 6.15, "longitude": 1.23}, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(MechanicProfile.objects.get(user=self.bare).latitude, 6.15)
        response = api.get(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['longitude'], 1.23)

    def test_rejects_impossible_position(self):
        api = APIClient()
        api.force_authenticate(user=self.near)
        response = api.put(reverse('mechanic_profile_update'), {"latitude": 120, "longitude": 1}, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_driver_cannot_set_a_mechanic_position(self):
        response = self.api.put(reverse('mechanic_profile_update'), {"latitude": 6, "longitude": 1}, format='json')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
