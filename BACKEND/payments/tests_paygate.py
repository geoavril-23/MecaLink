"""Comportements conformes au guide d'intégration PayGate. Aucun appel sortant : requests.post est remplacé."""
from unittest.mock import patch
import requests
from django.test import override_settings
from django.urls import reverse
from rest_framework.test import APIClient
from .tests_security import PaymentSecurityBase, paygate_answers


@override_settings(PAYGATE_LIVE_MODE=True)
@patch('payments.paygate.requests.post')
class PayGateGuideTests(PaymentSecurityBase):
    def initiate(self):
        response = self.api(self.driver).post(
            reverse('payment-initiate', args=[self.payment.id]),
            {"phone_number": "90000000", "network": "TMONEY"}, format='json'
        )
        self.payment.refresh_from_db()
        return response

    def check(self):
        response = self.api(self.driver).post(reverse('payment-check', args=[self.payment.id]))
        self.payment.refresh_from_db()
        return response

    def already_requested(self):
        self.payment.paygate_tx_reference = "OLD-REF"
        self.payment.save()

    def test_sends_a_whole_amount_and_a_new_identifier_for_each_attempt(self, post):
        post.return_value = paygate_answers(status=0, tx_reference="REF-1")
        with patch('payments.paygate.time.time', return_value=1000):
            self.assertEqual(self.initiate().status_code, 200)
        sent = post.call_args.kwargs['json']
        self.assertIs(type(sent['amount']), int)
        self.assertEqual(sent['amount'], 3000)
        self.assertEqual(sent['identifier'], f"{self.payment.id}-1000")
        self.assertEqual(self.payment.paygate_tx_reference, "REF-1")

    def test_shows_the_reason_given_by_paygate(self, post):
        post.return_value = paygate_answers(error_code=403, error_message="Votre compte est inactif.")
        response = self.initiate()
        self.assertEqual(response.status_code, 400)
        self.assertIn("Votre compte est inactif.", response.data['error'])
        self.assertFalse(self.payment.paygate_tx_reference)

    def test_unreachable_paygate_is_reported(self, post):
        post.side_effect = requests.ConnectionError("detail interne")
        response = self.initiate()
        self.assertEqual(response.status_code, 400)
        self.assertNotIn("detail interne", str(response.data))

    def test_no_second_request_while_the_first_is_in_progress(self, post):
        self.already_requested()
        post.return_value = paygate_answers(tx_reference="OLD-REF", status=2)
        response = self.initiate()
        self.assertEqual(response.status_code, 400)
        self.assertIn("en cours", response.data['error'])
        self.assertEqual(post.call_count, 1)  # la consultation seulement

    def test_no_second_charge_if_the_first_one_already_succeeded(self, post):
        self.already_requested()
        post.return_value = paygate_answers(tx_reference="OLD-REF", status=0)
        response = self.initiate()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(self.payment.status, 'RELEASED')
        self.assertEqual(post.call_count, 1)

    def test_new_request_allowed_after_expiry_or_cancellation(self, post):
        for ended in [4, 6]:
            self.already_requested()
            post.side_effect = [
                paygate_answers(tx_reference="OLD-REF", status=ended),
                paygate_answers(status=0, tx_reference="REF-2"),
            ]
            self.assertEqual(self.initiate().status_code, 200)
            self.assertEqual(self.payment.paygate_tx_reference, "REF-2")

    def test_no_new_request_if_the_first_one_cannot_be_checked(self, post):
        self.already_requested()
        post.side_effect = requests.ConnectionError()
        self.assertEqual(self.initiate().status_code, 502)
        self.assertEqual(post.call_count, 1)

    def test_check_explains_each_status(self, post):
        self.already_requested()
        for code, word in [(2, "en cours"), (4, "expiré"), (6, "annulé")]:
            post.return_value = paygate_answers(tx_reference="OLD-REF", status=code)
            response = self.check()
            self.assertEqual(response.data['status'], 'PENDING')
            self.assertIn(word, response.data['message'])

    def test_webhook_understands_the_new_identifier(self, post):
        self.already_requested()
        identifier = f"{self.payment.id}-1000"
        post.return_value = paygate_answers(tx_reference="OLD-REF", identifier=identifier, status=0)
        response = APIClient().post(reverse('paygate-webhook'), {"identifier": identifier}, format='json')
        self.payment.refresh_from_db()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.payment.status, 'RELEASED')

    def test_success_for_another_order_is_refused(self, post):
        self.already_requested()
        post.return_value = paygate_answers(tx_reference="OLD-REF", identifier="999-1000", status=0)
        self.check()
        self.assertEqual(self.payment.status, 'PENDING')
