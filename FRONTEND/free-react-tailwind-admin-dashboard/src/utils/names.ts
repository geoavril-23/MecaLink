/** Même libellé que le serveur quand le prénom et le nom manquent */
export const NO_NAME = 'Nom non renseigné';

/** Nom à afficher : une adresse e-mail (ancien profil enregistré sur l'appareil) n'est jamais montrée */
export const displayName = (fullName?: string | null): string => {
  const name = fullName?.trim();
  return name && !name.includes('@') ? name : NO_NAME;
};

export const nameInitials = (fullName?: string | null): string => {
  const name = displayName(fullName);
  if (name === NO_NAME) return '?';
  return name
    .split(/\s+/)
    .map((word) => word[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
};
