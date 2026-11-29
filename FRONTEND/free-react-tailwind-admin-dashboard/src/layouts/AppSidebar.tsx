import { LuClipboardList, LuHouse, LuLogOut, LuMapPin, LuMegaphone, LuTriangleAlert, LuUser, LuZap } from "react-icons/lu";
import React, { useCallback } from "react";
import { Link, useLocation } from "react-router-dom";
import { useSidebar } from "../context/SidebarContext";
import { useAuth } from "../context/AuthContext";

type NavItem = {
  name: string;
  icon: React.ReactNode;
  path: string;
};

// ── NAVIGATION MÉCANICIEN ──
const mechanicNavItems: NavItem[] = [
  {
    name: "Tableau de bord",
    path: "/app/mechanic-dashboard",
    icon: (
      <LuHouse aria-hidden="true" className="w-5 h-5" />
    ),
  },
  {
    name: "Demandes de pannes",
    path: "/app/demandes",
    icon: (
      <LuMegaphone aria-hidden="true" className="w-5 h-5" />
    ),
  },
  {
    name: "Interventions actives",
    path: "/app/interventions",
    icon: (
      <LuZap aria-hidden="true" className="w-5 h-5" />
    ),
  },
  {
    name: "Historique & Gains",
    path: "/app/history",
    icon: (
      <LuClipboardList aria-hidden="true" className="w-5 h-5" />
    ),
  },
  {
    name: "Mon Profil & Avis",
    path: "/app/profile",
    icon: (
      <LuUser aria-hidden="true" className="w-5 h-5" />
    ),
  },
];

// ── NAVIGATION USAGER / CONDUCTEUR ──
const driverNavItems: NavItem[] = [
  {
    name: "Mon Dashboard",
    path: "/app/driver-dashboard",
    icon: (
      <LuHouse aria-hidden="true" className="w-5 h-5" />
    ),
  },
  {
    name: "Mécaniciens",
    path: "/app/mechanics",
    icon: (
      <LuMapPin aria-hidden="true" className="w-5 h-5" />
    ),
  },
  {
    name: "Signaler une panne",
    path: "/app/report-breakdown",
    icon: (
      <LuTriangleAlert aria-hidden="true" className="w-5 h-5" />
    ),
  },
  {
    name: "Historique",
    path: "/app/history",
    icon: (
      <LuClipboardList aria-hidden="true" className="w-5 h-5" />
    ),
  },
  {
    name: "Mon Profil",
    path: "/app/profile",
    icon: (
      <LuUser aria-hidden="true" className="w-5 h-5" />
    ),
  },
];

const AppSidebar: React.FC = () => {
  const { isExpanded, isMobileOpen, isHovered, setIsHovered } = useSidebar();
  const location = useLocation();
  const { user, logout } = useAuth();

  const role = (user?.role || '').toUpperCase();
  const isMechanic = role === 'MECANICIEN' || role === 'MECHANIC';
  const navItems = isMechanic ? mechanicNavItems : driverNavItems;
  const homeRoute = isMechanic ? "/app/mechanic-dashboard" : "/app/driver-dashboard";

  const isActive = useCallback(
    (path: string) => {
      if (path === homeRoute && (location.pathname === "/app" || location.pathname === homeRoute)) {
        return true;
      }
      return location.pathname === path;
    },
    [location.pathname, homeRoute]
  );

  return (
    <aside
      className={`fixed mt-16 flex flex-col lg:mt-0 top-0 px-4 left-0 bg-slate-900 text-white h-screen transition-all duration-300 ease-in-out z-50 border-r border-slate-800
        ${
          isExpanded || isMobileOpen
            ? "w-[280px]"
            : isHovered
            ? "w-[280px]"
            : "w-[90px]"
        }
        ${isMobileOpen ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0`}
      onMouseEnter={() => !isExpanded && setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* ── Logo & Branding ── */}
      <div
        className={`py-6 flex items-center ${
          !isExpanded && !isHovered ? "lg:justify-center" : "justify-start px-2"
        }`}
      >
        <Link to={homeRoute} className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-indigo-600 text-white font-black text-2xl flex items-center justify-center shadow-lg shadow-indigo-500/25">
            M
          </div>
          {(isExpanded || isHovered || isMobileOpen) && (
            <div>
              <span className="text-xl font-black tracking-tight text-white">
                Meca<span className="text-indigo-400">Link</span>
              </span>
              <span className="block text-[10px] uppercase font-bold tracking-widest text-slate-400">
                {isMechanic ? "PRO PARTENAIRE" : "ESPACE USAGER"}
              </span>
            </div>
          )}
        </Link>
      </div>

      {/* ── Navigation Menu ── */}
      <div className="flex flex-col overflow-y-auto duration-300 ease-linear no-scrollbar flex-1 pt-4">
        <nav className="mb-6">
          <div className="flex flex-col gap-2">
            <h2
              className={`mb-2 text-[11px] uppercase tracking-wider font-bold text-slate-400 px-3 ${
                !isExpanded && !isHovered ? "lg:text-center px-0" : "text-left"
              }`}
            >
              {isExpanded || isHovered || isMobileOpen
                ? isMechanic ? "Navigation Pro" : "Mon Espace"
                : "•••"}
            </h2>

            <ul className="flex flex-col gap-1.5">
              {navItems.map((item) => {
                const active = isActive(item.path);
                return (
                  <li key={item.name}>
                    <Link
                      to={item.path}
                      className={`flex items-center gap-3.5 px-3.5 py-3 rounded-xl font-medium text-sm transition-all duration-200 group ${
                        active
                          ? "bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/30"
                          : "text-slate-300 hover:bg-slate-800 hover:text-white"
                      } ${!isExpanded && !isHovered ? "lg:justify-center" : "justify-start"}`}
                    >
                      <span className={`${active ? "text-white" : "text-indigo-400 group-hover:scale-110 transition-transform"}`}>
                        {item.icon}
                      </span>
                      {(isExpanded || isHovered || isMobileOpen) && (
                        <span>{item.name}</span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </nav>

        {/* ── Carte Profil en bas de Sidebar ── */}
        {(isExpanded || isHovered || isMobileOpen) && (
          <div className="mt-auto mb-6 p-4 rounded-2xl bg-slate-800/80 border border-slate-700/60">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-900/60 border border-indigo-700/50 flex items-center justify-center text-sm font-bold text-indigo-300">
                {user?.full_name ? user.full_name.charAt(0).toUpperCase() : "M"}
              </div>
              <div className="flex-1 overflow-hidden">
                <p className="text-xs font-bold text-white truncate">
                  {user?.full_name || user?.username || "Utilisateur MecaLink"}
                </p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-[11px] text-emerald-400 font-medium">Connecté</span>
                </div>
              </div>
              {/* Bouton déconnexion */}
              <button
                onClick={logout}
                title="Se déconnecter"
                className="w-8 h-8 rounded-lg hover:bg-rose-900/40 text-slate-400 hover:text-rose-400 flex items-center justify-center transition-colors"
              >
                <LuLogOut aria-hidden="true" className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};

export default AppSidebar;
