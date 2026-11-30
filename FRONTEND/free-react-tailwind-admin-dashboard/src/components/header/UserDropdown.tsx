import { LuChevronDown, LuLogOut, LuUser } from "react-icons/lu";
import { useState } from "react";
import { DropdownItem } from "../ui/dropdown/DropdownItem";
import { Dropdown } from "../ui/dropdown/Dropdown";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export default function UserDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function toggleDropdown() {
    setIsOpen(!isOpen);
  }

  function closeDropdown() {
    setIsOpen(false);
  }

  function handleLogout() {
    closeDropdown();
    logout();
    navigate("/login");
  }

  // Initiales de l'utilisateur (max 2 lettres)
  const initials = user?.full_name
    ? user.full_name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : (user?.username || "U")[0].toUpperCase();

  return (
    <div className="relative">
      <button
        onClick={toggleDropdown}
        className="flex items-center gap-3 text-gray-700 dropdown-toggle dark:text-gray-400 hover:opacity-80 transition-opacity"
      >
        {/* Avatar : photo si disponible, sinon initiales */}
        <span className="overflow-hidden rounded-full h-10 w-10 shrink-0 bg-gradient-to-tr from-indigo-600 to-blue-500 flex items-center justify-center shadow-sm">
          {user?.avatar_url ? (
            <img
              src={user.avatar_url}
              alt={user.full_name || "Avatar"}
              className="w-full h-full object-cover rounded-full"
            />
          ) : (
            <span className="text-white font-bold text-sm">{initials}</span>
          )}
        </span>

        {/* Nom + rôle */}
        <span className="hidden sm:flex flex-col items-start">
          <span className="font-semibold text-sm text-gray-800 dark:text-gray-200 leading-tight">
            {user?.full_name || user?.username || "Utilisateur"}
          </span>
          <span className="text-[11px] text-gray-400 dark:text-gray-500 leading-tight capitalize">
            {user?.is_staff
              ? "Administrateur"
              : user?.role === "MECANICIEN" || user?.role === "MECHANIC"
              ? "Mécanicien Pro"
              : "Conducteur"}
          </span>
        </span>

        {/* Flèche chevron */}
        <LuChevronDown aria-hidden="true" className={`text-gray-400 dark:text-gray-500 transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`} size={16} />
      </button>

      <Dropdown
        isOpen={isOpen}
        onClose={closeDropdown}
        className="absolute right-0 mt-3 flex w-[260px] flex-col rounded-2xl border border-gray-200 bg-white p-3 shadow-lg dark:border-gray-800 dark:bg-gray-dark z-50"
      >
        {/* ── Info utilisateur ── */}
        <div className="flex items-center gap-3 pb-3 border-b border-gray-100 dark:border-gray-800">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-indigo-600 to-blue-500 flex items-center justify-center shrink-0">
            {user?.avatar_url ? (
              <img
                src={user.avatar_url}
                alt={user.full_name || "Avatar"}
                className="w-full h-full object-cover rounded-xl"
              />
            ) : (
              <span className="text-white font-bold">{initials}</span>
            )}
          </div>
          <div className="overflow-hidden">
            <p className="font-semibold text-sm text-gray-900 dark:text-white truncate">
              {user?.full_name || user?.username || "Utilisateur"}
            </p>
            <p className="text-xs text-gray-400 dark:text-gray-500 truncate mt-0.5">
              {user?.email}
            </p>
          </div>
        </div>

        {/* ── Menu items ── */}
        <ul className="flex flex-col gap-0.5 py-2">
          {/* Profil */}
          <li>
            <DropdownItem
              onItemClick={closeDropdown}
              tag="a"
              to="/app/profile"
              className="flex items-center gap-3 px-3 py-2.5 font-medium text-gray-700 rounded-xl group text-sm hover:bg-indigo-50 hover:text-indigo-700 dark:text-gray-300 dark:hover:bg-indigo-950/30 dark:hover:text-indigo-300 transition-colors"
            >
              <span className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-gray-800 flex items-center justify-center group-hover:bg-indigo-100 dark:group-hover:bg-indigo-950/50 transition-colors">
                <LuUser aria-hidden="true" className="w-4 h-4 text-gray-500 group-hover:text-indigo-600 dark:text-gray-400 dark:group-hover:text-indigo-400 transition-colors" />
              </span>
              Mon profil
            </DropdownItem>
          </li>
        </ul>

        {/* ── Bouton Déconnexion ── */}
        <div className="pt-2 border-t border-gray-100 dark:border-gray-800">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 font-medium text-rose-600 dark:text-rose-400 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors text-sm group"
          >
            <span className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-950/30 flex items-center justify-center">
              <LuLogOut aria-hidden="true" className="w-4 h-4 text-rose-500" strokeWidth={1.5} />
            </span>
            Déconnexion
          </button>
        </div>
      </Dropdown>
    </div>
  );
}
