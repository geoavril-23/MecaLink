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
        return self._api(user).get(reverse('breakdown-history')).data['results'][0]

    def _initiate(self, user):
        return self._api(user).post(
            reverse('payment-initiate', args=[self.payment.id]),
            {"phone_number": "90000000", "network": "TMONEY"}, format='json'
        )

    def _complete(self):
        self.breakdown.status = 'COMPLETED'
        self.breakdown.save()

    def _webhook(self):
        return APIClient().post(reverse('paygate-webhook'), {"identifier": str(self.payment.id)}, format='json')

    def test_driver_pays_after_the_job_then_rates(self):
        self._complete()
        item = self._history_item(self.driver)
        self.assertEqual(item['payment'], {
            "id": self.payment.id, "status": "PENDING", "total_amount": 3000, "requested": False
        })
        self.assertEqual(self._initiate(self.driver).status_code, status.HTTP_200_OK)
        self.assertTrue(self._history_item(self.driver)['payment']['requested'])

        driver = self._api(self.driver)
        rating = {"breakdown": self.breakdown.id, "rating": 4, "comment": "Bien"}
        self.assertEqual(driver.post(reverse('evaluation-list'), rating, format='json').status_code, 400)

        # Le paiement confirmé clôt l'affaire : aucune autre confirmation demandée
        self._webhook()
        self.assertEqual(self._history_item(self.driver)['payment']['status'], 'RELEASED')
        response = driver.post(reverse('evaluation-list'), rating, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(self._history_item(self.driver)['rating'], 4)
        self.assertEqual(driver.get(reverse('mechanic_directory')).data['results'][0]['rating'], 4.0)

    def test_cannot_pay_before_the_job_is_finished(self):
        response = self._initiate(self.driver)
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.payment.refresh_from_db()
        self.assertFalse(self.payment.paygate_tx_reference)

    def test_driver_can_check_the_payment_without_waiting_for_paygate_to_call(self):
        self._complete()
        url = reverse('payment-check', args=[self.payment.id])
        driver = self._api(self.driver)
        # Rien n'a été demandé : rien à vérifier
        self.assertEqual(driver.post(url).data['status'], 'PENDING')
        self._initiate(self.driver)
        self.assertEqual(self._api(self.mechanic).post(url).status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(driver.post(url).data['status'], 'RELEASED')

    def test_mechanic_loses_client_contacts_once_the_job_is_over(self):
        self.assertEqual(self._history_item(self.mechanic)['client_phone'], "+22891000001")
        self._complete()
        item = self._history_item(self.mechanic)
        self.assertEqual((item['client_phone'], item['client_email']), (None, None))
        self.assertEqual(self._history_item(self.driver)['client_phone'], "+22891000001")

    def test_payment_details_are_hidden_from_the_mechanic(self):
        self.assertIsNone(self._history_item(self.mechanic)['payment'])

    def test_only_the_client_can_initiate_the_payment(self):
        self._complete()
        self.assertEqual(self._initiate(self.mechanic).status_code, status.HTTP_403_FORBIDDEN)

    def test_cannot_charge_an_already_paid_breakdown(self):
        self.payment.status = 'HELD_IN_ESCROW'
        self.payment.save()
        self.assertEqual(self._initiate(self.driver).status_code, status.HTTP_400_BAD_REQUEST)
