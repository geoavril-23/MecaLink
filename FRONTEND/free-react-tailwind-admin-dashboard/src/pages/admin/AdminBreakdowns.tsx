import React, { useState } from 'react';
import api from '../../services/api';
import MapLinks from '../../components/common/MapLinks';
import { BREAKDOWN_STATUS, dateTime, errorText, usePagedList } from './shared';
import { Alert, Button, Field, Filters, ListPage, Pill, Row } from './ui';

interface Breakdown {
  id: number;
  registration_number: string;
  description: string;
  status: string;
  created_at: string;
  latitude: number;
  longitude: number;
  client_name: string;
  client_phone: string | null;
  mechanic_name: string | null;
}

const AdminBreakdowns: React.FC = () => {
  const [state, setState] = useState('');
  const [open, setOpen] = useState<number | null>(null);
  const [error, setError] = useState('');
  const list = usePagedList<Breakdown>('/admin/breakdowns/', state ? { status: state } : {});

  const cancel = async (b: Breakdown) => {
    if (!window.confirm(`Annuler la panne ${b.registration_number || `#${b.id}`} de ${b.client_name} ?`)) return;
    setError('');
    try {
      await api.post(`/breakdowns/${b.id}/cancel/`);
      list.reload();
    } catch (err) {
      setError(errorText(err));
    }
  };

  return (
    <ListPage
      title="Pannes"
      subtitle="Toutes les demandes de dépannage."
      list={list}
      empty="Aucune panne trouvée."
      notice={error && <Alert>{error}</Alert>}
      filters={
        <Filters label="État" value={state} onChange={(v) => { setState(v); list.resetPage(); }}
          options={[['', 'Toutes'], ...Object.entries(BREAKDOWN_STATUS).map(([code, s]) => [code, s.label] as [string, string])]} />
      }
    >
      {(b) => (
        <Row
          key={b.id}
          title={b.registration_number || `Panne #${b.id}`}
          badge={<Pill tone={BREAKDOWN_STATUS[b.status]?.tone ?? 'slate'}>{BREAKDOWN_STATUS[b.status]?.label ?? b.status}</Pill>}
          actions={
            <>
              <Button aria-expanded={open === b.id} onClick={() => setOpen(open === b.id ? null : b.id)}>
                {open === b.id ? 'Masquer le détail' : 'Voir le détail'}
              </Button>
              {!['COMPLETED', 'CANCELLED'].includes(b.status) && (
                <Button variant="danger" onClick={() => cancel(b)}>Annuler la panne</Button>
              )}
            </>
          }
        >
          <Field label="Client">{b.client_name}</Field>
          <Field label="Téléphone du client">{b.client_phone}</Field>
          <Field label="Mécanicien">{b.mechanic_name ?? 'Non attribué'}</Field>
          <Field label="Déclarée le">{dateTime(b.created_at)}</Field>
          {open === b.id && (
            <div className="space-y-3 sm:col-span-2 xl:col-span-4">
              <Field label="Description">{b.description}</Field>
              <MapLinks name={b.client_name} latitude={b.latitude} longitude={b.longitude} />
            </div>
          )}
        </Row>
      )}
    </ListPage>
  );
};

export default AdminBreakdowns;
