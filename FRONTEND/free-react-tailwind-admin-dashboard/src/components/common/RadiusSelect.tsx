import React, { useEffect, useRef, useState } from 'react';
import { LuCheck, LuChevronDown } from 'react-icons/lu';

interface RadiusSelectProps {
  value: number | null;
  options: number[];
  disabled?: boolean;
  onChange: (value: number | null) => void;
}

const label = (km: number | null) => (km === null ? 'Tous' : `${km} km`);

/** Liste du rayon aux coins arrondis (la liste native du navigateur ne peut pas l'être) */
const RadiusSelect: React.FC<RadiusSelectProps> = ({ value, options, disabled, onChange }) => {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);

  // À l'ouverture, le choix actuel reçoit le focus
  useEffect(() => {
    if (open) list.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus();
  }, [open]);

  // Un clic en dehors referme la liste
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  const choose = (next: number | null) => {
    onChange(next);
    setOpen(false);
    trigger.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open) return;
    if (e.key === 'Escape') {
      setOpen(false);
      trigger.current?.focus();
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const items = Array.from(list.current?.querySelectorAll('button') ?? []);
      const current = items.indexOf(document.activeElement as HTMLButtonElement);
      const step = e.key === 'ArrowDown' ? 1 : -1;
      items[(current + step + items.length) % items.length]?.focus();
    }
  };

  return (
    <div
      ref={root}
      className="relative"
      onKeyDown={handleKeyDown}
      // La tabulation hors de la liste la referme
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false);
      }}
    >
      <button
        ref={trigger}
        type="button"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Rayon : ${label(value)}`}
        className="flex min-w-28 items-center justify-between gap-3 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 transition hover:border-indigo-300 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
      >
        {label(value)}
        <LuChevronDown aria-hidden="true" className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && !disabled && (
        <ul
          ref={list}
          role="listbox"
          aria-label="Rayon"
          className="absolute left-0 top-full z-20 mt-2 w-36 space-y-1 rounded-3xl border border-slate-200 bg-white p-2 shadow-lg dark:border-slate-700 dark:bg-slate-800"
        >
          {[null, ...options].map((km) => (
            <li key={km ?? 'all'} role="presentation">
              <button
                type="button"
                role="option"
                aria-selected={km === value}
                onClick={() => choose(km)}
                className={`flex w-full items-center justify-between rounded-full px-4 py-2 text-left text-sm transition ${
                  km === value
                    ? 'bg-indigo-600 font-bold text-white'
                    : 'text-slate-700 hover:bg-indigo-50 focus:bg-indigo-50 dark:text-slate-200 dark:hover:bg-slate-700 dark:focus:bg-slate-700'
                }`}
              >
                {label(km)}
                {km === value && <LuCheck aria-hidden="true" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default RadiusSelect;
