import React, { useState } from 'react';
import { LuCheck, LuMail } from 'react-icons/lu';
import api from '../../services/api';
import { dateTime, errorText, usePagedList } from './shared';
import { Alert, Button, Field, Filters, ListPage, Pill, Row } from './ui';

interface Message {
  id: number;
  full_name: string;
  email: string;
  subject: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

const AdminMessages: React.FC = () => {
  const [unread, setUnread] = useState('');
  const [error, setError] = useState('');
  const list = usePagedList<Message>('/admin/messages/', unread ? { unread } : {});

  const markRead = async (id: number) => {
    setError('');
    try {
      await api.post(`/admin/messages/${id}/read/`);
      list.reload();
    } catch (err) {
      setError(errorText(err));
    }
  };

  return (
    <ListPage
      title="Messages"
      subtitle="Messages reçus par le formulaire de contact."
      list={list}
      empty="Aucun message."
      notice={error && <Alert>{error}</Alert>}
      filters={
        <Filters label="Lecture" value={unread} onChange={(v) => { setUnread(v); list.resetPage(); }}
          options={[['', 'Tous'], ['true', 'Non lus']]} />
      }
    >
      {(m) => (
        <Row
          key={m.id}
          title={m.subject}
          badge={<Pill tone={m.is_read ? 'slate' : 'amber'}>{m.is_read ? 'Lu' : 'Non lu'}</Pill>}
          actions={
            <>
              <a
                href={`mailto:${m.email}?subject=${encodeURIComponent(`Re : ${m.subject}`)}`}
                className="flex items-center gap-2 rounded-full bg-indigo-600 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-700"
              >
                <LuMail aria-hidden="true" /> Répondre
              </a>
              {!m.is_read && (
                <Button onClick={() => markRead(m.id)}>
                  <LuCheck aria-hidden="true" /> Marquer comme lu
                </Button>
              )}
            </>
          }
        >
          <Field label="De">{m.full_name}</Field>
          <Field label="E-mail">{m.email}</Field>
          <Field label="Reçu le">{dateTime(m.created_at)}</Field>
          <div className="whitespace-pre-line sm:col-span-2 xl:col-span-4">
            <Field label="Message">{m.message}</Field>
          </div>
        </Row>
      )}
    </ListPage>
  );
};

export default AdminMessages;
