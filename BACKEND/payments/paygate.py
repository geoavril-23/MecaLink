import requests
from django.conf import settings

def initiate_paygate_payment(payment, phone_number, network):
    """Initiates a PayGate mobile payment (T-Money/Flooz)."""
    payload = {
        'auth_token': settings.PAYGATE_API_KEY,
        'phone_number': phone_number,
        'amount': float(payment.total_amount),
        'description': f"Depannage MecaLink #{payment.breakdown.id}",
        'identifier': str(payment.id),
        'network': network
    }

    if not getattr(settings, 'PAYGATE_LIVE_MODE', True):
        return {'status': 0, 'tx_reference': f"MOCK_TX_{payment.id}"}

    try:
        response = requests.post(
            getattr(settings, 'PAYGATE_INITIATE_URL', 'https://paygateglobal.com/api/v1/pay'),
            json=payload,
            headers={'Content-Type': 'application/json'},
            timeout=15
        )
        return response.json()
    except Exception as e:
        return {'status': -1, 'error': str(e)}


def verify_paygate_payment(payment):
    """
    Demande à PayGate l'état de la transaction enregistrée sur ce paiement.
    Retourne la réponse si PayGate confirme le succès, False sinon,
    et None si la vérification n'a pas pu être faite.
    """
    tx_reference = payment.paygate_tx_reference
    if not getattr(settings, 'PAYGATE_LIVE_MODE', True):
        return {'status': 0, 'tx_reference': tx_reference}

    try:
        response = requests.post(
            getattr(settings, 'PAYGATE_VERIFY_URL', 'https://paygateglobal.com/api/v1/status'),
            json={'auth_token': settings.PAYGATE_API_KEY, 'tx_reference': tx_reference},
            headers={'Content-Type': 'application/json'},
            timeout=15
        )
        response.raise_for_status()
        data = response.json()
    except (requests.RequestException, ValueError):
        return None

    if not isinstance(data, dict) or str(data.get('status')) != '0':
        return False
    # Une réponse concernant une autre transaction est refusée
    if str(data.get('tx_reference', tx_reference)) != str(tx_reference):
        return False
    return data
