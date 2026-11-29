import { LuLock, LuMapPin, LuStar, LuTriangleAlert, LuZap } from "react-icons/lu";
import React from 'react';
import { Link } from 'react-router-dom';

// ─────────────────────────────────────────────
// Data
// ─────────────────────────────────────────────
const features: { icon: React.ReactNode; title: string; description: string }[] = [
  {
    icon: (
      <LuMapPin aria-hidden="true" className="w-8 h-8 text-primary" strokeWidth={1.6} />
    ),
    title: 'Géolocalisation Instantanée',
    description:
      'Trouvez le mécanicien qualifié le plus proche de vous en quelques secondes grâce à notre technologie de géolocalisation en temps réel.',
  },
  {
    icon: (
      <LuLock aria-hidden="true" className="w-8 h-8 text-primary" strokeWidth={1.6} />
    ),
    title: 'Paiement Sécurisé Séquestre',
    description:
      "Votre paiement via T-Money ou Flooz est retenu sous séquestre. Le mécanicien n'est payé qu'après validation de l'intervention par vos soins.",
  },
  {
    icon: (
      <LuStar aria-hidden="true" className="w-8 h-8 text-primary" strokeWidth={1.6} />
    ),
    title: 'Notation & Transparence',
    description:
      "Un système de notation rigoureux vous permet d'évaluer chaque intervention. Évitez la surenchère des prix et choisissez en toute confiance.",
  },
  {
    icon: (
      <LuZap aria-hidden="true" className="w-8 h-8 text-primary" strokeWidth={1.6} />
    ),
    title: 'Intervention Rapide',
    description:
      "Recevez une confirmation de prise en charge en moins de 5 minutes. Nos mécaniciens partenaires s'engagent sur des délais d'intervention précis.",
  },
];

const stats: { value: string; label: string }[] = [
  { value: '500+', label: 'Mécaniciens partenaires' },
  { value: '10 000+', label: 'Pannes résolues' },
  { value: '4.8/5', label: 'Note moyenne' },
  { value: '< 5 min', label: 'Temps de réponse' },
];

const howItWorks: { step: string; title: string; description: string }[] = [
  {
    step: '01',
    title: 'Signalez votre panne',
    description: 'Décrivez votre panne et partagez votre position GPS en quelques secondes.',
  },
  {
    step: '02',
    title: 'Choisissez un mécanicien',
    description: 'Consultez les profils, notes et tarifs des mécaniciens disponibles à proximité.',
  },
  {
    step: '03',
    title: "Suivez l'intervention",
    description: "Tracez l'arrivée du mécanicien en temps réel et validez l'intervention à la fin.",
  },
  {
    step: '04',
    title: 'Payez en toute sécurité',
    description: 'Libérez le paiement séquestré via T-Money ou Flooz une fois satisfait.',
  },
];

