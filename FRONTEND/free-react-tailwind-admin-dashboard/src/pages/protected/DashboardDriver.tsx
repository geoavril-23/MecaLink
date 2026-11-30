import { FaRegCalendarDays } from "react-icons/fa6";
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';

interface DriverBreakdown {
  id: number;
  status: string;
  registration_number?: string;
  description?: string;
  created_at?: string;
}

const STATUS_LABELS: Record<string, { label: string; badgeClass: string }> = {
  PENDING: { label: 'En attente', badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800' },
  ACCEPTED: { label: 'Acceptée', badgeClass: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800' },
  IN_PROGRESS: { label: 'En cours', badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-300 dark:bg-indigo-900/60 dark:text-indigo-200 dark:border-indigo-700' },
  COMPLETED: { label: 'Terminée', badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800' },
  CANCELLED: { label: 'Annulée', badgeClass: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800' },
};

const DashboardDriver: React.FC = () => {
  const [driverBreakdowns, setDriverBreakdowns] = useState<DriverBreakdown[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchBreakdowns = async () => {
      try {
        setLoading(true);
        const res = await api.get('/breakdowns/');
        const data = Array.isArray(res.data) ? res.data : [];
        setDriverBreakdowns(data);
      } catch (err) {
        console.error('Erreur chargement demandes conducteur:', err);
        setError('Impossible de charger vos demandes de dépannage.');
      } finally {
        setLoading(false);
      }
    };

    fetchBreakdowns();
  }, []);

  return (
    <div className="min-h-screen space-y-6 sm:p-4 lg:p-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Tableau de bord</h1>
        <Link
          to="/app/report-breakdown"
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-full font-bold transition shadow-md shadow-indigo-600/20"
        >
          Signaler une panne
        </Link>
      </div>

      <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-200">Suivi des demandes</h2>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 bg-slate-200 dark:bg-slate-700 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : driverBreakdowns.length === 0 ? (
        <div className="bg-white dark:bg-slate-800 p-8 rounded-2xl border border-slate-200 dark:border-slate-700 text-center text-slate-500 dark:text-slate-400">
          Aucune demande de dépannage en cours.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2 xl:grid-cols-3">
          {driverBreakdowns.map((b, index) => {
            const statusInfo = STATUS_LABELS[b.status] || {
              label: b.status,
              badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
            };
            return (
              <div
                key={b.id}
                style={{ animationDelay: `${index * 100}ms` }}
                className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 transition duration-300 hover:border-indigo-300 hover:shadow-lg motion-safe:animate-card-in motion-safe:hover:-translate-y-1 dark:hover:border-indigo-500"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <h3 className="font-bold text-slate-900 dark:text-white truncate">
                    {b.registration_number || 'Véhicule'}
                  </h3>
                  <span className={`px-2.5 py-0.5 text-xs font-bold rounded-full border ${statusInfo.badgeClass}`}>
                    {statusInfo.label}
                  </span>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2">
                  {b.description || 'Demande d’assistance'}
                </p>
                {b.created_at && (
                  <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                    <FaRegCalendarDays aria-hidden="true" className="inline-block shrink-0 align-[-0.125em]" />{' '}
                    {new Date(b.created_at).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default DashboardDriver;
