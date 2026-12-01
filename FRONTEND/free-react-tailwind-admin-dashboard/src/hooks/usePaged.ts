import { useCallback, useEffect, useState } from 'react';
import api from '../services/api';

/** Même taille de page que le serveur */
export const PER_PAGE = 4;

export interface Page<T> {
  count: number;
  results: T[];
}

interface Options {
  /** Filtres envoyés au serveur */
  params?: Record<string, string | number>;
  /** Rechargement périodique, en millisecondes */
  refreshMs?: number;
  /** false : attendre avant de charger */
  enabled?: boolean;
  /** Éléments par page (4 au maximum) ; 4 par défaut */
  perPage?: number;
}

/** Liste découpée par le serveur : seule la page affichée est demandée */
export function usePaged<T>(url: string, { params = {}, refreshMs, enabled = true, perPage = PER_PAGE }: Options = {}) {
  const [items, setItems] = useState<T[]>([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [version, setVersion] = useState(0);
  const key = JSON.stringify(params);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    const load = async () => {
      try {
        const res = await api.get<Page<T>>(url, { params: { ...(JSON.parse(key) as object), page, page_size: perPage } });
        if (cancelled) return;
        setItems(res.data.results);
        setCount(res.data.count);
        setError(null);
      } catch (err) {
        if (cancelled) return;
        // La page demandée n'existe plus (la liste a raccourci) : retour au début
        if ((err as { response?: { status?: number } }).response?.status === 404 && page > 1) {
          setPage(1);
        } else {
          setError(err);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    setLoading(true);
    load();
    const timer = refreshMs ? window.setInterval(load, refreshMs) : undefined;
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [url, key, page, enabled, refreshMs, version, perPage]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const goToPage = useCallback((next: number) => {
    setPage(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return { items, count, page, setPage, goToPage, loading, error, reload, totalPages: Math.max(1, Math.ceil(count / perPage)) };
}
