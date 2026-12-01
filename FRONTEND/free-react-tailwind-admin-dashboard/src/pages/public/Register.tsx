import { LuInfo, LuLoaderCircle } from "react-icons/lu";
import React, { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { CredentialResponse } from '@react-oauth/google';
import GoogleButton from '../../components/common/GoogleButton';
import MecaLinkLogo from '../../components/common/MecaLinkLogo';
import { useAuth } from '../../context/AuthContext';

interface RegisterFormState {
  fullName: string;
  phone: string;
  email: string;
  password: string;
  confirmPassword: string;
}

const initialForm: RegisterFormState = {
  fullName: '',
  phone: '',
  email: '',
  password: '',
  confirmPassword: '',
};

const Register: React.FC = () => {
  const navigate = useNavigate();
  const { register, loginWithGoogle } = useAuth();

  const [form, setForm] = useState<RegisterFormState>(initialForm);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleSuccess = async (credentialResponse: CredentialResponse) => {
    if (credentialResponse.credential) {
      setLoading(true);
      setError(null);
      try {
        await loginWithGoogle(credentialResponse.credential);
        navigate('/app');
      } catch (err: any) {
        setError('Erreur lors de la connexion avec Google.');
      } finally {
        setLoading(false);
      }
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (error) setError(null);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (form.fullName.trim().split(/\s+/).length < 2) {
      setError('Indiquez votre prénom et votre nom.');
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await register({
        username: form.email, // Or use a separate username field
        email: form.email,
        telephone: form.phone,
        password: form.password,
        role: 'USAGER', // Default role for registration via this form
        full_name: form.fullName,
      });
      // After registration, usually redirect to login or auto-login
      // For now, let's redirect to login with a success message (mocked)
      navigate('/login');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Erreur lors de l\'inscription. Veuillez réessayer.');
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
            Créer un compte Usager
          </h1>
          <p className="mt-1.5 text-sm text-body dark:text-bodydark">
            Bénéficiez d'une assistance automobile géolocalisée instantanée au Togo.
          </p>
        </div>

        {/* ── Google OAuth Login ── */}
        <GoogleButton
          onSuccess={handleGoogleSuccess}
          onError={() => console.error('Erreur lors de la connexion Google')}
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
        <form onSubmit={handleSubmit} noValidate id="register-form">
          {/* Nom complet */}
          <div className="mb-4">
            <label
              htmlFor="register-fullname"
              className="mb-2 block text-sm font-medium text-black dark:text-white"
            >
              Nom complet <span className="text-red-500">*</span>
            </label>
            <input
              id="register-fullname"
              type="text"
              name="fullName"
              required
              value={form.fullName}
              onChange={handleChange}
              placeholder="AWESSO Georges"
              className="w-full rounded-xl border border-gray-300 bg-transparent py-3 px-5 text-black outline-none transition focus:border-primary active:border-primary dark:border-form-strokedark dark:bg-form-input dark:text-white dark:focus:border-primary"
            />
          </div>

          <div className="mb-4 grid gap-4 sm:grid-cols-2">
            {/* Numéro de téléphone */}
            <div>
              <label
                htmlFor="register-phone"
                className="mb-2 block text-sm font-medium text-black dark:text-white"
              >
                Numéro de Téléphone <span className="text-red-500">*</span>
              </label>
              <input
                id="register-phone"
                type="tel"
                name="phone"
                required
                value={form.phone}
                onChange={handleChange}
                placeholder="+228 90 44 35 04"
                className="w-full rounded-xl border border-gray-300 bg-transparent py-3 px-5 text-black outline-none transition focus:border-primary active:border-primary dark:border-form-strokedark dark:bg-form-input dark:text-white dark:focus:border-primary"
              />
            </div>

            {/* Adresse Email */}
            <div>
              <label
                htmlFor="register-email"
                className="mb-2 block text-sm font-medium text-black dark:text-white"
              >
                Adresse Email <span className="text-red-500">*</span>
              </label>
              <input
                id="register-email"
                type="email"
                name="email"
                required
                value={form.email}
                onChange={handleChange}
                placeholder="awessogeorges01@gmail.com"
                className="w-full rounded-xl border border-gray-300 bg-transparent py-3 px-5 text-black outline-none transition focus:border-primary active:border-primary dark:border-form-strokedark dark:bg-form-input dark:text-white dark:focus:border-primary"
              />
            </div>
          </div>

          <div className="mb-5 grid gap-4 sm:grid-cols-2">
            {/* Mot de passe */}
            <div>
              <label
                htmlFor="register-password"
                className="mb-2 block text-sm font-medium text-black dark:text-white"
              >
                Mot de passe <span className="text-red-500">*</span>
              </label>
              <input
                id="register-password"
                type="password"
                name="password"
                required
                value={form.password}
                onChange={handleChange}
                placeholder="••••••••"
                className="w-full rounded-xl border border-gray-300 bg-transparent py-3 px-5 text-black outline-none transition focus:border-primary active:border-primary dark:border-form-strokedark dark:bg-form-input dark:text-white dark:focus:border-primary"
              />
            </div>

            {/* Confirmer le mot de passe */}
            <div>
              <label
                htmlFor="register-confirm-password"
                className="mb-2 block text-sm font-medium text-black dark:text-white"
              >
                Confirmer le mot de passe <span className="text-red-500">*</span>
              </label>
              <input
                id="register-confirm-password"
                type="password"
                name="confirmPassword"
                required
                value={form.confirmPassword}
                onChange={handleChange}
                placeholder="••••••••"
                className="w-full rounded-xl border border-gray-300 bg-transparent py-3 px-5 text-black outline-none transition focus:border-primary active:border-primary dark:border-form-strokedark dark:bg-form-input dark:text-white dark:focus:border-primary"
              />
            </div>
          </div>

          {/* Mechanic Notice Box */}
          <div className="mt-4 mb-6 rounded-md border border-primary/20 bg-primary/5 p-4 text-sm text-body dark:text-bodydark">
            <div className="flex items-start gap-2.5">
              <LuInfo aria-hidden="true" className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <p>
                Vous êtes mécanicien ou propriétaire de garage ? L'inscription des prestataires est gérée exclusivement par notre équipe administration. Contactez-nous au <strong className="font-semibold text-black dark:text-white">+228 90443504</strong> pour faire certifier votre profil.
              </p>
            </div>
          </div>

          {/* Submit CTA Button */}
          <button
            id="register-submit-btn"
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-primary py-3.5 px-6 text-center font-semibold text-white shadow-md hover:bg-opacity-90 transition-all duration-300 active:scale-95 disabled:cursor-not-allowed disabled:opacity-70 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <LuLoaderCircle aria-hidden="true" className="h-5 w-5 animate-spin" />
                Création du compte…
              </>
            ) : (
              'Créer mon compte'
            )}
          </button>
        </form>

        {/* Footer Link */}
        <p className="mt-6 text-center text-sm text-body dark:text-bodydark">
          Vous avez déjà un compte ?{' '}
          <Link
            to="/login"
            id="register-login-link"
            className="font-semibold text-primary hover:underline transition"
          >
            Se connecter
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
