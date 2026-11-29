import { useMemo } from 'react';
import { BellRing, CheckCircle2, CircleAlert, Info, RefreshCw, TriangleAlert } from 'lucide-react';
import { useAirQuality, useProfile } from '../context/AppContext';
import { Card, Chip, EmptyState, ErrorPanel, LoadingState, PageHeader, Toggle } from '../components/ui';
import { buildAlerts } from '../../shared/planning';
import { formatTimestamp } from '../../shared/aqi';
import type { AlertPreferences } from '../../shared/types';

const SEVERITY = {
  info: { icon: Info, style: 'bg-sky-100 text-sky-900 dark:bg-sky-500/20 dark:text-sky-100', label: 'Info' },
  watch: { icon: TriangleAlert, style: 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-100', label: 'Watch' },
  action: { icon: CircleAlert, style: 'bg-red-100 text-red-900 dark:bg-red-500/20 dark:text-red-100', label: 'Action' },
} as const;

export function Alerts() {
  const { data, loading, refreshing, error, load, location } = useAirQuality();
  const { profile, updateProfile } = useProfile();

  const alerts = useMemo(() => (data ? buildAlerts(data, profile.alerts) : []), [data, profile.alerts]);
  const setPreference = <K extends keyof AlertPreferences>(key: K, value: AlertPreferences[K]) =>
    updateProfile({ ...profile, alerts: { ...profile.alerts, [key]: value } });

  return (
    <div>
      <PageHeader
        eyebrow="Smart alert centre"
        title="Know when your routine needs to change"
        description="Alerts are calculated in your browser from live readings and your preferences. They are in-app notices only."
        action={
          <button type="button" className="btn-secondary" onClick={() => void load(true)} disabled={refreshing || loading}>
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" /> Refresh
          </button>
        }
      />

      {loading && !data ? <LoadingState /> : null}
      {error ? <div className="mb-5"><ErrorPanel message={error} onRetry={() => void load(true)} /></div> : null}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <Card className="flex items-start gap-3 border-l-4 border-l-brand-500 p-5">
            <BellRing className="mt-0.5 h-5 w-5 shrink-0 text-brand-600 dark:text-brand-300" aria-hidden="true" />
            <div>
              <p className="font-semibold">How alerts work here</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                This centre evaluates the current {location.name} readings against the thresholds you choose. No push notifications, email or background polling are enabled — open the app to see current alerts.
              </p>
            </div>
          </Card>

          {data && alerts.length === 0 ? (
            <EmptyState title="No alerts right now" detail="Current readings are within your chosen thresholds. Preferences can be changed any time." />
          ) : null}

          {alerts.map((alert) => {
            const config = SEVERITY[alert.severity];
            const Icon = config.icon;
            return (
              <Card key={alert.id} className="p-5">
                <div className="flex items-start gap-4">
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${config.style}`}><Icon className="h-5 w-5" aria-hidden="true" /></span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="font-bold">{alert.title}</h2>
                      <Chip className={config.style}>{config.label}</Chip>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-muted">{alert.detail}</p>
                    <p className="mt-2 text-xs text-muted">Evaluated {formatTimestamp(alert.createdAt)}</p>
                  </div>
                </div>
              </Card>
            );
          })}

          {data ? (
            <Card className="p-5">
              <h2 className="text-sm font-bold">What is monitored</h2>
              <ul className="mt-3 grid gap-2 text-xs text-muted sm:grid-cols-2">
                <li className="flex gap-2"><CheckCircle2 className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" /> Poor US AQI above your threshold</li>
                <li className="flex gap-2"><CheckCircle2 className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" /> Elevated PM2.5 concentration</li>
                <li className="flex gap-2"><CheckCircle2 className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" /> Forecast index spikes</li>
                <li className="flex gap-2"><CheckCircle2 className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" /> Stale or missing provider data</li>
                <li className="flex gap-2"><CheckCircle2 className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" /> Recommended routine changes</li>
              </ul>
            </Card>
          ) : null}
        </div>

        <Card className="h-fit p-5">
          <h2 className="text-sm font-bold">Alert preferences</h2>
          <p className="mt-1 text-xs text-muted">Stored in your browser profile.</p>
          <div className="mt-3 divide-y divide-line">
            <Toggle checked={profile.alerts.poorAqi} onChange={(value) => setPreference('poorAqi', value)} label="Poor AQI" description="Index above your chosen threshold" />
            <Toggle checked={profile.alerts.risingPm25} onChange={(value) => setPreference('risingPm25', value)} label="Rising PM2.5" description="Fine particles above 35.5 µg/m³" />
            <Toggle checked={profile.alerts.forecastSpike} onChange={(value) => setPreference('forecastSpike', value)} label="Forecast spikes" description="Rise of 40+ index points in coming hours" />
            <Toggle checked={profile.alerts.activityChanges} onChange={(value) => setPreference('activityChanges', value)} label="Routine changes" description="When outdoor plans should shift indoors" />
            <Toggle checked={profile.alerts.staleData} onChange={(value) => setPreference('staleData', value)} label="Stale or missing data" description="When readings cannot be trusted" />
          </div>
          <div className="mt-4 border-t border-line pt-4">
            <label htmlFor="aqi-threshold" className="label">AQI alert threshold: {profile.alerts.aqiThreshold}</label>
            <input
              id="aqi-threshold"
              type="range"
              min={50}
              max={300}
              step={10}
              value={profile.alerts.aqiThreshold}
              onChange={(event) => setPreference('aqiThreshold', Number(event.target.value))}
              className="mt-3 w-full accent-brand-600"
            />
            <div className="flex justify-between text-[10px] text-muted"><span>50</span><span>300</span></div>
          </div>
        </Card>
      </div>
    </div>
  );
}
