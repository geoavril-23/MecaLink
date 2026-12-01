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

/** wa.me exige l'indicatif pays : un numéro local à 8 chiffres est considéré comme togolais (+228). */
export const toWhatsAppNumber = (phone: string): string => {
  const digits = phone.replace(/\D/g, '').replace(/^00/, '');
  return digits.length === 8 ? `228${digits}` : digits;
};
