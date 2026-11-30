import { LuBell, LuCar, LuWrench, LuX } from "react-icons/lu";
import { useState, useEffect, useRef } from "react";
import { Dropdown } from "../ui/dropdown/Dropdown";
import { DropdownItem } from "../ui/dropdown/DropdownItem";
import { Link } from "react-router-dom";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";

export interface BreakdownNotification {
  id: number;
  client: number;
  client_username: string;
  client_first_name?: string;
  client_last_name?: string;
  client_full_name: string;
  client_phone?: string;
  registration_number?: string;
  description: string;
  status: string;
  created_at: string;
  payment?: { status: string; total_amount: number } | null;
}

// Formatage convivial du délai (ex: "Il y a 5 min")
function formatTimeAgo(dateString: string): string {
  try {
    const now = new Date();
    const past = new Date(dateString);
    const diffInSeconds = Math.max(0, Math.floor((now.getTime() - past.getTime()) / 1000));

    if (diffInSeconds < 60) return "À l'instant";
    const minutes = Math.floor(diffInSeconds / 60);
    if (minutes < 60) return `Il y a ${minutes} min`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `Il y a ${hours} h`;
    const days = Math.floor(hours / 24);
    return `Il y a ${days} j`;
  } catch {
    return "Récemment";
  }
}

// Statuts affichés au conducteur pour ses propres demandes
const DRIVER_STATUS: Record<string, { label: string; className: string }> = {
  PENDING: { label: "En attente", className: "text-amber-600 dark:text-amber-400" },
  ACCEPTED: { label: "En cours", className: "text-indigo-600 dark:text-indigo-400" },
  IN_PROGRESS: { label: "En cours", className: "text-indigo-600 dark:text-indigo-400" },
  COMPLETED: { label: "Terminé", className: "text-emerald-600 dark:text-emerald-400" },
  CANCELLED: { label: "Annulé", className: "text-rose-600 dark:text-rose-400" },
};

