import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { AirQualityData, CityResult, FamilyProfile, LocationInfo } from '../../shared/types';
import { defaultProfile } from '../../shared/planning';
import { api, ApiError } from '../lib/api';
import { useLocalStorage } from '../hooks/useLocalStorage';

export const DEFAULT_LOCATION: LocationInfo = {
  id: 'delhi-in',
  name: 'Delhi',
  region: 'Delhi',
  country: 'India',
  latitude: 28.6139,
  longitude: 77.209,
};

interface AppState {
  location: LocationInfo;
  data: AirQualityData | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  profile: FamilyProfile;
  theme: 'light' | 'dark';
  load: (refresh?: boolean) => Promise<void>;
  selectLocation: (city: CityResult | LocationInfo) => void;
  updateProfile: (profile: FamilyProfile) => void;
  resetProfile: () => void;
  toggleTheme: () => void;
}

const AppContext = createContext<AppState | null>(null);

function messageFrom(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  return 'Unable to load air-quality data right now.';
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [location, setLocation] = useState<LocationInfo>(DEFAULT_LOCATION);
  const [data, setData] = useState<AirQualityData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile, resetProfile] = useLocalStorage<FamilyProfile>('airwise.profile', defaultProfile());
  const [theme, setTheme] = useLocalStorage<'light' | 'dark'>(
    'airwise.theme',
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)')?.matches
      ? 'dark'
      : 'light',
  );
  const requestId = useRef(0);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  const load = useCallback(
    async (refresh = false) => {
      const id = ++requestId.current;
      if (refresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        const result = await api.airQuality(
          {
            lat: location.latitude,
            lon: location.longitude,
            name: location.name,
            region: location.region,
            country: location.country,
          },
          refresh,
        );
        if (id !== requestId.current) return;
        setData(result);
        if (!result.live && result.notes.length) setError(result.notes[0] ?? 'Live data unavailable.');
      } catch (caught) {
        if (id !== requestId.current) return;
        setError(messageFrom(caught));
      } finally {
        if (id === requestId.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [location],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const selectLocation = useCallback((city: CityResult | LocationInfo) => {
    setLocation({
      id: city.id,
      name: city.name,
      region: 'region' in city ? city.region : undefined,
      country: 'country' in city ? city.country : undefined,
      latitude: city.latitude,
      longitude: city.longitude,
    });
  }, []);

  const value = useMemo<AppState>(
    () => ({
      location,
      data,
      loading,
      refreshing,
      error,
      profile,
      theme,
      load,
      selectLocation,
      updateProfile: setProfile,
      resetProfile,
      toggleTheme: () => setTheme((current) => (current === 'dark' ? 'light' : 'dark')),
    }),
    [location, data, loading, refreshing, error, profile, theme, load, selectLocation, setProfile, resetProfile, setTheme],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppState {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used inside AppProvider');
  return context;
}
