import { categoryForAqi, formatHour } from './aqi.js';
import type {
  AirQualityData,
  AlertItem,
  AlertPreferences,
  AssistantAdvice,
  AssistantContext,
  DailyPlan,
  FamilyProfile,
  HourSample,
  IndoorTip,
  PlannerBlock,
} from './types.js';

export interface TimeWindow {
  start: string;
  end: string;
  label: string;
  meanAqi: number | null;
}

const finiteAqi = (value: number | null): value is number => value !== null && Number.isFinite(value);

function preferredHours(profile: FamilyProfile): [number, number] {
  if (profile.activityTime === 'morning') return [6, 11];
  if (profile.activityTime === 'afternoon') return [12, 17];
  if (profile.activityTime === 'evening') return [17, 21];
  return [7, 20];
}

/**
 * Picks a two-hour low-index window from the provider forecast. This is a
 * planning aid based on ambient city-level index values, not a safety guarantee.
 */
export function findBestWindow(hourly: HourSample[], profile: FamilyProfile, now = new Date()): TimeWindow {
  const [from, to] = preferredHours(profile);
  const upcoming = hourly
    .filter((sample) => finiteAqi(sample.aqi))
    .filter((sample) => {
      const time = new Date(sample.time);
      return time.getTime() >= now.getTime() - 60 * 60 * 1000;
    });

  if (upcoming.length === 0) {
    return { start: '', end: '', label: 'No forecast window available', meanAqi: null };
  }

  const candidates: TimeWindow[] = [];
  for (let i = 0; i < upcoming.length; i += 1) {
    const sample = upcoming[i];
    if (!sample) continue;
    const hour = new Date(sample.time).getHours();
    if (hour < from || hour >= to) continue;
    const pair = [sample, upcoming[i + 1]].filter((item): item is HourSample => Boolean(item));
    const values = pair.map((item) => item.aqi).filter(finiteAqi);
    if (values.length === 0) continue;
    const meanAqi = values.reduce((sum, value) => sum + value, 0) / values.length;
    const last = pair[pair.length - 1];
    if (!last) continue;
    candidates.push({
      start: sample.time,
      end: last.time,
      label: `${formatHour(sample.time)}–${formatHour(last.time)}`,
      meanAqi,
    });
  }

  if (candidates.length === 0) {
    const fallback = upcoming[0];
    if (!fallback) return { start: '', end: '', label: 'No forecast window available', meanAqi: null };
    return {
      start: fallback.time,
      end: fallback.time,
      label: `From ${formatHour(fallback.time)}`,
      meanAqi: fallback.aqi,
    };
  }

  candidates.sort((a, b) => (a.meanAqi ?? Infinity) - (b.meanAqi ?? Infinity));
  const best = candidates[0];
  return best ?? { start: '', end: '', label: 'No forecast window available', meanAqi: null };
}

/** Outdoor-air-dependent window guidance. Kept deterministic and conservative. */
export function ventilationAdvice(data: AirQualityData): {
  openWindows: boolean;
  title: string;
  detail: string;
  duration: string;
} {
  const aqi = data.aqi;
  const pm25 = data.pollutants.pm2_5;
  if (aqi === null && pm25 === null) {
    return {
      openWindows: false,
      title: 'Ventilation data unavailable',
      detail: 'Outdoor measurements are missing, so window advice is withheld. Check a local official source first.',
      duration: '—',
    };
  }
  const dirty = (aqi !== null && aqi > 100) || (pm25 !== null && pm25 > 35.5);
  if (dirty) {
    return {
      openWindows: false,
      title: 'Keep windows closed for now',
      detail: `Outdoor ${aqi !== null ? `US AQI is ${Math.round(aqi)}` : `PM2.5 is ${pm25?.toFixed(1)} µg/m³`}. Opening windows would bring pollution inside. Ventilate briefly when the forecast window improves.`,
      duration: 'Wait for a lower-index hour',
    };
  }
  if (aqi !== null && aqi > 50) {
    return {
      openWindows: true,
      title: 'Brief, cross-ventilation only',
      detail: 'Conditions are moderate. A short cross-breeze is reasonable; avoid leaving windows open for hours during traffic peaks.',
      duration: '5–10 minutes',
    };
  }
  return {
    openWindows: true,
    title: 'Good time to air the home',
    detail: 'Outdoor conditions are in the lowest AQI band. Cross-ventilate away from heavy traffic where possible.',
    duration: '10–20 minutes',
  };
}

