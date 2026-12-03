import { displayName } from '../utils/names';
import { LuArrowRight, LuCar, LuRefreshCw } from "react-icons/lu";
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import Pagination from '../components/common/Pagination';
import ClientInfo from '../components/common/ClientInfo';
import { usePaged } from '../hooks/usePaged';

interface Demande {
  id: number;
  client_nom?: string;
  client_full_name?: string;
  client_username?: string;
  client_phone?: string | null;
  client_email?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  immatriculation?: string;
  registration_number?: string;
  panne_type?: string;
  description?: string;
  distance?: number;
  distance_km?: number;
  statut?: string;
  status?: string;
}

export default function DemandesPage() {
  const [coords, setCoords] = useState<Record<string, number>>({});
  const [located, setLocated] = useState(false);
  const [acceptingId, setAcceptingId] = useState<number | null>(null);
  const navigate = useNavigate();

  // La position sert au calcul des distances ; sans elle, la liste s'affiche quand même
  useEffect(() => {
    if (!navigator.geolocation) {
      setLocated(true);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lon: pos.coords.longitude });
        setLocated(true);
      },
      () => setLocated(true),
      { timeout: 3000 },
    );
  }, []);

  const list = usePaged<Demande>('/mecanicien/demandes-proches/', { params: coords, enabled: located });
  const demandes = list.items;
  const loading = list.loading && demandes.length === 0;
  const error = list.error ? 'Impossible de charger les demandes de dépannage.' : null;
  const fetchDemandes = list.reload;

  // Action lorsqu'on clique sur "Accepter"
  const handleAccepter = async (id: number) => {
    try {
      setAcceptingId(id);
      try {
        await api.patch(`/demandes/${id}/statut/`, { statut: 'ACCEPTEE' });
      } catch {
        try {
          await api.patch(`/breakdowns/${id}/statut/`, { statut: 'ACCEPTEE' });
        } catch {
          await api.patch(`/breakdowns/${id}/accept/`);
        }
      }

      // Rediriger vers la vue intervention
      navigate('/app/interventions');
    } catch (err: any) {
      console.error("Erreur lors de l'acceptation :", err);
      alert(err.response?.data?.error || err.response?.data?.detail || "Erreur lors de l'acceptation de la demande.");
    } finally {
      setAcceptingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-medium text-slate-500">Chargement des demandes de dépannage...</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto sm:p-4 lg:p-6 space-y-6 pb-12">
      {/* ── En-tête de page ── */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-800 p-4 sm:p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              Demandes de dépannage
            </h1>
            <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
              {list.count} en attente
            </span>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Consultez et acceptez les pannes signalées à proximité de votre position.
          </p>
        </div>
        <button
          onClick={fetchDemandes}
          className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-xl font-semibold transition text-sm flex items-center gap-2 shadow-xs"
        >
          <LuRefreshCw aria-hidden="true" />
          <span>Actualiser</span>
        </button>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 rounded-2xl border border-rose-200 dark:border-rose-800 text-sm font-medium">
          {error}
        </div>
      )}

      {/* ── Liste des demandes ── */}
      <div className="space-y-4">
        {demandes.length === 0 ? (
          <div className="bg-white dark:bg-slate-800 p-12 text-center rounded-2xl border border-slate-200 dark:border-slate-700 text-slate-400">
            <div className="w-16 h-16 bg-slate-50 dark:bg-slate-700/50 rounded-full flex items-center justify-center text-3xl mx-auto mb-3">
              <LuCar aria-hidden="true" />
            </div>
            <h3 className="text-base font-bold text-slate-700 dark:text-slate-300">
              Aucune demande de dépannage en attente
            </h3>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
              Toutes les pannes du secteur ont été prises en charge. Restez en ligne pour recevoir les prochaines alertes.
            </p>
          </div>
        ) : (
          demandes.map((demande) => {
            const nomClient =
              displayName(demande.client_full_name);

            const immat =
              demande.immatriculation ||
              demande.registration_number ||
              'Véhicule non immatriculé';

            const typePanne =
              demande.panne_type ||
              demande.description ||
              'Panne générale';

            const dist =
              demande.distance !== undefined && demande.distance !== null
                ? `${demande.distance} km`
                : demande.distance_km !== undefined && demande.distance_km !== null
                ? `${Number(demande.distance_km.toFixed(1))} km`
                : 'Distance non calculée';

            return (
              <div
                key={demande.id}
                className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-indigo-500 dark:hover:border-indigo-500 p-5 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 transition shadow-sm hover:shadow-md"
              >
                <div className="min-w-0 space-y-3">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="inline-block px-3 py-1 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 text-xs font-bold rounded-full border border-indigo-200 dark:border-indigo-800">
                      {typePanne}
                    </span>
                    <span className="text-xs text-slate-400 font-mono">
                      #DEMANDE-{demande.id}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    {nomClient}
                  </h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 flex flex-wrap items-center gap-2">
                    <span>
                      Immatriculation : <span className="font-semibold text-slate-700 dark:text-slate-200">{immat}</span>
                    </span>
                    <span>•</span>
                    <span>
                      Distance : <span className="font-semibold text-indigo-600 dark:text-indigo-400">{dist}</span>
                    </span>
                  </p>
                  <ClientInfo
                    name={nomClient}
                    phone={demande.client_phone}
                    email={demande.client_email}
                    latitude={demande.latitude}
                    longitude={demande.longitude}
                    distanceKm={demande.distance_km}
                  />
                </div>

                <button
                  type="button"
                  onClick={() => handleAccepter(demande.id)}
                  disabled={acceptingId === demande.id}
                  className="w-full md:w-auto px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-semibold rounded-xl transition shadow-sm flex items-center justify-center gap-2 shrink-0 text-sm"
                >
                  {acceptingId === demande.id ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Acceptation...</span>
                    </>
                  ) : (
                    <span>Accepter la demande <LuArrowRight aria-hidden="true" className="inline-block shrink-0 align-[-0.125em]" /></span>
                  )}
                </button>
              </div>
            );
          })
        )}
      </div>
      <Pagination page={list.page} totalPages={list.totalPages} onChange={list.goToPage} />
    </div>
  );
}
