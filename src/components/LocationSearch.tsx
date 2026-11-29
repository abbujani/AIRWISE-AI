import { useId } from 'react';
import { LocateFixed, MapPin, Search, X } from 'lucide-react';
import { useLocationSearch } from '../hooks/useLocationSearch';
import { INDIAN_STATES } from '../../shared/locations';

export function LocationSearch({ compact = false }: { compact?: boolean }) {
  const search = useLocationSearch();
  const baseId = useId();
  const listId = `${baseId}-results`;
  const panelId = `${baseId}-panel`;
  const activeIndex = search.results.length ? Math.min(search.activeIndex, search.results.length - 1) : 0;

  return (
    <div ref={search.wrapper} className={`relative ${compact ? 'w-full' : 'w-full max-w-sm'}`}>
      <label htmlFor={baseId} className="sr-only">
        Search for a city, area, state or use your current location
      </label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
        <input
          id={baseId}
          type="search"
          value={search.query}
          onChange={(event) => {
            search.setQuery(event.target.value);
            search.setActiveIndex(0);
            search.setOpen(true);
          }}
          onFocus={() => search.setOpen(true)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              search.setOpen(false);
              return;
            }
            if (!search.results.length) return;
            const last = search.results.length - 1;
            if (event.key === 'ArrowDown') {
              event.preventDefault();
              search.setOpen(true);
              search.setActiveIndex((index) => (index >= last ? 0 : index + 1));
            } else if (event.key === 'ArrowUp') {
              event.preventDefault();
              search.setOpen(true);
              search.setActiveIndex((index) => (index <= 0 ? last : index - 1));
            } else if (event.key === 'Home') {
              event.preventDefault();
              search.setActiveIndex(0);
            } else if (event.key === 'End') {
              event.preventDefault();
              search.setActiveIndex(last);
            } else if (event.key === 'Enter') {
              event.preventDefault();
              if (search.activeResult) search.choose(search.activeResult);
            }
          }}
          placeholder={`Search city or area (current: ${search.location.name})`}
          className="input pl-9 pr-20"
          autoComplete="off"
          role="combobox"
          aria-expanded={search.open}
          aria-controls={search.showResults ? listId : panelId}
          aria-autocomplete="list"
          aria-activedescendant={search.showResults && search.activeResult ? `${listId}-option-${activeIndex}` : undefined}
        />
        {search.query ? (
          <button
            type="button"
            onClick={search.clearQuery}
            className="absolute right-9 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-md text-muted hover:text-ink"
            aria-label="Clear city search"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}
        <button
          type="button"
          onClick={search.locateUser}
          disabled={search.locating}
          className="absolute right-1 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-md text-brand-600 hover:text-brand-700 disabled:opacity-60 dark:text-brand-300"
          aria-label={search.locating ? 'Finding your current location' : 'Use my current location'}
          title={search.locating ? 'Finding your location…' : 'Use my current location'}
        >
          <LocateFixed className={`h-4 w-4 ${search.locating ? 'animate-pulse' : ''}`} aria-hidden="true" />
        </button>
      </div>

      {search.reverseNotice ? (
        <p role="status" className="mt-1 text-xs text-amber-700 dark:text-amber-300">{search.reverseNotice}</p>
      ) : null}

      {search.open ? (
        <div
          id={panelId}
          className="absolute z-30 mt-2 max-h-80 w-full overflow-auto rounded-xl border border-line bg-surface p-1 shadow-lift"
        >
          <p role="status" aria-live="polite" className="sr-only">{search.statusText}</p>
          {search.debounced.length >= 2 ? (
            <ul id={listId} role="listbox" aria-label="City results">
              {search.busy ? <li className="px-3 py-2 text-sm text-muted">Searching…</li> : null}
              {!search.busy && search.searchError ? (
                <li className="px-3 py-2 text-sm text-amber-700 dark:text-amber-300">{search.searchError}</li>
              ) : null}
              {!search.busy && !search.searchError && search.results.length === 0 ? (
                <li className="px-3 py-2 text-sm text-muted">No matching cities found. Try a nearby city or area.</li>
              ) : null}
              {search.results.map((city, index) => (
                <li key={city.id}>
                  <button
                    id={`${listId}-option-${index}`}
                    type="button"
                    role="option"
                    aria-selected={search.activeResult === city}
                    onClick={() => search.choose(city)}
                    onMouseEnter={() => search.setActiveIndex(index)}
                    className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm ${
                      search.activeResult === city ? 'bg-elevated' : 'hover:bg-elevated'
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
                  onClick={search.locateUser}
                  disabled={search.locating}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline disabled:opacity-60 dark:text-brand-300"
                >
                  <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
                  {search.locating ? 'Locating…' : 'Use my location'}
                </button>
              </div>
              <label className="mt-2 block text-xs text-muted" htmlFor={`${baseId}-state`}>
                Indian states and union territories
              </label>
              <select
                id={`${baseId}-state`}
                value={search.stateName}
                onChange={(event) => search.setStateName(event.target.value)}
                className="input mt-1 py-1.5 text-sm"
              >
                {INDIAN_STATES.map((state) => (
                  <option key={state.name} value={state.name}>
                    {state.name}
                  </option>
                ))}
              </select>
              <div className="mt-2 grid grid-cols-2 gap-1" aria-label={`Cities in ${search.stateName}`}>
                {search.selectedState.cities.map((city) => (
                  <button
                    key={city.name}
                    type="button"
                    onClick={() => search.chooseBrowseCity(city)}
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
          {search.locationError ? (
            <p role="alert" className="border-t border-line px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
              {search.locationError}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