export function buildIndoorTips(data: AirQualityData): IndoorTip[] {
  const ventilation = ventilationAdvice(data);
  return [
    {
      id: 'ventilation',
      title: 'Ventilate to match outdoor air',
      category: 'ventilation',
      what: ventilation.title,
      why: ventilation.detail,
      when: ventilation.duration,
      cost: 'free',
      steps: [
        'Check the live index before opening windows.',
        'Open two opposite windows briefly for a cross-breeze when conditions allow.',
        'Close windows again before traffic peaks or if outdoor smell/haze is noticeable.',
      ],
      caution: 'Never rely on open windows when outdoor air is polluted.',
    },
    {
      id: 'filtration',
      title: 'Use a correctly sized particle filter',
      category: 'filtration',
      what: 'Run a HEPA air purifier sized for the room, with doors and windows closed.',
      why: 'Portable HEPA filters remove fine particles from indoor air; room size and filter condition determine effectiveness.',
      when: 'During poor outdoor air, and for an hour before bedtime if needed.',
      cost: 'medium',
      steps: [
        'Match the clean-air delivery rate to the room size rather than buying on looks alone.',
        'Keep the unit away from curtains and walls.',
        'Replace filters on the manufacturer schedule, sooner in smoky seasons.',
      ],
      caution: 'Avoid ozone generators and ionisers that may produce harmful by-products.',
    },
    {
      id: 'diy-filter',
      title: 'Low-cost fan and filter box',
      category: 'filtration',
      what: 'If a purifier is unaffordable, use a box fan sealed to a high-MERV pleated filter.',
      why: 'A sealed, simple filter box can reduce particles at low cost when built and used carefully.',
      when: 'In the main living room during high-pollution hours.',
      cost: 'low',
      steps: [
        'Use a rigid filter with a tight seal and a reputable fan.',
        'Point clean air into the room and do not leave the fan unattended.',
        'Replace the filter when visibly loaded or per guidance.',
      ],
      caution: 'Do not use a flimsy filter that lets air bypass the media.',
    },
    {
      id: 'kitchen',
      title: 'Capture cooking emissions at the source',
      category: 'kitchen',
      what: 'Use a range hood vented outdoors, or a recirculating filter plus an open window only when outdoor air is clean.',
      why: 'Cooking is a major indoor particle source; capturing emissions at the pan prevents them spreading through the home.',
      when: 'Every time you cook, especially frying or high-heat cooking.',
      cost: 'low',
      steps: [
        'Turn the hood on before heating the pan.',
        'Use lids and lower heat where practical.',
        'Clean or replace hood filters regularly.',
      ],
    },
    {
      id: 'dust',
      title: 'Dust and vacuum with a HEPA filter',
      category: 'cleaning',
      what: 'Use a damp cloth and a vacuum with a sealed HEPA filter; avoid dry sweeping.',
      why: 'Dust that has settled indoors can be disturbed back into the air you breathe.',
      when: 'Weekly, and before vacuuming in rooms children use.',
      cost: 'low',
      steps: [
        'Damp-wipe hard surfaces instead of dry sweeping.',
        'Vacuum slowly with a HEPA-filtered machine.',
        'Leave shoes at the door to reduce tracked-in dust.',
      ],
    },
    {
      id: 'humidity',
      title: 'Keep humidity in a comfortable mid-range',
      category: 'humidity',
      what: 'Aim for roughly 40–60% relative humidity and fix visible damp or mould.',
      why: 'Very damp homes support mould and dust mites; very dry air can irritate airways.',
      when: 'Check seasonally and after rain or heavy cooking.',
      cost: 'low',
      steps: [
        'Use a low-cost hygrometer to check the room.',
        'Ventilate bathrooms and kitchens when outdoor air is clean.',
        'Dry wet surfaces promptly and repair leaks.',
      ],
    },
    {
      id: 'smoke',
      title: 'Make the home smoke-free',
      category: 'smoke',
      what: 'Keep smoking, vaping and indoor burning outside and away from windows.',
      why: 'Indoor combustion adds fine particles and gases directly to the air families share.',
      when: 'Always.',
      cost: 'free',
      steps: [
        'Set a clear smoke-free rule for everyone in the household.',
        'Avoid candles and incense during poor-air days.',
        'Do not idle a car in an attached garage.',
      ],
      caution: 'A filter is not a substitute for removing the source.',
    },
  ];
}

