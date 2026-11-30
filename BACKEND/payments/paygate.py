import logging
import time

import requests
from django.conf import settings

logger = logging.getLogger(__name__)

# Codes d'état d'un paiement (guide d'intégration PayGate, « Vérifier l'état d'un paiement »)
PAID, IN_PROGRESS, EXPIRED, CANCELLED = 0, 2, 4, 6


def _post(url, payload):
    """Envoie une requête à PayGate. Retourne le dictionnaire reçu, ou None si indisponible."""
    try:
        response = requests.post(url, json=payload, headers={'Content-Type': 'application/json'}, timeout=15)
        response.raise_for_status()
        data = response.json()
    except (requests.RequestException, ValueError) as error:
        logger.warning("PayGate injoignable : %s", type(error).__name__)
        return None
    return data if isinstance(data, dict) else None


def initiate_paygate_payment(payment, phone_number, network):
    """Initiates a PayGate mobile payment (T-Money/Flooz)."""
    if not getattr(settings, 'PAYGATE_LIVE_MODE', True):
        return {'status': 0, 'tx_reference': f"MOCK_TX_{payment.id}"}

    result = _post(getattr(settings, 'PAYGATE_INITIATE_URL', 'https://paygateglobal.com/api/v1/pay'), {
        'auth_token': settings.PAYGATE_API_KEY,
        'phone_number': phone_number,
        'amount': int(payment.total_amount),  # FCFA, sans décimales
        'description': f"Depannage MecaLink #{payment.breakdown.id}",
        # PayGate exige un identifiant unique : un nouveau à chaque tentative
        'identifier': f"{payment.id}-{int(time.time())}",
        'network': network,
    })
    if result is None:
        return {'status': -1, 'error_message': "PayGate est injoignable pour le moment."}
    if str(result.get('status')) != '0':
        logger.warning("Paiement %s refusé par PayGate : %s", payment.id, result)
    return result


def fetch_paygate_status(payment):
    """Consulte l'état de la transaction enregistrée. None si la consultation est impossible."""
    tx_reference = payment.paygate_tx_reference
    if not getattr(settings, 'PAYGATE_LIVE_MODE', True):
        return {'status': PAID, 'tx_reference': tx_reference}

    return _post(getattr(settings, 'PAYGATE_VERIFY_URL', 'https://paygateglobal.com/api/v1/status'), {
        'auth_token': settings.PAYGATE_API_KEY,
        'tx_reference': tx_reference,
    })


def paygate_state(payment, data):
    """Code d'état contenu dans la réponse, ou None si elle ne concerne pas ce paiement."""
    tx_reference = str(payment.paygate_tx_reference)
    if str(data.get('tx_reference', tx_reference)) != tx_reference:
        return None
    identifier = data.get('identifier')
    if identifier is not None and str(identifier).split('-', 1)[0] != str(payment.id):
        return None
    try:
        return int(data.get('status'))
    except (TypeError, ValueError):
        return None


def verify_paygate_payment(payment):
    """
    Demande à PayGate si le paiement a réussi.
    Retourne la réponse en cas de succès, False sinon,
    et None si la vérification n'a pas pu être faite.
    """
    data = fetch_paygate_status(payment)
    if data is None:
        return None
    return data if paygate_state(payment, data) == PAID else False
