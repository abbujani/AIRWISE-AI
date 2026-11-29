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

// Stable initial values keep reset callbacks and memoised context values from
// changing on every render.
const INITIAL_PROFILE = defaultProfile();
const INITIAL_THEME: 'light' | 'dark' =
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-color-scheme: dark)')?.matches
    ? 'dark'
    : 'light';

interface ProfileState {
  profile: FamilyProfile;
  updateProfile: (profile: FamilyProfile) => void;
  resetProfile: () => void;
}

interface AirQualityState {
  location: LocationInfo;
  data: AirQualityData | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  theme: 'light' | 'dark';
  load: (refresh?: boolean) => Promise<void>;
  selectLocation: (city: CityResult | LocationInfo) => void;
  toggleTheme: () => void;
}

const ProfileContext = createContext<ProfileState | null>(null);
const AirQualityContext = createContext<AirQualityState | null>(null);

function messageFrom(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  return 'Unable to load air-quality data right now.';
}

/**
 * Profile state is isolated from readings so a preference keystroke only
 * re-renders the screens that actually use the profile.
 */
export function ProfileProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile, resetProfile] = useLocalStorage<FamilyProfile>('airwise.profile', INITIAL_PROFILE);
  const value = useMemo<ProfileState>(
    () => ({ profile, updateProfile: setProfile, resetProfile }),
    [profile, resetProfile, setProfile],
  );
  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function AirQualityProvider({ children }: { children: ReactNode }) {
  const [location, setLocation] = useState<LocationInfo>(DEFAULT_LOCATION);
  const [data, setData] = useState<AirQualityData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [theme, setTheme] = useLocalStorage<'light' | 'dark'>('airwise.theme', INITIAL_THEME);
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
      timezone: 'timezone' in city ? city.timezone : undefined,
      latitude: city.latitude,
      longitude: city.longitude,
    });
  }, []);

  const toggleTheme = useCallback(() => setTheme((current) => (current === 'dark' ? 'light' : 'dark')), [setTheme]);

  const value = useMemo<AirQualityState>(
    () => ({
      location,
      data,
      loading,
      refreshing,
      error,
      theme,
      load,
      selectLocation,
      toggleTheme,
    }),
    [location, data, loading, refreshing, error, theme, load, selectLocation, toggleTheme],
  );

  return <AirQualityContext.Provider value={value}>{children}</AirQualityContext.Provider>;
}

export function AppProvider({ children }: { children: ReactNode }) {
  return (
    <ProfileProvider>
      <AirQualityProvider>{children}</AirQualityProvider>
    </ProfileProvider>
  );
}

export function useProfile(): ProfileState {
  const context = useContext(ProfileContext);
  if (!context) throw new Error('useProfile must be used inside AppProvider');
  return context;
}

export function useAirQuality(): AirQualityState {
  const context = useContext(AirQualityContext);
  if (!context) throw new Error('useAirQuality must be used inside AppProvider');
  return context;
}
