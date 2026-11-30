import { LuLoaderCircle } from "react-icons/lu";
import React, { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { CredentialResponse } from '@react-oauth/google';
import GoogleButton from '../../components/common/GoogleButton';
import MecaLinkLogo from '../../components/common/MecaLinkLogo';
import { useAuth } from '../../context/AuthContext';

const Login: React.FC = () => {
  const navigate = useNavigate();
  const { login, loginWithGoogle } = useAuth();

  const [identifier, setIdentifier] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [rememberMe, setRememberMe] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleSuccess = async (credentialResponse: CredentialResponse) => {
    if (credentialResponse.credential) {
      setLoading(true);
      setError(null);
      try {
        const userData = await loginWithGoogle(credentialResponse.credential);
        const role = (userData?.role || '').toUpperCase();
        if (role === 'MECANICIEN' || role === 'MECHANIC') {
          navigate('/app/mechanic-dashboard');
        } else {
          navigate('/app/driver-dashboard');
        }
      } catch (err: any) {
        setError(
          err.response?.data?.error ||
            'Erreur lors de la connexion avec Google. Veuillez réessayer.'
        );
      } finally {
        setLoading(false);
      }
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const result = await login({ username: identifier, password });
      // Redirection basée sur le rôle retourné par le backend
      const role = (result as any)?.role?.toUpperCase?.() || '';
      if (role === 'MECANICIEN' || role === 'MECHANIC') {
        navigate('/app/mechanic-dashboard');
      } else {
        navigate('/app');
      }
    } catch (err: any) {
      // Sans réponse exploitable, le problème vient du serveur et non des identifiants
      setError(
        !err.response || err.response.status >= 500
          ? 'Serveur injoignable. Vérifiez que le backend est démarré puis réessayez.'
          : err.response.data?.detail || 'Identifiants invalides. Veuillez réessayer.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-gray-2 dark:bg-boxdark-2 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-lg rounded-2xl border border-gray-300 bg-white p-5 sm:p-8 shadow-lg dark:border-strokedark dark:bg-boxdark">
        {/* ── Logo Centered ── */}
        <div className="mb-6 flex justify-center">
          <MecaLinkLogo />
        </div>

        {/* ── Header ── */}
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold text-black dark:text-white">
            Connexion à MecaLink
          </h1>
          <p className="mt-1.5 text-sm text-body dark:text-bodydark">
            Accédez à votre espace pour gérer vos demandes d'assistance.
          </p>
        </div>

        {/* ── Google OAuth Login ── */}
        <GoogleButton
          onSuccess={handleGoogleSuccess}
          onError={() => setError('Erreur lors de la connexion Google')}
        />

        {/* ── Separator Divider ── */}
        <div className="my-6 flex items-center justify-center gap-3">
          <span className="h-px w-full bg-stroke dark:bg-strokedark"></span>
          <span className="text-xs font-medium text-bodydark2 uppercase shrink-0">ou avec email</span>
          <span className="h-px w-full bg-stroke dark:bg-strokedark"></span>
        </div>

        {/* ── Error message ── */}
        {error && (
          <div className="mb-4 rounded border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-500">
            {error}
          </div>
        )}

        {/* ── Form ── */}
        <form onSubmit={handleSubmit} noValidate id="login-form">
          {/* Identifiant */}
          <div className="mb-4">
            <label
              htmlFor="login-identifier"
              className="mb-2 block text-sm font-medium text-black dark:text-white"
            >
              Adresse Email ou Téléphone <span className="text-red-500">*</span>
            </label>
            <input
              id="login-identifier"
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="Ex: +228 90443504 ou exemple@gmail.com"
              className="w-full rounded-xl border border-gray-300 bg-transparent py-3 px-5 text-black outline-none transition focus:border-primary active:border-primary dark:border-form-strokedark dark:bg-form-input dark:text-white dark:focus:border-primary"
            />
          </div>

          {/* Mot de passe */}
          <div className="mb-5">
            <label
              htmlFor="login-password"
              className="mb-2 block text-sm font-medium text-black dark:text-white"
            >
              Mot de passe <span className="text-red-500">*</span>
            </label>
            <input
              id="login-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-gray-300 bg-transparent py-3 px-5 text-black outline-none transition focus:border-primary active:border-primary dark:border-form-strokedark dark:bg-form-input dark:text-white dark:focus:border-primary"
            />
          </div>

          {/* Extra Actions */}
          <div className="mb-6 flex items-center justify-between">
            <label className="flex cursor-pointer select-none items-center text-sm font-medium text-black dark:text-white">
              <input
                type="checkbox"
                id="login-remember"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="mr-2 h-4 w-4 rounded border-stroke text-primary accent-primary focus:ring-primary dark:border-strokedark"
              />
              Se souvenir de moi
            </label>

            <Link
              to="/contact"
              id="login-forgot-password"
              className="text-sm font-medium text-primary transition hover:underline"
            >
              Mot de passe oublié ?
            </Link>
          </div>

          {/* Submit CTA Button */}
          <button
            id="login-submit-btn"
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-primary py-3.5 px-6 text-center font-semibold text-white shadow-md hover:bg-opacity-90 transition-all duration-300 active:scale-95 disabled:cursor-not-allowed disabled:opacity-70 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <LuLoaderCircle aria-hidden="true" className="h-5 w-5 animate-spin" />
                Connexion en cours…
              </>
            ) : (
              'Se connecter'
            )}
          </button>
        </form>

        {/* Footer Link */}
        <p className="mt-6 text-center text-sm text-body dark:text-bodydark">
          Vous n'avez pas de compte ?{' '}
          <Link
            to="/register"
            id="login-register-link"
            className="font-semibold text-primary hover:underline transition"
          >
            S'inscrire
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
