import Pagination from '../../components/common/Pagination';
import { PER_PAGE } from '../../hooks/usePaged';
import { displayName, nameInitials } from '../../utils/names';
import { FaStar, FaWhatsapp } from "react-icons/fa6";
import { LuArrowRight, LuCar, LuMail, LuMapPin, LuMessageCircle, LuPhone, LuPowerOff, LuSatelliteDish, LuTimer, LuUser, LuWifi, LuZap } from "react-icons/lu";
import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api, { breakdowns, mechanic } from '../../services/api';
import Badge from '../../components/ui/badge/Badge';

interface Breakdown {
  id: number;
  client_username: string;
  client_full_name?: string;
  client_phone?: string;
  client_email?: string;
  mechanic?: number;
  mechanic_username?: string;
  registration_number?: string;
  vehicle_details?: string;
  latitude: number;
  longitude: number;
  description: string;
  status: string; // PENDING, ACCEPTED, IN_PROGRESS, COMPLETED, CANCELLED
  distance_km?: number;
  created_at: string;
}

interface MechanicKPIs {
  today_earnings: number;
  week_earnings: number;
  completed_missions: number;
  rating: number;
  is_available: boolean;
}

export default function DashboardMechanic() {
  const { user } = useAuth();
  const location = useLocation();

  // Mode en ligne / hors ligne
  const [isOnline, setIsOnline] = useState<boolean>(true);

  // Position GPS du mécanicien (ex: Lomé / Tokoin)
  const [mechanicPos, setMechanicPos] = useState<{ lat: number; lon: number }>({
    lat: 6.1375,
    lon: 1.2123,
  });

  // KPIs 100% dynamiques depuis l'API Django
  const [kpis, setKpis] = useState<MechanicKPIs>({
    today_earnings: 0,
    week_earnings: 0,
    completed_missions: 0,
    rating: 0,
    is_available: true,
  });
  const [kpiLoading, setKpiLoading] = useState<boolean>(true);

  // Pannes disponibles & mission active
  const [availableBreakdowns, setAvailableBreakdowns] = useState<Breakdown[]>([]);
  const [nearbyPage, setNearbyPage] = useState(1);
  const [nearbyCount, setNearbyCount] = useState(0);
  const [activeMission, setActiveMission] = useState<Breakdown | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Alerte nouvelle mission avec décompte de 30s
  const [incomingAlert, setIncomingAlert] = useState<Breakdown | null>(null);
  const [countdown, setCountdown] = useState<number>(30);
  const [acceptingId, setAcceptingId] = useState<number | null>(null);

  // Vue filtrée selon l'onglet cliqué dans la sidebar
  // /app/demandes -> focus pannes en attente
  // /app/interventions -> focus mission active
  const isDemandesView = location.pathname.includes('/demandes');
  const isInterventionsView = location.pathname.includes('/interventions');

  // 1. Initialisation géolocalisation
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setMechanicPos({
            lat: pos.coords.latitude,
            lon: pos.coords.longitude,
          });
        },
        () => {
          setMechanicPos({ lat: 6.1375, lon: 1.2123 });
        }
      );
    }
  }, []);

  // 2. Chargement des KPIs dynamiques depuis Django
  const fetchKPIs = async () => {
    try {
      const res = await mechanic.getKPIs();
      if (res.data && typeof res.data === 'object') {
        const nextKpis: MechanicKPIs = {
          today_earnings: Number(res.data.today_earnings) || 0,
          week_earnings: Number(res.data.week_earnings) || 0,
          completed_missions: Number(res.data.completed_missions) || 0,
          rating: Number(res.data.rating) || 0,
          is_available: res.data.is_available ?? true,
        };
        setKpis(nextKpis);
        setIsOnline(nextKpis.is_available);
      }
    } catch (err) {
      console.error('Erreur chargement KPIs mécanicien:', err);
    } finally {
      setKpiLoading(false);
    }
  };

  useEffect(() => {
    fetchKPIs();
  }, []);

  // 3. Polling régulier des pannes et missions si en ligne
  useEffect(() => {
    if (!isOnline) {
      setAvailableBreakdowns([]);
      setNearbyCount(0);
      setIncomingAlert(null);
      return;
    }

    fetchBreakdownData();
    const interval = setInterval(() => {
      fetchBreakdownData();
      fetchKPIs();
    }, 15000);
    return () => clearInterval(interval);
  }, [isOnline, mechanicPos, nearbyPage]);

  // 4. Décompte de 30 secondes pour les alertes
  useEffect(() => {
    if (!incomingAlert) return;

    setCountdown(30);
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setIncomingAlert(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [incomingAlert]);

  const fetchBreakdownData = async () => {
    try {
      const response = await breakdowns.getPending(mechanicPos.lat, mechanicPos.lon, 30, nearbyPage);
      const { results: pending, count } = response.data as { results: Breakdown[]; count: number };

      // Vérifier si une mission est déjà assignée à ce mécanicien
      const activeRes = await mechanic.getAssignedMissions();
      const currentActive = (activeRes.data as { results: Breakdown[] }).results[0];

      if (currentActive) {
        setActiveMission(currentActive);
        setIncomingAlert(null);
      } else {
        // Intervention terminée ou annulée : plus de fiche client ni de boutons de contact
        setActiveMission(null);
        setAvailableBreakdowns(pending);
        setNearbyCount(count);
        // L'alerte porte sur la demande la plus proche, donc sur la première page
        if (nearbyPage === 1 && pending.length > 0 && !incomingAlert && !activeMission) {
          setIncomingAlert(pending[0]);
        }
      }
    } catch (err) {
      // La page affichée n'existe plus (demandes prises entre-temps) : retour au début
      if ((err as { response?: { status?: number } }).response?.status === 404) setNearbyPage(1);
      console.error('Erreur pannes:', err);
    } finally {
      setLoading(false);
    }
  };

  // Basculer la disponibilité En ligne / Hors ligne (synchronisé backend)
  const handleToggleOnline = async () => {
    try {
      const res = await mechanic.toggleAvailability();
      setIsOnline(res.data.est_disponible);
    } catch (err) {
      setIsOnline(!isOnline);
    }
  };

  // Actions de mission
  const handleAccepter = async (id: number) => {
    if (acceptingId === id) return;
    setAcceptingId(id);
    try {
      // 1. Requête PATCH vers l'API Django
      let response;
      try {
        response = await api.patch(`/demandes/${id}/statut/`, { statut: 'ACCEPTEE' });
      } catch {
        // Fallback transparent sur /api/breakdowns/${id}/accept/ ou /api/breakdowns/${id}/statut/
        try {
          response = await api.patch(`/breakdowns/${id}/statut/`, { statut: 'ACCEPTEE' });
        } catch {
          response = await breakdowns.accept(id);
        }
      }

      // 2. Trouver la panne correspondante
      const acceptedData = response?.data;
      const targetBreakdown =
        availableBreakdowns.find((b) => b.id === id) ||
        (incomingAlert?.id === id ? incomingAlert : null);

      const missionToActivate: Breakdown = {
        ...(targetBreakdown || {}),
        ...(acceptedData || {}),
        id,
        status: 'ACCEPTED',
        latitude: acceptedData?.latitude ?? targetBreakdown?.latitude ?? mechanicPos.lat,
        longitude: acceptedData?.longitude ?? targetBreakdown?.longitude ?? mechanicPos.lon,
        description: acceptedData?.description ?? targetBreakdown?.description ?? 'Demande acceptée',
        client_username: acceptedData?.client_username ?? targetBreakdown?.client_username ?? '',
        client_full_name: acceptedData?.client_full_name ?? targetBreakdown?.client_full_name,
        client_phone: acceptedData?.client_phone ?? targetBreakdown?.client_phone,
        registration_number: acceptedData?.registration_number ?? targetBreakdown?.registration_number,
        created_at: acceptedData?.created_at ?? targetBreakdown?.created_at ?? new Date().toISOString(),
      };

      // 3. Masquer la liste des demandes à proximité et afficher immédiatement l'intervention en cours
      setActiveMission(missionToActivate);
      setIncomingAlert(null);
      setAvailableBreakdowns((prev) => prev.filter((b) => b.id !== id));
      fetchKPIs();
    } catch (err: any) {
      alert(err.response?.data?.error || err.response?.data?.detail || "Impossible d'accepter cette mission.");
      fetchBreakdownData();
    } finally {
      setAcceptingId(null);
    }
  };

  const handleAcceptMission = async (breakdown: Breakdown) => {
    await handleAccepter(breakdown.id);
  };

  const handleRefuseMission = () => {
    setIncomingAlert(null);
  };

  const handleUpdateMissionStatus = async (status: 'IN_PROGRESS' | 'COMPLETED') => {
    if (!activeMission) return;

    try {
      if (status === 'IN_PROGRESS') {
        await api.post(`/breakdowns/${activeMission.id}/in-progress/`);
        setActiveMission({ ...activeMission, status: 'IN_PROGRESS' });
      } else if (status === 'COMPLETED') {
        await api.post(`/breakdowns/${activeMission.id}/complete/`);
        alert("Mission terminée avec succès !");
        setActiveMission(null);
        fetchBreakdownData();
        fetchKPIs();
      }
    } catch (err: any) {
      alert(err.response?.data?.error || "Erreur lors de la mise à jour du statut.");
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* ── 1. HEADER DU DASHBOARD MÉCANICIEN ── */}
      <header className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-slate-200 dark:border-slate-700 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex w-full min-w-0 items-center gap-3 sm:gap-4 md:w-auto">
          <div className="shrink-0 w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-600 to-blue-500 flex items-center justify-center text-white text-2xl font-black shadow-md shadow-indigo-500/25">
            {nameInitials(user?.full_name).charAt(0)}
          </div>
          <div className="min-w-0 [overflow-wrap:anywhere]">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                {displayName(user?.full_name)}
              </h1>
              <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                MecaPro
              </span>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 mt-0.5">
              {user?.telephone && <span><LuPhone aria-hidden="true" className="inline-block shrink-0 align-[-0.125em]" /> {user.telephone}</span>}
            </p>
          </div>
        </div>

        {/* Bouton de Disponibilité En ligne / Hors ligne */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto md:shrink-0 justify-between md:justify-end pt-3 md:pt-0 border-t md:border-t-0 border-slate-100 dark:border-slate-700">
          <div className="flex items-center gap-2">
            <span
              className={`inline-block w-3 h-3 rounded-full ${isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'
                }`}
            />
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              {isOnline ? 'En ligne' : 'Hors ligne'}
            </span>
          </div>

          <button
            onClick={handleToggleOnline}
            className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all duration-200 shadow-sm flex items-center gap-2 ${isOnline
              ? 'bg-rose-50 text-rose-600 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-400'
              : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-emerald-500/20'
              }`}
          >
            {isOnline ? (
              <>
                <LuPowerOff aria-hidden="true" className="w-4 h-4" />
                Passer hors ligne
              </>
            ) : (
              <>
                <LuWifi aria-hidden="true" className="w-4 h-4" />
                Passer en ligne
              </>
            )}
          </button>
        </div>
      </header>

      {/* ── 2. BARRE DE MÉTRIQUES RAPIDES DYNAMIQUES (KPI BAR) ── */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Gains du jour */}
        <div className="bg-white dark:bg-slate-800 min-w-0 p-4 sm:p-5 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Gains du jour</span>
          {kpiLoading ? (
            <div className="h-8 w-24 bg-slate-200 dark:bg-slate-700 rounded animate-pulse mt-2" />
          ) : (
            <p className="text-xl sm:text-2xl font-black [overflow-wrap:anywhere] text-slate-900 dark:text-white mt-1">
              {kpis.today_earnings.toLocaleString()} <span className="text-xs text-indigo-600 dark:text-indigo-400 font-bold">FCFA</span>
            </p>
          )}
          <span className="text-xs text-slate-400 font-medium mt-1 block">
            Aujourd'hui
          </span>
        </div>

        {/* Gains de la semaine */}
        <div className="bg-white dark:bg-slate-800 min-w-0 p-4 sm:p-5 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Cette semaine</span>
          {kpiLoading ? (
            <div className="h-8 w-28 bg-slate-200 dark:bg-slate-700 rounded animate-pulse mt-2" />
          ) : (
            <p className="text-xl sm:text-2xl font-black [overflow-wrap:anywhere] text-slate-900 dark:text-white mt-1">
              {kpis.week_earnings.toLocaleString()} <span className="text-xs text-indigo-600 dark:text-indigo-400 font-bold">FCFA</span>
            </p>
          )}
          <span className="text-xs text-slate-400 font-medium mt-1 block">
            Cumul semaine
          </span>
        </div>

        {/* Missions Complétées */}
        <div className="bg-white dark:bg-slate-800 min-w-0 p-4 sm:p-5 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Missions terminées</span>
          {kpiLoading ? (
            <div className="h-8 w-16 bg-slate-200 dark:bg-slate-700 rounded animate-pulse mt-2" />
          ) : (
            <p className="text-xl sm:text-2xl font-black [overflow-wrap:anywhere] text-slate-900 dark:text-white mt-1">
              {kpis.completed_missions}
            </p>
          )}
          <span className="text-xs text-emerald-600 font-medium mt-1 block">
            Interventions validées
          </span>
        </div>

        {/* Note Moyenne */}
        <div className="bg-white dark:bg-slate-800 min-w-0 p-4 sm:p-5 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Note Moyenne</span>
          {kpiLoading ? (
            <div className="h-8 w-20 bg-slate-200 dark:bg-slate-700 rounded animate-pulse mt-2" />
          ) : (
            <div className="flex items-center gap-2 mt-1">
              <p className="text-xl sm:text-2xl font-black [overflow-wrap:anywhere] text-slate-900 dark:text-white">
                {kpis.rating > 0 ? kpis.rating.toFixed(1) : "—"}
              </p>
              {kpis.rating > 0 && <FaStar aria-hidden="true" className="text-indigo-500 text-lg" />}
            </div>
          )}
          <span className="text-xs text-slate-400 font-medium mt-1 block">
            {kpis.rating > 0 ? "Avis clients vérifiés" : "Aucun avis pour l'instant"}
          </span>
        </div>
      </section>

      {/* ── 3. ÉTAT HORS LIGNE ── */}
      {!isOnline && (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-10 md:p-14 text-center border border-slate-200 dark:border-slate-700 shadow-sm max-w-2xl mx-auto">
          <div className="w-20 h-20 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-full flex items-center justify-center mx-auto text-3xl mb-5 shadow-inner">
            <LuZap aria-hidden="true" />
          </div>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white mb-2">
            Mode Hors Ligne
          </h2>
          <p className="text-slate-500 dark:text-slate-400 mb-8 max-w-md mx-auto text-sm leading-relaxed">
            Activez votre disponibilité pour être visible des usagers et recevoir des alertes de pannes à proximité.
          </p>
          <button
            onClick={handleToggleOnline}
            className="w-full sm:w-auto px-8 py-3.5 bg-indigo-600 text-white rounded-xl font-bold text-sm hover:bg-indigo-700 transition shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-3 mx-auto"
          >
            <span>Passer en ligne pour recevoir des pannes</span>
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          </button>
        </div>
      )}

      {/* ── 4. VUE PRINCIPALE (EN LIGNE) ── */}
      {isOnline && (
        <div className="max-w-xl mx-auto space-y-5">
          {/* ── ALERTE PANNE ENTRANTE TYPE UBER/GOZEM ── */}
          {incomingAlert && !isInterventionsView && (
            <div className="bg-white dark:bg-slate-800 border-2 border-indigo-500 dark:border-indigo-400 rounded-2xl p-6 shadow-xl animate-pulse">
              <div className="flex justify-between items-center mb-3">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-600 text-white font-bold text-xs rounded-full uppercase tracking-wider">
                  <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                  Nouvelle demande reçue !
                </span>
                <div className="flex items-center gap-1 font-mono font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 px-2.5 py-1 rounded-lg text-sm border border-indigo-200 dark:border-indigo-800">
                  <LuTimer aria-hidden="true" /> {countdown}s
                </div>
              </div>

              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                {incomingAlert.description}
              </h3>

              <div className="mt-3 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
                <p className="flex items-center gap-2">
                  <span className="text-indigo-600 dark:text-indigo-400 font-bold"><LuMapPin aria-hidden="true" className="inline-block shrink-0 align-[-0.125em]" /> Distance :</span>
                  {incomingAlert.distance_km != null && Number.isFinite(Number(incomingAlert.distance_km))
                    ? `À ${Number(incomingAlert.distance_km).toFixed(1)} km de votre position`
                    : 'À proximité'}
                </p>
                <p className="flex items-center gap-2">
                  <span className="text-slate-500"><LuCar aria-hidden="true" className="inline-block shrink-0 align-[-0.125em]" /> Immatriculation :</span>
                  <span className="font-semibold">{incomingAlert.registration_number || incomingAlert.vehicle_details || 'Véhicule'}</span>
                </p>
                <p className="flex items-center gap-2">
                  <span className="shrink-0 text-slate-500"><LuUser aria-hidden="true" className="inline-block shrink-0 align-[-0.125em]" /> Conducteur :</span>
                  <span className="min-w-0 [overflow-wrap:anywhere]">{displayName(incomingAlert.client_full_name)}</span>
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 mt-5">
                <button
                  onClick={handleRefuseMission}
                  className="py-3 px-4 rounded-xl border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 font-bold hover:bg-slate-100 dark:hover:bg-slate-700 transition text-sm"
                >
                  Refuser
                </button>
                <button
                  onClick={() => handleAcceptMission(incomingAlert)}
                  className="py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold transition text-sm shadow-md shadow-indigo-600/30 flex items-center justify-center gap-2"
                >
                  Accepter ({countdown}s)
                </button>
              </div>
            </div>
          )}

          {/* ── MISSION ACTIVE ── */}
          {activeMission ? (
            <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border-2 border-indigo-600 space-y-5">
              <div className="flex justify-between items-center">
                <Badge variant="light" color="info">Mission en cours</Badge>
                <span className="text-xs font-mono text-slate-400">#PANNE-{activeMission.id}</span>
              </div>

              {/* Fiche contact client avec icônes d'action directe */}
              <div className="bg-slate-50 dark:bg-slate-700/50 p-4 rounded-xl border border-slate-200 dark:border-slate-600 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white">
                    {displayName(activeMission.client_full_name)}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Véhicule : <span className="font-semibold">{activeMission.registration_number || activeMission.vehicle_details || 'Non spécifié'}</span>
                  </p>
                </div>
                {(() => {
                  const phone = activeMission.client_phone?.trim();
                  const waPhone = phone ? phone.replace(/[^\d]/g, '') : '';
                  const email =
                    activeMission.client_email?.trim() ||
                    (activeMission.client_username?.includes('@') ? activeMission.client_username.trim() : '');

                  return (
                    <div className="flex items-center gap-2">
                      {phone && (
                        <a
                          href={`tel:${phone}`}
                          title={`Appeler ${phone}`}
                          aria-label="Appeler le client"
                          className="w-9 h-9 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center shadow-sm transition"
                        >
                          <LuPhone aria-hidden="true" className="w-4 h-4" />
                        </a>
                      )}

                      {waPhone && (
                        <a
                          href={`https://wa.me/${waPhone}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`WhatsApp (${phone})`}
                          aria-label="Envoyer un message WhatsApp"
                          className="w-9 h-9 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white flex items-center justify-center shadow-sm transition"
                        >
                          <FaWhatsapp aria-hidden="true" className="w-4 h-4 " />
                        </a>
                      )}

                      {phone && (
                        <a
                          href={`sms:${phone}`}
                          title={`SMS (${phone})`}
                          aria-label="Envoyer un SMS"
                          className="w-9 h-9 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center shadow-sm transition"
                        >
                          <LuMessageCircle aria-hidden="true" className="w-4 h-4" />
                        </a>
                      )}

                      {email && (
                        <a
                          href={`mailto:${email}`}
                          title={`Envoyer un mail (${email})`}
                          aria-label="Envoyer un mail"
                          className="w-9 h-9 rounded-xl bg-slate-700 hover:bg-slate-800 dark:bg-slate-600 dark:hover:bg-slate-500 text-white flex items-center justify-center shadow-sm transition"
                        >
                          <LuMail aria-hidden="true" className="w-4 h-4" />
                        </a>
                      )}

                      {!phone && !email && (
                        <span className="text-xs text-slate-400">Contact masqué</span>
                      )}
                    </div>
                  );
                })()}
              </div>

              {/* Description de la panne */}
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Problème signalé</span>
                <p className="text-sm text-slate-800 dark:text-slate-200 mt-1 font-medium bg-indigo-50/40 dark:bg-indigo-950/30 p-3 rounded-lg border border-indigo-100 dark:border-indigo-900/40">
                  "{activeMission.description}"
                </p>
              </div>

              {/* Boutons Itinéraire Google Maps & Apple Plans */}
              <div className="flex flex-col gap-2 max-w-xs">
                <button
                  type="button"
                  onClick={() =>
                    window.open(
                      `https://www.google.com/maps/dir/?api=1&destination=${activeMission.latitude},${activeMission.longitude}`,
                      '_blank',
                      'noopener,noreferrer'
                    )
                  }
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-white font-semibold text-xs rounded-xl flex items-center justify-center gap-2 transition"
                >
                  <span><LuMapPin aria-hidden="true" className="inline-block shrink-0 align-[-0.125em]" /> Ouvrir l'itinéraire dans Google Maps</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    window.open(
                      `https://maps.apple.com/?daddr=${activeMission.latitude},${activeMission.longitude}&dirflg=d`,
                      '_blank',
                      'noopener,noreferrer'
                    )
                  }
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 dark:bg-slate-600 dark:hover:bg-slate-500 text-white font-semibold text-xs rounded-xl flex items-center justify-center gap-2 transition"
                >
                  <span><LuMapPin aria-hidden="true" className="inline-block shrink-0 align-[-0.125em]" /> Ouvrir dans l'application Plans (iPhone)</span>
                </button>
              </div>

              {/* Sélecteur de statut étape par étape */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-700 space-y-3">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                  Étapes de l'intervention :
                </span>

                {activeMission.status === 'ACCEPTED' && (
                  <button
                    onClick={() => handleUpdateMissionStatus('IN_PROGRESS')}
                    className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-sm transition shadow-md shadow-indigo-600/25 flex items-center justify-center gap-2"
                  >
                    <span>1. [ Arrivé sur place / En diagnostic ]</span>
                  </button>
                )}

                {activeMission.status === 'IN_PROGRESS' && (
                  <button
                    onClick={() => handleUpdateMissionStatus('COMPLETED')}
                    className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-sm transition shadow-md shadow-emerald-500/20 flex items-center justify-center gap-2"
                  >
                    <span>2. [ Intervention terminée (Clôturer) ]</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            /* ── VEILLE RADAR OU LISTE DEMANDES ── */
            <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-200 dark:border-slate-700 space-y-4">
              {!isDemandesView && (
                <div className="text-center py-4">
                  <div className="relative w-24 h-24 mx-auto flex items-center justify-center mb-3">
                    <div className="absolute inset-0 rounded-full bg-indigo-600/15 animate-ping" />
                    <div className="absolute inset-2 rounded-full bg-indigo-600/25 animate-pulse" />
                    <div className="relative w-14 h-14 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xl font-bold shadow-lg">
                      <LuSatelliteDish aria-hidden="true" />
                    </div>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Veille active sur le secteur
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs mx-auto">
                    Dès qu'un client signale une panne, l'alerte apparaît ici en temps réel.
                  </p>
                </div>
              )}

              {/* Liste des demandes de pannes */}
              <div className="pt-2">
                <div className="flex justify-between items-center mb-3">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Demandes à proximité ({nearbyCount})
                  </span>
                  {loading && <span className="text-xs text-indigo-600">Actualisation...</span>}
                </div>

                {availableBreakdowns.length > 0 ? (
                  <div className="space-y-2.5">
                    {availableBreakdowns.map((b) => (
                      <div
                        key={b.id}
                        onClick={() => setIncomingAlert(b)}
                        className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-indigo-500 cursor-pointer transition text-xs flex justify-between items-center bg-slate-50/50 dark:bg-slate-700/30"
                      >
                        <div>
                          <p className="font-bold text-slate-800 dark:text-white line-clamp-1">
                            {b.description}
                          </p>
                          <span className="text-slate-500 mt-0.5 block">
                            {b.registration_number || b.vehicle_details || 'Véhicule'}
                            {b.distance_km != null && Number.isFinite(Number(b.distance_km))
                              ? ` • ${Number(b.distance_km).toFixed(1)} km`
                              : ''}
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={acceptingId === b.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAccepter(b.id);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-600 dark:hover:bg-indigo-600 text-indigo-600 dark:text-indigo-400 hover:text-white dark:hover:text-white font-bold text-xs transition border border-indigo-200 dark:border-indigo-800 shrink-0 ml-2 shadow-xs disabled:opacity-50"
                        >
                          {acceptingId === b.id ? 'Acceptation...' : <>Accepter <LuArrowRight aria-hidden="true" className="inline-block shrink-0 align-[-0.125em]" /></>}
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 text-center py-4 bg-slate-50 dark:bg-slate-700/20 rounded-xl">
                    Aucune panne en attente pour le moment dans votre secteur.
                  </p>
                )}
                <div className="mt-3">
                  <Pagination page={nearbyPage} totalPages={Math.max(1, Math.ceil(nearbyCount / PER_PAGE))} onChange={setNearbyPage} />
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