export function buildDailyPlan(data: AirQualityData, profile: FamilyProfile, now = new Date()): DailyPlan {
  const window = findBestWindow(data.hourly, profile, now);
  const level = categoryForAqi(data.aqi).level;
  const poor = level === 'unhealthy' || level === 'very-unhealthy' || level === 'hazardous' || level === 'sensitive';
  const commute = profile.preferredCommute;

  const blocks: PlannerBlock[] = [
    {
      id: 'morning',
      title: 'Morning at home',
      time: '06:00–09:00',
      recommendation:
        level === 'unknown'
          ? 'Check a fresh local reading before opening windows or heading out.'
          : poor
            ? 'Keep windows closed, prepare breakfast with a lid and check the forecast window before planning outdoor time.'
            : 'Briefly cross-ventilate if outdoor air is clean, then close windows before the traffic peak.',
      alternative: 'Indoor stretching or a short reading routine for children.',
      reason: `Current US AQI category: ${categoryForAqi(data.aqi).label}.`,
      mode: 'home',
    },
    {
      id: 'outdoor',
      title: 'Outdoor activity',
      time: window.label,
      recommendation:
        level === 'unknown'
          ? 'Outdoor timing is withheld because live readings are unavailable.'
          : poor
            ? `Keep outdoor time brief and low-effort; use ${window.label} only if you still need to go out.`
            : `Plan outdoor time around ${window.label}, the lowest-index window in the available forecast.`,
      alternative: poor ? 'Indoor games, library time or a home workout.' : 'A walk in a park away from a busy road.',
      reason:
        window.meanAqi !== null
          ? `Forecast mean US AQI in the selected window is about ${Math.round(window.meanAqi)}.`
          : 'No usable hourly forecast was returned.',
      mode: 'outdoor',
    },
    {
      id: 'commute',
      title: 'Commuting and errands',
      time: 'All day',
      recommendation:
        commute === 'car'
          ? poor
            ? 'Combine errands into one trip and use recirculated air in heavy traffic.'
            : 'Walk or cycle for short errands where practical instead of unnecessary car trips.'
          : commute === 'transit'
            ? 'Keep your transit plan; combine errands to reduce total time outdoors on poor-air days.'
            : commute === 'cycle'
              ? poor
                ? 'Swap cycling for transit on the highest-index hours and choose a lower-traffic route.'
                : 'Cycling works well; use a lower-traffic route where available.'
              : 'Walk short trips where accessibility and time allow; avoid busy-road routes.',
      alternative: 'Carpool or combine errands when a car journey is necessary.',
      reason: 'Transport choices change both personal exposure and emissions.',
      mode: 'commute',
    },
    {
      id: 'exercise',
      title: 'Exercise',
      time: poor ? 'Indoor' : window.label,
      recommendation: poor ? 'Move strenuous exercise indoors today.' : 'Schedule the harder session in the lower-index window.',
      alternative: poor ? 'Bodyweight circuit, yoga or stair climbing at home.' : 'Outdoor walk or easy run away from traffic.',
      reason: 'Activity increases breathing rate, so timing and location matter.',
      mode: 'outdoor',
    },
    {
      id: 'evening',
      title: 'Evening wind-down',
      time: '18:00–21:00',
      recommendation: poor ? 'Keep windows closed and run filtration in the rooms used most.' : 'Air the living room briefly if the outdoor index is still low.',
      alternative: 'Prepare tomorrow’s plan from the updated forecast.',
      reason: 'Indoor air that accumulated during the day can be reduced with source control and filtration.',
      mode: 'home',
    },
  ];

  return {
    generatedAt: new Date().toISOString(),
    location: data.location.name,
    aqi: data.aqi,
    summary: poor
      ? `A lower-exposure day in ${data.location.name}. Prioritise indoor alternatives and check the next forecast update.`
      : `A workable day for outdoor plans in ${data.location.name}. Use the highlighted window and recheck before leaving.`,
    blocks,
  };
}

