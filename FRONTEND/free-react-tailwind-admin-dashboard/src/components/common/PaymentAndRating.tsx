import React, { useState } from 'react';
import { FaStar } from 'react-icons/fa6';
import { LuCheck, LuRefreshCw, LuWallet } from 'react-icons/lu';
import api from '../../services/api';

export interface PaymentInfo {
  id: number;
  status: 'PENDING' | 'HELD_IN_ESCROW' | 'RELEASED' | 'REFUNDED' | 'FAILED';
  total_amount: number;
  requested: boolean;
}

interface Props {
  breakdownId: number;
  breakdownStatus: string;
  payment: PaymentInfo;
  rating: number | null;
  /** Recharge l'historique après une action */
  onChange: () => Promise<void>;
}

const primary = 'flex items-center gap-2 rounded-full bg-indigo-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:opacity-50';
const secondary = 'flex items-center gap-2 text-sm font-semibold text-indigo-600 disabled:opacity-50 dark:text-indigo-400';
const field = 'w-full sm:w-auto rounded-full border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 dark:border-gray-600 dark:bg-gray-700 dark:text-white';
const note = 'text-sm text-gray-600 dark:text-gray-300';

const NETWORKS = [
  { value: 'FLOOZ', label: 'Flooz (Moov Money)' },
  { value: 'TMONEY', label: 'Mixx by Yas (T-Money)' },
];

const Stars: React.FC<{ value: number; onSelect?: (n: number) => void }> = ({ value, onSelect }) => (
  <div className="flex gap-1" role={onSelect ? undefined : 'img'} aria-label={onSelect ? undefined : `${value} sur 5`}>
    {[1, 2, 3, 4, 5].map((n) => {
      const star = <FaStar aria-hidden="true" className={n <= value ? 'text-amber-400' : 'text-gray-300 dark:text-gray-600'} />;
      return onSelect ? (
        <button key={n} type="button" onClick={() => onSelect(n)} aria-label={`${n} étoile${n > 1 ? 's' : ''}`} aria-pressed={n === value} className="text-2xl">
          {star}
        </button>
      ) : (
        <span key={n}>{star}</span>
      );
    })}
  </div>
);

