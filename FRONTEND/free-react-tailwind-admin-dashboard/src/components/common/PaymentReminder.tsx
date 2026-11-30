import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LuWallet } from 'react-icons/lu';
import api from '../../services/api';

interface DueBreakdown {
  id: number;
  client: number;
  status: string;
  registration_number?: string;
  payment?: { status: string; total_amount: number } | null;
}

const REFRESH_MS = 15000;

/** Demande au client de payer dès qu'une de ses interventions est terminée */
const PaymentReminder: React.FC<{ userId: number }> = ({ userId }) => {
  const [due, setDue] = useState<DueBreakdown[]>([]);
  const { pathname } = useLocation();

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await api.get<DueBreakdown[]>('/breakdowns/');
        if (cancelled || !Array.isArray(res.data)) return;
        setDue(
          res.data.filter((b) => b.client === userId && b.status === 'COMPLETED' && b.payment?.status === 'PENDING'),
        );
      } catch {
        // Réseau indisponible : on garde le dernier rappel affiché
      }
    };
    load();
    const timer = window.setInterval(load, REFRESH_MS);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [userId, pathname]);

  // L'historique affiche déjà le formulaire de paiement
  if (due.length === 0 || pathname === '/app/history') return null;

  const first = due[0];

  return (
    <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-rose-200 bg-rose-50 px-5 py-4 dark:border-rose-800 dark:bg-rose-950/40">
      <div className="text-sm text-slate-700 dark:text-slate-200">
        <p className="font-bold">
          Intervention terminée : veuillez payer {first.payment?.total_amount.toLocaleString('fr-FR')} FCFA
        </p>
        <p>
          {first.registration_number || 'Votre véhicule'}
          {due.length > 1 && ` · ${due.length} paiements à effectuer`}
        </p>
      </div>
      <Link to="/app/history" className="flex items-center gap-2 rounded-full bg-indigo-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-indigo-700">
        <LuWallet aria-hidden="true" /> Payer maintenant
      </Link>
    </div>
  );
};

export default PaymentReminder;
