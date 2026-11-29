import { useEffect, useId, useRef, useState } from 'react';
import { LocateFixed, MapPin, Search, X } from 'lucide-react';
import { api } from '../lib/api';
import { useDebouncedValue } from '../hooks/useLocalStorage';
import { useApp } from '../context/AppContext';
import { DEFAULT_BROWSE_STATE, INDIAN_STATES } from '../../shared/locations';
import type { CityResult } from '../../shared/types';

export function LocationSearch({ compact = false }: { compact?: boolean }) {
  const { location, selectLocation } = useApp();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CityResult[]>([]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [stateName, setStateName] = useState(DEFAULT_BROWSE_STATE.name);
  const [activeIndex, setActiveIndex] = useState(0);
  const debounced = useDebouncedValue(query.trim(), 320);
  const wrapper = useRef<HTMLDivElement>(null);
  const baseId = useId();
  const listId = `${baseId}-results`;
  const panelId = `${baseId}-panel`;
  const selectedState = INDIAN_STATES.find((state) => state.name === stateName) ?? DEFAULT_BROWSE_STATE;
  const activeResult = results.length ? results[Math.min(activeIndex, results.length - 1) ?? 0] : undefined;

  useEffect(() => {
    if (debounced.length < 2) {
      setResults([]);
      setSearchError(null);
      setBusy(false);
      setActiveIndex(0);
      return;
    }
    let active = true;
    setBusy(true);
    setSearchError(null);
    api
      .places(debounced)
      .then((places) => {
        if (active) {
          setResults(places);
          setActiveIndex(0);
        }
      })
      .catch(() => {
        if (active) {
          setResults([]);
          setSearchError('City search is unavailable right now. Try again or browse by state.');
        }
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
    setSearchError(null);
    setLocationError(null);
    setOpen(false);
  };

  const useCurrentLocation = () => {
    if (!('geolocation' in navigator)) {
      setLocationError('Your browser does not support location. Search for your city instead.');
      setOpen(true);
      return;
    }
    setLocating(true);
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        api
          .reverseGeocode(latitude, longitude)
          .then(choose)
          .catch(() => {
            choose({
              id: `${latitude.toFixed(4)},${longitude.toFixed(4)}`,
              name: 'Current location',
              latitude,
              longitude,
            });
            setLocationError('Place lookup was unavailable, so your coordinates are shown without a city name.');
          })
          .finally(() => setLocating(false));
      },
      () => {
        setLocating(false);
        setLocationError('Location permission was denied. Search for your city instead.');
        setOpen(true);
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 },
    );
  };

  const chooseBrowseCity = (city: { name: string; latitude: number; longitude: number }) => {
    choose({
      id: `${city.latitude.toFixed(4)},${city.longitude.toFixed(4)}`,
      name: city.name,
      region: stateName,
      country: 'India',
      latitude: city.latitude,
      longitude: city.longitude,
    });
  };

  const showResults = open && debounced.length >= 2;
  const statusText = busy
    ? 'Searching cities'
    : searchError
      ? 'City search unavailable'
      : showResults && results.length
        ? `${results.length} cities found`
        : showResults
          ? 'No cities found'
          : '';

  return (
    <div ref={wrapper} className={`relative ${compact ? 'w-full' : 'w-full max-w-sm'}`}>
      <label htmlFor={baseId} className="sr-only">
        Search for a city, area, state or use your current location
      </label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
        <input
          id={baseId}
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActiveIndex(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              setOpen(false);
              return;
            }
            if (!results.length) return;
            const last = results.length - 1;
            if (event.key === 'ArrowDown') {
              event.preventDefault();
              setOpen(true);
              setActiveIndex((index) => (index >= last ? 0 : index + 1));
            } else if (event.key === 'ArrowUp') {
              event.preventDefault();
              setOpen(true);
              setActiveIndex((index) => (index <= 0 ? last : index - 1));
            } else if (event.key === 'Home') {
              event.preventDefault();
              setActiveIndex(0);
            } else if (event.key === 'End') {
              event.preventDefault();
              setActiveIndex(last);
            } else if (event.key === 'Enter') {
              event.preventDefault();
              if (activeResult) choose(activeResult);
            }
          }}
          placeholder={`Search city or area (current: ${location.name})`}
          className="input pl-9 pr-20"
          autoComplete="off"
          role="combobox"
          aria-expanded={open}
          aria-controls={showResults ? listId : panelId}
          aria-autocomplete="list"
          aria-activedescendant={showResults && activeResult ? `${listId}-option-${Math.min(activeIndex, results.length - 1)}` : undefined}
        />
        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setResults([]);
              setSearchError(null);
            }}
            className="absolute right-9 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-md text-muted hover:text-ink"
            aria-label="Clear city search"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}
        <button
          type="button"
          onClick={useCurrentLocation}
          disabled={locating}
          className="absolute right-1 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-md text-brand-600 hover:text-brand-700 disabled:opacity-60 dark:text-brand-300"
          aria-label={locating ? 'Finding your current location' : 'Use my current location'}
          title={locating ? 'Finding your location…' : 'Use my current location'}
        >
          <LocateFixed className={`h-4 w-4 ${locating ? 'animate-pulse' : ''}`} aria-hidden="true" />
        </button>
      </div>

      {open ? (
        <div
          id={panelId}
          className="absolute z-30 mt-2 max-h-80 w-full overflow-auto rounded-xl border border-line bg-surface p-1 shadow-lift"
        >
          <p role="status" aria-live="polite" className="sr-only">{statusText}</p>
          {debounced.length >= 2 ? (
            <ul id={listId} role="listbox" aria-label="City results">
              {busy ? <li className="px-3 py-2 text-sm text-muted">Searching…</li> : null}
              {!busy && searchError ? (
                <li className="px-3 py-2 text-sm text-amber-700 dark:text-amber-300">{searchError}</li>
              ) : null}
              {!busy && !searchError && results.length === 0 ? (
                <li className="px-3 py-2 text-sm text-muted">No matching cities found. Try a nearby city or area.</li>
              ) : null}
              {results.map((city, index) => (
                <li key={city.id}>
                  <button
                    id={`${listId}-option-${index}`}
                    type="button"
                    role="option"
                    aria-selected={activeResult === city}
                    onClick={() => choose(city)}
                    onMouseEnter={() => setActiveIndex(index)}
                    className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm ${
                      activeResult === city ? 'bg-elevated' : 'hover:bg-elevated'
                    }`}
                  >
                    <MapPin className="h-4 w-4 shrink-0 text-brand-600 dark:text-brand-300" aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{city.name}</span>
                      <span className="block truncate text-xs text-muted">
                        {[city.region, city.country].filter(Boolean).join(', ') || 'Location'}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold">Browse by state / UT</p>
                <button
                  type="button"
                  onClick={useCurrentLocation}
                  disabled={locating}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline disabled:opacity-60 dark:text-brand-300"
                >
                  <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
                  {locating ? 'Locating…' : 'Use my location'}
                </button>
              </div>
              <label className="mt-2 block text-xs text-muted" htmlFor={`${baseId}-state`}>
                Indian states and union territories
              </label>
              <select
                id={`${baseId}-state`}
                value={stateName}
                onChange={(event) => setStateName(event.target.value)}
                className="input mt-1 py-1.5 text-sm"
              >
                {INDIAN_STATES.map((state) => (
                  <option key={state.name} value={state.name}>
                    {state.name}
                  </option>
                ))}
              </select>
              <div className="mt-2 grid grid-cols-2 gap-1" aria-label={`Cities in ${stateName}`}>
                {selectedState.cities.map((city) => (
                  <button
                    key={city.name}
                    type="button"
                    onClick={() => chooseBrowseCity(city)}
                    className="truncate rounded-lg border border-line bg-canvas px-2 py-1.5 text-left text-xs hover:border-brand-500 hover:text-brand-700 dark:hover:text-brand-300"
                    title={city.name}
                  >
                    {city.name}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-[11px] leading-snug text-muted">
                Search above works worldwide. State browsing covers Indian states/UTs.
              </p>
            </div>
          )}
          {locationError ? (
            <p role="alert" className="border-t border-line px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
              {locationError}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
