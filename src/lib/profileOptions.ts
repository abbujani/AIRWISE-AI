import type { Budget, FamilyMember, FamilyProfile } from '../../shared/types';

export interface SelectOption<T extends string> {
  value: T;
  label: string;
}

/** Single source of truth for the profile values rendered as native selects. */
export const OUTDOOR_PREFERENCE_OPTIONS: ReadonlyArray<SelectOption<FamilyMember['outdoorPreference']>> = [
  { value: 'low', label: 'Short' },
  { value: 'medium', label: 'Moderate' },
  { value: 'high', label: 'Long' },
];

export const COMMUTE_OPTIONS: ReadonlyArray<SelectOption<FamilyProfile['preferredCommute']>> = [
  { value: 'walk', label: 'Walking' },
  { value: 'transit', label: 'Public transport' },
  { value: 'cycle', label: 'Cycling' },
  { value: 'car', label: 'Car' },
];

export const OUTDOOR_TIME_OPTIONS: ReadonlyArray<SelectOption<FamilyProfile['outdoorTime']>> = [
  { value: 'short', label: 'Short trips' },
  { value: 'medium', label: 'A moderate amount' },
  { value: 'long', label: 'Long sessions' },
];

export const ACTIVITY_TIME_OPTIONS: ReadonlyArray<SelectOption<FamilyProfile['activityTime']>> = [
  { value: 'morning', label: 'Morning' },
  { value: 'afternoon', label: 'Afternoon' },
  { value: 'evening', label: 'Evening' },
  { value: 'flexible', label: 'Flexible' },
];

export const BUDGET_OPTIONS: ReadonlyArray<SelectOption<Budget>> = [
  { value: 'free', label: 'Free actions only' },
  { value: 'low', label: 'Low-cost actions' },
  { value: 'medium', label: 'Medium budget' },
];

/** Compact wording for tip chips; the selects keep the fuller labels above. */
export const BUDGET_SHORT_LABEL: Readonly<Record<Budget, string>> = {
  free: 'Free',
  low: 'Low cost',
  medium: 'Medium cost',
};

/** Validates a DOM select value instead of trusting an unchecked cast. */
export function readOption<T extends string>(value: string, options: ReadonlyArray<SelectOption<T>>): T | undefined {
  return options.find((option) => option.value === value)?.value;
}
