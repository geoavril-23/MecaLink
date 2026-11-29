from django.test import TestCase, override_settings
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient
from breakdowns.models import Breakdown
from users.models import User


# Mode simulé : aucun appel réel à PayGate pendant les tests
@override_settings(PAYGATE_LIVE_MODE=False)
class PayThenRateFlowTests(TestCase):
    def setUp(self):
        self.driver = self._user("driver_flow", "+22891000001", "USAGER")
        self.mechanic = self._user("mechanic_flow", "+22891000002", "MECANICIEN")
        self.breakdown = Breakdown.objects.create(
            client=self.driver, mechanic=self.mechanic, status='ACCEPTED',
            latitude=6.13, longitude=1.21, description="pneu"
        )
        self.payment = self.breakdown.payment

    def _user(self, username, telephone, role):
        return User.objects.create_user(
            username=username, password="x", email=f"{username}@example.com",
            telephone=telephone, role=role
        )

    def _api(self, user):
        api = APIClient()
        api.force_authenticate(user=user)
        return api

    def _history_item(self, user):
        return self._api(user).get(reverse('breakdown-history')).data[0]

    def _initiate(self, user):
        return self._api(user).post(
            reverse('payment-initiate', args=[self.payment.id]),
            {"phone_number": "90000000", "network": "TMONEY"}, format='json'
        )

    def test_driver_pays_confirms_then_rates(self):
        item = self._history_item(self.driver)
        self.assertEqual(item['payment'], {
            "id": self.payment.id, "status": "PENDING", "total_amount": 3000, "requested": False
        })
        self.assertIsNone(item['rating'])

        self.assertEqual(self._initiate(self.driver).status_code, status.HTTP_200_OK)
        self.assertTrue(self._history_item(self.driver)['payment']['requested'])

        APIClient().post(reverse('paygate-webhook'), {
            "identifier": str(self.payment.id), "status": 0, "tx_reference": "TEST"
        }, format='json')
        self.breakdown.status = 'COMPLETED'
        self.breakdown.save()
        driver = self._api(self.driver)
        rating = {"breakdown": self.breakdown.id, "rating": 4, "comment": "Bien"}

        # Pas d'avis tant que le client n'a pas confirmé le travail
        self.assertEqual(driver.post(reverse('evaluation-list'), rating, format='json').status_code, 400)
        response = driver.post(reverse('payment-confirm-release', args=[self.payment.id]))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        response = driver.post(reverse('evaluation-list'), rating, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        item = self._history_item(self.driver)
        self.assertEqual(item['payment']['status'], 'RELEASED')
        self.assertEqual(item['rating'], 4)
        directory = driver.get(reverse('mechanic_directory')).data
        self.assertEqual(directory[0]['rating'], 4.0)

    def test_payment_details_are_hidden_from_the_mechanic(self):
        self.assertIsNone(self._history_item(self.mechanic)['payment'])

    def test_only_the_client_can_initiate_the_payment(self):
        self.assertEqual(self._initiate(self.mechanic).status_code, status.HTTP_403_FORBIDDEN)

    def test_cannot_charge_an_already_paid_breakdown(self):
        self.payment.status = 'HELD_IN_ESCROW'
        self.payment.save()
        self.assertEqual(self._initiate(self.driver).status_code, status.HTTP_400_BAD_REQUEST)
