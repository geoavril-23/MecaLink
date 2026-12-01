import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LuMail, LuPercent, LuSend, LuUser, LuWallet, LuWrench } from 'react-icons/lu';
import api from '../../services/api';
import { BREAKDOWN_STATUS, dateTime, errorText, money } from './shared';
import { Alert, card, PageTitle, Pill } from './ui';

interface Overview {
  users: Record<string, number>;
  mechanics_available: number;
  breakdowns: Record<string, number>;
  collected: number;
  commission: number;
  to_pay_out: number;
  unread_messages: number;
  recent: { id: number; registration_number: string; description: string; status: string; created_at: string; client_name: string }[];
}

const AdminOverview: React.FC = () => {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get<Overview>('/admin/overview/');
        setData(res.data);
      } catch (err) {
        setError(errorText(err));
      }
    };
    load();
  }, []);

  const stats = data
    ? [
        { label: 'Usagers actifs', value: data.users.USAGER ?? 0, to: '/app/admin/utilisateurs', Icon: LuUser },
        { label: 'Mécaniciens actifs', value: data.users.MECANICIEN ?? 0, hint: `${data.mechanics_available} disponible(s)`, to: '/app/admin/mecaniciens', Icon: LuWrench },
        { label: 'Montant encaissé', value: money(data.collected), to: '/app/admin/paiements', Icon: LuWallet },
        { label: 'Commission (10 %)', value: money(data.commission), to: '/app/admin/paiements', Icon: LuPercent },
        { label: 'À reverser aux mécaniciens', value: money(data.to_pay_out), to: '/app/admin/paiements', Icon: LuSend },
        { label: 'Messages non lus', value: data.unread_messages, to: '/app/admin/messages', Icon: LuMail },
      ]
    : [];

  return (
    <div className="space-y-6 sm:p-4 lg:p-6">
      <PageTitle title="Vue d’ensemble" subtitle="Ce qui se passe sur la plateforme." />
      {error && <Alert>{error}</Alert>}
      {!data && !error && <p className="text-sm text-slate-500">Chargement…</p>}

      {data && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {stats.map(({ label, value, hint, to, Icon }) => (
              <Link key={label} to={to} className={`${card} flex items-center gap-4 transition hover:border-indigo-300 hover:shadow-md`}>
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-xl text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300">
                  <Icon aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-bold uppercase tracking-wider text-slate-400">{label}</span>
                  <span className="block text-xl font-black text-slate-900 [overflow-wrap:anywhere] dark:text-white">{value}</span>
                  {hint && <span className="block text-xs text-slate-500">{hint}</span>}
                </span>
              </Link>
            ))}
          </div>

          <section className={card}>
            <h2 className="mb-3 font-bold text-slate-900 dark:text-white">Pannes par état</h2>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
              {Object.entries(BREAKDOWN_STATUS).map(([code, { label, tone }]) => (
                <div key={code} className="flex flex-col items-start gap-1 rounded-2xl bg-slate-50 p-3 dark:bg-slate-700/40">
                  <Pill tone={tone}>{label}</Pill>
                  <span className="text-2xl font-black text-slate-900 dark:text-white">{data.breakdowns[code] ?? 0}</span>
                </div>
              ))}
            </div>
          </section>

          <section className={card}>
            <div className="mb-2 flex items-center justify-between gap-3">
              <h2 className="font-bold text-slate-900 dark:text-white">Dernières pannes</h2>
              <Link to="/app/admin/pannes" className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">Tout voir</Link>
            </div>
            {data.recent.length === 0 ? (
              <p className="py-3 text-sm text-slate-500">Aucune panne déclarée.</p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-700">
                {data.recent.map((b) => (
                  <li key={b.id} className="flex items-start justify-between gap-3 py-3">
                    <div className="min-w-0 [overflow-wrap:anywhere]">
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{b.registration_number || `Panne #${b.id}`}</p>
                      <p className="text-xs text-slate-500">{b.client_name} · {dateTime(b.created_at)}</p>
                    </div>
                    <Pill tone={BREAKDOWN_STATUS[b.status]?.tone ?? 'slate'}>{BREAKDOWN_STATUS[b.status]?.label ?? b.status}</Pill>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
};

export default AdminOverview;
