from decimal import Decimal
from django.core.cache import cache
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient
from breakdowns.models import Breakdown
from evaluations.models import Evaluation
from users.models import User, MechanicProfile
from .models import ContactMessage

ADMIN_URLS = ['admin-overview', 'admin-users', 'admin-mechanics', 'admin-breakdowns',
              'admin-payments', 'admin-reviews', 'admin-messages']


def make_user(username, telephone, role="USAGER", **extra):
    return User.objects.create_user(
        username=username, password="Password123", email=f"{username}@example.com",
        telephone=telephone, role=role, **extra
    )


def api_for(user):
    api = APIClient()
    api.force_authenticate(user=user)
    return api


class AdminBase(TestCase):
    def setUp(self):
        cache.clear()
        self.admin = make_user("chef", "+22895000001", "ADMINISTRATEUR", is_staff=True)
        self.driver = make_user("conducteur", "+22895000002", first_name="Ama")
        self.mechanic = make_user("garagiste", "+22895000003", "MECANICIEN", first_name="Kossi")
        MechanicProfile.objects.create(user=self.mechanic, specialite="Moteur")
        self.api = api_for(self.admin)

    def breakdown(self, state, plate="TG 1"):
        return Breakdown.objects.create(
            client=self.driver, mechanic=self.mechanic, status=state, registration_number=plate,
            latitude=6.1, longitude=1.2, description="Panne"
        )


class AccessTests(AdminBase):
    def test_only_administrators_get_in(self):
        for name in ADMIN_URLS:
            url = reverse(name)
            self.assertEqual(APIClient().get(url).status_code, 401, name)
            for user in [self.driver, self.mechanic]:
                self.assertEqual(api_for(user).get(url).status_code, 403, name)
            self.assertEqual(self.api.get(url).status_code, 200, name)

    def test_non_administrators_cannot_act(self):
        url = reverse('admin-user-active', args=[self.driver.id])
        self.assertEqual(api_for(self.mechanic).post(url, {"active": False}, format='json').status_code, 403)
        self.assertEqual(api_for(self.driver).post(reverse('admin-mechanics'), {}, format='json').status_code, 403)


class UserTests(AdminBase):
    def test_list_is_searchable_filtered_and_paginated(self):
        for i in range(12):
            make_user(f"extra{i}", f"+22895001{i:03d}")
        data = self.api.get(reverse('admin-users')).data
        self.assertEqual((data['count'], len(data['results'])), (15, 4))
        self.assertNotIn('password', data['results'][0])
        self.assertEqual(self.api.get(reverse('admin-users') + '?search=ama').data['count'], 1)
        self.assertEqual(self.api.get(reverse('admin-users') + '?role=MECANICIEN').data['count'], 1)
        self.driver.is_active = False
        self.driver.save()
        self.assertEqual(self.api.get(reverse('admin-users') + '?active=false').data['count'], 1)

    def test_deactivate_then_reactivate(self):
        url = reverse('admin-user-active', args=[self.driver.id])
        self.assertEqual(self.api.post(url, {"active": False}, format='json').status_code, 200)
        login = APIClient().post(reverse('token_obtain_pair'), {"username": "conducteur", "password": "Password123"}, format='json')
        self.assertEqual(login.status_code, 400)
        self.assertEqual(self.api.post(url, {"active": True}, format='json').data['is_active'], True)

    def test_cannot_deactivate_own_account_and_needs_a_clear_value(self):
        url = reverse('admin-user-active', args=[self.admin.id])
        self.assertEqual(self.api.post(url, {"active": False}, format='json').status_code, 400)
        url = reverse('admin-user-active', args=[self.driver.id])
        self.assertEqual(self.api.post(url, {}, format='json').status_code, 400)
        self.admin.refresh_from_db()
        self.assertTrue(self.admin.is_active)


class MechanicTests(AdminBase):
    payload = {"first_name": "Yao", "last_name": "Doe", "telephone": "+228 95 00 00 10",
               "email": "Yao@Example.com", "password": "Garage!Solide42", "specialite": "Freins", "garage_name": ""}

    def test_created_mechanic_can_log_in_and_is_listed_for_drivers(self):
        response = self.api.post(reverse('admin-mechanics'), self.payload, format='json')
        self.assertEqual(response.status_code, 201, response.data)
        user = User.objects.get(email="yao@example.com")
        self.assertEqual((user.role, user.is_staff, user.telephone), ("MECANICIEN", False, "+22895000010"))
        login = APIClient().post(reverse('token_obtain_pair'), {"email": "yao@example.com", "password": "Garage!Solide42"}, format='json')
        self.assertEqual(login.status_code, 200)
        names = [m['full_name'] for m in api_for(self.driver).get(reverse('mechanic_directory')).data['results']]
        self.assertIn("Yao Doe", names)

    def test_creation_rejects_bad_input(self):
        for change in [{"email": "garagiste@example.com"}, {"telephone": "+22895000003"}, {"password": "123"},
                       {"specialite": ""}, {"email": "x"}, {"password": ""}]:
            response = self.api.post(reverse('admin-mechanics'), {**self.payload, **change}, format='json')
            self.assertEqual(response.status_code, 400, change)
        self.assertEqual(User.objects.filter(role="MECANICIEN").count(), 1)

    def test_update_details(self):
        url = reverse('admin-mechanic-detail', args=[self.mechanic.id])
        response = self.api.patch(url, {"first_name": "Koffi", "email": "nouveau@example.com", "garage_name": "Garage A"}, format='json')
        self.assertEqual(response.status_code, 200, response.data)
        self.mechanic.refresh_from_db()
        self.assertEqual((self.mechanic.first_name, self.mechanic.email, self.mechanic.mechanic_profile.garage_name),
                         ("Koffi", "nouveau@example.com", "Garage A"))
        self.assertEqual(self.api.patch(url, {"telephone": "+22895000002"}, format='json').status_code, 400)

    def test_only_mechanic_accounts_can_be_edited_here(self):
        url = reverse('admin-mechanic-detail', args=[self.driver.id])
        self.assertEqual(self.api.patch(url, {"first_name": "x"}, format='json').status_code, 404)
        url = reverse('admin-mechanic-password', args=[self.admin.id])
        self.assertEqual(self.api.post(url, {"password": "Garage!Solide42"}, format='json').status_code, 404)

    def test_set_a_new_password(self):
        url = reverse('admin-mechanic-password', args=[self.mechanic.id])
        self.assertEqual(self.api.post(url, {"password": "abc"}, format='json').status_code, 400)
        self.assertEqual(self.api.post(url, {"password": "Nouveau!Garage7"}, format='json').status_code, 200)
        self.mechanic.refresh_from_db()
        self.assertTrue(self.mechanic.check_password("Nouveau!Garage7"))


