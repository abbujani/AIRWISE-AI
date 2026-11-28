/** Domain types shared by the browser client and the Express API. */

export type PollutantKey = 'pm2_5' | 'pm10' | 'ozone' | 'nitrogen_dioxide' | 'carbon_monoxide';

export type PollutantValues = Record<PollutantKey, number | null>;

export type AqiLevel =
  | 'good'
  | 'moderate'
  | 'sensitive'
  | 'unhealthy'
  | 'very-unhealthy'
  | 'hazardous'
  | 'unknown';

export interface AqiCategory {
  level: AqiLevel;
  label: string;
  range: string;
  explanation: string;
  /** Short, deterministic, non-medical guidance used even when AI is unavailable. */
  guidance: string;
}

export interface LocationInfo {
  id: string;
  name: string;
  region?: string;
  country?: string;
  latitude: number;
  longitude: number;
  timezone?: string;
}

export interface HourSample {
  time: string;
  aqi: number | null;
  pollutants: PollutantValues;
}

export interface DaySummary {
  date: string;
  maxAqi: number | null;
  meanAqi: number | null;
  maxPm25: number | null;
  meanPm25: number | null;
}

export interface AirQualityData {
  location: LocationInfo;
  /** The provider's index standard. Never mix standards in the UI. */
  standard: string;
  aqi: number | null;
  category: AqiCategory;
  pollutants: PollutantValues;
  hourly: HourSample[];
  daily: DaySummary[];
  observedAt: string | null;
  fetchedAt: string;
  source: string;
  sourceUrl: string;
  /** True when values came from the live provider, false for a labelled demo snapshot. */
  live: boolean;
  stale: boolean;
  notes: string[];
}

export interface CityResult extends LocationInfo {
  population?: number;
}

export interface FamilyMember {
  id: string;
  label: string;
  /** General activity preference only - no medical information is collected. */
  outdoorPreference: 'low' | 'medium' | 'high';
}

export type Budget = 'free' | 'low' | 'medium';

export interface FamilyProfile {
  householdName: string;
  members: FamilyMember[];
  preferredCommute: 'walk' | 'transit' | 'cycle' | 'car';
  outdoorTime: 'short' | 'medium' | 'long';
  activityTime: 'morning' | 'afternoon' | 'evening' | 'flexible';
  budget: Budget;
  alerts: AlertPreferences;
}

export interface AlertPreferences {
  poorAqi: boolean;
  risingPm25: boolean;
  forecastSpike: boolean;
  activityChanges: boolean;
  staleData: boolean;
  aqiThreshold: number;
}

export interface AssistantContext {
  question: string;
  location: LocationInfo;
  aqi: number | null;
  category: AqiCategory;
  pollutants: PollutantValues;
  hourly: Array<{ time: string; aqi: number | null }>;
  localTime: string;
  profile: Pick<
    FamilyProfile,
    'householdName' | 'members' | 'preferredCommute' | 'outdoorTime' | 'activityTime' | 'budget'
  >;
  history: Array<{ role: 'user' | 'assistant'; text: string }>;
}

export interface AssistantAdvice {
  answer: string;
  bullets: string[];
  bestWindow: string;
  confidence: 'high' | 'medium' | 'low';
  dataUsed: string[];
  fallback: boolean;
  /** Explains why deterministic guidance was used instead of Gemini, when relevant. */
  notice?: string;
}

export interface PlannerBlock {
  id: string;
  title: string;
  time: string;
  recommendation: string;
  alternative: string;
  reason: string;
  mode: 'outdoor' | 'indoor' | 'commute' | 'home';
}

export interface DailyPlan {
  generatedAt: string;
  location: string;
  aqi: number | null;
  summary: string;
  blocks: PlannerBlock[];
}

export interface AlertItem {
  id: string;
  severity: 'info' | 'watch' | 'action';
  title: string;
  detail: string;
  createdAt: string;
}

export interface IndoorTip {
  id: string;
  title: string;
  category: 'ventilation' | 'filtration' | 'cleaning' | 'kitchen' | 'humidity' | 'smoke';
  what: string;
  why: string;
  when: string;
  cost: Budget;
  steps: string[];
  caution?: string;
}
