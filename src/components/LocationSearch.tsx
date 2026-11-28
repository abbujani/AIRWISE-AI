import { useEffect, useId, useRef, useState } from 'react';
import { MapPin, Search, X } from 'lucide-react';
import { api } from '../lib/api';
import { useDebouncedValue } from '../hooks/useLocalStorage';
import { useApp } from '../context/AppContext';
import type { CityResult } from '../../shared/types';

export function LocationSearch({ compact = false }: { compact?: boolean }) {
  const { location, selectLocation } = useApp();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CityResult[]>([]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const debounced = useDebouncedValue(query.trim(), 320);
  const wrapper = useRef<HTMLDivElement>(null);
  const listId = useId();

  useEffect(() => {
    if (debounced.length < 2) {
      setResults([]);
      setBusy(false);
      return;
    }
    let active = true;
    setBusy(true);
    api
      .places(debounced)
      .then((places) => {
        if (active) setResults(places);
      })
      .catch(() => {
        if (active) setResults([]);
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, [debounced]);

  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (wrapper.current && !wrapper.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const choose = (city: CityResult) => {
    selectLocation(city);
    setQuery('');
    setResults([]);
    setOpen(false);
  };

  return (
    <div ref={wrapper} className={`relative ${compact ? 'w-full' : 'w-full max-w-sm'}`}>
      <label htmlFor={listId} className="sr-only">
        Search for a city
      </label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
        <input
          id={listId}
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setOpen(false);
            if (event.key === 'Enter' && results[0]) choose(results[0]);
          }}
          placeholder={`Search city (current: ${location.name})`}
          className="input pl-9 pr-9"
          autoComplete="off"
          role="combobox"
          aria-expanded={open && debounced.length >= 2}
          aria-controls={`${listId}-results`}
          aria-autocomplete="list"
        />
        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setResults([]);
            }}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted hover:text-ink"
            aria-label="Clear city search"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>
      {open && debounced.length >= 2 ? (
        <ul
          id={`${listId}-results`}
          role="listbox"
          aria-label="City results"
          className="absolute z-30 mt-2 max-h-72 w-full overflow-auto rounded-xl border border-line bg-surface p-1 shadow-lift"
        >
          {busy ? <li className="px-3 py-2 text-sm text-muted">Searching…</li> : null}
          {!busy && results.length === 0 ? (
            <li className="px-3 py-2 text-sm text-muted">No matching cities found.</li>
          ) : null}
          {results.map((city) => (
            <li key={city.id} role="option" aria-selected={false}>
              <button
                type="button"
                onClick={() => choose(city)}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-elevated"
              >
                <MapPin className="h-4 w-4 shrink-0 text-brand-600 dark:text-brand-300" aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block truncate font-medium">{city.name}</span>
                  <span className="block truncate text-xs text-muted">
                    {[city.region, city.country].filter(Boolean).join(', ')}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
