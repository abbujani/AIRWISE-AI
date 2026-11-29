import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../lib/api';
import { useDebouncedValue } from './useLocalStorage';
import { useAirQuality } from '../context/AppContext';
import { DEFAULT_BROWSE_STATE, INDIAN_STATES } from '../../shared/locations';
import type { CityResult } from '../../shared/types';

export interface BrowseCity {
  name: string;
  latitude: number;
  longitude: number;
}

/**
 * Owns the three ways a location can be chosen: text search, device
 * geolocation, and state/UT browsing. The component only renders this state.
 */
export function useLocationSearch() {
  const { location, selectLocation } = useAirQuality();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CityResult[]>([]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [reverseNotice, setReverseNotice] = useState<string | null>(null);
  const [stateName, setStateName] = useState(DEFAULT_BROWSE_STATE.name);
  const [activeIndex, setActiveIndex] = useState(0);
  const debounced = useDebouncedValue(query.trim(), 320);
  const wrapper = useRef<HTMLDivElement>(null);

  const selectedState = useMemo(
    () => INDIAN_STATES.find((state) => state.name === stateName) ?? DEFAULT_BROWSE_STATE,
    [stateName],
  );
  const activeResult = useMemo(
    () => (results.length ? results[Math.min(activeIndex, results.length - 1) ?? 0] : undefined),
    [activeIndex, results],
  );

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

  const choose = useCallback(
    (city: CityResult) => {
      selectLocation(city);
      setQuery('');
      setResults([]);
      setSearchError(null);
      setLocationError(null);
      setReverseNotice(null);
      setOpen(false);
    },
    [selectLocation],
  );

  const locateUser = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setLocationError('Your browser does not support location. Search for your city instead.');
      setOpen(true);
      return;
    }
    setLocating(true);
    setLocationError(null);
    setReverseNotice(null);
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
            setReverseNotice('Place lookup was unavailable, so your coordinates are shown without a city name.');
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
  }, [choose]);

  const chooseBrowseCity = useCallback(
    (city: BrowseCity) => {
      choose({
        id: `${city.latitude.toFixed(4)},${city.longitude.toFixed(4)}`,
        name: city.name,
        region: stateName,
        country: 'India',
        latitude: city.latitude,
        longitude: city.longitude,
      });
    },
    [choose, stateName],
  );

  const clearQuery = useCallback(() => {
    setQuery('');
    setResults([]);
    setSearchError(null);
  }, []);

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

  return {
    location,
    query,
    setQuery,
    results,
    open,
    setOpen,
    busy,
    searchError,
    locating,
    locationError,
    reverseNotice,
    stateName,
    setStateName,
    selectedState,
    activeIndex,
    setActiveIndex,
    activeResult,
    debounced,
    wrapper,
    showResults,
    statusText,
    choose,
    chooseBrowseCity,
    clearQuery,
    locateUser,
  };
}