export default function NotificationDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const [hasUnread, setHasUnread] = useState(false);
  const [demandes, setDemandes] = useState<BreakdownNotification[]>([]);
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();

  const isMechanic =
    user?.role?.toUpperCase() === "MECANICIEN" ||
    user?.role?.toUpperCase() === "MECHANIC";

  // Dernier état vu, pour ne signaler que les nouveautés (nouvelle demande ou statut modifié)
  const lastSeen = useRef("");

  // Récupération des demandes de dépannage
  const fetchNotifications = async () => {
    try {
      // Mécanicien : les demandes en attente. Conducteur : uniquement ses propres demandes.
      const res = await api.get<BreakdownNotification[]>(
        isMechanic ? "/breakdowns/pending/" : "/breakdowns/"
      );
      let data = Array.isArray(res.data) ? res.data : [];
      if (!isMechanic) {
        data = data
          .filter((d) => d.client === user?.id)
          .sort((a, b) => b.created_at.localeCompare(a.created_at))
          .slice(0, 10);
      }
      setDemandes(data);

      const signature = data.map((d) => `${d.id}:${d.status}`).join(",");
      if (signature !== lastSeen.current) {
        lastSeen.current = signature;
        setHasUnread(data.length > 0);
      }
    } catch {
      // En cas d'erreur de réseau, garder la liste actuelle
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      lastSeen.current = "";
      setLoading(true);
      fetchNotifications();
      // Rafraîchir toutes les 30 secondes pour détecter les nouvelles demandes en temps réel
      const interval = setInterval(fetchNotifications, 30000);
      return () => clearInterval(interval);
    }
  }, [user]);

  function toggleDropdown() {
    setIsOpen(!isOpen);
    if (!isOpen) {
      // Quand on ouvre le dropdown, on recharge pour avoir les données fraîches
      fetchNotifications();
      setHasUnread(false);
    }
  }

  function closeDropdown() {
    setIsOpen(false);
  }

  return (
    <div className="relative">
      {/* Bouton Cloche */}
      <button
        className="relative flex items-center justify-center text-gray-500 transition-colors bg-white border border-gray-200 rounded-full dropdown-toggle hover:text-gray-700 h-11 w-11 hover:bg-gray-100 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
        onClick={toggleDropdown}
        aria-label="Notifications de dépannage"
      >
        {hasUnread && demandes.length > 0 && (
          <span className="absolute right-0 top-0.5 z-10 h-2.5 w-2.5 rounded-full bg-rose-500 flex">
            <span className="absolute inline-flex w-full h-full bg-rose-400 rounded-full opacity-75 animate-ping"></span>
          </span>
        )}
        <LuBell aria-hidden="true" size={20} />
      </button>

      {/* Menu déroulant */}
      <Dropdown
        isOpen={isOpen}
        onClose={closeDropdown}
        className="absolute mt-[17px] flex h-[480px] flex-col rounded-2xl border border-gray-200 bg-white p-3 shadow-theme-lg dark:border-gray-800 dark:bg-gray-dark max-lg:fixed max-lg:inset-x-3 max-lg:top-[8.75rem] max-lg:mx-auto max-lg:mt-0 max-lg:h-auto max-lg:max-h-[calc(100dvh-10rem)] max-lg:max-w-[420px] lg:right-0 lg:w-[380px] z-50"
      >
        <div className="flex items-center justify-between pb-3 mb-2 border-b border-gray-100 dark:border-gray-700">
          <div className="flex items-center gap-2">
            <h5 className="text-base font-bold text-gray-800 dark:text-gray-200">
              {isMechanic ? "Demandes de dépannage" : "Mes demandes"}
            </h5>
            {demandes.length > 0 && (
              <span className="px-2 py-0.5 text-xs font-bold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 rounded-full">
                {demandes.length}
              </span>
            )}
          </div>
          <button
            onClick={closeDropdown}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition"
          >
            <LuX aria-hidden="true" size={20} />
          </button>
        </div>

        {/* Liste des notifications */}
        <ul className="flex flex-col h-auto min-h-0 overflow-y-auto custom-scrollbar divide-y divide-gray-100 dark:divide-gray-800">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-gray-400">Chargement des notifications…</p>
            </div>
          ) : demandes.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-center px-4">
              <div className="w-12 h-12 bg-gray-50 dark:bg-gray-800 rounded-full flex items-center justify-center text-2xl mb-2">
                <LuBell aria-hidden="true" />
              </div>
              <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                {isMechanic ? "Aucune demande en attente" : "Aucune demande"}
              </p>
              <p className="text-xs text-gray-400 mt-1 max-w-[220px]">
                {isMechanic
                  ? "Les nouvelles demandes d'assistance des conducteurs apparaîtront ici."
                  : "Le suivi de vos demandes de dépannage apparaîtra ici."}
              </p>
            </div>
          ) : (
            demandes.map((item) => {
              // Calcul nom et prénom du conducteur
              const clientName =
                (item.client_first_name || item.client_last_name)
                  ? `${item.client_first_name || ""} ${item.client_last_name || ""}`.trim()
                  : (item.client_full_name || item.client_username || "Conducteur");

              // Initiales pour l'avatar par défaut
              const initials = clientName
                .split(" ")
                .map((n) => n[0])
                .join("")
                .toUpperCase()
                .slice(0, 2) || "C";

              const timeAgo = formatTimeAgo(item.created_at);
              const targetUrl = isMechanic ? "/app/demandes" : "/app/history";
              const toPay = !isMechanic && item.status === "COMPLETED" && item.payment?.status === "PENDING";
              const driverStatus = toPay
                ? { label: "Paiement en attente de votre part", className: "text-rose-600 dark:text-rose-400" }
                : DRIVER_STATUS[item.status];

              return (
                <li key={item.id}>
                  <DropdownItem
                    tag="a"
                    to={targetUrl}
                    onItemClick={closeDropdown}
                    className="flex items-start gap-3 p-3 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/20 rounded-xl transition group"
                  >
                    {/* Avatar conducteur / initiales */}
                    <span className="relative flex items-center justify-center w-10 h-10 rounded-full bg-gradient-to-tr from-indigo-600 to-blue-500 text-white font-bold text-xs shrink-0 shadow-sm">
                      {isMechanic ? initials : <LuCar aria-hidden="true" />}
                      <span className="absolute bottom-0 right-0 z-10 h-2.5 w-2.5 rounded-full border-2 border-white bg-indigo-500 dark:border-gray-900"></span>
                    </span>

                    {/* Contenu textuel */}
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-gray-800 dark:text-gray-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition leading-snug [overflow-wrap:anywhere]">
                        {isMechanic ? (
                          <>
                            <span className="font-bold text-gray-900 dark:text-white">
                              {clientName}
                            </span>{" "}
                            a envoyé une demande de dépannage
                          </>
                        ) : toPay ? (
                          `Intervention terminée : veuillez payer ${item.payment?.total_amount.toLocaleString("fr-FR")} FCFA`
                        ) : (
                          "Vous avez soumis une demande de dépannage"
                        )}
                      </p>

                      {item.description && (
                        <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate mt-0.5">
                          <LuWrench aria-hidden="true" className="inline-block shrink-0 align-[-0.125em]" /> {item.description}
                        </p>
                      )}

                      <div className="flex items-center gap-2 mt-1.5 text-[11px] text-gray-400">
                        <span className={`font-medium ${driverStatus?.className ?? ""}`}>
                          {driverStatus?.label ?? item.status}
                        </span>
                        <span className="w-1 h-1 bg-gray-300 dark:bg-gray-600 rounded-full"></span>
                        <span>{timeAgo}</span>
                      </div>
                    </div>
                  </DropdownItem>
                </li>
              );
            })
          )}
        </ul>

        {/* Lien Voir toutes les demandes */}
        <Link
          to={isMechanic ? "/app/demandes" : "/app/history"}
          onClick={closeDropdown}
          className="block px-4 py-2.5 mt-3 text-xs font-bold text-center text-indigo-600 dark:text-indigo-400 bg-indigo-50/60 dark:bg-indigo-950/40 rounded-xl hover:bg-indigo-100 dark:hover:bg-indigo-950/70 transition"
        >
          {isMechanic ? "Voir toutes les pannes reçues" : "Voir mon historique"}
        </Link>
      </Dropdown>
    </div>
  );
}
