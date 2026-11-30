export interface SearchablePage {
  name: string;
  /** Mots liés à la page, non affichés (ex. « dépannage ») */
  keywords: string;
}

/** Minuscules sans accents, découpé en mots */
const words = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

const startsAll = (haystack: string[], terms: string[]) =>
  terms.every((term) => haystack.some((word) => word.startsWith(term)));

/**
 * Pages dont un mot commence par ce qui est tapé.
 * Avec une seule lettre, seul le nom compte ; à partir de deux, les mots liés aussi.
 * Les correspondances sur le nom passent en premier.
 */
export const searchPages = <T extends SearchablePage>(pages: T[], query: string): T[] => {
  const terms = words(query);
  if (terms.length === 0) return pages;

  const byName = pages.filter((p) => startsAll(words(p.name), terms));
  if (terms.join('').length < 2) return byName;

  const byKeyword = pages.filter(
    (p) => !byName.includes(p) && startsAll([...words(p.name), ...words(p.keywords)], terms),
  );
  return [...byName, ...byKeyword];
};
