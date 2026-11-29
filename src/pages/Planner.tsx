import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Activity, Bike, Bus, CalendarDays, Car, Footprints, House, RefreshCw, Route, Sunrise } from 'lucide-react';
import { useAirQuality, useProfile } from '../context/AppContext';
import { Card, ErrorPanel, LoadingState, PageHeader } from '../components/ui';
import { buildDailyPlan, findBestWindow } from '../../shared/planning';
import { formatTimestamp } from '../../shared/aqi';
import type { FamilyProfile, PlannerBlock } from '../../shared/types';
import { ACTIVITY_TIME_OPTIONS, COMMUTE_OPTIONS, OUTDOOR_TIME_OPTIONS, readOption } from '../lib/profileOptions';

const MODE_ICONS = {
  outdoor: Sunrise,
  indoor: House,
  commute: Route,
  home: House,
} as const;

function BlockIcon({ block }: { block: PlannerBlock }) {
  const Icon = MODE_ICONS[block.mode];
  return <Icon className="h-5 w-5" aria-hidden="true" />;
}

export function Planner() {
  const { data, loading, refreshing, error, load, location } = useAirQuality();
  const { profile, updateProfile } = useProfile();

  const plan = useMemo(() => (data ? buildDailyPlan(data, profile) : null), [data, profile]);
  const bestWindow = useMemo(() => (data ? findBestWindow(data.hourly, profile) : null), [data, profile]);

  const setField = <K extends keyof FamilyProfile>(field: K, value: FamilyProfile[K]) =>
    updateProfile({ ...profile, [field]: value });

  return (
    <div>
      <PageHeader
        eyebrow="Low-emission daily planner"
        title="A day shaped around cleaner hours"
        description="Adjust a few preferences and the planner rewrites your morning, outdoor time, commute and evening routine using the current readings."
        action={
          <button type="button" className="btn-secondary" onClick={() => void load(true)} disabled={refreshing || loading}>
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
            {refreshing ? 'Refreshing…' : 'Refresh readings'}
          </button>
        }
      />

      {loading && !data ? <LoadingState /> : null}
      {error ? <div className="mb-5"><ErrorPanel message={error} onRetry={() => void load(true)} /></div> : null}

      {data && plan ? (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="space-y-5">
            <Card className="overflow-hidden bg-gradient-to-br from-brand-600 to-brand-800 p-6 text-white">
              <p className="text-xs font-semibold uppercase tracking-widest text-white/90">Today in {plan.location}</p>
              <h2 className="mt-2 text-2xl font-bold">{plan.summary}</h2>
              <div className="mt-5 flex flex-wrap gap-2 text-xs">
                <span className="rounded-full bg-white/15 px-3 py-1.5">Current US AQI: {plan.aqi === null ? 'unavailable' : Math.round(plan.aqi)}</span>
                <span className="rounded-full bg-white/15 px-3 py-1.5">Cleaner window: {bestWindow?.label ?? 'unavailable'}</span>
                <span className="rounded-full bg-white/15 px-3 py-1.5">Recalculated {formatTimestamp(plan.generatedAt)}</span>
              </div>
            </Card>

            <ol className="space-y-4">
              {plan.blocks.map((block, index) => (
                <li key={block.id}>
                  <Card className="card-hover p-5">
                    <div className="flex items-start gap-4">
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-100 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200">
                        <BlockIcon block={block} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h3 className="text-base font-bold">
                            <span className="mr-2 text-xs font-semibold text-muted">{String(index + 1).padStart(2, '0')}</span>
                            {block.title}
                          </h3>
                          <span className="text-xs font-semibold text-brand-600 dark:text-brand-300">{block.time}</span>
                        </div>
                        <p className="mt-2 text-sm leading-relaxed">{block.recommendation}</p>
                        <div className="mt-3 grid gap-2 rounded-xl bg-elevated p-3 text-xs sm:grid-cols-2">
                          <p><strong className="text-ink">Alternative: </strong><span className="text-muted">{block.alternative}</span></p>
                          <p><strong className="text-ink">Why: </strong><span className="text-muted">{block.reason}</span></p>
                        </div>
                      </div>
                    </div>
                  </Card>
                </li>
              ))}
            </ol>

            <Card className="flex flex-wrap items-center justify-between gap-3 p-5">
              <div>
                <p className="font-semibold">Need more indoor ideas?</p>
                <p className="mt-1 text-sm text-muted">The indoor centre explains what to do, why, when and roughly what it costs.</p>
              </div>
              <Link to="/indoor" className="btn-secondary"><House className="h-4 w-4" aria-hidden="true" /> Indoor guide</Link>
            </Card>
          </div>

          <aside className="space-y-4">
            <Card className="p-5">
              <h2 className="flex items-center gap-2 text-sm font-bold"><CalendarDays className="h-4 w-4 text-brand-600 dark:text-brand-300" aria-hidden="true" /> Personalise the plan</h2>
              <div className="mt-4 space-y-4">
                <div>
                  <label htmlFor="activity-time" className="label">Preferred activity time</label>
                  <select id="activity-time" className="input mt-1.5" value={profile.activityTime} onChange={(event) => {
                    const value = readOption(event.target.value, ACTIVITY_TIME_OPTIONS);
                    if (value) setField('activityTime', value);
                  }}>
                    {ACTIVITY_TIME_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="commute-method" className="label">Typical commute</label>
                  <select id="commute-method" className="input mt-1.5" value={profile.preferredCommute} onChange={(event) => {
                    const value = readOption(event.target.value, COMMUTE_OPTIONS);
                    if (value) setField('preferredCommute', value);
                  }}>
                    {COMMUTE_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="outdoor-time" className="label">Usual outdoor time</label>
                  <select id="outdoor-time" className="input mt-1.5" value={profile.outdoorTime} onChange={(event) => {
                    const value = readOption(event.target.value, OUTDOOR_TIME_OPTIONS);
                    if (value) setField('outdoorTime', value);
                  }}>
                    {OUTDOOR_TIME_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </div>
              </div>
              <p className="mt-4 border-t border-line pt-3 text-xs text-muted">Changes save automatically in this browser.</p>
            </Card>

            <Card className="p-5">
              <h2 className="text-sm font-bold">Lower-emission habits</h2>
              <ul className="mt-3 space-y-3 text-xs text-muted">
                <li className="flex gap-2"><Footprints className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" /> Walk short errands where practical and accessible.</li>
                <li className="flex gap-2"><Bus className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" /> Use transit on high-index days to reduce time in traffic.</li>
                <li className="flex gap-2"><Bike className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" /> Cycle on lower-index hours with a quieter route.</li>
                <li className="flex gap-2"><Car className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" /> Combine errands and never idle unnecessarily.</li>
                <li className="flex gap-2"><Activity className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" /> Move strenuous exercise indoors when the index rises.</li>
              </ul>
            </Card>
            <Card className="p-5">
              <p className="text-xs leading-relaxed text-muted">
                Plans are based on ambient city-level readings for {location.name} and a coarse hourly forecast. They do not measure your personal exposure.
              </p>
            </Card>
          </aside>
        </div>
      ) : null}
    </div>
  );
}
