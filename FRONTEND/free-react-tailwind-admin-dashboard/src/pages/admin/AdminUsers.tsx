import React, { useState } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { dateTime, errorText, roleLabel, usePagedList } from './shared';
import { Alert, Button, Field, Filters, ListPage, Pill, Row } from './ui';

interface Account {
  id: number;
  full_name: string;
  email: string;
  telephone: string | null;
  role: string;
  is_active: boolean;
  date_joined: string;
}

const AdminUsers: React.FC = () => {
  const { user } = useAuth();
  const [role, setRole] = useState('');
  const [active, setActive] = useState('');
  const [error, setError] = useState('');
  const list = usePagedList<Account>('/admin/users/', { ...(role && { role }), ...(active && { active }) });

  const toggle = async (account: Account) => {
    const question = account.is_active
      ? `Désactiver le compte de ${account.full_name} ? Cette personne ne pourra plus se connecter.`
      : `Réactiver le compte de ${account.full_name} ?`;
    if (!window.confirm(question)) return;
    setError('');
    try {
      await api.post(`/admin/users/${account.id}/active/`, { active: !account.is_active });
      list.reload();
    } catch (err) {
      setError(errorText(err));
    }
  };

  return (
    <ListPage
      title="Utilisateurs"
      subtitle="Tous les comptes. Un compte désactivé est conservé avec son historique."
      list={list}
      empty="Aucun compte trouvé."
      notice={error && <Alert>{error}</Alert>}
      filters={
        <div className="space-y-2">
          <Filters label="Rôle" value={role} onChange={(v) => { setRole(v); list.resetPage(); }}
            options={[['', 'Tous les rôles'], ['USAGER', 'Usagers'], ['MECANICIEN', 'Mécaniciens'], ['ADMINISTRATEUR', 'Administrateurs']]} />
          <Filters label="État" value={active} onChange={(v) => { setActive(v); list.resetPage(); }}
            options={[['', 'Tous les états'], ['true', 'Actifs'], ['false', 'Désactivés']]} />
        </div>
      }
    >
      {(account) => (
        <Row
          key={account.id}
          title={account.full_name}
          badge={<Pill tone={account.is_active ? 'green' : 'rose'}>{account.is_active ? 'Actif' : 'Désactivé'}</Pill>}
          actions={
            account.id !== user?.id && (
              <Button variant={account.is_active ? 'danger' : 'primary'} onClick={() => toggle(account)}>
                {account.is_active ? 'Désactiver' : 'Réactiver'}
              </Button>
            )
          }
        >
          <Field label="E-mail">{account.email}</Field>
          <Field label="Téléphone">{account.telephone}</Field>
          <Field label="Rôle">{roleLabel(account.role)}</Field>
          <Field label="Inscription">{dateTime(account.date_joined)}</Field>
        </Row>
      )}
    </ListPage>
  );
};

export default AdminUsers;