// ─────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────
const Home: React.FC = () => {
  return (
    <div className="flex flex-col">
      {/* ── Hero ── */}
      <section className="relative overflow-hidden bg-white dark:bg-boxdark py-20 md:py-32 px-4">
        <div className="pointer-events-none absolute -top-32 -left-32 w-[500px] h-[500px] rounded-full bg-primary opacity-[0.06] blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -right-32 w-[500px] h-[500px] rounded-full bg-primary opacity-[0.06] blur-3xl" />

        <div className="relative mx-auto max-w-4xl text-center">

          <h1 className="mt-4 text-4xl font-extrabold leading-tight tracking-tight text-black dark:text-white sm:text-5xl md:text-6xl">
            MecaLink — Votre panne,
            <br />
            <span className="text-primary">notre priorité</span>{' '}
            <span className="text-primary">en un clic.</span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-body dark:text-bodydark md:text-lg">
            Assistance automobile géolocalisée instantanée au Togo. Dépannage rapide et paiements
            sécurisés via{' '}
            <strong className="font-semibold text-black dark:text-white">T-Money &amp; Flooz</strong>.
          </p>

          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              to="/register"
              id="hero-cta-register"
              className="inline-flex items-center gap-2 rounded-full bg-primary px-8 py-3.5 text-base font-semibold text-white shadow-md transition hover:bg-opacity-90 active:scale-95"
            >
              <LuTriangleAlert aria-hidden="true" className="h-5 w-5" />
              Signaler une panne
            </Link>
            <Link
              to="/comment-ca-marche"
              className="rounded-full border-2 border-primary text-primary hover:bg-primary hover:text-white px-8 py-3.5 text-center font-semibold transition-all duration-300"
            >
              Résoudre un problème
            </Link>
          </div>
        </div>
      </section>

      {/* ── Stats banner ── */}
      <section className="border-y border-stroke dark:border-strokedark bg-gray-2 dark:bg-boxdark-2 py-10 px-4">
        <div className="mx-auto grid max-w-5xl grid-cols-2 gap-6 md:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="flex flex-col items-center text-center">
              <span className="text-3xl font-extrabold text-primary">{s.value}</span>
              <span className="mt-1 text-sm text-body dark:text-bodydark">{s.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ── Features grid ── */}
      <section className="bg-white dark:bg-boxdark py-20 px-4">
        <div className="mx-auto max-w-5xl">
          <h2 className="mb-2 text-center text-3xl font-bold text-black dark:text-white">
            Pourquoi choisir{' '}
            <span className="text-primary">MecaLink</span>
            {' '}?
          </h2>
          <p className="mb-12 text-center text-body dark:text-bodydark">
            Une solution complète conçue pour le conducteur togolais.
          </p>
          <div className="grid gap-6 sm:grid-cols-2">
            {features.map((f) => (
              <div
                key={f.title}
                className="group rounded-sm border border-stroke bg-white p-6 shadow-default transition hover:border-primary dark:border-strokedark dark:bg-boxdark"
              >
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-md bg-gray-2 dark:bg-boxdark-2 transition group-hover:bg-primary/10">
                  {f.icon}
                </div>
                <h3 className="mb-2 text-lg font-semibold text-black dark:text-white">{f.title}</h3>
                <p className="text-sm leading-relaxed text-body dark:text-bodydark">{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section className="bg-gray-2 dark:bg-boxdark-2 py-20 px-4">
        <div className="mx-auto max-w-5xl">
          <h2 className="mb-2 text-center text-3xl font-bold text-black dark:text-white">
            Comment ça{' '}
            <span className="text-primary">fonctionne</span>
            {' '}?
          </h2>
          <p className="mb-12 text-center text-body dark:text-bodydark">
            4 étapes simples pour retrouver la route.
          </p>
          <div className="grid gap-8 sm:grid-cols-2 md:grid-cols-4">
            {howItWorks.map((item, i) => (
              <div key={item.step} className="relative flex flex-col items-center text-center">
                {i < howItWorks.length - 1 && (
                  <div className="absolute top-7 left-1/2 hidden w-full border-t-2 border-dashed border-stroke dark:border-strokedark md:block" />
                )}
                <div className="relative z-10 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-xl font-extrabold text-white shadow-md">
                  {item.step}
                </div>
                <h3 className="mt-4 font-semibold text-black dark:text-white">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-body dark:text-bodydark">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA Banner ── */}
      <section className="bg-primary py-16 px-4">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-3xl font-extrabold text-white">Prêt à ne plus rester en panne ?</h2>
          <p className="mt-4 text-white/80">
            Rejoignez des milliers de conducteurs qui font confiance à MecaLink chaque jour.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              to="/register"
              id="bottom-cta-register"
              className="rounded-md bg-white px-8 py-3.5 font-semibold text-primary shadow transition hover:bg-opacity-90 active:scale-95"
            >
              Créer un compte
            </Link>
            <Link
              to="/contact"
              id="bottom-cta-contact"
              className="rounded-md border border-white/50 px-8 py-3.5 font-semibold text-white transition hover:bg-white/10 active:scale-95"
            >
              Nous contacter
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
