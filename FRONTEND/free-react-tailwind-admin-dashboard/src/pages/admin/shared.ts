import { useCallback, useEffect, useState } from 'react';
import api from '../../services/api';
import { PER_PAGE } from '../../hooks/usePaged';

const MECHANIC_ROLES = ['MECANICIEN', 'MECHANIC'];

export const money = (value: number | string) => `${Number(value).toLocaleString('fr-FR')} FCFA`;

export const dateTime = (value: string) =>
  new Date(value).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' });

export const roleLabel = (role: string) =>
  MECHANIC_ROLES.includes(role) ? 'Mécanicien' : role === 'ADMINISTRATEUR' ? 'Administrateur' : 'Usager';

export type Tone = 'green' | 'amber' | 'indigo' | 'rose' | 'slate';

export const BREAKDOWN_STATUS: Record<string, { label: string; tone: Tone }> = {
  PENDING: { label: 'En attente', tone: 'amber' },
  ACCEPTED: { label: 'Acceptée', tone: 'indigo' },
  IN_PROGRESS: { label: 'En cours', tone: 'indigo' },
  COMPLETED: { label: 'Terminée', tone: 'green' },
  CANCELLED: { label: 'Annulée', tone: 'rose' },
};

export const PAYMENT_STATUS: Record<string, { label: string; tone: Tone }> = {
  PENDING: { label: 'En attente', tone: 'amber' },
  HELD_IN_ESCROW: { label: 'Sous séquestre', tone: 'indigo' },
  RELEASED: { label: 'Reçu', tone: 'green' },
  REFUNDED: { label: 'Remboursé', tone: 'slate' },
  FAILED: { label: 'Échoué', tone: 'rose' },
};

/** Messages d'erreur du serveur, quel que soit leur format ({error}, {detail}, champs ou liste) */
export const serverErrors = (error: unknown): Record<string, string> => {
  const data = (error as { response?: { data?: unknown } })?.response?.data;
  const text = (value: unknown) => (Array.isArray(value) ? value.join(' ') : String(value));
  if (Array.isArray(data)) return { error: text(data) };
  if (data && typeof data === 'object') {
    return Object.fromEntries(Object.entries(data).map(([key, value]) => [key, text(value)]));
  }
  return { error: 'Action impossible. Vérifiez votre connexion puis réessayez.' };
};

export const errorText = (error: unknown) => Object.values(serverErrors(error)).join(' ');

/** Liste paginée avec recherche et filtres, rechargée à chaque changement */
export function usePagedList<T>(url: string, filters: Record<string, string> = {}) {
  const [items, setItems] = useState<T[]>([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);
  const filterKey = JSON.stringify(filters);

  // La recherche part après une courte pause dans la saisie
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const params = { ...(JSON.parse(filterKey) as Record<string, string>), page, ...(query ? { search: query } : {}) };
        const res = await api.get<{ count: number; results: T[] }>(url, { params });
        if (cancelled) return;
        setItems(res.data.results);
        setCount(res.data.count);
        setError('');
      } catch (err) {
        if (cancelled) return;
        // La dernière page a disparu (élément retiré du filtre) : retour au début
        if ((err as { response?: { status?: number } }).response?.status === 404 && page > 1) {
          setPage(1);
        } else {
          setError(errorText(err));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [url, filterKey, page, query, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const resetPage = useCallback(() => setPage(1), []);

  return {
    items, count, page, setPage, resetPage, search, setSearch, loading, error, reload,
    totalPages: Math.max(1, Math.ceil(count / PER_PAGE)),
  };
}
