import React from 'react';
import { FaStar } from 'react-icons/fa6';
import { dateTime, usePagedList } from './shared';
import { Field, ListPage, Row } from './ui';

interface Review {
  id: number;
  rating: number;
  comment: string | null;
  created_at: string;
  client_name: string;
  mechanic_name: string;
}

const AdminReviews: React.FC = () => {
  const list = usePagedList<Review>('/admin/reviews/');

  return (
    <ListPage title="Avis" subtitle="Notes et commentaires laissés par les clients." list={list} empty="Aucun avis pour le moment.">
      {(r) => (
        <Row
          key={r.id}
          title={r.mechanic_name}
          badge={
            <span className="flex shrink-0 gap-0.5" role="img" aria-label={`${r.rating} sur 5`}>
              {[1, 2, 3, 4, 5].map((n) => (
                <FaStar key={n} aria-hidden="true" className={n <= r.rating ? 'text-amber-400' : 'text-slate-300 dark:text-slate-600'} />
              ))}
            </span>
          }
        >
          <Field label="Client">{r.client_name}</Field>
          <Field label="Date">{dateTime(r.created_at)}</Field>
          <div className="sm:col-span-2">
            <Field label="Commentaire">{r.comment}</Field>
          </div>
        </Row>
      )}
    </ListPage>
  );
};

export default AdminReviews;
