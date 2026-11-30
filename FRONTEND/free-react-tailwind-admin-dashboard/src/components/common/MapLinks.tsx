import React from 'react';
import { FaApple } from 'react-icons/fa6';
import { SiGooglemaps } from 'react-icons/si';

interface MapLinksProps {
  name: string;
  latitude: number;
  longitude: number;
}

const base = 'flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold transition';

/** Ouvre la position d'une personne dans Google Maps ou dans Plans (iPhone) */
const MapLinks: React.FC<MapLinksProps> = ({ name, latitude, longitude }) => {
  const point = `${latitude},${longitude}`;

  return (
    <div className="flex flex-wrap gap-2">
      <a
        href={`https://www.google.com/maps/search/?api=1&query=${point}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Voir la position de ${name} dans Google Maps`}
        className={`${base} border-slate-200 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700`}
      >
        <SiGooglemaps aria-hidden="true" className="text-[#4285F4]" />
        Google Maps
      </a>
      <a
        href={`https://maps.apple.com/?ll=${point}&q=${encodeURIComponent(name)}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Voir la position de ${name} dans Plans (iPhone)`}
        className={`${base} border-slate-200 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700`}
      >
        <FaApple aria-hidden="true" />
        Plans (iPhone)
      </a>
    </div>
  );
};

export default MapLinks;
