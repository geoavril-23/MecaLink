import React, { useCallback, useEffect, useState } from 'react';
import { FaStar } from 'react-icons/fa6';
import { LuLocateFixed, LuMapPin, LuPhone, LuUsers, LuWrench } from 'react-icons/lu';
import Pagination from '../../components/common/Pagination';
import { usePaged } from '../../hooks/usePaged';
import ContactButtons from '../../components/common/ContactButtons';
import RadiusSelect from '../../components/common/RadiusSelect';
import MapLinks from '../../components/common/MapLinks';
import type { Mechanic, MechanicSort } from '../../utils/mechanics';

const RADIUS_OPTIONS = [5, 10, 25, 50];
const REFRESH_MS = 15000;

interface Position {
  lat: number;
  lon: number;
}

const NearbyMechanics: React.FC = () => {
  const [position, setPosition] = useState<Position | null>(null);
  const [locating, setLocating] = useState(true);
  const [locationError, setLocationError] = useState('');
  const [sort, setSort] = useState<MechanicSort>('all');
  const [radius, setRadius] = useState<number | null>(null);

  const locate = useCallback(() => {
    if (!navigator.geolocation) {
      setLocationError('La géolocalisation n’est pas disponible sur ce navigateur.');
      setLocating(false);
      return;
    }
    setLocating(true);
    setLocationError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPosition({ lat: pos.coords.latitude, lon: pos.coords.longitude });
        setLocating(false);
      },
      () => {
        setLocationError('Position introuvable. Autorisez la localisation pour voir les mécaniciens les plus proches.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }, []);

  useEffect(() => {
    locate();
  }, [locate]);

  // Le serveur calcule les distances, trie, filtre et découpe en pages.
  // Les mécaniciens se déplaçant, la page affichée est rafraîchie régulièrement.
  const list = usePaged<Mechanic>('/users/mechanics/', {
    params: {
      sort,
      ...(position ? { lat: position.lat, lon: position.lon } : {}),
      ...(position && radius !== null ? { radius } : {}),
    },
    refreshMs: REFRESH_MS,
  });
  const visible = list.items;
  const loading = list.loading && visible.length === 0;
  const error = list.error ? 'Impossible de charger les mécaniciens. Veuillez réessayer.' : '';

  /** « Tous » retire à la fois le tri et le filtre de rayon */
  const choose = (value: MechanicSort) => {
    setSort(value);
    if (value === 'all') setRadius(null);
    list.setPage(1);
  };
  const isSelected = (value: MechanicSort) => sort === value && (value !== 'all' || radius === null);

  const sortButton = (value: MechanicSort, label: string, icon: React.ReactNode) => (
    <button
      type="button"
      onClick={() => choose(value)}
      aria-pressed={isSelected(value)}
      className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition ${
        isSelected(value)
          ? 'bg-indigo-600 text-white shadow-sm'
          : 'bg-white text-slate-700 border border-slate-200 hover:border-indigo-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700'
      }`}
    >
      {icon}
      {label}
    </button>
  );

  return (
    <div className="space-y-6 sm:p-4 lg:p-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Mécaniciens</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Contactez un mécanicien directement ou ouvrez sa position dans votre application de cartes.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {sortButton('all', 'Tous', <LuUsers aria-hidden="true" />)}
        {sortButton('distance', 'Les plus proches', <LuMapPin aria-hidden="true" />)}
        {sortButton('rating', 'Les mieux notés', <FaStar aria-hidden="true" />)}

        <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
          Rayon
          <RadiusSelect value={radius} options={RADIUS_OPTIONS} disabled={!position} onChange={(value) => { setRadius(value); list.setPage(1); }} />
        </div>

        <button
          type="button"
          onClick={locate}
          disabled={locating}
          className="flex items-center gap-2 text-sm font-semibold text-indigo-600 disabled:opacity-50 dark:text-indigo-400"
        >
          <LuLocateFixed aria-hidden="true" className={locating ? 'animate-pulse' : ''} />
          {locating ? 'Localisation…' : 'Actualiser ma position'}
        </button>
      </div>

      {locationError && (
        <p className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-700 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
          {locationError}
        </p>
      )}
      {error && (
        <p className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-600 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-400">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Chargement des mécaniciens…</p>
      ) : visible.length === 0 && !error ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500 dark:border-slate-700 dark:bg-slate-800">
          {radius && position ? `Aucun mécanicien dans un rayon de ${radius} km.` : 'Aucun mécanicien inscrit pour le moment.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((m, index) => (
            <article
              key={m.id}
              style={{ animationDelay: `${index * 80}ms` }}
              className="flex min-w-0 flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm transition duration-300 hover:border-indigo-300 hover:shadow-lg motion-safe:animate-card-in motion-safe:hover:-translate-y-1 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-indigo-500"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate font-bold text-slate-900 dark:text-white">{m.full_name}</h2>
                  <p className="flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
                    <LuWrench aria-hidden="true" className="shrink-0" />
                    <span className="truncate">
                      {[m.specialite, m.garage_name].filter(Boolean).join(' · ') || 'Mécanicien'}
                    </span>
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                    m.est_disponible
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300'
                  }`}
                >
                  {m.est_disponible ? 'Disponible' : 'Indisponible'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600 dark:text-slate-300">
                <span className="flex items-center gap-1.5">
                  <FaStar aria-hidden="true" className={m.rating !== null ? 'text-amber-400' : 'text-slate-300'} />
                  {m.rating !== null ? `${m.rating.toFixed(1)} / 5 (${m.reviews_count} avis)` : 'Pas encore noté'}
                </span>
                <span className="flex items-center gap-1.5">
                  <LuMapPin aria-hidden="true" />
                  {m.distance_km !== null ? `${m.distance_km.toFixed(1)} km` : 'Distance inconnue'}
                </span>
              </div>

              <p className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
                <LuPhone aria-hidden="true" />
                {m.telephone || 'Numéro non renseigné'}
              </p>

              <ContactButtons name={m.full_name} phone={m.telephone} email={m.email} />

              {m.latitude !== null && m.longitude !== null ? (
                <MapLinks name={m.full_name} latitude={m.latitude} longitude={m.longitude} />
              ) : (
                <p className="text-xs text-slate-400">Position non partagée par ce mécanicien.</p>
              )}
            </article>
          ))}
        </div>
      )}
      <Pagination page={list.page} totalPages={list.totalPages} onChange={list.goToPage} />
    </div>
  );
};

export default NearbyMechanics;
