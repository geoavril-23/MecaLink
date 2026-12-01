import { LuCheck, LuLoaderCircle, LuMail, LuMapPin, LuMessageSquare, LuPencil, LuPhone, LuSend, LuUser } from "react-icons/lu";
import React, { useState, type FormEvent } from 'react';
import api from '../../services/api';

// ─────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────
interface ContactFormState {
  fullName: string;
  email: string;
  subject: string;
  message: string;
}

type FieldName = keyof ContactFormState;
type FormErrors = Partial<Record<FieldName, string>>;

interface InfoItem {
  icon: React.ReactNode;
  label: string;
  value: string;
  href?: string;
}

// ─────────────────────────────────────────────
// Data
// ─────────────────────────────────────────────
const infoItems: InfoItem[] = [
  {
    icon: (
      <LuPhone aria-hidden="true" className="h-5 w-5 text-primary" strokeWidth={1.8} />
    ),
    label: 'Téléphone',
    value: '+228 90443504',
    href: 'tel:+22890443504',
  },
  {
    icon: (
      <LuMail aria-hidden="true" className="h-5 w-5 text-primary" strokeWidth={1.8} />
    ),
    label: 'Email',
    value: 'awessogeorges01@gmail.com',
    href: 'mailto:awessogeorges01@gmail.com',
  },
  {
    icon: (
      <LuMapPin aria-hidden="true" className="h-5 w-5 text-primary" strokeWidth={1.8} />
    ),
    label: 'Adresse',
    value: 'Lomé, Togo',
  },
];

const fields: {
  name: FieldName;
  label: string;
  placeholder: string;
  icon: React.ReactNode;
  type: 'text' | 'email' | 'textarea';
  autoComplete?: string;
}[] = [
  { name: 'fullName', label: 'Nom complet', placeholder: 'Votre nom et prénom', icon: <LuUser aria-hidden="true" />, type: 'text', autoComplete: 'name' },
  { name: 'email', label: 'Adresse e-mail', placeholder: 'vous@exemple.com', icon: <LuMail aria-hidden="true" />, type: 'email', autoComplete: 'email' },
  { name: 'subject', label: 'Sujet', placeholder: 'Objet de votre message', icon: <LuPencil aria-hidden="true" />, type: 'text' },
  { name: 'message', label: 'Message', placeholder: 'Décrivez votre demande en détail…', icon: <LuMessageSquare aria-hidden="true" />, type: 'textarea' },
];

const initialForm: ContactFormState = {
  fullName: '',
  email: '',
  subject: '',
  message: '',
};

const validate = (form: ContactFormState): FormErrors => {
  const errors: FormErrors = {};
  fields.forEach(({ name }) => {
    if (!form[name].trim()) errors[name] = 'Ce champ est obligatoire.';
  });
  if (!errors.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
    errors.email = 'Adresse e-mail invalide.';
  }
  return errors;
};

const card = 'rounded-3xl border border-stroke bg-white p-5 shadow-lg shadow-slate-200/60 sm:p-8 dark:border-strokedark dark:bg-boxdark dark:shadow-none';

