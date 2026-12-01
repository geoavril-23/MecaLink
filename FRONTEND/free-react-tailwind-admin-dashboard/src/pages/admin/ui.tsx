import React, { useEffect, useId } from 'react';
import { LuSearch, LuX } from 'react-icons/lu';
import Pagination from '../../components/common/Pagination';
import type { Tone, usePagedList } from './shared';

export const card = 'rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800';

const buttonStyles = {
  primary: 'bg-indigo-600 text-white hover:bg-indigo-700',
  plain: 'border border-slate-200 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700',
  danger: 'border border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-800 dark:text-rose-400 dark:hover:bg-rose-950/40',
};

export const Button: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof buttonStyles }> = ({
  variant = 'plain',
  className = '',
  type = 'button',
  ...props
}) => (
  <button
    type={type}
    className={`flex items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${buttonStyles[variant]} ${className}`}
    {...props}
  />
);

const tones: Record<Tone, string> = {
  green: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  amber: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
  indigo: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300',
  rose: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
  slate: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
};

export const Pill: React.FC<{ tone: Tone; children: React.ReactNode }> = ({ tone, children }) => (
  <span className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold ${tones[tone]}`}>{children}</span>
);

export const Field: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="min-w-0 [overflow-wrap:anywhere]">
    <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{label}</dt>
    <dd className="text-sm font-medium text-slate-800 dark:text-slate-200">{children || '—'}</dd>
  </div>
);

/** Une ligne de liste : sur téléphone les informations s'empilent, sur grand écran elles s'alignent */
export const Row: React.FC<{ title: React.ReactNode; badge?: React.ReactNode; children: React.ReactNode; actions?: React.ReactNode }> = ({
  title,
  badge,
  children,
  actions,
}) => (
  <article className={`${card} space-y-4`}>
    <div className="flex items-start justify-between gap-3">
      <h2 className="min-w-0 font-bold text-slate-900 [overflow-wrap:anywhere] dark:text-white">{title}</h2>
      {badge}
    </div>
    <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">{children}</dl>
    {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
  </article>
);

export const Filters: React.FC<{ label: string; value: string; options: [string, string][]; onChange: (value: string) => void }> = ({
  label,
  value,
  options,
  onChange,
}) => (
  <div role="group" aria-label={label} className="flex flex-wrap gap-2">
    {options.map(([key, text]) => (
      <Button key={key} variant={key === value ? 'primary' : 'plain'} aria-pressed={key === value} onClick={() => onChange(key)}>
        {text}
      </Button>
    ))}
  </div>
);

export const Alert: React.FC<{ tone?: 'error' | 'success'; children: React.ReactNode }> = ({ tone = 'error', children }) => (
  <p
    role={tone === 'error' ? 'alert' : 'status'}
    className={`rounded-2xl border p-4 text-sm ${
      tone === 'error'
        ? 'border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-400'
        : 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
    }`}
  >
    {children}
  </p>
);

export const PageTitle: React.FC<{ title: string; subtitle: string; action?: React.ReactNode }> = ({ title, subtitle, action }) => (
  <div className="flex flex-wrap items-start justify-between gap-3">
    <div className="min-w-0">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{title}</h1>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
    </div>
    {action}
  </div>
);

/** Structure commune : titre, recherche, filtres, liste et pagination */
export function ListPage<T>({
  title, subtitle, action, filters, notice, list, empty, children,
}: {
  title: string;
  subtitle: string;
  action?: React.ReactNode;
  filters?: React.ReactNode;
  notice?: React.ReactNode;
  list: ReturnType<typeof usePagedList<T>>;
  empty: string;
  children: (item: T) => React.ReactNode;
}) {
  return (
    <div className="space-y-5 sm:p-4 lg:p-6">
      <PageTitle title={title} subtitle={subtitle} action={action} />

      <div className="relative max-w-md">
        <LuSearch aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          aria-label="Rechercher dans la liste"
          placeholder="Rechercher…"
          value={list.search}
          onChange={(e) => list.setSearch(e.target.value)}
          className="w-full rounded-full border border-slate-200 bg-white py-2.5 pl-11 pr-4 text-sm text-slate-900 outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        />
      </div>
      {filters}
      {notice}
      {list.error && <Alert>{list.error}</Alert>}

      {list.loading && list.items.length === 0 ? (
        <p className="text-sm text-slate-500">Chargement…</p>
      ) : list.items.length === 0 && !list.error ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500 dark:border-slate-700 dark:bg-slate-800">
          {empty}
        </div>
      ) : (
        <>
          <p className="text-xs text-slate-500 dark:text-slate-400">{list.count} résultat{list.count > 1 ? 's' : ''}</p>
          <div className="space-y-4">{list.items.map(children)}</div>
        </>
      )}

      <Pagination page={list.page} totalPages={list.totalPages} onChange={list.setPage} />
    </div>
  );
}

export const Modal: React.FC<{ title: string; onClose: () => void; children: React.ReactNode }> = ({ title, onClose, children }) => {
  useEffect(() => {
    const close = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', close);
    return () => document.removeEventListener('keydown', close);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-999999 flex items-center justify-center bg-slate-900/60 p-3">
      <div role="dialog" aria-modal="true" aria-label={title} className="max-h-[calc(100dvh-1.5rem)] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-5 shadow-xl sm:p-6 dark:bg-slate-800">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Fermer" className="rounded-full p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700">
            <LuX aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};

export const TextInput: React.FC<React.InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string }> = ({
  label,
  error,
  className = '',
  ...props
}) => {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-slate-800 dark:text-slate-200">{label}</label>
      <input
        id={id}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`w-full rounded-2xl border bg-white px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:bg-slate-700 dark:text-white ${
          error ? 'border-rose-400' : 'border-slate-200 dark:border-slate-600'
        }`}
        {...props}
      />
      {error && <p id={`${id}-error`} role="alert" className="mt-1 text-xs font-medium text-rose-500">{error}</p>}
    </div>
  );
};
