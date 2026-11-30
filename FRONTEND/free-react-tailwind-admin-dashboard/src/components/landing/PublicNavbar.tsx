import { LuLayoutDashboard, LuLogIn, LuMenu, LuUserPlus, LuX } from "react-icons/lu";
import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ThemeToggleButton } from '../common/ThemeToggleButton';
import { useAuth } from '../../context/AuthContext';

// ─────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────
interface NavItem {
  label: string;
  path: string;
}

// ─────────────────────────────────────────────
// Data
// ─────────────────────────────────────────────
const navItems: NavItem[] = [
  { label: 'Accueil', path: '/' },
  { label: 'À propos', path: '/about' },
  { label: 'Contact', path: '/contact' },
];

// ─────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────
const PublicNavbar: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState<boolean>(false);
  const { isAuthenticated } = useAuth();

  return (
    <header className="sticky top-0 z-999 w-full border-b border-stroke bg-white dark:border-strokedark dark:bg-boxdark">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-8">

        {/* ── Logo ── */}
        <Link
          to="/"
          id="navbar-logo"
          className="text-2xl font-bold text-primary select-none"
        >
          MecaLink
        </Link>

        {/* ── Desktop Nav ── */}
        <nav className="hidden items-center gap-8 md:flex" aria-label="Navigation principale">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              id={`nav-${item.label.toLowerCase().replace(/\s|à/g, '-')}`}
              className={({ isActive }) =>
                `text-lg font-semibold transition hover:text-primary ${
                  isActive
                    ? 'text-primary'
                    : 'text-black dark:text-white'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* ── Desktop Actions ── */}
        <div className="hidden items-center gap-3 md:flex">
          <ThemeToggleButton />

          {isAuthenticated ? (
          <Link
            to="/app"
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-primary px-6 py-2.5 text-base font-semibold text-white shadow-md transition-all duration-300 hover:bg-opacity-90"
          >
            <LuLayoutDashboard aria-hidden="true" className="h-4 w-4" />
            Mon espace
          </Link>
          ) : (
          <>
          <Link
            to="/login"
            id="navbar-login"
            className="inline-flex items-center gap-1.5 rounded-full border border-primary px-6 py-2 text-base font-semibold text-primary hover:opacity-80 transition-all duration-300"
          >
            <LuLogIn aria-hidden="true" className="h-4 w-4" />
            Connexion
          </Link>

          <Link
            to="/register"
            id="navbar-register"
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-6 py-2.5 text-base font-semibold text-white shadow-md hover:bg-opacity-90 transition-all duration-300"
          >
            <LuUserPlus aria-hidden="true" className="h-4 w-4" />
            S'inscrire
          </Link>
          </>
          )}
        </div>

        {/* ── Mobile: Theme + Hamburger ── */}
        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggleButton />
          <button
            id="navbar-mobile-toggle"
            aria-label="Ouvrir le menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
            className="flex h-10 w-10 items-center justify-center rounded-md border border-stroke text-black dark:border-strokedark dark:text-white transition hover:border-primary hover:text-primary"
          >
            {mobileOpen ? (
              <LuX aria-hidden="true" className="h-5 w-5" />
            ) : (
              <LuMenu aria-hidden="true" className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* ── Mobile Menu ── */}
      {mobileOpen && (
        <div
          id="navbar-mobile-menu"
          className="border-t border-stroke bg-white dark:border-strokedark dark:bg-boxdark md:hidden"
        >
          <nav className="flex flex-col px-4 py-4 gap-1">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-md px-4 py-2.5 text-base font-semibold transition hover:bg-gray-2 hover:text-primary dark:hover:bg-boxdark-2 ${
                    isActive
                      ? 'bg-primary/10 text-primary'
                      : 'text-black dark:text-white'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}

            <div className="mt-3 flex flex-col gap-2 border-t border-stroke pt-3 dark:border-strokedark">
              {isAuthenticated ? (
              <Link
                to="/app"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-primary px-6 py-2.5 text-base font-semibold text-white shadow-md transition-all duration-300 hover:bg-opacity-90"
              >
                <LuLayoutDashboard aria-hidden="true" className="h-4 w-4" />
                Mon espace
              </Link>
              ) : (
              <>
              <Link
                to="/login"
                id="navbar-mobile-login"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center gap-2 rounded-full border border-primary py-2 px-6 text-base font-semibold text-primary transition-all duration-300 hover:opacity-80"
              >
                <LuLogIn aria-hidden="true" className="h-4 w-4" />
                Connexion
              </Link>
              <Link
                to="/register"
                id="navbar-mobile-register"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center gap-2 rounded-full bg-primary py-2.5 px-6 text-base font-semibold text-white shadow-md transition-all duration-300 hover:bg-opacity-90"
              >
                <LuUserPlus aria-hidden="true" className="h-4 w-4" />
                S'inscrire
              </Link>
              </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
};

export default PublicNavbar;