import { LuCheck, LuLoaderCircle, LuMail, LuMapPin, LuPhone, LuSend } from "react-icons/lu";
import React, { useState, type FormEvent } from 'react';

// ─────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────
interface ContactFormState {
  fullName: string;
  email: string;
  subject: string;
  message: string;
}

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

const initialForm: ContactFormState = {
  fullName: '',
  email: '',
  subject: '',
  message: '',
};

// ─────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────
const Contact: React.FC = () => {
  const [form, setForm] = useState<ContactFormState>(initialForm);
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ): void => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    setLoading(true);
    // Simulate async submission
    setTimeout(() => {
      setLoading(false);
      setSubmitted(true);
      setForm(initialForm);
    }, 1200);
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
      <section className="bg-gray-2 dark:bg-boxdark-2 py-16 px-4">
        <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-3">

          {/* ── Info Panel ── */}
          <aside className="flex flex-col gap-5">
            <div className="rounded-sm border border-stroke bg-white p-6 shadow-default dark:border-strokedark dark:bg-boxdark">
              <h2 className="mb-5 text-lg font-bold text-black dark:text-white">
                Nos coordonnées
              </h2>
              <div className="flex flex-col gap-5">
                {infoItems.map((item) => (
                  <div key={item.label} className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-gray-2 dark:bg-boxdark-2">
                      {item.icon}
                    </div>
                    <div>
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

            {/* Availability note */}
          </aside>

          {/* ── Contact Form ── */}
          <div className="lg:col-span-2">
            <div className="rounded-sm border border-stroke bg-white p-6 shadow-default dark:border-strokedark dark:bg-boxdark">
              <h2 className="mb-6 text-lg font-bold text-black dark:text-white">
                Envoyer un message
              </h2>

              {submitted ? (
                <div
                  id="contact-success"
                  className="flex flex-col items-center justify-center gap-4 rounded-md border border-stroke bg-gray-2 py-12 text-center dark:border-strokedark dark:bg-boxdark-2"
                >
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                    <LuCheck aria-hidden="true" className="h-8 w-8 text-primary" />
                  </div>
                  <div>
                    <p className="text-lg font-semibold text-black dark:text-white">
                      Message envoyé !
                    </p>
                    <p className="mt-1 text-sm text-body dark:text-bodydark">
                      Nous vous répondrons dans les 24 heures.
                    </p>
                  </div>
                  <button
                    id="contact-reset"
                    onClick={() => setSubmitted(false)}
                    className="mt-2 rounded-md bg-primary px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-opacity-90"
                  >
                    Envoyer un autre message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate id="contact-form">
                  <div className="mb-5 grid gap-5 sm:grid-cols-2">
                    {/* Nom complet */}
                    <div>
                      <label
                        htmlFor="contact-fullName"
                        className="mb-2.5 block text-sm font-medium text-black dark:text-white"
                      >
                        Nom complet <span className="text-red-500">*</span>
                      </label>
                      <input
                        id="contact-fullName"
                        type="text"
                        name="fullName"
                        required
                        value={form.fullName}
                        onChange={handleChange}
                        placeholder="Jean Dupont"
                        className="w-full rounded border-[1.5px] border-stroke bg-transparent py-3 px-5 text-black outline-none transition focus:border-primary active:border-primary dark:border-form-strokedark dark:bg-form-input dark:text-white"
                      />
                    </div>

                    {/* Adresse Email */}
                    <div>
                      <label
                        htmlFor="contact-email"
                        className="mb-2.5 block text-sm font-medium text-black dark:text-white"
                      >
                        Adresse Email <span className="text-red-500">*</span>
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        name="email"
                        required
                        value={form.email}
                        onChange={handleChange}
                        placeholder="votre@email.com"
                        className="w-full rounded border-[1.5px] border-stroke bg-transparent py-3 px-5 text-black outline-none transition focus:border-primary active:border-primary dark:border-form-strokedark dark:bg-form-input dark:text-white"
                      />
                    </div>
                  </div>

                  {/* Sujet */}
                  <div className="mb-5">
                    <label
                      htmlFor="contact-subject"
                      className="mb-2.5 block text-sm font-medium text-black dark:text-white"
                    >
                      Sujet <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="contact-subject"
                      type="text"
                      name="subject"
                      required
                      value={form.subject}
                      onChange={handleChange}
                      placeholder="Objet de votre message"
                      className="w-full rounded border-[1.5px] border-stroke bg-transparent py-3 px-5 text-black outline-none transition focus:border-primary active:border-primary dark:border-form-strokedark dark:bg-form-input dark:text-white"
                    />
                  </div>

                  {/* Message */}
                  <div className="mb-6">
                    <label
                      htmlFor="contact-message"
                      className="mb-2.5 block text-sm font-medium text-black dark:text-white"
                    >
                      Message <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      id="contact-message"
                      name="message"
                      required
                      rows={6}
                      value={form.message}
                      onChange={handleChange}
                      placeholder="Décrivez votre demande en détail..."
                      className="w-full rounded border-[1.5px] border-stroke bg-transparent py-3 px-5 text-black outline-none transition focus:border-primary active:border-primary dark:border-form-strokedark dark:bg-form-input dark:text-white resize-none"
                    />
                  </div>

                  <button
                    id="contact-submit"
                    type="submit"
                    disabled={loading}
                    className="flex w-full items-center justify-center gap-2 rounded-md bg-primary py-3.5 px-6 text-base font-semibold text-white shadow-md transition hover:bg-opacity-90 active:scale-95 disabled:cursor-not-allowed disabled:opacity-70"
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
