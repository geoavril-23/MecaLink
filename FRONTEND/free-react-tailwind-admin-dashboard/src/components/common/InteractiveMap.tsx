import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default marker icons
import iconUrl from 'leaflet/dist/images/marker-icon.png';
import iconShadowUrl from 'leaflet/dist/images/marker-shadow.png';

const clientIcon = L.icon({
  iconUrl,
  shadowUrl: iconShadowUrl,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

// Custom SVG marker for Mechanic
const mechanicIcon = L.divIcon({
  className: 'custom-mechanic-marker',
  html: `<div style="
    background: #2563eb;
    color: white;
    width: 38px;
    height: 38px;
    border-radius: 50%;
    border: 3px solid white;
    box-shadow: 0 4px 10px rgba(0,0,0,0.3);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 18px;
  ">🔧</div>`,
  iconSize: [38, 38],
  iconAnchor: [19, 19],
  popupAnchor: [0, -20],
});

interface InteractiveMapProps {
  mechanicPos?: { lat: number; lon: number } | null;
  clientPos?: { lat: number; lon: number } | null;
  popupText?: string;
  height?: string;
}

const isValidPos = (pos?: { lat: number; lon: number } | null): pos is { lat: number; lon: number } =>
  !!pos && Number.isFinite(Number(pos.lat)) && Number.isFinite(Number(pos.lon));

// Helper component to auto-fit both markers if present
const MapBoundsAdjuster: React.FC<{
  mechanicPos?: { lat: number; lon: number } | null;
  clientPos?: { lat: number; lon: number } | null;
}> = ({ mechanicPos, clientPos }) => {
  const map = useMap();

  useEffect(() => {
    const validMech = isValidPos(mechanicPos);
    const validClient = isValidPos(clientPos);
    if (validMech && validClient) {
      const bounds = L.latLngBounds(
        [Number(mechanicPos.lat), Number(mechanicPos.lon)],
        [Number(clientPos.lat), Number(clientPos.lon)]
      );
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });
    } else if (validMech) {
      map.setView([Number(mechanicPos.lat), Number(mechanicPos.lon)], 14);
    } else if (validClient) {
      map.setView([Number(clientPos.lat), Number(clientPos.lon)], 14);
    }
  }, [map, mechanicPos, clientPos]);

  return null;
};

const InteractiveMap: React.FC<InteractiveMapProps> = ({
  mechanicPos,
  clientPos,
  popupText = "Position du client",
  height = "100%",
}) => {
  const validMech = isValidPos(mechanicPos);
  const validClient = isValidPos(clientPos);

  const defaultCenter: [number, number] = validMech
    ? [Number(mechanicPos.lat), Number(mechanicPos.lon)]
    : validClient
    ? [Number(clientPos.lat), Number(clientPos.lon)]
    : [6.1375, 1.2123]; // Lomé, Togo par défaut

  const routePositions: [number, number][] = validMech && validClient
    ? [[Number(mechanicPos.lat), Number(mechanicPos.lon)], [Number(clientPos.lat), Number(clientPos.lon)]]
    : [];

  return (
    <div style={{ height, width: '100%' }} className="relative z-0 rounded-2xl overflow-hidden shadow-inner">
      <MapContainer
        center={defaultCenter}
        zoom={13}
        scrollWheelZoom={true}
        style={{ height: '100%', width: '100%', minHeight: '350px' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapBoundsAdjuster mechanicPos={mechanicPos} clientPos={clientPos} />

        {/* Mechanic Position */}
        {validMech && mechanicPos && (
          <Marker position={[Number(mechanicPos.lat), Number(mechanicPos.lon)]} icon={mechanicIcon}>
            <Popup>
              <div className="font-sans text-center">
                <span className="font-bold text-blue-600 block">Votre position</span>
                <span className="text-xs text-gray-500">Mécanicien MecaLink</span>
              </div>
            </Popup>
          </Marker>
        )}

        {/* Client Position */}
        {validClient && clientPos && (
          <Marker position={[Number(clientPos.lat), Number(clientPos.lon)]} icon={clientIcon}>
            <Popup>
              <div className="font-sans">
                <span className="font-bold text-red-600 block">Lieu de la panne</span>
                <span className="text-xs text-gray-600">{popupText}</span>
              </div>
            </Popup>
          </Marker>
        )}

        {/* Itinéraire estimé direct */}
        {routePositions.length === 2 && (
          <Polyline 
            positions={routePositions} 
            color="#2563eb" 
            dashArray="8, 8" 
            weight={4} 
            opacity={0.8} 
          />
        )}
      </MapContainer>
    </div>
  );
};

export default InteractiveMap;
