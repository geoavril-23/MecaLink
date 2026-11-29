import { LuLock, LuMap, LuStar } from "react-icons/lu";
import React from 'react';
import { Link } from 'react-router-dom';

// ─────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────
interface MissionCard {
  icon: React.ReactNode;
  title: string;
  text: string;
}

interface ValueItem {
  label: string;
  description: string;
}

// ─────────────────────────────────────────────
// Data
// ─────────────────────────────────────────────
const missionCards: MissionCard[] = [
  {
    icon: (
      <LuMap aria-hidden="true" className="h-10 w-10 text-primary" strokeWidth={1.5} />
    ),
    title: 'Notre Mission',
    text: 'Simplifier le dépannage automobile en connectant instantanément les conducteurs en détresse avec les mécaniciens qualifiés les plus proches.',
  },
  {
    icon: (
      <LuLock aria-hidden="true" className="h-10 w-10 text-primary" strokeWidth={1.5} />
    ),
    title: 'Système de Dépôt sous Séquestre',
    text: 'Garantie de paiement sécurisée via PayGate Global (T-Money &amp; Flooz). Le mécanicien n\'est payé que lorsque l\'intervention est validée par l\'usager.',
  },
  {
    icon: (
      <LuStar aria-hidden="true" className="h-10 w-10 text-primary" strokeWidth={1.5} />
    ),
    title: 'Évaluation & Transparence',
    text: 'Un système de notation rigoureux pour garantir un service professionnel et éviter la surenchère de prix au bord de la route.',
  },
];

const values: ValueItem[] = [
  { label: 'Réactivité', description: 'Intervention garantie en moins de 30 minutes dans Lomé.' },
  { label: 'Intégrité', description: 'Tarifs transparents affichés avant toute acceptation.' },
  { label: 'Accessibilité', description: "Mobile Money comme seul moyen de paiement — zéro cash." },
  { label: 'Fiabilité', description: 'Mécaniciens vérifiés et notés par notre communauté.' },
  { label: 'Sécurité', description: 'Paiement libéré uniquement après votre validation.' },
  { label: 'Proximité', description: 'Ancré dans les réalités du conducteur togolais.' },
];

const teamMembers: { initials: string; name: string; role: string }[] = [
  { initials: 'GA', name: 'Georges Awesso', role: 'Fondateur & CEO' },
  { initials: 'KA', name: 'Koami Adevu', role: 'CTO' },
  { initials: 'EK', name: 'Essi Kpade', role: 'Responsable Opérations' },
];

