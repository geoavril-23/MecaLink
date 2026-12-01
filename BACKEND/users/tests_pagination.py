"""Toutes les listes : 4 éléments par page, découpés par le serveur."""
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient
from backoffice.models import ContactMessage
from breakdowns.models import Breakdown
from evaluations.models import Evaluation
from users.models import User, MechanicProfile


class PaginationTests(TestCase):
    def setUp(self):
        self.driver = self.user("driver", 1)
        self.mechanic = self.user("meca", 2, role="MECANICIEN", first_name="Zoé", last_name="Z")
        MechanicProfile.objects.create(user=self.mechanic, specialite="x", latitude=6.14, longitude=1.21)
        self.admin = self.user("chef", 3, role="ADMINISTRATEUR", is_staff=True)

    def user(self, name, number, **extra):
        return User.objects.create_user(username=name, email=f"{name}@x.tg", password="Password123",
                                        telephone=f"+2289700{number:04d}", **extra)

    def breakdowns(self, number, state, mechanic=None):
        return [Breakdown.objects.create(client=self.driver, mechanic=mechanic, status=state, latitude=6.13,
                                         longitude=1.21, description=f"{state} {i}") for i in range(number)]

    def get(self, user, url):
        api = APIClient()
        api.force_authenticate(user=user)
        response = api.get(url)
        self.assertEqual(response.status_code, 200, f"{url} {getattr(response, 'data', '')}")
        return response.data

    def assert_pages(self, user, url, total):
        first = self.get(user, url)
        self.assertEqual((first['count'], len(first['results'])), (total, 4), url)
        second = self.get(user, url + ('&' if '?' in url else '?') + 'page=2')
        self.assertEqual(len(second['results']), min(4, total - 4), url)
        self.assertFalse({r['id'] for r in first['results']} & {r['id'] for r in second['results']}, url)
        return first

    def test_driver_lists(self):
        made = self.breakdowns(6, 'COMPLETED', self.mechanic)
        for url in [reverse('breakdown-list'), reverse('breakdown-history')]:
            first = self.assert_pages(self.driver, url, 6)
            self.assertEqual(first['results'][0]['id'], made[-1].id, "les plus récentes d'abord")

    def test_a_page_can_ask_for_fewer_items_but_never_more_than_four(self):
        self.breakdowns(8, 'COMPLETED', self.mechanic)
        url = reverse('breakdown-history')
        data = self.get(self.driver, url + '?page_size=3')
        self.assertEqual((data['count'], len(data['results'])), (8, 3))
        self.assertEqual(len(self.get(self.driver, url + '?page_size=3&page=3')['results']), 2)
        self.assertEqual(len(self.get(self.driver, url + '?page_size=50')['results']), 4)

    def test_mechanic_lists(self):
        self.breakdowns(7, 'PENDING')
        self.assert_pages(self.mechanic, reverse('breakdown-pending'), 7)
        self.assert_pages(self.mechanic, reverse('breakdown-pending') + '?lat=6.13&lon=1.21&radius=30', 7)
        self.assert_pages(self.mechanic, reverse('demandes_proches'), 7)

    def test_active_and_due_filters_reach_items_beyond_the_first_page(self):
        active = self.breakdowns(1, 'IN_PROGRESS', self.mechanic)[0]
        due = self.breakdowns(5, 'COMPLETED', self.mechanic)
        paid = due[0].payment
        paid.status = 'RELEASED'
        paid.save()
        self.breakdowns(6, 'PENDING')
        data = self.get(self.mechanic, reverse('breakdown-list') + '?active=true')
        self.assertEqual([b['id'] for b in data['results']], [active.id])
        self.assertEqual(self.get(self.driver, reverse('breakdown-list') + '?due=true')['count'], 4)

    def test_every_admin_list(self):
        self.breakdowns(5, 'COMPLETED', self.mechanic)
        for b in Breakdown.objects.all():
            Evaluation.objects.create(breakdown=b, client=self.driver, mechanic=self.mechanic, rating=5)
        for i in range(5):
            self.user(f"extra{i}", 100 + i, role="MECANICIEN")
            ContactMessage.objects.create(full_name="A", email="a@x.tg", subject="s", message="m")
        for name, total in [('admin-users', 8), ('admin-mechanics', 6), ('admin-breakdowns', 5),
                            ('admin-payments', 5), ('admin-reviews', 5), ('admin-messages', 5)]:
            self.assert_pages(self.admin, reverse(name), total)
        self.assertEqual(len(self.get(self.admin, reverse('admin-overview'))['recent']), 4)

    def test_directory_is_sorted_and_filtered_before_being_cut(self):
        for i, (name, latitude) in enumerate([("Ama", 6.9), ("Élom", 6.15), ("Bila", None), ("Kodjo", 6.2), ("Yao", 6.131)]):
            user = self.user(name.lower(), 200 + i, role="MECANICIEN", first_name=name, last_name="M")
            MechanicProfile.objects.create(user=user, specialite="x", latitude=latitude,
                                           longitude=1.21 if latitude else None)
        breakdown = self.breakdowns(1, 'COMPLETED', User.objects.get(username="yao"))[0]
        Evaluation.objects.create(breakdown=breakdown, client=self.driver, mechanic=breakdown.mechanic, rating=5)
        url = reverse('mechanic_directory') + '?lat=6.13&lon=1.21'

        def names(query):
            return [m['full_name'].split()[0] for m in self.get(self.driver, url + query)['results']]

        self.assertEqual(names(''), ["Ama", "Bila", "Élom", "Kodjo"])
        self.assertEqual(names('&page=2'), ["Yao", "Zoé"])
        self.assertEqual(names('&sort=distance'), ["Yao", "Zoé", "Élom", "Kodjo"])
        self.assertEqual(names('&sort=rating'), ["Yao", "Zoé", "Élom", "Kodjo"])
        self.assertEqual(names('&radius=5'), ["Élom", "Yao", "Zoé"])
        self.assertEqual(self.get(self.driver, url + '&radius=5')['count'], 3)
        # Un rayon sans position connue est ignoré
        self.assertEqual(self.get(self.driver, reverse('mechanic_directory') + '?radius=5')['count'], 6)
