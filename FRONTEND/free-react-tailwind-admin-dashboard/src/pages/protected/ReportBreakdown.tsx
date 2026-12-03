import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { imprecisePositionMessage, MAX_ACCURACY_M } from '../../utils/geo';

export default function ReportBreakdown() {
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [description, setDescription] = useState('');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!navigator.geolocation) {
      setMessage('La géolocalisation n\'est pas supportée par votre navigateur.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        // Les mécaniciens se déplacent vers ce point : une position estimée par adresse IP est refusée
        if (pos.coords.accuracy > MAX_ACCURACY_M) {
          setMessage(imprecisePositionMessage(pos.coords.accuracy));
          return;
        }
        setLatitude(pos.coords.latitude);
        setLongitude(pos.coords.longitude);
      },
      (err) => setMessage(`Erreur de localisation: ${err.message}`)
    );
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (latitude === null || longitude === null) {
      setMessage('En attente de la position GPS...');
      return;
    }
    setLoading(true);
    try {
      await api.post('/breakdowns/', {
        registration_number: registrationNumber,
        description,
        latitude,
        longitude,
      });
      setMessage('Panne signalée avec succès.');
      setRegistrationNumber('');
      setDescription('');
    } catch {
      setMessage('Erreur lors de l\'envoi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto p-4 sm:p-6 bg-white dark:bg-boxdark rounded-2xl border border-stroke dark:border-strokedark shadow-sm text-slate-900 dark:text-white">
      <h1 className="text-xl font-bold mb-5 text-slate-900 dark:text-white">Signaler une panne</h1>
      {message && (
        <p className="mb-4 text-sm p-3 bg-gray-100 dark:bg-meta-4 text-slate-800 dark:text-slate-100 rounded-xl">
          {message}
        </p>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block mb-1.5 text-sm font-medium text-slate-800 dark:text-slate-200">
            Immatriculation de l'engin
          </label>
          <input
            required
            className="w-full p-2.5 text-sm border border-stroke rounded-xl bg-transparent text-slate-900 dark:text-white placeholder:text-slate-400 dark:border-strokedark"
            value={registrationNumber}
            onChange={(e) => setRegistrationNumber(e.target.value)}
          />
        </div>
        <div>
          <label className="block mb-1.5 text-sm font-medium text-slate-800 dark:text-slate-200">
            Description de la panne
          </label>
          <textarea
            required
            className="w-full p-2.5 text-sm border border-stroke rounded-xl bg-transparent text-slate-900 dark:text-white placeholder:text-slate-400 dark:border-strokedark"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
        <button
          type="submit"
          disabled={loading || latitude === null || longitude === null}
          className="px-6 py-2.5 bg-primary text-white text-sm rounded-xl font-bold hover:bg-opacity-90 transition disabled:opacity-50"
        >
          Signaler la panne
        </button>
      </form>
    </div>
  );
}
