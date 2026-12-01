from unittest.mock import MagicMock, patch
import requests
from django.test import TestCase, override_settings
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient
from breakdowns.models import Breakdown
from evaluations.models import Evaluation
from users.models import User


def make_user(username, telephone, role="USAGER"):
    return User.objects.create_user(
        username=username, password="x", email=f"{username}@example.com",
        telephone=telephone, role=role
    )


def paygate_answers(**body):
    response = MagicMock()
    response.json.return_value = body
    return response


class PaymentSecurityBase(TestCase):
    def setUp(self):
        self.driver = make_user("sec_driver", "+22892000001")
        self.mechanic = make_user("sec_mechanic", "+22892000002", "MECANICIEN")
        self.other_mechanic = make_user("sec_other", "+22892000003", "MECANICIEN")
        self.breakdown = Breakdown.objects.create(
            client=self.driver, mechanic=self.mechanic, status='COMPLETED',
            latitude=6.13, longitude=1.21, description="pneu"
        )
        self.payment = self.breakdown.payment

    def api(self, user):
        api = APIClient()
        api.force_authenticate(user=user)
        return api


# Mode réel, mais requests.post est toujours remplacé : aucun appel sortant
@override_settings(PAYGATE_LIVE_MODE=True)
@patch('payments.paygate.requests.post')
class WebhookTests(PaymentSecurityBase):
    def setUp(self):
        super().setUp()
        self.payment.paygate_tx_reference = "REAL-REF"
        self.payment.save()

    def call(self, **extra):
        payload = {"identifier": str(self.payment.id), "tx_reference": "REAL-REF", **extra}
        response = APIClient().post(reverse('paygate-webhook'), payload, format='json')
        self.payment.refresh_from_db()
        return response

    def test_forged_success_is_rejected_when_paygate_says_unpaid(self, post):
        post.return_value = paygate_answers(tx_reference="REAL-REF", status=2)
        self.call(status=0)
        self.assertEqual(self.payment.status, 'PENDING')

    def test_confirmed_by_paygate_settles_the_finished_job_even_without_status_field(self, post):
        post.return_value = paygate_answers(tx_reference="REAL-REF", status=0, payment_reference="OP-1")
        self.assertEqual(self.call().status_code, status.HTTP_200_OK)
        self.assertEqual(self.payment.status, 'RELEASED')
        self.assertEqual(self.payment.transaction_reference, "OP-1")

    def test_money_for_an_unfinished_job_is_held(self, post):
        self.breakdown.status = 'ACCEPTED'
        self.breakdown.save()
        post.return_value = paygate_answers(tx_reference="REAL-REF", status=0)
        self.call()
        self.assertEqual(self.payment.status, 'HELD_IN_ESCROW')

    def test_only_the_stored_reference_is_checked(self, post):
        post.return_value = paygate_answers(status=2)
        self.call(tx_reference="SOMEONE-ELSE-PAID", status=0)
        self.assertEqual(post.call_args.kwargs['json']['tx_reference'], "REAL-REF")
        self.assertEqual(self.payment.paygate_tx_reference, "REAL-REF")

    def test_answer_about_another_transaction_is_rejected(self, post):
        post.return_value = paygate_answers(tx_reference="OTHER", status=0)
        self.call()
        self.assertEqual(self.payment.status, 'PENDING')

    def test_paygate_unreachable_leaves_payment_pending(self, post):
        post.side_effect = requests.ConnectionError()
        self.assertEqual(self.call(status=0).status_code, status.HTTP_502_BAD_GATEWAY)
        self.assertEqual(self.payment.status, 'PENDING')

    def test_unexpected_answer_leaves_payment_pending(self, post):
        post.return_value = paygate_answers(error="bad token")
        self.call(status=0)
        self.assertEqual(self.payment.status, 'PENDING')

    def test_never_requested_payment_cannot_be_confirmed(self, post):
        self.payment.paygate_tx_reference = None
        self.payment.save()
        self.assertEqual(self.call(status=0).status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(self.payment.status, 'PENDING')
        post.assert_not_called()

    def test_released_payment_cannot_go_back_to_escrow(self, post):
        self.payment.status = 'RELEASED'
        self.payment.save()
        self.call(status=0)
        self.assertEqual(self.payment.status, 'RELEASED')
        post.assert_not_called()

    def test_garbage_identifier_does_not_crash(self, post):
        response = APIClient().post(reverse('paygate-webhook'), {"identifier": "abc"}, format='json')
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)


class PaymentAccessTests(PaymentSecurityBase):
    def test_amount_cannot_be_changed(self):
        url = reverse('payment-detail', args=[self.payment.id])
        for user in [self.driver, self.mechanic]:
            response = self.api(user).patch(url, {"base_fee": "1.00"}, format='json')
            self.assertEqual(response.status_code, status.HTTP_405_METHOD_NOT_ALLOWED)
        self.payment.refresh_from_db()
        self.assertEqual(int(self.payment.total_amount), 3000)

    def test_payment_cannot_be_deleted_or_created_by_hand(self):
        driver = self.api(self.driver)
        response = driver.delete(reverse('payment-detail', args=[self.payment.id]))
        self.assertEqual(response.status_code, status.HTTP_405_METHOD_NOT_ALLOWED)
        response = driver.post(reverse('payment-list'), {}, format='json')
        self.assertEqual(response.status_code, status.HTTP_405_METHOD_NOT_ALLOWED)

    def test_each_person_sees_only_their_payments(self):
        url = reverse('payment-list')
        self.assertEqual(self.api(self.driver).get(url).data['count'], 1)
        self.assertEqual(self.api(self.mechanic).get(url).data['count'], 1)
        self.assertEqual(self.api(self.other_mechanic).get(url).data['count'], 0)
        response = self.api(self.other_mechanic).get(reverse('payment-detail', args=[self.payment.id]))
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_a_rating_cannot_be_edited_or_deleted(self):
        evaluation = Evaluation.objects.create(
            breakdown=self.breakdown, client=self.driver, mechanic=self.mechanic, rating=1
        )
        url = reverse('evaluation-detail', args=[evaluation.id])
        mechanic = self.api(self.mechanic)
        self.assertEqual(mechanic.patch(url, {"rating": 5}, format='json').status_code, 405)
        self.assertEqual(mechanic.delete(url).status_code, 405)
        evaluation.refresh_from_db()
        self.assertEqual(evaluation.rating, 1)