/** Parcours du client une fois l'intervention terminée : payer, puis donner son avis. */
const PaymentAndRating: React.FC<Props> = ({ breakdownId, breakdownStatus, payment, rating, onChange }) => {
  const [network, setNetwork] = useState('');
  const [phone, setPhone] = useState('');
  const [resend, setResend] = useState(false);
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const completed = breakdownStatus === 'COMPLETED';
  const amount = `${payment.total_amount.toLocaleString('fr-FR')} FCFA`;

  const run = async (action: () => Promise<void>, fallback: string) => {
    setBusy(true);
    setError('');
    try {
      await action();
      await onChange();
    } catch (err) {
      const { response, message } = err as { response?: { data?: { error?: string } }; message?: string };
      setError(response ? response.data?.error || fallback : message || fallback);
    } finally {
      setBusy(false);
    }
  };

  const pay = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => {
      const res = await api.post(`/payments/${payment.id}/initiate/`, { phone_number: phone.trim(), network });
      // Le serveur répond 200 même quand PayGate refuse la demande
      const status = (res.data as { paygate_response?: { status?: number } }).paygate_response?.status;
      if (status !== 0) {
        throw new Error('PayGate a refusé la demande. Vérifiez le numéro et le réseau.');
      }
      setResend(false);
    }, 'Le paiement n’a pas pu être lancé.');
  };

  const confirmWork = () => {
    if (!window.confirm(`Confirmez-vous que la panne est bien réparée ? Les ${amount} seront libérés au mécanicien.`)) return;
    run(async () => {
      await api.post(`/payments/${payment.id}/confirm-release/`);
    }, 'La confirmation a échoué.');
  };

  const checkPayment = () =>
    run(async () => {
      const res = await api.post(`/payments/${payment.id}/check/`);
      if ((res.data as { status?: string }).status === 'PENDING') {
        throw new Error('Paiement pas encore confirmé. Validez-le sur votre téléphone, puis réessayez.');
      }
    }, 'La vérification a échoué.');

  const sendRating = () =>
    run(async () => {
      await api.post('/evaluations/', { breakdown: breakdownId, rating: stars, comment: comment.trim() });
    }, 'L’avis n’a pas pu être envoyé.');

  let content: React.ReactNode;

  if (payment.status === 'PENDING' && !completed) {
    content = <p className={note}>Le paiement vous sera demandé à la fin de l’intervention.</p>;
  } else if (payment.status === 'PENDING' && payment.requested && !resend) {
    content = (
      <div className="space-y-2">
        <p className={note}>Demande de {amount} envoyée. Validez-la sur votre téléphone.</p>
        <div className="flex flex-wrap gap-4">
          <button type="button" disabled={busy} onClick={checkPayment} className={primary}>
            <LuRefreshCw aria-hidden="true" /> {busy ? 'Vérification…' : 'Vérifier mon paiement'}
          </button>
          <button type="button" onClick={() => setResend(true)} className={secondary}>
            Je n’ai rien reçu
          </button>
        </div>
      </div>
    );
  } else if (payment.status === 'PENDING') {
    content = (
      <form onSubmit={pay} className="space-y-3">
        <p className="text-sm font-bold text-gray-900 dark:text-white">Veuillez payer {amount}</p>
        {resend && <p className={note}>Renvoyez la demande seulement si vous n’avez rien reçu.</p>}
        <fieldset className="flex flex-wrap gap-2">
          <legend className={`mb-2 ${note}`}>Mode de paiement</legend>
          {NETWORKS.map(({ value, label }) => (
            <label
              key={value}
              className={`flex w-full cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition sm:w-auto ${
                network === value
                  ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                  : 'border-gray-300 text-gray-700 dark:border-gray-600 dark:text-gray-200'
              }`}
            >
              <input
                type="radio"
                name={`network-${payment.id}`}
                value={value}
                required
                checked={network === value}
                onChange={() => setNetwork(value)}
                className="accent-indigo-600"
              />
              {label}
            </label>
          ))}
        </fieldset>
        <div className="flex flex-wrap gap-2">
          <input
            required
            type="tel"
            inputMode="numeric"
            pattern="[0-9]{8}"
            title="8 chiffres, sans indicatif"
            aria-label="Numéro de paiement"
            placeholder="Numéro (8 chiffres)"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className={field}
          />
          <button type="submit" disabled={busy} className={`${primary} w-full justify-center sm:w-auto`}>
            <LuWallet aria-hidden="true" /> {busy ? 'Envoi…' : 'Payer'}
          </button>
        </div>
      </form>
    );
  } else if (payment.status === 'HELD_IN_ESCROW') {
    content = completed ? (
      <div className="space-y-2">
        <p className={note}>Paiement de {amount} reçu. Confirmez la réparation pour pouvoir donner votre avis.</p>
        <button type="button" disabled={busy} onClick={confirmWork} className={primary}>
          <LuCheck aria-hidden="true" /> La panne est bien réparée
        </button>
      </div>
    ) : (
      <p className={note}>Paiement de {amount} reçu et conservé jusqu’à la fin de l’intervention.</p>
    );
  } else if (payment.status === 'RELEASED' && rating !== null) {
    content = (
      <div className="flex items-center gap-2">
        <span className={note}>Payé · Votre avis :</span>
        <Stars value={rating} />
      </div>
    );
  } else if (payment.status === 'RELEASED' && completed) {
    content = (
      <div className="space-y-2">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
          <LuCheck aria-hidden="true" /> Paiement de {amount} effectué
        </p>
        <p className="text-sm font-bold text-gray-900 dark:text-white">Notez le mécanicien</p>
        <Stars value={stars} onSelect={setStars} />
        <textarea
          aria-label="Commentaire"
          placeholder="Commentaire (facultatif)"
          rows={2}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          className="w-full rounded-2xl border border-gray-300 bg-white p-3 text-sm text-gray-900 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
        />
        <button type="button" disabled={busy || stars === 0} onClick={sendRating} className={primary}>
          Envoyer mon avis
        </button>
      </div>
    );
  } else {
    content = <p className={note}>Paiement {payment.status === 'REFUNDED' ? 'remboursé' : payment.status === 'FAILED' ? 'échoué' : 'terminé'}.</p>;
  }

  return (
    <div className="mt-4 border-t border-gray-100 pt-4 dark:border-gray-700">
      {content}
      {error && <p role="alert" className="mt-2 text-sm text-rose-600 dark:text-rose-400">{error}</p>}
    </div>
  );
};

export default PaymentAndRating;
