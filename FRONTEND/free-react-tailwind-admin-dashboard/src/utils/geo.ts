/**
 * Marge d'erreur maximale (en mètres) d'une position acceptée.
 * Un ordinateur sans GPS est souvent localisé par son adresse IP, parfois à des milliers de kilomètres.
 */
export const MAX_ACCURACY_M = 3000;

export const imprecisePositionMessage = (accuracyMeters: number) =>
  `Position trop imprécise (à environ ${Math.max(1, Math.round(accuracyMeters / 1000))} km près). ` +
  'Ouvrez MecaLink sur votre téléphone avec le GPS activé.';
