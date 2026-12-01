import React, { useEffect, useRef, useState } from 'react';
import { LuLocateFixed, LuLocateOff } from 'react-icons/lu';
import api from '../../services/api';

type Consent = 'granted' | 'declined' | null;

/** Délai minimal entre deux envois de position */
const SEND_EVERY_MS = 15000;

/** Au-delà de cette marge d'erreur (en mètres), la position n'est pas fiable */
const MAX_ACCURACY_M = 3000;

const readConsent = (key: string): Consent => {
  try {
    const value = localStorage.getItem(key);
    return value === 'granted' || value === 'declined' ? value : null;
  } catch {
    return null;
  }
};

/**
 * Demande au mécanicien l'autorisation de partager sa position, puis l'envoie
 * en temps réel tant que l'application est ouverte.
 */
const LocationSharing: React.FC<{ userId: number }> = ({ userId }) => {
  const key = `mecalink.location-consent.${userId}`;
  const [consent, setConsent] = useState<Consent>(() => readConsent(key));
  const [message, setMessage] = useState('');
  // File d'attente : l'effacement de la position passe toujours après les envois en cours
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const save = (latitude: number | null, longitude: number | null) => {
    const next = queue.current.then(() => api.put('/users/mechanic/profile/', { latitude, longitude }));
    queue.current = next.catch(() => undefined);
    return next;
  };

  const choose = (value: 'granted' | 'declined') => {
    try {
      localStorage.setItem(key, value);
    } catch {
      // Stockage indisponible : le choix vaut pour la session
    }
    setMessage('');
    setConsent(value);
  };

  useEffect(() => {
    if (consent !== 'granted') return;
    if (!navigator.geolocation) {
      setMessage('La géolocalisation n’est pas disponible sur ce navigateur.');
      return;
    }

    let latest: { lat: number; lon: number } | null = null;
    let lastSent = 0;
    let timer: number | undefined;

    const send = async () => {
      timer = undefined;
      if (!latest) return;
      lastSent = Date.now();
      try {
        await save(latest.lat, latest.lon);
        setMessage('');
      } catch {
        setMessage('Position non envoyée, nouvel essai au prochain déplacement.');
      }
    };

    const watcher = navigator.geolocation.watchPosition(
      (pos) => {
        // Un ordinateur sans GPS ni Wi-Fi précis est souvent localisé par son adresse IP,
        // parfois à des milliers de kilomètres : cette position n'est pas partagée
        if (pos.coords.accuracy > MAX_ACCURACY_M) {
          setMessage(
            `Position trop imprécise (à environ ${Math.round(pos.coords.accuracy / 1000)} km près), donc non partagée. ` +
              'Ouvrez MecaLink sur votre téléphone avec le GPS activé.',
          );
          return;
        }
        latest = { lat: pos.coords.latitude, lon: pos.coords.longitude };
        if (timer === undefined) {
          timer = window.setTimeout(send, Math.max(0, lastSent + SEND_EVERY_MS - Date.now()));
        }
      },
      (err) => {
        setMessage(
          err.code === err.PERMISSION_DENIED
            ? 'Localisation bloquée : autorisez-la dans les réglages de votre navigateur.'
            : 'Position momentanément introuvable.',
        );
      },
      { enableHighAccuracy: true },
    );

    return () => {
      navigator.geolocation.clearWatch(watcher);
      window.clearTimeout(timer);
    };
  }, [consent]);

  const stop = async () => {
    choose('declined');
    try {
      await save(null, null);
    } catch {
      setMessage('Votre dernière position n’a pas pu être effacée. Réessayez avec une connexion.');
    }
  };

  const button = 'rounded-full px-4 py-2 text-sm font-bold transition';

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-indigo-200 bg-indigo-50 px-5 py-4 dark:border-indigo-800 dark:bg-indigo-950/40">
      <div className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-200">
        {consent === 'granted' ? (
          <LuLocateFixed aria-hidden="true" className="mt-0.5 shrink-0 text-lg text-emerald-500" />
        ) : (
          <LuLocateOff aria-hidden="true" className="mt-0.5 shrink-0 text-lg text-slate-400" />
        )}
        <div>
          <p className="font-semibold">
            {consent === 'granted'
              ? 'Position partagée en temps réel avec les usagers.'
              : consent === 'declined'
                ? 'Position non partagée : les usagers ne peuvent pas vous localiser.'
                : 'Autorisez-vous MecaLink à partager votre position en temps réel avec les usagers ?'}
          </p>
          {message && <p role="status" className="mt-1 text-amber-700 dark:text-amber-300">{message}</p>}
        </div>
      </div>

      <div className="flex gap-2">
        {consent === 'granted' ? (
          <button type="button" onClick={stop} className={`${button} border border-slate-300 text-slate-700 dark:border-slate-600 dark:text-slate-200`}>
            Arrêter le partage
          </button>
        ) : (
          <>
            <button type="button" onClick={() => choose('granted')} className={`${button} bg-indigo-600 text-white hover:bg-indigo-700`}>
              Autoriser
            </button>
            {consent === null && (
              <button type="button" onClick={() => choose('declined')} className={`${button} text-slate-600 dark:text-slate-300`}>
                Refuser
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default LocationSharing;
