import React from "react";
import { FaRegCalendarDays, FaScrewdriverWrench } from "react-icons/fa6";
import { usePaged } from "../../hooks/usePaged";
import Badge from "../../components/ui/badge/Badge";
import Pagination from "../../components/common/Pagination";
import { displayName } from "../../utils/names";
import PaymentAndRating, { PaymentInfo } from "../../components/common/PaymentAndRating";

interface Breakdown {
  id: number;
  vehicle_details?: string;
  registration_number?: string;
  client_full_name?: string;
  client_username?: string;
  description: string;
  status: string;
  created_at: string;
  mechanic_username?: string;
  mechanic_name?: string | null;
  payment?: PaymentInfo | null;
  rating?: number | null;
}

// Les cartes de l'historique sont hautes (paiement, avis) : 3 par page
const HISTORY_PER_PAGE = 3;

const BreakdownHistory: React.FC = () => {
  const list = usePaged<Breakdown>("/breakdowns/history/", { perPage: HISTORY_PER_PAGE });
  const history = list.items;

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case "pending": return "warning";
      case "accepted": return "info";
      case "in_progress": return "info";
      case "completed":
      case "terminee": return "success";
      case "cancelled": return "error";
      default: return "light";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status?.toUpperCase()) {
      case "PENDING": return "En attente";
      case "ACCEPTED": return "Acceptée";
      case "IN_PROGRESS": return "En cours";
      case "COMPLETED": return "Terminée";
      case "CANCELLED": return "Annulée";
      default: return status || "Inconnu";
    }
  };

  if (list.loading && history.length === 0) return <div className="p-6">Chargement de votre historique...</div>;

  return (
    <div className="space-y-6 sm:p-4 lg:p-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white">Historique de dépannage</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Dépannages acceptés et terminés, avec date, immatriculation et informations conducteur.
        </p>
      </div>

      {/* Liste des pannes */}
      <div className="mx-auto w-full max-w-2xl space-y-4">
        {history.length > 0 ? (
          history.map((b) => {
            const dateObj = new Date(b.created_at);
            const formattedDate = dateObj.toLocaleDateString('fr-FR', {
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            });
            const formattedTime = dateObj.toLocaleTimeString('fr-FR', {
              hour: '2-digit',
              minute: '2-digit'
            });

            return (
              <div
                key={b.id}
                className="p-5 bg-white dark:bg-gray-800 rounded-3xl shadow-sm border-2 border-gray-100 dark:border-gray-700"
              >
                <div className="flex justify-between items-start gap-2">
                  <div className="min-w-0">
                    {/* Numéro d'immatriculation */}
                    <div className="flex items-center gap-2">
                      <span className="inline-block px-2.5 py-1 text-xs font-bold tracking-wider bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200 rounded border border-gray-300 dark:border-gray-600">
                        {b.registration_number || b.vehicle_details || "Immatriculation N/A"}
                      </span>
                    </div>

                    {/* Nom & Prénom du conducteur */}
                    <p className="mt-2 text-base font-semibold text-gray-900 dark:text-white [overflow-wrap:anywhere]">
                      Conducteur : <span className="text-primary">{displayName(b.client_full_name)}</span>
                    </p>

                    {/* Date & Heure */}
                    <p className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400 mt-1">
                      <FaRegCalendarDays aria-hidden="true" className="shrink-0" />
                      {formattedDate} à {formattedTime}
                    </p>
                  </div>

                  <div className="shrink-0 whitespace-nowrap">
                    <Badge color={getStatusColor(b.status) as any}>
                      {getStatusLabel(b.status)}
                    </Badge>
                  </div>
                </div>

                <p className="mt-3 text-sm text-gray-700 dark:text-gray-300 line-clamp-2">
                  {b.description}
                </p>

                {b.mechanic_name && (
                  <p className="mt-2 flex flex-wrap items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400 [overflow-wrap:anywhere]">
                    <FaScrewdriverWrench aria-hidden="true" className="shrink-0" />
                    Mécanicien : <span className="text-gray-800 dark:text-gray-200 font-semibold">{b.mechanic_name}</span>
                  </p>
                )}

                {b.payment && (
                  <PaymentAndRating
                    breakdownId={b.id}
                    breakdownStatus={b.status}
                    payment={b.payment}
                    rating={b.rating ?? null}
                    onChange={async () => list.reload()}
                  />
                )}
              </div>
            );
          })
        ) : (
          <div className="bg-white dark:bg-gray-800 p-8 rounded-3xl text-center border border-dashed border-gray-300 dark:border-gray-700">
            <p className="text-gray-500">Aucun dépannage enregistré pour le moment.</p>
          </div>
        )}

        <Pagination page={list.page} totalPages={list.totalPages} onChange={list.goToPage} />
      </div>
    </div>
  );
};

export default BreakdownHistory;
