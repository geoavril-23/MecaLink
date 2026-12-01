import React, { useState } from 'react';
import api from '../../services/api';
import { dateTime, errorText, money, PAYMENT_STATUS, usePagedList } from './shared';
import { Alert, Button, Field, Filters, ListPage, Modal, Pill, Row, TextInput } from './ui';

interface Payment {
  id: number;
  breakdown_id: number;
  registration_number: string;
  client_name: string;
  mechanic_name: string | null;
  mechanic_phone: string | null;
  total_amount: string;
  platform_commission: string;
  mechanic_payout: string;
  status: string;
  network: string | null;
  requested: boolean;
  transaction_reference: string | null;
  payout_at: string | null;
  payout_reference: string | null;
}

const NETWORKS: Record<string, string> = { FLOOZ: 'Flooz (Moov Money)', TMONEY: 'Mixx by Yas' };

const AdminPayments: React.FC = () => {
  const [state, setState] = useState('');
  const [payout, setPayout] = useState<Payment | null>(null);
  const [reference, setReference] = useState('');
  const [modalError, setModalError] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const list = usePagedList<Payment>('/admin/payments/', state ? { status: state } : {});

  const check = async (p: Payment) => {
    setMessage('');
    setError('');
    setBusy(true);
    try {
      const res = await api.post<{ status: string; message: string }>(`/payments/${p.id}/check/`);
      setMessage(res.data.status === 'PENDING' ? res.data.message || 'Paiement pas encore confirmé.' : 'Paiement confirmé par PayGate.');
      list.reload();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  const openPayout = (p: Payment) => {
    setPayout(p);
    setReference('');
    setModalError('');
  };

  const savePayout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payout) return;
    setBusy(true);
    setModalError('');
    try {
      await api.post(`/admin/payments/${payout.id}/payout/`, { reference });
      setPayout(null);
      setMessage('Reversement enregistré.');
      list.reload();
    } catch (err) {
      setModalError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <ListPage
        title="Paiements"
        subtitle="Argent reçu des clients et part à reverser aux mécaniciens."
        list={list}
        empty="Aucun paiement trouvé."
        notice={
          <>
            {message && <Alert tone="success">{message}</Alert>}
            {error && <Alert>{error}</Alert>}
          </>
        }
        filters={
          <Filters label="État" value={state} onChange={(v) => { setState(v); list.resetPage(); }}
            options={[['', 'Tous'], ['PENDING', 'En attente'], ['RELEASED', 'Reçus'], ['TO_PAY_OUT', 'À reverser']]} />
        }
      >
        {(p) => {
          const canCheck = p.status === 'PENDING' && p.requested;
          const canPayOut = p.status === 'RELEASED' && !p.payout_at;
          return (
            <Row
              key={p.id}
              title={`${p.registration_number || `Panne #${p.breakdown_id}`} · ${money(p.total_amount)}`}
              badge={<Pill tone={PAYMENT_STATUS[p.status]?.tone ?? 'slate'}>{PAYMENT_STATUS[p.status]?.label ?? p.status}</Pill>}
              actions={
                (canCheck || canPayOut) && (
                  <>
                    {canCheck && <Button disabled={busy} onClick={() => check(p)}>Vérifier auprès de PayGate</Button>}
                    {canPayOut && <Button variant="primary" onClick={() => openPayout(p)}>Marquer comme reversé</Button>}
                  </>
                )
              }
            >
              <Field label="Client">{p.client_name}</Field>
              <Field label="Mécanicien">{[p.mechanic_name, p.mechanic_phone].filter(Boolean).join(' · ')}</Field>
              <Field label="Commission (10 %)">{money(p.platform_commission)}</Field>
              <Field label="Part du mécanicien">{money(p.mechanic_payout)}</Field>
              <Field label="Réseau">{p.network ? NETWORKS[p.network] ?? p.network : ''}</Field>
              <Field label="Référence du paiement">{p.transaction_reference}</Field>
              <Field label="Reversement">
                {p.payout_at ? `${dateTime(p.payout_at)} · ${p.payout_reference}` : p.status === 'RELEASED' ? 'À faire' : ''}
              </Field>
            </Row>
          );
        }}
      </ListPage>

      {payout && (
        <Modal title="Marquer comme reversé" onClose={() => setPayout(null)}>
          <form onSubmit={savePayout} className="space-y-4">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Envoyez d’abord <strong>{money(payout.mechanic_payout)}</strong> à {payout.mechanic_name ?? 'ce mécanicien'}
              {payout.mechanic_phone ? ` (${payout.mechanic_phone})` : ''}, puis notez ici la référence de l’envoi.
              Cette action n’envoie pas d’argent et ne peut pas être annulée.
            </p>
            <TextInput label="Référence de l’envoi" required maxLength={100} value={reference} onChange={(e) => setReference(e.target.value)} />
            {modalError && <Alert>{modalError}</Alert>}
            <div className="flex justify-end gap-2">
              <Button onClick={() => setPayout(null)}>Annuler</Button>
              <Button type="submit" variant="primary" disabled={busy}>Confirmer</Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
};

export default AdminPayments;
