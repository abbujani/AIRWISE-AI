import { categoryForAqi } from '../shared/aqi.js';
import type { AirQualityData, AssistantContext, FamilyProfile } from '../shared/types.js';
import { defaultProfile } from '../shared/planning.js';

export const location = {
  id: 'delhi-in',
  name: 'Delhi',
  region: 'Delhi',
  country: 'India',
  latitude: 28.6139,
  longitude: 77.209,
};

export const sampleAirQuality: AirQualityData = {
  location,
  standard: 'US EPA AQI (as provided by Open-Meteo)',
  aqi: 168,
  category: categoryForAqi(168),
  pollutants: {
    pm2_5: 88.4,
    pm10: 142.7,
    ozone: 54.2,
    nitrogen_dioxide: 31.1,
    carbon_monoxide: 610,
  },
  hourly: Array.from({ length: 12 }, (_, index) => ({
    time: `2026-11-28T${String(index).padStart(2, '0')}:00`,
    aqi: 120 + index * 6,
    pollutants: {
      pm2_5: 60 + index * 2,
      pm10: 110 + index,
      ozone: 40 + index,
      nitrogen_dioxide: 20 + index,
      carbon_monoxide: 500 + index,
    },
  })),
  daily: [
    { date: '2026-11-27', maxAqi: 145, meanAqi: 118, maxPm25: 62, meanPm25: 49 },
    { date: '2026-11-28', maxAqi: 186, meanAqi: 151, maxPm25: 88, meanPm25: 70 },
  ],
  observedAt: '2026-11-28T09:00',
  fetchedAt: '2026-11-28T09:05:00.000Z',
  source: 'Open-Meteo Air Quality API (CAMS ensemble)',
  sourceUrl: 'https://open-meteo.com/en/docs/air-quality-api',
  live: true,
  stale: false,
  notes: [],
};

export const profile: FamilyProfile = defaultProfile();

export const assistantContext: AssistantContext = {
  question: 'Is it safe to go for a morning walk today?',
  location,
  aqi: sampleAirQuality.aqi,
  category: sampleAirQuality.category,
  pollutants: sampleAirQuality.pollutants,
  hourly: sampleAirQuality.hourly.slice(0, 6).map((hour) => ({ time: hour.time, aqi: hour.aqi })),
  localTime: '11/28/2026, 9:00:00 AM',
  profile: {
    householdName: 'Test family',
    members: [{ id: 'adult', label: 'Parent', outdoorPreference: 'medium' }],
    preferredCommute: 'walk',
    outdoorTime: 'medium',
    activityTime: 'morning',
    budget: 'low',
  },
  history: [],
};
