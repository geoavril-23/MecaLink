import React, { useState } from 'react';
import { LuPencil } from 'react-icons/lu';
import api from '../../services/api';
import { useAuth, User } from '../../context/AuthContext';
import { displayName, NO_NAME } from '../../utils/names';

const input = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white';

/** Prénom et nom, modifiables depuis le profil */
const NameField: React.FC = () => {
  const { user, updateUser } = useAuth();
  const [editing, setEditing] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const open = () => {
    setFirstName(user?.first_name ?? '');
    setLastName(user?.last_name ?? '');
    setError('');
    setEditing(true);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim()) {
      setError('Le prénom et le nom sont obligatoires.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const res = await api.patch<{ user: Partial<User> }>('/users/profile/', {
        first_name: firstName.trim(),
        last_name: lastName.trim(),
      });
      updateUser(res.data.user);
      setEditing(false);
    } catch {
      setError('Enregistrement impossible. Réessayez.');
    } finally {
      setBusy(false);
    }
  };

  const name = displayName(user?.full_name);

  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 sm:col-span-2 dark:border-slate-700 dark:bg-slate-700/40">
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Prénom et nom</span>
        {!editing && (
          <button type="button" onClick={open} className="flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400">
            <LuPencil aria-hidden="true" /> {name === NO_NAME ? 'Ajouter' : 'Modifier'}
          </button>
        )}
      </div>

      {editing ? (
        <form onSubmit={save} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <input aria-label="Prénom" placeholder="Prénom" autoComplete="given-name" maxLength={150} value={firstName} onChange={(e) => setFirstName(e.target.value)} className={input} />
          <input aria-label="Nom" placeholder="Nom" autoComplete="family-name" maxLength={150} value={lastName} onChange={(e) => setLastName(e.target.value)} className={input} />
          {error && <p role="alert" className="text-xs font-medium text-rose-500 sm:col-span-2">{error}</p>}
          <div className="flex gap-2 sm:col-span-2">
            <button type="submit" disabled={busy} className="rounded-full bg-indigo-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-50">
              {busy ? 'Enregistrement…' : 'Enregistrer'}
            </button>
            <button type="button" onClick={() => setEditing(false)} className="rounded-full px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300">
              Annuler
            </button>
          </div>
        </form>
      ) : (
        <p className="text-sm font-semibold text-slate-800 [overflow-wrap:anywhere] dark:text-white">{name}</p>
      )}
    </div>
  );
};

export default NameField;
