import React, { useEffect, useRef } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { FaUserGear } from 'react-icons/fa6';
import { LuUser } from 'react-icons/lu';
import ContactButtons from './ContactButtons';
import type { Mechanic } from '../../utils/mechanics';

export interface Position {
  lat: number;
  lon: number;
}

/** Marqueur rond contenant une icône React */
const pin = (icon: React.ReactElement, color: string) =>
  L.divIcon({
    className: '',
    html: `<div style="background:${color};color:#fff;width:36px;height:36px;border-radius:50%;border:3px solid #fff;box-shadow:0 4px 10px rgba(0,0,0,.3);display:flex;align-items:center;justify-content:center;font-size:17px">${renderToStaticMarkup(icon)}</div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    popupAnchor: [0, -20],
  });

const mechanicPin = pin(<FaUserGear />, '#4f46e5');
const userPin = pin(<LuUser />, '#e11d48');

/** Cadre la carte sur l'ensemble des points affichés */
const FitToPoints: React.FC<{ points: [number, number][]; markers: string }> = ({ points, markers }) => {
  const map = useMap();
  const latest = useRef(points);
  latest.current = points;

  // Recadrage seulement quand des marqueurs apparaissent ou disparaissent :
  // un simple déplacement ne doit pas annuler le zoom choisi par l'usager
  useEffect(() => {
    if (latest.current.length > 0) {
      map.fitBounds(L.latLngBounds(latest.current), { padding: [40, 40], maxZoom: 15 });
    }
  }, [map, markers]);

  return null;
};

interface MechanicsMapProps {
  mechanics: Mechanic[];
  userPosition: Position | null;
}

const LOME: [number, number] = [6.1375, 1.2123];

const MechanicsMap: React.FC<MechanicsMapProps> = ({ mechanics, userPosition }) => {
  const located = mechanics.filter(
    (m): m is Mechanic & { latitude: number; longitude: number } => m.latitude !== null && m.longitude !== null,
  );
  const points: [number, number][] = located.map((m) => [m.latitude, m.longitude]);
  if (userPosition) points.push([userPosition.lat, userPosition.lon]);

  return (
    // isolate : empêche la carte de passer au-dessus du header et du menu
    <div className="isolate h-[420px] w-full overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-700">
      <MapContainer center={LOME} zoom={12} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {userPosition && (
          <Marker position={[userPosition.lat, userPosition.lon]} icon={userPin}>
            <Popup>Vous êtes ici</Popup>
          </Marker>
        )}
        {located.map((m) => (
          <Marker key={m.id} position={[m.latitude, m.longitude]} icon={mechanicPin}>
            <Popup>
              <div className="space-y-2">
                <div>
                  <strong>{m.full_name}</strong>
                  {m.distance_km !== null && <span> · {m.distance_km.toFixed(1)} km</span>}
                  {m.telephone && <div>{m.telephone}</div>}
                </div>
                <ContactButtons name={m.full_name} phone={m.telephone} email={m.email} />
              </div>
            </Popup>
          </Marker>
        ))}
        <FitToPoints
          points={points}
          markers={`${located.map((m) => m.id).sort((a, b) => a - b).join(',')}|${userPosition ? `${userPosition.lat},${userPosition.lon}` : ''}`}
        />
      </MapContainer>
    </div>
  );
};

export default MechanicsMap;
