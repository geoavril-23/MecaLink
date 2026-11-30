import { FaCircle } from "react-icons/fa6";
import { LuCamera, LuCheck, LuChevronRight, LuHistory, LuLayoutDashboard, LuLock, LuLogOut, LuMail, LuPencil, LuPhone, LuSquarePen, LuTriangleAlert, LuUpload } from "react-icons/lu";
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

interface MechanicProfileData {
  specialite: string;
  garage_name: string;
  latitude: number | null;
  longitude: number | null;
  est_disponible: boolean;
}

const Profile: React.FC = () => {
  const { user, loading, logout, updateAvatar, updateUser } = useAuth();
  const navigate = useNavigate();

  const [mechanicProfile, setMechanicProfile] = useState<MechanicProfileData | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [avatarSuccess, setAvatarSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // Édition du numéro de téléphone
  const [isEditingPhone, setIsEditingPhone] = useState(false);
  const [phoneInput, setPhoneInput] = useState('');
  const [phoneSaving, setPhoneSaving] = useState(false);
  const [phoneSuccess, setPhoneSuccess] = useState(false);
  const [phoneError, setPhoneError] = useState<string | null>(null);

  // Initialisation du champ téléphone dès que l'utilisateur est chargé
  useEffect(() => {
    if (user?.telephone) {
      setPhoneInput(user.telephone);
    }
  }, [user?.telephone]);

  // Avatars prédéfinis au choix
  const presetAvatars = [
    'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80',
    'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&w=150&q=80',
    'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=150&q=80',
    'https://images.unsplash.com/photo-1628157582853-a796fa650a6a?auto=format&fit=crop&w=150&q=80',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
  ];

  // Champs éditables
  const [specialite, setSpecialite] = useState('');
  const [garageName, setGarageName] = useState('');

  const isMechanic =
    user?.role?.toUpperCase() === 'MECANICIEN' ||
    user?.role?.toUpperCase() === 'MECHANIC';

  // Sauvegarde du numéro de téléphone en BDD
  const handleSavePhone = async () => {
    if (!phoneInput.trim()) {
      setPhoneError('Veuillez saisir un numéro de téléphone valide.');
      return;
    }

    setPhoneSaving(true);
    setPhoneError(null);

    try {
      // Appel API PUT ou PATCH sur /api/users/profile/ (supporte aussi /api/profile/)
      const res = await api.patch('/users/profile/', {
        telephone: phoneInput.trim(),
      });

      const updatedTelephone = res.data?.user?.telephone || phoneInput.trim();
      updateUser({ telephone: updatedTelephone });

      setPhoneSuccess(true);
      setIsEditingPhone(false);
      setTimeout(() => setPhoneSuccess(false), 3500);
    } catch (err: any) {
      const errMsg =
        err.response?.data?.telephone?.[0] ||
        err.response?.data?.detail ||
        err.response?.data?.error ||
        "Erreur lors de l'enregistrement du téléphone.";
      setPhoneError(errMsg);
    } finally {
      setPhoneSaving(false);
    }
  };

  // Gestion de l'upload d'image
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Veuillez sélectionner un fichier image valide.');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      alert("L'image ne doit pas dépasser 2 Mo.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      updateAvatar(result);
      setAvatarSuccess(true);
      setTimeout(() => setAvatarSuccess(false), 3000);
    };
    reader.readAsDataURL(file);
  };

  const handleSelectPreset = (url: string) => {
    updateAvatar(url);
    setAvatarSuccess(true);
    setTimeout(() => setAvatarSuccess(false), 3000);
  };

  const handleRemoveAvatar = () => {
    updateAvatar('');
    setAvatarSuccess(true);
    setTimeout(() => setAvatarSuccess(false), 3000);
  };

  // Récupérer le profil mécanicien si besoin
  useEffect(() => {
    if (!user || !isMechanic) return;
    setProfileLoading(true);
    api
      .get('/users/mechanic/profile/')
      .then((res) => {
        setMechanicProfile(res.data);
        setSpecialite(res.data.specialite || '');
        setGarageName(res.data.garage_name || '');
      })
      .catch(() => {
        // Profil peut ne pas encore exister — on ignore l'erreur
      })
      .finally(() => setProfileLoading(false));
  }, [user, isMechanic]);

  // Sauvegarde du profil mécanicien
  const handleSaveProfile = async () => {
    setSaving(true);
    setError(null);
    try {
      await api.put('/users/mechanic/profile/', {
        specialite,
        garage_name: garageName,
      });
      setSaveSuccess(true);
      setEditMode(false);
      setMechanicProfile((prev) =>
        prev
          ? { ...prev, specialite, garage_name: garageName }
          : { specialite, garage_name: garageName, latitude: null, longitude: null, est_disponible: true }
      );
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Erreur lors de la sauvegarde.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // ── États de chargement & garde-fous ──
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-500 text-sm font-medium">Chargement du profil…</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-5 text-center px-4">
        <div className="w-16 h-16 bg-rose-50 rounded-full flex items-center justify-center text-3xl text-rose-500"><LuLock aria-hidden="true" /></div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Session expirée</h2>
        <p className="text-slate-500 text-sm">Vous n'êtes pas connecté ou votre session a expiré.</p>
        <button
          onClick={() => navigate('/login')}
          className="px-6 py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition"
        >
          Se connecter
        </button>
      </div>
    );
  }

  const initials = user.full_name
    ? user.full_name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : (user.username || 'U')[0].toUpperCase();

  const roleLabel = user.is_staff
    ? 'Administrateur'
    : isMechanic ? 'Mécanicien Partenaire' : 'Usager / Conducteur';
  const roleColor = isMechanic
    ? 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800'
    : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800';

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-12">
      {/* ── En-tête de Profil ── */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
          {/* Avatar */}
          <div className="relative group">
            <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-indigo-900 to-blue-800 flex items-center justify-center text-white text-3xl font-black shadow-md shrink-0 overflow-hidden">
              {user.avatar_url ? (
                <img
                  src={user.avatar_url}
                  alt={user.full_name || 'Avatar'}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{initials}</span>
              )}
            </div>
            <button
              onClick={() => fileInputRef.current?.click()}
              title="Changer la photo"
              className="absolute -bottom-1 -right-1 w-7 h-7 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full flex items-center justify-center shadow-md transition"
            >
              <LuCamera aria-hidden="true" className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Infos principales */}
          <div className="w-full min-w-0 flex-1 text-center sm:w-auto sm:text-left [overflow-wrap:anywhere]">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 mb-1">
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                {user.full_name || user.username}
              </h1>
              <span
                className={`px-2.5 py-0.5 text-xs font-bold rounded-full border ${roleColor}`}
              >
                {roleLabel}
              </span>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400">@{user.username}</p>
            {user.email && (
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5"><LuMail aria-hidden="true" className="inline-block shrink-0 align-[-0.125em]" /> {user.email}</p>
            )}
            {user.telephone && (
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5"><LuPhone aria-hidden="true" className="inline-block shrink-0 align-[-0.125em]" /> {user.telephone}</p>
            )}
          </div>

          {/* Bouton déconnexion */}
          <button
            onClick={handleLogout}
            className="shrink-0 flex items-center gap-2 px-4 py-2.5 rounded-xl border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-sm font-semibold transition shadow-sm"
          >
            <LuLogOut aria-hidden="true" className="w-4 h-4" />
            Déconnexion
          </button>
        </div>
      </div>

      {/* ── Section Photo de profil ── */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wider">
              Photo de profil
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Téléversez une photo personnelle ou sélectionnez un avatar recommandé.
            </p>
          </div>
          {user.avatar_url && (
            <button
              onClick={handleRemoveAvatar}
              className="text-xs font-semibold text-rose-500 hover:text-rose-700 dark:hover:text-rose-400 transition"
            >
              Supprimer la photo
            </button>
          )}
        </div>

        {/* Input fichier caché */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileUpload}
          className="hidden"
        />

        <div className="flex flex-col sm:flex-row items-center gap-6 pt-2">
          {/* Aperçu grand format */}
          <div className="relative">
            <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-indigo-900 to-blue-800 flex items-center justify-center text-white text-3xl font-black overflow-hidden shadow-md">
              {user.avatar_url ? (
                <img
                  src={user.avatar_url}
                  alt={user.full_name || 'Aperçu'}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{initials}</span>
              )}
            </div>
          </div>

          <div className="flex-1 space-y-4 text-center sm:text-left">
            {/* Actions upload */}
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold flex items-center gap-2 shadow-sm transition"
              >
                <LuUpload aria-hidden="true" className="w-4 h-4" />
                Téléverser une image
              </button>
              <span className="text-xs text-slate-400">PNG, JPG ou WEBP jusqu'à 2 Mo</span>
            </div>

            {/* Choix d'avatars pré-définis */}
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                Ou choisissez un avatar rapide :
              </p>
              <div className="flex items-center justify-center sm:justify-start gap-2.5">
                {presetAvatars.map((url, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectPreset(url)}
                    className={`w-10 h-10 rounded-xl overflow-hidden border-2 transition transform hover:scale-105 ${
                      user.avatar_url === url
                        ? 'border-indigo-600 ring-2 ring-indigo-500/30'
                        : 'border-transparent hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    <img src={url} alt={`Avatar ${idx + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {avatarSuccess && (
          <div className="mt-4 text-sm text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl px-4 py-2.5 flex items-center gap-2">
            <LuCheck aria-hidden="true" className="w-4 h-4 shrink-0" />
            Photo de profil mise à jour et synchronisée avec le header !
          </div>
        )}
      </div>

      {/* ── Informations du compte ── */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
        <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4">
          Informations du compte
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <InfoField label="Nom complet" value={user.full_name || '—'} />
          <InfoField label="Nom d'utilisateur" value={`@${user.username}`} />
          <InfoField label="Adresse e-mail" value={user.email || '—'} />

          {/* ── Champ Téléphone Interactif ── */}
          <div className="bg-slate-50 dark:bg-slate-700/40 p-4 rounded-xl border border-slate-100 dark:border-slate-700 transition">
            <div className="flex items-center justify-between mb-1.5">
              <span className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Numéro de téléphone
              </span>
              {!isEditingPhone && (
                <button
                  type="button"
                  onClick={() => {
                    setIsEditingPhone(true);
                    setPhoneError(null);
                    setPhoneInput(user.telephone || '');
                  }}
                  className="flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition"
                  title="Modifier le téléphone"
                >
                  <LuPencil aria-hidden="true" className="w-3.5 h-3.5" />
                  {user.telephone ? 'Modifier' : 'Ajouter'}
                </button>
              )}
            </div>

            {isEditingPhone ? (
              <div className="space-y-2.5 mt-2">
                <div className="relative">
                  <input
                    type="tel"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="+228 90 00 00 00"
                    autoFocus
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-indigo-400 dark:border-indigo-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none ring-2 ring-indigo-500/20 transition font-medium"
                  />
                </div>

                {phoneError && (
                  <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">
                    {phoneError}
                  </p>
                )}

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleSavePhone}
                    disabled={phoneSaving}
                    className="flex-1 py-2 px-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition disabled:opacity-50 flex items-center justify-center gap-1.5 shadow-sm"
                  >
                    {phoneSaving ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Enregistrement…</span>
                      </>
                    ) : (
                      <>
                        <LuCheck aria-hidden="true" className="w-3.5 h-3.5" />
                        <span>Sauvegarder</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsEditingPhone(false);
                      setPhoneError(null);
                      setPhoneInput(user.telephone || '');
                    }}
                    disabled={phoneSaving}
                    className="py-2 px-3 border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 rounded-lg text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-700 transition"
                  >
                    Annuler
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <span className={`text-sm font-semibold ${user.telephone ? 'text-slate-800 dark:text-white' : 'text-slate-400 italic'}`}>
                  {user.telephone || 'Aucun numéro renseigné'}
                </span>
              </div>
            )}
          </div>

          <InfoField label="Rôle" value={roleLabel} />
        </div>

        {/* Message de succès notification Toast pour le téléphone */}
        {phoneSuccess && (
          <div className="mt-4 text-xs font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl px-4 py-2.5 flex items-center gap-2 shadow-xs transition-all animate-fadeIn">
            <LuCheck aria-hidden="true" className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            Numéro de téléphone mis à jour et enregistré en base de données avec succès !
          </div>
        )}
      </div>

      {/* ── Section Mécanicien : Profil Pro ── */}
      {isMechanic && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
          <div className="flex justify-between items-center mb-5">
            <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wider">
              Profil Professionnel
            </h2>
            {!editMode && (
              <button
                onClick={() => setEditMode(true)}
                className="flex items-center gap-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 transition"
              >
                <LuSquarePen aria-hidden="true" className="w-4 h-4" />
                Modifier
              </button>
            )}
          </div>

          {profileLoading ? (
            <div className="space-y-3">
              {[1, 2].map((i) => (
                <div key={i} className="h-10 bg-slate-100 dark:bg-slate-700 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : editMode ? (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                  Spécialité
                </label>
                <input
                  type="text"
                  value={specialite}
                  onChange={(e) => setSpecialite(e.target.value)}
                  placeholder="Ex: Électricien auto, Pneumaticien…"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-transparent text-slate-900 dark:text-white text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                  Nom du garage (optionnel)
                </label>
                <input
                  type="text"
                  value={garageName}
                  onChange={(e) => setGarageName(e.target.value)}
                  placeholder="Ex: Garage Koffi Motors"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-transparent text-slate-900 dark:text-white text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition"
                />
              </div>

              {error && (
                <div className="text-sm text-rose-600 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 rounded-xl px-4 py-2.5">
                  {error}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  onClick={handleSaveProfile}
                  disabled={saving}
                  className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-sm transition disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {saving ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Enregistrement…
                    </>
                  ) : (
                    'Enregistrer'
                  )}
                </button>
                <button
                  onClick={() => {
                    setEditMode(false);
                    setError(null);
                    setSpecialite(mechanicProfile?.specialite || '');
                    setGarageName(mechanicProfile?.garage_name || '');
                  }}
                  className="px-5 py-3 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 font-bold rounded-xl text-sm hover:bg-slate-50 dark:hover:bg-slate-700 transition"
                >
                  Annuler
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <InfoField
                label="Spécialité"
                value={mechanicProfile?.specialite || 'Non renseignée'}
              />
              <InfoField
                label="Garage"
                value={mechanicProfile?.garage_name || 'Non renseigné'}
              />
              <InfoField
                label="Statut"
                value={
                  mechanicProfile?.est_disponible
                    ? <><FaCircle aria-hidden="true" className="inline-block text-emerald-500" /> En ligne</>
                    : <><FaCircle aria-hidden="true" className="inline-block text-rose-500" /> Hors ligne</>
                }
              />
            </div>
          )}

          {/* Message succès */}
          {saveSuccess && (
            <div className="mt-4 text-sm text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl px-4 py-2.5 flex items-center gap-2">
              <LuCheck aria-hidden="true" className="w-4 h-4 shrink-0" />
              Profil mis à jour avec succès !
            </div>
          )}
        </div>
      )}

      {/* ── Raccourcis rapides ── */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
        <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4">
          Navigation rapide
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {user.is_staff ? (
            <QuickLink
              to="/app/admin"
              icon={
                <LuLayoutDashboard aria-hidden="true" className="w-5 h-5 text-indigo-600 dark:text-indigo-400 group-hover:scale-110 transition-transform duration-200" />
              }
              iconBg="bg-indigo-50 dark:bg-indigo-950/50 group-hover:bg-indigo-100 dark:group-hover:bg-indigo-900/60"
              label="Administration"
              desc="Gérer la plateforme"
            />
          ) : isMechanic ? (
            <>
              <QuickLink
                to="/app/mechanic-dashboard"
                icon={
                  <LuLayoutDashboard aria-hidden="true" className="w-5 h-5 text-indigo-600 dark:text-indigo-400 group-hover:scale-110 transition-transform duration-200" />
                }
                iconBg="bg-indigo-50 dark:bg-indigo-950/50 group-hover:bg-indigo-100 dark:group-hover:bg-indigo-900/60"
                label="Tableau de bord"
                desc="Voir les KPIs et missions"
              />
              <QuickLink
                to="/app/history"
                icon={
                  <LuHistory aria-hidden="true" className="w-5 h-5 text-blue-600 dark:text-blue-400 group-hover:scale-110 transition-transform duration-200" />
                }
                iconBg="bg-blue-50 dark:bg-blue-950/50 group-hover:bg-blue-100 dark:group-hover:bg-blue-900/60"
                label="Historique & Gains"
                desc="Toutes mes interventions"
              />
            </>
          ) : (
            <>
              <QuickLink
                to="/app/driver-dashboard"
                icon={
                  <LuLayoutDashboard aria-hidden="true" className="w-5 h-5 text-indigo-600 dark:text-indigo-400 group-hover:scale-110 transition-transform duration-200" />
                }
                iconBg="bg-indigo-50 dark:bg-indigo-950/50 group-hover:bg-indigo-100 dark:group-hover:bg-indigo-900/60"
                label="Mon Dashboard"
                desc="Vue d'ensemble de mon compte"
              />
              <QuickLink
                to="/app/history"
                icon={
                  <LuHistory aria-hidden="true" className="w-5 h-5 text-blue-600 dark:text-blue-400 group-hover:scale-110 transition-transform duration-200" />
                }
                iconBg="bg-blue-50 dark:bg-blue-950/50 group-hover:bg-blue-100 dark:group-hover:bg-blue-900/60"
                label="Historique"
                desc="Mes demandes de dépannage"
              />
              <QuickLink
                to="/app/report-breakdown"
                icon={
                  <LuTriangleAlert aria-hidden="true" className="w-5 h-5 text-indigo-600 dark:text-indigo-400 group-hover:scale-110 transition-transform duration-200" />
                }
                iconBg="bg-indigo-50 dark:bg-indigo-950/50 group-hover:bg-indigo-100 dark:group-hover:bg-indigo-900/60"
                label="Signaler une panne"
                desc="Demander une assistance"
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
};

// ── Sous-composant champ d'info ──
const InfoField: React.FC<{ label: string; value: React.ReactNode }> =({ label, value }) => (
  <div className="min-w-0 [overflow-wrap:anywhere] bg-slate-50 dark:bg-slate-700/40 px-4 py-3 rounded-xl border border-slate-100 dark:border-slate-700">
    <span className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">
      {label}
    </span>
    <span className="text-sm font-semibold text-slate-800 dark:text-white">{value}</span>
  </div>
);

// ── Sous-composant lien rapide ──
const QuickLink: React.FC<{
  to: string;
  icon: React.ReactNode;
  iconBg: string;
  label: string;
  desc: string;
}> = ({ to, icon, iconBg, label, desc }) => {
  const navigate = useNavigate();
  return (
    <button
      onClick={() => navigate(to)}
      className="flex items-center gap-3.5 p-4 rounded-xl border border-slate-200 dark:border-slate-700/80 hover:border-indigo-500/50 dark:hover:border-indigo-500/50 hover:bg-slate-50/80 dark:hover:bg-slate-700/40 transition-all duration-200 text-left group shadow-xs hover:shadow-md"
    >
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-colors duration-200 ${iconBg}`}>
        {icon}
      </div>
      <div>
        <p className="text-sm font-bold text-slate-800 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors duration-200">
          {label}
        </p>
        <p className="text-xs text-slate-400 mt-0.5">{desc}</p>
      </div>
      <LuChevronRight aria-hidden="true" className="w-4 h-4 ml-auto text-slate-300 dark:text-slate-600 group-hover:text-indigo-500 group-hover:translate-x-0.5 transition-all duration-200" />
    </button>
  );
};

export default Profile;
