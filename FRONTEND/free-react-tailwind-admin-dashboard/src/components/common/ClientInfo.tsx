import React from 'react';
import { LuMapPin, LuPhone } from 'react-icons/lu';
import ContactButtons from './ContactButtons';
import MapLinks from './MapLinks';

interface ClientInfoProps {
  name: string;
  phone?: string | null;
  email?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  distanceKm?: number | null;
}

/** Ce que le mécanicien voit d'un conducteur : numéro, contacts, distance et position sur la carte */
const ClientInfo: React.FC<ClientInfoProps> = ({ name, phone, email, latitude, longitude, distanceKm }) => {
  const distance = distanceKm !== null && distanceKm !== undefined && Number.isFinite(Number(distanceKm)) ? Number(distanceKm) : null;
  const located = typeof latitude === 'number' && typeof longitude === 'number';

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-700 dark:text-slate-200">
        <span className="flex items-center gap-1.5 font-semibold">
          <LuPhone aria-hidden="true" className="shrink-0" />
          {phone || 'Numéro non renseigné'}
        </span>
        <span className="flex items-center gap-1.5">
          <LuMapPin aria-hidden="true" className="shrink-0" />
          {distance !== null ? `À ${distance.toFixed(1)} km de vous` : 'Distance inconnue'}
        </span>
      </div>
      <ContactButtons name={name} phone={phone} email={email} />
      {located && <MapLinks name={name} latitude={latitude} longitude={longitude} />}
    </div>
  );
};

export default ClientInfo;
