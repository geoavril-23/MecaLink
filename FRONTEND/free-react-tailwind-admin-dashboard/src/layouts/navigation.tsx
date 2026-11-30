import type { ReactNode } from "react";
import { LuClipboardList, LuHouse, LuShieldCheck, LuMapPin, LuMegaphone, LuTriangleAlert, LuUser, LuZap } from "react-icons/lu";
import type { SearchablePage } from "../utils/navSearch";

export interface NavItem extends SearchablePage {
  icon: ReactNode;
  path: string;
}

const icon = "w-5 h-5";

// ── NAVIGATION MÉCANICIEN ──
const mechanicNavItems: NavItem[] = [
  {
    name: "Tableau de bord",
    path: "/app/mechanic-dashboard",
    keywords: "accueil dashboard gains missions disponibilité en ligne statistiques",
    icon: <LuHouse aria-hidden="true" className={icon} />,
  },
  {
    name: "Demandes de pannes",
    path: "/app/demandes",
    keywords: "dépannage dépannages clients accepter attente urgence",
    icon: <LuMegaphone aria-hidden="true" className={icon} />,
  },
  {
    name: "Interventions actives",
    path: "/app/interventions",
    keywords: "dépannage mission en cours itinéraire terminer",
    icon: <LuZap aria-hidden="true" className={icon} />,
  },
  {
    name: "Historique & Gains",
    path: "/app/history",
    keywords: "dépannages terminés acceptés paiements revenus argent",
    icon: <LuClipboardList aria-hidden="true" className={icon} />,
  },
  {
    name: "Mon Profil & Avis",
    path: "/app/profile",
    keywords: "compte photo téléphone garage spécialité note déconnexion",
    icon: <LuUser aria-hidden="true" className={icon} />,
  },
];

// ── NAVIGATION USAGER / CONDUCTEUR ──
const driverNavItems: NavItem[] = [
  {
    name: "Mon Dashboard",
    path: "/app/driver-dashboard",
    keywords: "accueil tableau de bord suivi demandes",
    icon: <LuHouse aria-hidden="true" className={icon} />,
  },
  {
    name: "Mécaniciens",
    path: "/app/mechanics",
    keywords: "garage maps plans position proches distance notés appeler whatsapp sms email contact",
    icon: <LuMapPin aria-hidden="true" className={icon} />,
  },
  {
    name: "Signaler une panne",
    path: "/app/report-breakdown",
    keywords: "dépannage dépanner urgence assistance déclarer véhicule immatriculation",
    icon: <LuTriangleAlert aria-hidden="true" className={icon} />,
  },
  {
    name: "Historique",
    path: "/app/history",
    keywords: "dépannages terminés acceptés paiement payer avis noter",
    icon: <LuClipboardList aria-hidden="true" className={icon} />,
  },
  {
    name: "Mon Profil",
    path: "/app/profile",
    keywords: "compte photo téléphone email déconnexion",
    icon: <LuUser aria-hidden="true" className={icon} />,
  },
];

// ── NAVIGATION ADMINISTRATEUR ──
const adminNavItems: NavItem[] = [
  {
    name: "Administration",
    path: "/app/admin",
    keywords: "accueil administrateur gestion utilisateurs mécaniciens pannes paiements",
    icon: <LuShieldCheck aria-hidden="true" className={icon} />,
  },
  {
    name: "Mon Profil",
    path: "/app/profile",
    keywords: "compte photo téléphone email déconnexion",
    icon: <LuUser aria-hidden="true" className={icon} />,
  },
];

export const isAdminRole = (role?: string) => (role || "").toUpperCase() === "ADMINISTRATEUR";

export const isMechanicRole = (role?: string) =>
  ["MECANICIEN", "MECHANIC"].includes((role || "").toUpperCase());

export const getNavItems = (role?: string) => {
  if (isAdminRole(role)) return adminNavItems;
  return isMechanicRole(role) ? mechanicNavItems : driverNavItems;
};
