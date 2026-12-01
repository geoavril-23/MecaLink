import React, { useState } from 'react';
import { LuPlus } from 'react-icons/lu';
import api from '../../services/api';
import { errorText, serverErrors, usePagedList } from './shared';
import { Alert, Button, Field, ListPage, Modal, Pill, Row, TextInput } from './ui';

interface Mechanic {
  id: number;
  full_name: string;
  first_name: string;
  last_name: string;
  telephone: string | null;
  email: string;
  specialite: string;
  garage_name: string | null;
  is_active: boolean;
  has_position: boolean;
  est_disponible: boolean;
  rating: number | null;
  missions: number;
}

const FIELDS = [
  { name: 'first_name', label: 'Prénom', type: 'text', required: true },
  { name: 'last_name', label: 'Nom', type: 'text', required: true },
  { name: 'telephone', label: 'Téléphone', type: 'tel', required: true },
  { name: 'email', label: 'Adresse e-mail', type: 'email', required: true },
  { name: 'specialite', label: 'Spécialité', type: 'text', required: true },
  { name: 'garage_name', label: 'Garage (facultatif)', type: 'text', required: false },
] as const;

/** Création (sans mécanicien) ou modification */
const MechanicForm: React.FC<{ mechanic: Mechanic | null; onClose: () => void; onSaved: (message: string) => void }> = ({ mechanic, onClose, onSaved }) => {
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries([...FIELDS.map((f) => [f.name, mechanic?.[f.name] ?? '']), ['password', '']]),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      const { password, ...details } = values;
      if (mechanic) {
        await api.patch(`/admin/mechanics/${mechanic.id}/`, details);
        onSaved('Modifications enregistrées.');
      } else {
        await api.post('/admin/mechanics/', { ...details, password });
        onSaved(`Compte créé. ${details.first_name} peut se connecter avec ${details.email}.`);
      }
    } catch (err) {
      setErrors(serverErrors(err));
    } finally {
      setBusy(false);
    }
  };

  const input = (name: string) => ({
    value: values[name],
    error: errors[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setValues((v) => ({ ...v, [name]: e.target.value })),
  });

  return (
    <Modal title={mechanic ? 'Modifier le mécanicien' : 'Nouveau mécanicien'} onClose={onClose}>
      <form onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {FIELDS.map((f) => (
          <TextInput key={f.name} label={f.label} type={f.type} required={f.required} {...input(f.name)} />
        ))}
        {!mechanic && (
          <TextInput className="sm:col-span-2" label="Mot de passe (8 caractères minimum)" type="password" autoComplete="new-password" required minLength={8} {...input('password')} />
        )}
        {(errors.error || errors.detail) && <div className="sm:col-span-2"><Alert>{errors.error || errors.detail}</Alert></div>}
        <div className="flex justify-end gap-2 sm:col-span-2">
          <Button onClick={onClose}>Annuler</Button>
          <Button type="submit" variant="primary" disabled={busy}>
            {busy ? 'Enregistrement…' : mechanic ? 'Enregistrer' : 'Créer le compte'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

const PasswordForm: React.FC<{ mechanic: Mechanic; onClose: () => void; onSaved: (message: string) => void }> = ({ mechanic, onClose, onSaved }) => {
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmation) {
      setError('Les deux mots de passe ne correspondent pas.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await api.post(`/admin/mechanics/${mechanic.id}/password/`, { password });
      onSaved(`Nouveau mot de passe enregistré pour ${mechanic.full_name}.`);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={`Nouveau mot de passe : ${mechanic.full_name}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <TextInput label="Nouveau mot de passe" type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
        <TextInput label="Confirmation" type="password" autoComplete="new-password" required value={confirmation} onChange={(e) => setConfirmation(e.target.value)} />
        {error && <Alert>{error}</Alert>}
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>Annuler</Button>
          <Button type="submit" variant="primary" disabled={busy}>Enregistrer</Button>
        </div>
      </form>
    </Modal>
  );
};

const AdminMechanics: React.FC = () => {
  const list = usePagedList<Mechanic>('/admin/mechanics/');
  const [form, setForm] = useState<{ type: 'create' } | { type: 'edit' | 'password'; mechanic: Mechanic } | null>(null);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const saved = (message: string) => {
    setForm(null);
    setError('');
    setSuccess(message);
    list.reload();
  };

  const toggle = async (mechanic: Mechanic) => {
    const question = mechanic.is_active
      ? `Désactiver ${mechanic.full_name} ? Ce mécanicien ne pourra plus se connecter et disparaîtra chez les usagers.`
      : `Réactiver ${mechanic.full_name} ?`;
    if (!window.confirm(question)) return;
    setSuccess('');
    setError('');
    try {
      await api.post(`/admin/users/${mechanic.id}/active/`, { active: !mechanic.is_active });
      list.reload();
    } catch (err) {
      setError(errorText(err));
    }
  };

  return (
    <>
      <ListPage
        title="Mécaniciens"
        subtitle="Créez et gérez les comptes des mécaniciens."
        action={
          <Button variant="primary" onClick={() => setForm({ type: 'create' })}>
            <LuPlus aria-hidden="true" /> Nouveau mécanicien
          </Button>
        }
        notice={
          <>
            {success && <Alert tone="success">{success}</Alert>}
            {error && <Alert>{error}</Alert>}
          </>
        }
        list={list}
        empty="Aucun mécanicien trouvé."
      >
        {(m) => (
          <Row
            key={m.id}
            title={m.full_name}
            badge={<Pill tone={m.is_active ? 'green' : 'rose'}>{m.is_active ? 'Actif' : 'Désactivé'}</Pill>}
            actions={
              <>
                <Button onClick={() => setForm({ type: 'edit', mechanic: m })}>Modifier</Button>
                <Button onClick={() => setForm({ type: 'password', mechanic: m })}>Mot de passe</Button>
                <Button variant={m.is_active ? 'danger' : 'primary'} onClick={() => toggle(m)}>
                  {m.is_active ? 'Désactiver' : 'Réactiver'}
                </Button>
              </>
            }
          >
            <Field label="Téléphone">{m.telephone}</Field>
            <Field label="E-mail">{m.email}</Field>
            <Field label="Spécialité">{m.specialite}</Field>
            <Field label="Garage">{m.garage_name}</Field>
            <Field label="Note">{m.rating !== null ? `${m.rating.toFixed(1)} / 5` : 'Pas encore noté'}</Field>
            <Field label="Missions terminées">{String(m.missions)}</Field>
            <Field label="Disponibilité">{m.est_disponible ? 'Disponible' : 'Indisponible'}</Field>
            <Field label="Position">{m.has_position ? 'Partagée' : 'Non partagée'}</Field>
          </Row>
        )}
      </ListPage>

      {form?.type === 'create' && <MechanicForm mechanic={null} onClose={() => setForm(null)} onSaved={saved} />}
      {form?.type === 'edit' && <MechanicForm mechanic={form.mechanic} onClose={() => setForm(null)} onSaved={saved} />}
      {form?.type === 'password' && <PasswordForm mechanic={form.mechanic} onClose={() => setForm(null)} onSaved={saved} />}
    </>
  );
};

export default AdminMechanics;
