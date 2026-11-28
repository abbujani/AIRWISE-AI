import { Link } from 'react-router-dom';
import { Bot, CalendarDays, CircleHelp, Clock3, RefreshCw, TrendingUp } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AqiOverview, PollutantGrid } from '../components/AqiOverview';
import { DailyTrend, HourlyTrend } from '../components/charts';
import { Card, ErrorPanel, LoadingState, PageHeader } from '../components/ui';
import { findBestWindow } from '../../shared/planning';
import { formatHour } from '../../shared/aqi';

export function Dashboard() {
  const { data, loading, refreshing, error, load, profile, location } = useApp();

  return (
    <div>
      <PageHeader
        eyebrow="Live air quality"
        title={`Air quality in ${location.name}`}
        description="Current index, pollutant readings and clean-time windows from the live provider. Every value is labelled with its source and standard."
        action={
          <button type="button" className="btn-secondary" onClick={() => void load(true)} disabled={refreshing || loading}>
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
            {refreshing ? 'Refreshing…' : 'Refresh'}
          </button>
        }
      />

      {loading && !data ? <LoadingState /> : null}
      {error ? <div className="mb-5"><ErrorPanel message={error} onRetry={() => void load(true)} /></div> : null}

      {data ? (
        <div className="space-y-6">
          <AqiOverview data={data} />
          <section aria-labelledby="pollutants-heading">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 id="pollutants-heading" className="text-lg font-bold">Pollutant concentrations</h2>
              <span className="text-xs text-muted">Concentrations in µg/m³ · US EPA AQI index</span>
            </div>
            <PollutantGrid data={data} />
          </section>

          <div className="grid gap-5 xl:grid-cols-3">
            <Card className="p-5 xl:col-span-2">
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <h2 className="flex items-center gap-2 text-lg font-bold"><Clock3 className="h-4 w-4 text-brand-600 dark:text-brand-300" aria-hidden="true" /> Next 24 hours</h2>
                  <p className="mt-1 text-xs text-muted">Hourly US AQI from the provider forecast. Lower values mean a lower index band.</p>
                </div>
              </div>
              <HourlyTrend hourly={data.hourly} limit={24} />
            </Card>

            <div className="flex flex-col gap-5">
              <Card className="bg-gradient-to-br from-brand-600 to-brand-800 p-5 text-white">
                <p className="text-xs font-semibold uppercase tracking-widest text-white/70">Suggested window</p>
                <p className="mt-2 text-2xl font-bold">
                  {findBestWindow(data.hourly, profile).label}
                </p>
                <p className="mt-2 text-sm text-white/80">
                  Selected from the available forecast using your preferred activity time ({profile.activityTime}). This is a planning aid, not a safety guarantee.
                </p>
                <Link to="/planner" className="mt-4 inline-flex items-center gap-2 rounded-lg bg-white/15 px-3 py-2 text-sm font-semibold hover:bg-white/25">
                  Build today&apos;s plan <CalendarDays className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Card>
              <Card className="p-5">
                <h2 className="flex items-center gap-2 text-base font-bold"><CircleHelp className="h-4 w-4 text-brand-600 dark:text-brand-300" aria-hidden="true" /> Index categories</h2>
                <ul className="mt-3 space-y-2 text-xs text-muted">
                  <li><strong className="text-ink">Good</strong> 0–50 · ordinary outdoor plans</li>
                  <li><strong className="text-ink">Moderate</strong> 51–100 · generally reasonable</li>
                  <li><strong className="text-ink">Sensitive groups</strong> 101–150 · shorten strenuous activity</li>
                  <li><strong className="text-ink">Unhealthy</strong> 151–200 · move exercise indoors</li>
                  <li><strong className="text-ink">Very unhealthy / hazardous</strong> 201+ · stay indoors with filtered air</li>
                </ul>
                <Link to="/about" className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline dark:text-brand-300">
                  How the index is calculated <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Card>
            </div>
          </div>

          <Card className="p-5">
            <h2 className="text-lg font-bold">Recent and forecast days</h2>
            <p className="mt-1 mb-4 text-xs text-muted">Daily means derived from hourly provider data — not personal exposure measurements.</p>
            <DailyTrend daily={data.daily} />
          </Card>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-5">
            <div>
              <p className="font-semibold">Want a plain-language answer for your family?</p>
              <p className="mt-1 text-sm text-muted">Ask about a morning walk, windows, commuting or indoor air. Gemini uses the readings above.</p>
            </div>
            <Link to="/assistant" className="btn-primary"><Bot className="h-4 w-4" aria-hidden="true" /> Ask AirWise AI</Link>
          </div>
          {data.hourly.length ? (
            <p className="text-xs text-muted">
              Forecast window shown at {formatHour(findBestWindow(data.hourly, profile).start)} — recheck before leaving because forecasts change.
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