// ─────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────
const About: React.FC = () => {
  return (
    <div className="flex flex-col">

      {/* ── Page Header ── */}
      <section className="relative overflow-hidden bg-white dark:bg-boxdark py-16 px-4 text-center">
        <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[600px] h-[300px] rounded-full bg-primary opacity-[0.05] blur-3xl" />
        <div className="relative mx-auto max-w-3xl">
          <span className="mb-4 inline-block rounded-full bg-primary/10 px-4 py-1.5 text-sm font-semibold text-primary">
            À propos de nous
          </span>
          <h1 className="mt-2 text-4xl font-extrabold leading-tight text-black dark:text-white sm:text-5xl">
            Repenser le{' '}
            <span className="text-primary">dépannage automobile</span>{' '}au Togo
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-body dark:text-bodydark">
            MecaLink est né d'un constat simple : trop de conducteurs togolais restent bloqués sur le
            bord de la route sans savoir vers qui se tourner. Nous changeons ça.
          </p>
        </div>
      </section>

      {/* ── Mission Cards ── */}
      <section className="bg-gray-2 dark:bg-boxdark-2 py-16 px-4">
        <div className="mx-auto max-w-5xl">
          <h2 className="mb-10 text-center text-2xl font-bold text-black dark:text-white">
            Ce qui nous{' '}
            <span className="text-primary">définit</span>
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {missionCards.map((card) => (
              <div
                key={card.title}
                className="group rounded-sm border border-stroke bg-white p-6 shadow-default transition duration-200 hover:border-primary dark:border-strokedark dark:bg-boxdark"
              >
                <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-md bg-gray-2 dark:bg-boxdark-2 transition group-hover:bg-primary/10">
                  {card.icon}
                </div>
                <h3 className="mb-3 text-lg font-semibold text-black dark:text-white">{card.title}</h3>
                <p
                  className="text-sm leading-relaxed text-body dark:text-bodydark"
                  dangerouslySetInnerHTML={{ __html: card.text }}
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Story ── */}
      <section className="bg-white dark:bg-boxdark py-16 px-4">
        <div className="mx-auto max-w-4xl">
          <div className="flex flex-col gap-10 lg:flex-row lg:items-center">
            {/* Text */}
            <div className="flex-1">
              <span className="mb-3 inline-block text-sm font-semibold uppercase tracking-widest text-primary">
                Notre histoire
              </span>
              <h2 className="mb-4 text-3xl font-bold text-black dark:text-white">
                De l'idée à{' '}
                <span className="text-primary">la solution</span>
              </h2>
              <p className="mb-4 text-sm leading-relaxed text-body dark:text-bodydark">
                En 2024, après avoir vécu une panne sur la route de l'aéroport de Lomé sans trouver
                d'aide fiable, Georges Awesso décide de créer MecaLink. L'objectif : bâtir le premier
                réseau de dépannage automobile structuré et sécurisé du Togo.
              </p>
              <p className="text-sm leading-relaxed text-body dark:text-bodydark">
                En s'appuyant sur les outils de paiement mobile déjà adoptés par les Togolais — T-Money
                et Flooz — et en intégrant la géolocalisation, MecaLink rend l'assistance automobile
                aussi simple qu'un message.
              </p>
            </div>
            {/* Visual accent */}
            <div className="flex-1 rounded-sm border border-stroke bg-gray-2 p-8 dark:border-strokedark dark:bg-boxdark-2">
              <div className="flex flex-col gap-4">
                {[
                  { year: '2024', event: 'Fondation de MecaLink à Lomé, Togo' },
                  { year: 'Jan 2025', event: 'Lancement de la phase bêta avec 50 mécaniciens' },
                  { year: 'Juin 2025', event: 'Intégration PayGate Global (T-Money & Flooz)' },
                  { year: '2026', event: 'Expansion dans les villes secondaires du Togo' },
                ].map((item) => (
                  <div key={item.year} className="flex items-start gap-4">
                    <span className="mt-0.5 min-w-[4.5rem] rounded bg-primary/10 px-2 py-0.5 text-center text-xs font-bold text-primary">
                      {item.year}
                    </span>
                    <p className="text-sm text-body dark:text-bodydark">{item.event}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Values Grid ── */}
      <section className="bg-gray-2 dark:bg-boxdark-2 py-16 px-4">
        <div className="mx-auto max-w-5xl">
          <h2 className="mb-10 text-center text-2xl font-bold text-black dark:text-white">
            Nos{' '}
            <span className="text-primary">valeurs fondamentales</span>
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
            {values.map((v) => (
              <div
                key={v.label}
                className="rounded-sm border border-stroke bg-white p-5 shadow-default dark:border-strokedark dark:bg-boxdark"
              >
                <div className="mb-2 flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-primary" />
                  <h3 className="font-semibold text-black dark:text-white">{v.label}</h3>
                </div>
                <p className="text-sm text-body dark:text-bodydark">{v.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Team ── */}
      <section className="bg-white dark:bg-boxdark py-16 px-4">
        <div className="mx-auto max-w-4xl">
          <h2 className="mb-10 text-center text-2xl font-bold text-black dark:text-white">
            L'équipe fondatrice
          </h2>
          <div className="flex flex-wrap justify-center gap-6">
            {teamMembers.map((member) => (
              <div
                key={member.name}
                className="flex w-48 flex-col items-center rounded-sm border border-stroke bg-white p-6 shadow-default dark:border-strokedark dark:bg-boxdark"
              >
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-xl font-extrabold text-white">
                  {member.initials}
                </div>
                <h3 className="mt-3 text-center font-semibold text-black dark:text-white">
                  {member.name}
                </h3>
                <p className="mt-1 text-center text-xs text-body dark:text-bodydark">{member.role}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="border-t border-stroke dark:border-strokedark bg-white dark:bg-boxdark py-12 px-4 text-center">
        <h2 className="text-2xl font-bold text-black dark:text-white">
          Rejoignez l'aventure MecaLink
        </h2>
        <p className="mt-3 text-sm text-body dark:text-bodydark">
          Conducteur ou mécanicien, nous avons une place pour vous.
        </p>
        <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            to="/register"
            id="about-cta-register"
            className="rounded-md bg-primary px-7 py-3 text-sm font-semibold text-white transition hover:bg-opacity-90 active:scale-95"
          >
            Créer un compte
          </Link>
          <Link
            to="/contact"
            id="about-cta-contact"
            className="rounded-md border border-stroke dark:border-strokedark px-7 py-3 text-sm font-semibold text-black dark:text-white transition hover:border-primary hover:text-primary active:scale-95"
          >
            Nous contacter
          </Link>
        </div>
      </section>
    </div>
  );
};

export default About;