// ─────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────
const Contact: React.FC = () => {
  const [form, setForm] = useState<ContactFormState>(initialForm);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [sendError, setSendError] = useState('');

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ): void => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setLoading(true);
    setSendError('');
    try {
      await api.post('/contact/', {
        full_name: form.fullName.trim(),
        email: form.email.trim(),
        subject: form.subject.trim(),
        message: form.message.trim(),
      });
      setSubmitted(true);
      setForm(initialForm);
    } catch (err) {
      const status = (err as { response?: { status?: number } }).response?.status;
      setSendError(
        status === 429
          ? 'Trop de messages envoyés. Réessayez dans une heure.'
          : 'Votre message n’a pas pu être envoyé. Vérifiez les champs et votre connexion.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col">

      {/* ── Page Header ── */}
      <section className="relative overflow-hidden bg-white dark:bg-boxdark py-14 px-4 text-center">
        <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[500px] h-[260px] rounded-full bg-primary opacity-[0.05] blur-3xl" />
        <div className="relative mx-auto max-w-2xl">
          <span className="mb-4 inline-block rounded-full bg-primary/10 px-4 py-1.5 text-sm font-semibold text-primary">
            Contactez-nous
          </span>
          <h1 className="mt-2 text-4xl font-extrabold text-black dark:text-white sm:text-5xl">
            Une question ?{' '}
            <span className="text-primary">Parlons-en</span>
          </h1>
          <p className="mt-4 text-base leading-relaxed text-body dark:text-bodydark">
            Une question, un partenariat, ou simplement envie d'en savoir plus ? Notre équipe vous
            répond dans les plus brefs délais.
          </p>
        </div>
      </section>

      {/* ── Main Content ── */}
      <section className="bg-gray-2 dark:bg-boxdark-2 py-10 px-4 sm:py-16">
        <div className="mx-auto grid max-w-5xl grid-cols-1 gap-8 lg:grid-cols-3">

          {/* ── Info Panel ── */}
          <aside className="flex flex-col gap-5">
            <div className={card}>
              <h2 className="mb-5 text-lg font-bold text-black dark:text-white">
                Nos coordonnées
              </h2>
              <div className="flex flex-col gap-5">
                {infoItems.map((item) => (
                  <div key={item.label} className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10">
                      {item.icon}
                    </div>
                    <div className="min-w-0 [overflow-wrap:anywhere]">
                      <p className="text-xs font-medium uppercase tracking-wide text-body dark:text-bodydark">
                        {item.label}
                      </p>
                      {item.href ? (
                        <a
                          href={item.href}
                          className="mt-0.5 block text-sm font-semibold text-black transition hover:text-primary dark:text-white"
                        >
                          {item.value}
                        </a>
                      ) : (
                        <p className="mt-0.5 text-sm font-semibold text-black dark:text-white">
                          {item.value}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </aside>

          {/* ── Contact Form ── */}
          <div className="min-w-0 lg:col-span-2">
            <div className={card}>
              <div className="mb-6 flex items-center gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-indigo-600 to-blue-500 text-xl text-white shadow-md shadow-indigo-500/30">
                  <LuSend aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-xl font-bold text-black dark:text-white">Envoyer un message</h2>
                  <p className="text-sm text-body dark:text-bodydark">Tous les champs sont obligatoires.</p>
                </div>
              </div>

              {submitted ? (
                <div
                  id="contact-success"
                  className="flex flex-col items-center justify-center gap-4 rounded-3xl bg-primary/5 py-12 px-4 text-center"
                >
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                    <LuCheck aria-hidden="true" className="h-8 w-8 text-primary" />
                  </div>
                  <div>
                    <p className="text-lg font-semibold text-black dark:text-white">
                      Message envoyé !
                    </p>
                    <p className="mt-1 text-sm text-body dark:text-bodydark">
                      Merci, notre équipe vous répondra par e-mail.
                    </p>
                  </div>
                  <button
                    id="contact-reset"
                    onClick={() => setSubmitted(false)}
                    className="mt-2 rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-opacity-90"
                  >
                    Envoyer un autre message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate id="contact-form">
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    {fields.map(({ name, label, placeholder, icon, type, autoComplete }) => {
                      const error = errors[name];
                      const shared = {
                        id: `contact-${name}`,
                        name,
                        required: true,
                        value: form[name],
                        onChange: handleChange,
                        placeholder,
                        'aria-invalid': !!error,
                        'aria-describedby': error ? `contact-${name}-error` : undefined,
                        className: `peer w-full rounded-2xl border bg-gray-50 py-3.5 pl-12 pr-4 text-sm text-black outline-none transition placeholder:text-gray-400 focus:bg-white focus:ring-4 dark:bg-white/[0.04] dark:text-white dark:focus:bg-transparent ${
                          error
                            ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
                            : 'border-gray-200 hover:border-gray-300 focus:border-primary focus:ring-primary/15 dark:border-strokedark'
                        }`,
                      };
                      return (
                        // Sujet et message occupent toute la largeur
                        <div key={name} className={name === 'subject' || name === 'message' ? 'sm:col-span-2' : ''}>
                          <label htmlFor={`contact-${name}`} className="mb-2 block text-sm font-semibold text-black dark:text-white">
                            {label}
                          </label>
                          <div className="relative">
                            {type === 'textarea' ? (
                              <textarea {...shared} rows={5} className={`${shared.className} resize-none`} />
                            ) : (
                              <input {...shared} type={type} autoComplete={autoComplete} />
                            )}
                            <span
                              className={`pointer-events-none absolute left-4 text-lg text-gray-400 transition peer-focus:text-primary ${
                                type === 'textarea' ? 'top-4' : 'top-1/2 -translate-y-1/2'
                              }`}
                            >
                              {icon}
                            </span>
                          </div>
                          {error && (
                            <p id={`contact-${name}-error`} role="alert" className="mt-1.5 pl-4 text-xs font-medium text-rose-500">
                              {error}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {sendError && (
                    <p role="alert" className="mt-4 rounded-2xl bg-rose-50 p-3 text-sm font-medium text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
                      {sendError}
                    </p>
                  )}

                  <button
                    id="contact-submit"
                    type="submit"
                    disabled={loading}
                    className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-indigo-600 to-blue-500 py-3.5 px-6 text-base font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {loading ? (
                      <>
                        <LuLoaderCircle aria-hidden="true" className="h-5 w-5 animate-spin" />
                        Envoi en cours…
                      </>
                    ) : (
                      <>
                        <LuSend aria-hidden="true" className="h-5 w-5" />
                        Envoyer le message
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Contact;
