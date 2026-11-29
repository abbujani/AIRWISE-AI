import { Link } from 'react-router-dom';
import { BookOpen, Database, ExternalLink, FileText, GitBranch, LockKeyhole, ShieldCheck, Sparkles } from 'lucide-react';
import { useAirQuality } from '../context/AppContext';
import { Card, PageHeader } from '../components/ui';
import { AQI_BANDS, formatTimestamp } from '../../shared/aqi';
import type { AqiLevel } from '../../shared/types';

const BAND_NOTES: Record<Exclude<AqiLevel, 'unknown'>, string> = {
  good: 'Ordinary plans can continue.',
  moderate: 'Generally reasonable; watch symptoms.',
  sensitive: 'Shorten strenuous outdoor activity.',
  unhealthy: 'Move exercise indoors.',
  'very-unhealthy': 'Avoid outdoor exertion; filter indoor air.',
  hazardous: 'Stay indoors with filtered air; follow local advice.',
};

export function About() {
  const { data, location } = useAirQuality();
  return (
    <div>
      <PageHeader
        eyebrow="About & data sources"
        title="Transparent by design"
        description="AirWise shows where every reading comes from, which index standard is used, and where deterministic rules end and AI begins."
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="flex items-center gap-2 text-base font-bold"><Database className="h-4 w-4 text-brand-600 dark:text-brand-300" aria-hidden="true" /> Air-quality data</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Readings come live from the Open-Meteo Air Quality API, which serves Copernicus Atmosphere Monitoring Service (CAMS) global and European ensemble forecasts. AirWise requests the <code className="rounded bg-elevated px-1">us_aqi</code> index and PM2.5, PM10, ozone, nitrogen dioxide and carbon monoxide concentrations.
          </p>
          <ul className="mt-4 space-y-2 text-xs text-muted">
            <li>Index standard: <strong className="text-ink">US EPA AQI</strong>, never mixed with European AQI.</li>
            <li>Resolution: roughly 45 km global / 11 km European CAMS grids.</li>
            <li>Current view: {location.name}{data ? `, observed ${formatTimestamp(data.observedAt)}` : ' (awaiting data)'}.</li>
          </ul>
          <a className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:underline dark:text-brand-300" href="https://open-meteo.com/en/docs/air-quality-api" target="_blank" rel="noreferrer">
            Open-Meteo API documentation <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
          <a className="ml-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:underline dark:text-brand-300" href="https://open-meteo.com/en/docs/geocoding-api" target="_blank" rel="noreferrer">
            Geocoding API <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
          <a className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:underline dark:text-brand-300" href="https://www.bigdatacloud.com/en/products/free-api/reverse-geocode-client-api" target="_blank" rel="noreferrer">
            Reverse geocoding <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
          <p className="mt-3 text-xs leading-relaxed text-muted">
            Search any city or area worldwide, browse Indian states/UTs, or use your current location. Device coordinates are used only to fetch a city/state label and are never stored.
          </p>
        </Card>

        <Card className="p-5">
          <h2 className="flex items-center gap-2 text-base font-bold"><Sparkles className="h-4 w-4 text-brand-600 dark:text-brand-300" aria-hidden="true" /> How the AI is used</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            A server-side Gemini service receives your question, the current readings, a short hourly forecast, local time, the household preferences you saved and up to six recent conversation turns. It returns a structured JSON answer with bullets, a best window and a confidence level.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Pollution bands, planner choices and alerts are computed with deterministic rules in both the API and browser. If Gemini is unavailable or unconfigured, the assistant clearly labels deterministic guidance instead.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="chip bg-brand-50 text-brand-800 dark:bg-brand-500/15 dark:text-brand-200"><LockKeyhole className="h-3 w-3" aria-hidden="true" /> API key server-only</span>
            <span className="chip bg-brand-50 text-brand-800 dark:bg-brand-500/15 dark:text-brand-200"><ShieldCheck className="h-3 w-3" aria-hidden="true" /> Input validation</span>
          </div>
        </Card>

        <Card className="p-5 lg:col-span-2">
          <h2 className="flex items-center gap-2 text-base font-bold"><BookOpen className="h-4 w-4 text-brand-600 dark:text-brand-300" aria-hidden="true" /> US EPA AQI bands used by AirWise</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <caption className="sr-only">US EPA AQI categories and plain-language planning notes</caption>
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                  <th scope="col" className="py-2 pr-4">AQI range</th>
                  <th scope="col" className="py-2 pr-4">Category</th>
                  <th scope="col" className="py-2">Planning note</th>
                </tr>
              </thead>
              <tbody>
                {AQI_BANDS.map((band) => (
                  <tr key={band.level} className="border-b border-line/70 last:border-0">
                    <td className="py-2.5 pr-4 font-semibold tabular-nums">{band.range}</td>
                    <td className="py-2.5 pr-4">{band.label}</td>
                    <td className="py-2.5 text-muted">{BAND_NOTES[band.level]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-muted">Category interpretation is informational and does not replace local public-health advice.</p>
        </Card>

        <Card className="p-5">
          <h2 className="flex items-center gap-2 text-base font-bold"><FileText className="h-4 w-4 text-brand-600 dark:text-brand-300" aria-hidden="true" /> Limitations</h2>
          <ul className="mt-3 list-disc space-y-2 pl-4 text-sm text-muted">
            <li>Model data represents an area, not the air outside your home.</li>
            <li>Hourly forecasts can change; always recheck before a long outdoor session.</li>
            <li>No personal exposure sensors, medical advice or guaranteed safety claims.</li>
            <li>Alerts are in-app only; no push notification service is connected.</li>
          </ul>
        </Card>

        <Card className="p-5">
          <h2 className="flex items-center gap-2 text-base font-bold"><GitBranch className="h-4 w-4 text-brand-600 dark:text-brand-300" aria-hidden="true" /> Architecture</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            React and Vite render the interface; an Express API owns the provider key, geocoding requests and Gemini calls. Shared TypeScript modules hold the AQI rules, planner and indoor guidance so browser and server produce consistent advice.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-muted">Full setup, API documentation and the architecture diagram are in the project README.</p>
          <Link to="/dashboard" className="btn-secondary mt-4">Back to dashboard</Link>
        </Card>
      </div>
    </div>
  );
}
