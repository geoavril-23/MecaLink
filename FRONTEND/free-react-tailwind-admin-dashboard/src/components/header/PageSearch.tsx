import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { LuSearch } from "react-icons/lu";
import { useSidebar } from "../../context/SidebarContext";
import { useAuth } from "../../context/AuthContext";
import { getNavItems } from "../../layouts/navigation";
import { searchPages } from "../../utils/navSearch";

/**
 * Recherche d'une page. La saisie filtre aussi le menu latéral.
 * - header : liste de résultats sous la barre (ordinateur), raccourci Ctrl/⌘ + K
 * - sidebar : champ placé dans le menu (téléphone, tablette), le menu filtré sert de résultats
 */
const PageSearch: React.FC<{ variant: "header" | "sidebar" }> = ({ variant }) => {
  const { searchQuery, setSearchQuery, isMobileOpen, toggleMobileSidebar } = useSidebar();
  const { user } = useAuth();
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);
  const [highlighted, setHighlighted] = useState(0);

  const results = searchPages(getNavItems(user?.role), searchQuery);
  const typing = searchQuery.trim().length > 0;
  const showList = variant === "header" && focused && typing;

  useEffect(() => {
    if (variant !== "header") return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === "k") {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [variant]);

  const open = (path: string) => {
    setSearchQuery("");
    setHighlighted(0);
    inputRef.current?.blur();
    if (isMobileOpen) toggleMobileSidebar();
    navigate(path);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      setSearchQuery("");
      inputRef.current?.blur();
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = results[highlighted] ?? results[0];
      if (typing && target) open(target.path);
    } else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && showList && results.length > 0) {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      setHighlighted((i) => (i + step + results.length) % results.length);
    }
  };

  const dark = variant === "sidebar";

  return (
    <div className="relative">
      <LuSearch
        aria-hidden="true"
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
      />
      <input
        ref={inputRef}
        type="search"
        enterKeyHint="go"
        autoComplete="off"
        aria-label="Rechercher une page"
        placeholder="Rechercher une page…"
        value={searchQuery}
        onChange={(e) => {
          setSearchQuery(e.target.value);
          setHighlighted(0);
        }}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyDown={handleKeyDown}
        className={
          dark
            ? "h-11 w-full rounded-xl border border-slate-700 bg-slate-800 pl-10 pr-3 text-sm text-white placeholder:text-slate-400 focus:border-indigo-500 focus:outline-hidden"
            : "h-11 w-full rounded-lg border border-gray-200 bg-transparent pl-10 pr-4 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-800 dark:bg-gray-900 dark:text-white/90 dark:focus:border-brand-800 xl:w-[430px]"
        }
      />

      {showList && (
        <ul
          role="listbox"
          aria-label="Pages trouvées"
          className="absolute left-0 right-0 top-full z-50 mt-2 space-y-1 rounded-2xl border border-gray-200 bg-white p-2 shadow-theme-lg dark:border-gray-800 dark:bg-gray-900"
        >
          {results.length === 0 ? (
            <li className="px-3 py-2 text-sm text-gray-500">Aucune page trouvée</li>
          ) : (
            results.map((page, index) => (
              <li key={page.path} role="presentation">
                <button
                  type="button"
                  role="option"
                  aria-selected={index === highlighted}
                  // Garde le focus dans le champ pour que la liste reste ouverte pendant le clic
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setHighlighted(index)}
                  onClick={() => open(page.path)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium ${
                    index === highlighted
                      ? "bg-indigo-600 text-white"
                      : "text-gray-700 dark:text-gray-200"
                  }`}
                >
                  {page.icon}
                  {page.name}
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
};

export default PageSearch;