class TrackingTests(AdminBase):
    def test_overview_totals_come_from_the_database(self):
        paid = self.breakdown('COMPLETED').payment
        paid.status = 'RELEASED'
        paid.save()
        self.breakdown('PENDING')
        data = self.api.get(reverse('admin-overview')).data
        self.assertEqual(data['users'], {"USAGER": 1, "MECANICIEN": 1, "ADMINISTRATEUR": 1})
        self.assertEqual(data['mechanics_available'], 1)
        self.assertEqual((data['breakdowns']['COMPLETED'], data['breakdowns']['PENDING']), (1, 1))
        self.assertEqual((data['collected'], data['commission'], data['to_pay_out']), (3000, 300, 2700))
        self.assertEqual(len(data['recent']), 2)

    def test_breakdowns_search_and_filter(self):
        self.breakdown('COMPLETED', 'AB 12')
        self.breakdown('PENDING', 'CD 34')
        url = reverse('admin-breakdowns')
        self.assertEqual(self.api.get(url + '?search=cd').data['count'], 1)
        item = self.api.get(url + '?status=COMPLETED').data['results'][0]
        self.assertEqual((item['registration_number'], item['mechanic_name'], item['client_name']), ('AB 12', 'Kossi', 'Ama'))

    def test_payout_is_recorded_once_and_only_when_paid(self):
        payment = self.breakdown('COMPLETED').payment
        url = reverse('admin-payment-payout', args=[payment.id])
        self.assertEqual(self.api.post(url, {"reference": "T1"}, format='json').status_code, 400)
        payment.status = 'RELEASED'
        payment.save()
        self.assertEqual(self.api.post(url, {"reference": " "}, format='json').status_code, 400)
        response = self.api.post(url, {"reference": "T1"}, format='json')
        self.assertEqual((response.status_code, response.data['payout_reference']), (200, "T1"))
        self.assertEqual(self.api.post(url, {"reference": "T2"}, format='json').status_code, 400)
        payment.refresh_from_db()
        self.assertEqual((payment.payout_reference, payment.status, payment.total_amount), ("T1", 'RELEASED', Decimal('3000.00')))
        self.assertEqual(self.api.get(reverse('admin-overview')).data['to_pay_out'], 0)

    def test_reviews_are_listed(self):
        breakdown = self.breakdown('COMPLETED')
        Evaluation.objects.create(breakdown=breakdown, client=self.driver, mechanic=self.mechanic, rating=4, comment="Bien")
        item = self.api.get(reverse('admin-reviews')).data['results'][0]
        self.assertEqual((item['rating'], item['comment'], item['mechanic_name']), (4, "Bien", "Kossi"))


class ContactTests(AdminBase):
    message = {"full_name": "Visiteur", "email": "v@example.com", "subject": "Question", "message": "Bonjour"}

    def test_message_is_saved_without_login_and_read_by_admin(self):
        response = APIClient().post(reverse('contact'), self.message, format='json')
        self.assertEqual(response.status_code, 201)
        saved = ContactMessage.objects.get()
        self.assertFalse(saved.is_read)
        self.assertEqual(self.api.get(reverse('admin-overview')).data['unread_messages'], 1)
        self.assertEqual(self.api.post(reverse('admin-message-read', args=[saved.id])).status_code, 200)
        saved.refresh_from_db()
        self.assertTrue(saved.is_read)

    def test_expired_session_does_not_block_the_form(self):
        api = APIClient()
        api.credentials(HTTP_AUTHORIZATION="Bearer jeton-expire")
        self.assertEqual(api.post(reverse('contact'), self.message, format='json').status_code, 201)

    def test_incomplete_or_oversized_messages_are_refused(self):
        for change in [{"email": "x"}, {"message": ""}, {"message": "a" * 5001}]:
            self.assertEqual(APIClient().post(reverse('contact'), {**self.message, **change}, format='json').status_code, 400)
        self.assertEqual(ContactMessage.objects.count(), 0)

    def test_too_many_messages_are_blocked(self):
        codes = [APIClient().post(reverse('contact'), self.message, format='json').status_code for _ in range(6)]
        self.assertEqual(codes, [201] * 5 + [429])
