import React from 'react';
import { LuClipboardList, LuUsers, LuWallet, LuWrench } from 'react-icons/lu';
import { useAuth } from '../../context/AuthContext';

const upcoming = [
  { Icon: LuUsers, title: 'Utilisateurs', text: 'Rechercher, désactiver et réactiver les comptes.' },
  { Icon: LuWrench, title: 'Mécaniciens', text: 'Créer et gérer les comptes mécaniciens.' },
  { Icon: LuClipboardList, title: 'Pannes', text: 'Suivre les demandes de dépannage.' },
  { Icon: LuWallet, title: 'Paiements et avis', text: 'Suivre l’argent encaissé et les notes.' },
];

const AdminHome: React.FC = () => {
  const { user } = useAuth();

  return (
    <div className="space-y-6 sm:p-4 lg:p-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Administration</h1>
        <p className="mt-1 text-sm text-slate-500 [overflow-wrap:anywhere] dark:text-slate-400">
          Bienvenue {user?.full_name || user?.username}. Ces rubriques arrivent dans les prochaines étapes.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2">
        {upcoming.map(({ Icon, title, text }) => (
          <article key={title} className="flex items-start gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-700 dark:bg-slate-800">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-xl text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300">
              <Icon aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="font-bold text-slate-900 dark:text-white">{title}</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{text}</p>
              <span className="mt-3 inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-500 dark:bg-slate-700 dark:text-slate-300">
                Bientôt
              </span>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};

export default AdminHome;