export function buildAlerts(data: AirQualityData, prefs: AlertPreferences, now = new Date()): AlertItem[] {
  const alerts: AlertItem[] = [];
  const createdAt = now.toISOString();
  const aqi = data.aqi;

  if (data.stale || data.notes.some((note) => note.toLowerCase().includes('unavailable'))) {
    if (prefs.staleData) {
      alerts.push({
        id: 'stale-data',
        severity: 'watch',
        title: 'Air-quality data is stale or unavailable',
        detail: 'Guidance is limited. Recheck the connection or use a local official source before making plans.',
        createdAt,
      });
    }
    return alerts;
  }

  if (prefs.poorAqi && aqi !== null && aqi >= prefs.aqiThreshold) {
    alerts.push({
      id: 'poor-aqi',
      severity: aqi >= 150 ? 'action' : 'watch',
      title: `US AQI is ${Math.round(aqi)} — ${categoryForAqi(aqi).label}`,
      detail: categoryForAqi(aqi).guidance,
      createdAt,
    });
  }

  const pm25 = data.pollutants.pm2_5;
  if (prefs.risingPm25 && pm25 !== null && pm25 > 35.5) {
    alerts.push({
      id: 'pm25',
      severity: 'watch',
      title: `PM2.5 is ${pm25.toFixed(1)} µg/m³`,
      detail: 'Fine particles are elevated. Keep windows closed and move strenuous activity indoors.',
      createdAt,
    });
  }

  if (prefs.forecastSpike) {
    const nextHours = data.hourly
      .filter((sample) => new Date(sample.time).getTime() > now.getTime())
      .filter((sample) => finiteAqi(sample.aqi));
    const peak = nextHours.reduce<HourSample | null>(
      (best, sample) => (best && best.aqi !== null && sample.aqi !== null && best.aqi >= sample.aqi ? best : sample),
      null,
    );
    if (peak && aqi !== null && peak.aqi !== null && peak.aqi - aqi >= 40) {
      alerts.push({
        id: 'forecast-spike',
        severity: 'watch',
        title: `Forecast rise to about ${Math.round(peak.aqi)} AQI`,
        detail: `A higher-index hour is forecast around ${formatHour(peak.time)}. Move outdoor plans earlier or indoors.`,
        createdAt,
      });
    }
  }

  if (prefs.activityChanges) {
    const level = categoryForAqi(aqi).level;
    if (level === 'sensitive' || level === 'unhealthy' || level === 'very-unhealthy' || level === 'hazardous') {
      alerts.push({
        id: 'activity',
        severity: 'action',
        title: 'Outdoor routine adjustment suggested',
        detail: 'Shorten strenuous outdoor plans and use the indoor alternatives in your daily planner.',
        createdAt,
      });
    }
  }

  return alerts;
}

