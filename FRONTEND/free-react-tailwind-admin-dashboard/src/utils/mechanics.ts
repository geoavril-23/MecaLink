export interface Mechanic {
  id: number;
  username: string;
  full_name: string;
  telephone: string | null;
  email: string;
  specialite: string;
  garage_name: string;
  latitude: number | null;
  longitude: number | null;
  est_disponible: boolean;
  rating: number | null;
  reviews_count: number;
  distance_km: number | null;
}

export type MechanicSort = 'all' | 'distance' | 'rating';

/** Distance inconnue = placé à la fin */
const byDistance = (a: Mechanic, b: Mechanic) =>
  (a.distance_km ?? Infinity) === (b.distance_km ?? Infinity)
    ? 0
    : (a.distance_km ?? Infinity) - (b.distance_km ?? Infinity);

/** Meilleure note d'abord, puis le plus d'avis, puis le plus proche. Les non notés à la fin. */
const byRating = (a: Mechanic, b: Mechanic) =>
  (b.rating ?? -1) - (a.rating ?? -1) || b.reviews_count - a.reviews_count || byDistance(a, b);

const byName = (a: Mechanic, b: Mechanic) => a.full_name.localeCompare(b.full_name, 'fr');

const SORTS = { all: byName, distance: byDistance, rating: byRating };

export const filterAndSortMechanics = (
  list: Mechanic[],
  sort: MechanicSort,
  radiusKm: number | null,
): Mechanic[] =>
  list
    .filter((m) => radiusKm === null || (m.distance_km !== null && m.distance_km <= radiusKm))
    .sort(SORTS[sort]);

/** wa.me exige l'indicatif pays : un numéro local à 8 chiffres est considéré comme togolais (+228). */
export const toWhatsAppNumber = (phone: string): string => {
  const digits = phone.replace(/\D/g, '').replace(/^00/, '');
  return digits.length === 8 ? `228${digits}` : digits;
};
