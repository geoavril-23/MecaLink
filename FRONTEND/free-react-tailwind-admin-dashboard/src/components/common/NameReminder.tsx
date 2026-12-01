import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LuUser } from 'react-icons/lu';
import { useAuth } from '../../context/AuthContext';
import { displayName, NO_NAME } from '../../utils/names';

/** Invite à compléter son nom, affiché aux autres à la place de l'adresse e-mail */
const NameReminder: React.FC = () => {
  const { user } = useAuth();
  const { pathname } = useLocation();

  if (!user || displayName(user.full_name) !== NO_NAME || pathname === '/app/profile') return null;

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-amber-200 bg-amber-50 px-5 py-4 dark:border-amber-800 dark:bg-amber-950/40">
      <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
        Ajoutez votre prénom et votre nom pour être reconnu sur la plateforme.
      </p>
      <Link to="/app/profile" className="flex items-center gap-2 rounded-full bg-indigo-600 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-700">
        <LuUser aria-hidden="true" /> Compléter mon profil
      </Link>
    </div>
  );
};

export default NameReminder;