/** Deterministic guidance used when the Gemini service is unavailable. */
export function deterministicAdvice(context: AssistantContext): AssistantAdvice {
  const category = context.category;
  const aqi = context.aqi;
  const pm25 = context.pollutants.pm2_5;
  const poor = ['sensitive', 'unhealthy', 'very-unhealthy', 'hazardous'].includes(category.level);
  const question = context.question.toLowerCase();
  const aboutWindows = /window|ventilat|fresh air/.test(question);
  const aboutIndoor = /indoor|home|house|filter|purifier|clean/.test(question);
  const aboutCommute = /commut|car|bus|metro|walk|cycle|traffic|travel/.test(question);

  const dataUsed = [
    `US AQI ${aqi === null ? 'unavailable' : Math.round(aqi)} (${category.label})`,
    pm25 === null ? 'PM2.5 unavailable' : `PM2.5 ${pm25.toFixed(1)} µg/m³`,
    `${context.location.name}`,
  ];

  if (aboutWindows) {
    const ventilation = ventilationAdvice({
      aqi,
      category,
      pollutants: context.pollutants,
      hourly: [],
      daily: [],
      observedAt: null,
      fetchedAt: '',
      live: true,
      stale: false,
      notes: [],
      location: context.location,
      standard: 'US EPA AQI',
      source: '',
      sourceUrl: '',
    });
    return {
      answer: `${ventilation.title}. ${ventilation.detail}`,
      bullets: [
        'Check the index again before opening windows.',
        'Cross-ventilate briefly when outdoor air is cleaner.',
        'Close windows before traffic peaks.',
        'Do not ventilate while outdoor smell or haze is noticeable.',
      ],
      bestWindow: findBestWindowText(context),
      confidence: aqi === null ? 'low' : 'medium',
      dataUsed,
      fallback: true,
    };
  }

  if (aboutIndoor) {
    return {
      answer: poor
        ? 'Focus on keeping outdoor pollution out and cleaning the air already inside.'
        : 'Indoor air is manageable today; source control is still the highest-value habit.',
      bullets: [
        poor ? 'Keep windows closed and use a correctly sized HEPA purifier if available.' : 'Briefly cross-ventilate when the outdoor index is low.',
        'Use a range hood while cooking and avoid frying at high heat.',
        'Damp-dust instead of dry sweeping and use a HEPA vacuum.',
        'Keep the home smoke-free and avoid ozone-generating devices.',
      ],
      bestWindow: findBestWindowText(context),
      confidence: aqi === null ? 'low' : 'medium',
      dataUsed,
      fallback: true,
    };
  }

  if (aboutCommute) {
    return {
      answer: poor
        ? 'Reduce time spent in traffic and combine trips where you can.'
        : 'Short, practical low-emission trips are reasonable today.',
      bullets: [
        'Combine errands into one journey instead of several short car trips.',
        poor ? 'Prefer transit over cycling during the highest-index hours.' : 'Walk or cycle short trips where accessibility and time allow.',
        'Never idle a car in an attached garage or near a window.',
        'Use recirculated air while driving in heavy traffic.',
      ],
      bestWindow: findBestWindowText(context),
      confidence: aqi === null ? 'low' : 'medium',
      dataUsed,
      fallback: true,
    };
  }

  return {
    answer:
      aqi === null
        ? 'I cannot assess today’s air quality because no recent measurement is available. Check a local official source before planning outdoor activity.'
        : `The current US AQI is ${Math.round(aqi)} (${category.label}). ${category.guidance}`,
    bullets: [
      poor ? 'Move strenuous activity indoors and keep outdoor time brief.' : 'Plan the main outdoor block in the lower-index forecast window.',
      poor ? 'Keep windows closed and run filtration in the rooms you use most.' : 'Ventilate briefly when outdoor air is clean.',
      'Combine errands and avoid unnecessary idling.',
      'This is ambient city-level guidance, not a personal exposure or medical assessment.',
    ],
    bestWindow: findBestWindowText(context),
    confidence: aqi === null ? 'low' : 'medium',
    dataUsed,
    fallback: true,
  };
}

function findBestWindowText(context: AssistantContext): string {
  const hourly: HourSample[] = context.hourly.map((item) => ({
    time: item.time,
    aqi: item.aqi,
    pollutants: { pm2_5: null, pm10: null, ozone: null, nitrogen_dioxide: null, carbon_monoxide: null },
  }));
  const fallbackProfile: FamilyProfile = {
    householdName: context.profile.householdName,
    members: context.profile.members,
    preferredCommute: context.profile.preferredCommute,
    outdoorTime: context.profile.outdoorTime,
    activityTime: context.profile.activityTime,
    budget: context.profile.budget,
    alerts: {
      poorAqi: true,
      risingPm25: true,
      forecastSpike: true,
      activityChanges: true,
      staleData: true,
      aqiThreshold: 100,
    },
  };
  return findBestWindow(hourly, fallbackProfile).label;
}

export function defaultProfile(): FamilyProfile {
  return {
    householdName: 'Our family',
    members: [{ id: 'adult-1', label: 'Adult', outdoorPreference: 'medium' }],
    preferredCommute: 'walk',
    outdoorTime: 'medium',
    activityTime: 'flexible',
    budget: 'low',
    alerts: {
      poorAqi: true,
      risingPm25: true,
      forecastSpike: true,
      activityChanges: true,
      staleData: true,
      aqiThreshold: 100,
    },
  };
}
