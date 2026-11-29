import { useMemo } from 'react';
import { Activity, ArrowDownRight, ArrowUpRight, ChartNoAxesColumnIncreasing, Eye, Gauge, Info, RefreshCw, UserX } from 'lucide-react';
import { useAirQuality, useProfile } from '../context/AppContext';
import { Card, EmptyState, ErrorPanel, LoadingState, PageHeader } from '../components/ui';
import { DailyTrend, HourlyTrend } from '../components/charts';
import { formatDay, formatHour, roundValue } from '../../shared/aqi';
import { findBestWindow } from '../../shared/planning';
import type { DaySummary, HourSample } from '../../shared/types';

export function Insights() {
  const { data, loading, refreshing, error, location, load } = useAirQuality();
  const { profile } = useProfile();

  const observations = useMemo(() => {
    if (!data) return [];
    const rows = data.hourly.filter(
      (hour): hour is HourSample & { aqi: number } => hour.aqi !== null,
    );
    if (!rows.length) return [];
    const sorted = [...rows].sort((a, b) => a.aqi - b.aqi);
    const min = sorted[0];
    const max = sorted[sorted.length - 1];
    const days = data.daily
      .filter((day): day is DaySummary & { meanAqi: number } => day.meanAqi !== null)
      .sort((a, b) => b.meanAqi - a.meanAqi);
    const worst = days[0];
    const best = days[days.length - 1];
    const result: Array<{ title: string; detail: string; icon: typeof Activity }> = [];
    if (min && max) {
      result.push({
        title: 'Cleanest and busiest hours',
        detail: `In the available forecast, the lowest index is around ${formatHour(min.time)} (AQI ${Math.round(min.aqi)}) and the highest around ${formatHour(max.time)} (AQI ${Math.round(max.aqi)}).`,
        icon: Activity,
      });
    }
    if (worst && best && worst.date !== best.date) {
      result.push({
        title: 'Day-to-day change',
        detail: `${formatDay(worst.date)} has the highest mean index (${roundValue(worst.meanAqi, 0)}), while ${formatDay(best.date)} is lower (${roundValue(best.meanAqi, 0)}).`,
        icon: worst.meanAqi > best.meanAqi ? ArrowUpRight : ArrowDownRight,
      });
    }
    const window = findBestWindow(data.hourly, profile);
    if (window.meanAqi !== null) {
      result.push({
        title: 'Routine shift',
        detail: `Your preferred activity time is ${profile.activityTime}. The lower-index window in that span is ${window.label} (mean AQI about ${Math.round(window.meanAqi)}), so the planner favours it.`,
        icon: ChartNoAxesColumnIncreasing,
      });
    }
    return result;
  }, [data, profile]);

  return (
    <div>
      <PageHeader
        eyebrow="Pollution exposure insights"
        title="Understand the pattern behind the number"
        description="Explore provider readings over time, see when routines change, and keep ambient air quality clearly separate from personal exposure."
        action={
          <button type="button" className="btn-secondary" onClick={() => void load(true)} disabled={refreshing || loading}>
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
            {refreshing ? 'Refreshing…' : 'Refresh readings'}
          </button>
        }
      />

      {loading && !data ? <LoadingState /> : null}
      {error ? <div className="mb-5"><ErrorPanel message={error} onRetry={() => void load(true)} /></div> : null}

      {data && data.hourly.length ? (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <Card className="p-5">
              <p className="label flex items-center gap-1.5"><Gauge className="h-3.5 w-3.5" aria-hidden="true" /> Current ambient index</p>
              <p className="mt-2 text-3xl font-bold">{data.aqi === null ? '—' : Math.round(data.aqi)}</p>
              <p className="mt-1 text-xs text-muted">US EPA AQI · {data.category.label}</p>
            </Card>
            <Card className="p-5">
              <p className="label">PM2.5 now</p>
              <p className="mt-2 text-3xl font-bold">{roundValue(data.pollutants.pm2_5, 1)}</p>
              <p className="mt-1 text-xs text-muted">µg/m³ · city-level concentration</p>
            </Card>
            <Card className="p-5">
              <p className="label">Forecast coverage</p>
              <p className="mt-2 text-3xl font-bold">{data.hourly.length}</p>
              <p className="mt-1 text-xs text-muted">hourly samples available for {location.name}</p>
            </Card>
          </div>

          <div className="grid gap-5 xl:grid-cols-2">
            <Card className="p-5">
              <h2 className="text-lg font-bold">Hourly index trend</h2>
              <p className="mb-4 mt-1 text-xs text-muted">Past and forecast US AQI from {data.source}.</p>
              <HourlyTrend hourly={data.hourly} limit={36} />
            </Card>
            <Card className="p-5">
              <h2 className="text-lg font-bold">Daily pattern</h2>
              <p className="mb-4 mt-1 text-xs text-muted">Daily mean US AQI and PM2.5 derived from hourly provider values.</p>
              <DailyTrend daily={data.daily} />
            </Card>
          </div>

          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
            <Card className="p-5">
              <h2 className="flex items-center gap-2 text-lg font-bold"><Info className="h-4 w-4 text-brand-600 dark:text-brand-300" aria-hidden="true" /> Data-backed observations</h2>
              <div className="mt-4 space-y-3">
                {observations.length ? (
                  observations.map((observation) => (
                    <div key={observation.title} className="rounded-xl bg-elevated p-4">
                      <p className="flex items-center gap-2 text-sm font-bold"><observation.icon className="h-4 w-4 text-brand-600 dark:text-brand-300" aria-hidden="true" /> {observation.title}</p>
                      <p className="mt-1.5 text-sm leading-relaxed text-muted">{observation.detail}</p>
                    </div>
                  ))
                ) : (
                  <EmptyState title="Not enough readings yet" detail="Insights appear when the provider returns hourly values." />
                )}
              </div>
            </Card>

            <Card className="p-5">
              <h2 className="text-sm font-bold">What the numbers represent</h2>
              <dl className="mt-4 space-y-4 text-xs">
                <div>
                  <dt className="flex items-center gap-1.5 font-bold text-ink"><Gauge className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" /> Ambient air quality</dt>
                  <dd className="mt-1 leading-relaxed text-muted">City-level readings from the CAMS model via Open-Meteo. Shown exactly as provided, with the US EPA AQI standard labelled.</dd>
                </div>
                <div>
                  <dt className="flex items-center gap-1.5 font-bold text-ink"><Eye className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" /> Estimated exposure</dt>
                  <dd className="mt-1 leading-relaxed text-muted">A planning estimate of when conditions are cleaner. It is not a measurement of what any person actually inhaled.</dd>
                </div>
                <div>
                  <dt className="flex items-center gap-1.5 font-bold text-ink"><UserX className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" /> Personal measurements</dt>
                  <dd className="mt-1 leading-relaxed text-muted">Not collected. AirWise does not invent personal exposure data or medical values.</dd>
                </div>
              </dl>
            </Card>
          </div>
        </div>
      ) : null}
    </div>
  );
}
