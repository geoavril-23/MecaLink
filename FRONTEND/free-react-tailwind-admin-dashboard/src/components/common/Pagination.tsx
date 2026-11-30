import React from 'react';
import { LuChevronLeft, LuChevronRight } from 'react-icons/lu';

interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}

/** Première, dernière et pages voisines de la page actuelle ; « … » pour les pages sautées */
const visiblePages = (page: number, total: number): (number | 'gap-start' | 'gap-end')[] => {
  const pages: (number | 'gap-start' | 'gap-end')[] = [];
  for (let n = 1; n <= total; n++) {
    if (n === 1 || n === total || Math.abs(n - page) <= 1) {
      pages.push(n);
    } else {
      const gap = n < page ? 'gap-start' : 'gap-end';
      if (!pages.includes(gap)) pages.push(gap);
    }
  }
  return pages;
};

const button = 'flex h-10 min-w-10 items-center justify-center rounded-full border px-3 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-40';
const idle = 'border-slate-200 bg-white text-slate-700 enabled:hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200';

const Pagination: React.FC<PaginationProps> = ({ page, totalPages, onChange }) => {
  if (totalPages <= 1) return null;

  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-center gap-2">
      <button type="button" disabled={page === 1} onClick={() => onChange(page - 1)} aria-label="Page précédente" className={`${button} ${idle}`}>
        <LuChevronLeft aria-hidden="true" />
      </button>
      {visiblePages(page, totalPages).map((item) =>
        typeof item === 'number' ? (
          <button
            key={item}
            type="button"
            onClick={() => onChange(item)}
            aria-label={`Page ${item}`}
            aria-current={item === page ? 'page' : undefined}
            className={`${button} ${item === page ? 'border-indigo-600 bg-indigo-600 text-white' : idle}`}
          >
            {item}
          </button>
        ) : (
          <span key={item} aria-hidden="true" className="px-1 text-slate-400">…</span>
        ),
      )}
      <button type="button" disabled={page === totalPages} onClick={() => onChange(page + 1)} aria-label="Page suivante" className={`${button} ${idle}`}>
        <LuChevronRight aria-hidden="true" />
      </button>
    </nav>
  );
};

export default Pagination;
