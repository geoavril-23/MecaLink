from django.db.models import Q
from django.utils import timezone
from rest_framework import viewsets, status
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from .models import Payment
from .serializers import PaymentSerializer
from .paygate import (
    CANCELLED, EXPIRED, IN_PROGRESS, PAID,
    fetch_paygate_status, initiate_paygate_payment, paygate_state, verify_paygate_payment
)

def apply_confirmation(payment, confirmation):
    """
    Enregistre un paiement confirmé par PayGate. Si l'intervention est terminée,
    le paiement la clôt ; sinon l'argent reste sous séquestre.
    """
    completed = payment.breakdown.status == 'COMPLETED'
    # Mise à jour conditionnelle : deux confirmations simultanées ne s'écrasent pas
    Payment.objects.filter(pk=payment.pk, status='PENDING').update(
        status='RELEASED' if completed else 'HELD_IN_ESCROW',
        transaction_reference=str(
            confirmation.get('payment_reference') or payment.paygate_tx_reference
        )[:100],
        updated_at=timezone.now()
    )
    payment.refresh_from_db()


class PaymentViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Lecture seule : un paiement est créé avec la panne et n'évolue que par les actions ci-dessous.
    """
    serializer_class = PaymentSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        payments = Payment.objects.select_related('breakdown', 'user').order_by('-created_at', '-id')
        if user.is_staff:
            return payments
        # Le client voit ses paiements, le mécanicien ceux de ses propres interventions
        return payments.filter(Q(user=user) | Q(breakdown__mechanic=user))

    @action(detail=True, methods=['post'], url_path='initiate')
    def initiate(self, request, pk=None):
        payment = self.get_object()

        if request.user != payment.user and not request.user.is_staff:
            return Response(
                {"error": "Seul le client concerné peut lancer ce paiement."},
                status=status.HTTP_403_FORBIDDEN
            )

        if payment.status != 'PENDING':
            return Response(
                {"error": "Ce paiement a déjà été effectué ou clôturé."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if payment.breakdown.status != 'COMPLETED':
            return Response(
                {"error": "Le paiement se fait une fois l'intervention terminée."},
                status=status.HTTP_400_BAD_REQUEST
            )

        phone_number = request.data.get('phone_number')
        network = request.data.get('network')

        if not phone_number or not network:
            return Response(
                {"error": "Veuillez fournir un numéro de téléphone ('phone_number') et le réseau ('network': TMONEY ou FLOOZ)."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if network not in ['TMONEY', 'FLOOZ']:
            return Response(
                {"error": "Le réseau doit être TMONEY ou FLOOZ."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Une nouvelle demande n'est permise que si la précédente a expiré ou été annulée
        if payment.paygate_tx_reference:
            previous = fetch_paygate_status(payment)
            state = paygate_state(payment, previous) if previous is not None else None
            if state == PAID:
                apply_confirmation(payment, previous)
                return Response({"error": "Ce paiement a déjà été effectué."}, status=status.HTTP_400_BAD_REQUEST)
            if state == IN_PROGRESS:
                return Response(
                    {"error": "Une demande est déjà en cours : validez-la sur votre téléphone."},
                    status=status.HTTP_400_BAD_REQUEST
                )
            if state not in (EXPIRED, CANCELLED):
                return Response(
                    {"error": "Impossible de vérifier la demande précédente. Réessayez dans quelques instants."},
                    status=status.HTTP_502_BAD_GATEWAY
                )

        # Enregistre le numéro et le réseau sans modifier le statut (qui reste PENDING)
        payment.phone_number = phone_number
        payment.network = network
        payment.save()

        # Déclenche l'API PayGate v1
        paygate_res = initiate_paygate_payment(payment, phone_number, network)

        if str(paygate_res.get('status')) != '0' or not paygate_res.get('tx_reference'):
            reason = paygate_res.get('error_message') or f"demande refusée (code {paygate_res.get('status')})."
            return Response({"error": f"PayGate : {reason}"}, status=status.HTTP_400_BAD_REQUEST)

        payment.paygate_tx_reference = paygate_res.get('tx_reference')
        payment.save()

        serializer = self.get_serializer(payment)
        return Response(
            {
                "message": "Demande de paiement PayGate envoyée avec succès.",
                "paygate_response": paygate_res,
                "payment": serializer.data
            },
            status=status.HTTP_200_OK
        )

    @action(detail=True, methods=['post'], url_path='check')
    def check(self, request, pk=None):
        """
        Le client demande où en est son paiement : PayGate est interrogé directement,
        sans attendre sa notification.
        """
        payment = self.get_object()

        if request.user != payment.user and not request.user.is_staff:
            return Response(
                {"error": "Seul le client concerné peut vérifier ce paiement."},
                status=status.HTTP_403_FORBIDDEN
            )

        message = ''
        if payment.status == 'PENDING' and payment.paygate_tx_reference:
            answer = fetch_paygate_status(payment)
            if answer is None:
                return Response(
                    {"error": "Vérification auprès de PayGate impossible pour le moment."},
                    status=status.HTTP_502_BAD_GATEWAY
                )
            state = paygate_state(payment, answer)
            if state == PAID:
                apply_confirmation(payment, answer)
            else:
                message = {
                    IN_PROGRESS: "Paiement en cours : validez-le sur votre téléphone.",
                    EXPIRED: "La demande a expiré : relancez le paiement.",
                    CANCELLED: "Le paiement a été annulé : relancez-le.",
                }.get(state, "PayGate n'a pas encore confirmé ce paiement.")

        return Response({**self.get_serializer(payment).data, "message": message}, status=status.HTTP_200_OK)

    @action(detail=True, methods=['post'], url_path='confirm-release')
    def confirm_release(self, request, pk=None):
        payment = self.get_object()

        # Seul le client propriétaire du paiement ou un admin peut libérer les fonds
        if request.user != payment.user and not request.user.is_staff:
            return Response(
                {"error": "Seul le client ayant effectué la demande peut libérer les fonds."},
                status=status.HTTP_403_FORBIDDEN
            )

        breakdown = payment.breakdown

        if breakdown.status != 'COMPLETED':
            return Response(
                {"error": f"La libération des fonds requiert le statut COMPLETED pour la panne. Statut actuel: '{breakdown.status}'."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if payment.status != 'HELD_IN_ESCROW':
            return Response(
                {"error": f"Seul un paiement sous séquestre (HELD_IN_ESCROW) peut être libéré. Statut actuel: '{payment.status}'."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Transfert 90% au mécanicien, conserve 10% pour la plateforme MecaLink
        payment.status = 'RELEASED'
        payment.save()

        serializer = self.get_serializer(payment)
        return Response(
            {
                "message": f"Fonds libérés avec succès ! Payout mécanicien: {payment.mechanic_payout} XOF (90%), Commission plateforme MecaLink: {payment.platform_commission} XOF (10%).",
                "payment": serializer.data
            },
            status=status.HTTP_200_OK
        )


@api_view(['POST'])
@permission_classes([AllowAny])
def paygate_webhook(request):
    """
    Notification envoyée par PayGate Global après un paiement.
    L'adresse est publique : son contenu n'est jamais cru. Il sert seulement à savoir
    quel paiement revérifier auprès de PayGate.
    """
    identifier = str(request.data.get('identifier') or '').strip()
    if not identifier:
        return Response({"error": "Paramètre 'identifier' manquant."}, status=status.HTTP_400_BAD_REQUEST)

    # Identifiant envoyé à PayGate : « numéro du paiement-horodatage »
    number = identifier.split('-', 1)[0]
    payment = Payment.objects.filter(id=int(number)).first() if number.isdecimal() else None
    if payment is None:
        return Response({"error": "Paiement introuvable."}, status=status.HTTP_404_NOT_FOUND)

    def answer(message):
        return Response({"message": message, "payment_id": payment.id, "status": payment.status})

    if payment.status != 'PENDING':
        return answer("Paiement déjà traité.")

    if not payment.paygate_tx_reference:
        return Response(
            {"error": "Aucune demande de paiement n'a été envoyée pour ce paiement."},
            status=status.HTTP_400_BAD_REQUEST
        )

    confirmation = verify_paygate_payment(payment)
    if confirmation is None:
        # Code d'erreur pour que la notification puisse être renvoyée plus tard
        return Response(
            {"error": "Vérification auprès de PayGate impossible pour le moment."},
            status=status.HTTP_502_BAD_GATEWAY
        )
    if not confirmation:
        return answer("PayGate n'a pas confirmé ce paiement.")

    apply_confirmation(payment, confirmation)
    return answer("Paiement confirmé par PayGate.")
