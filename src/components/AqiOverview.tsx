import { Clock3, Database, Info, MapPin } from 'lucide-react';
import { AQI_BANDS, LEVEL_STYLE, POLLUTANTS, formatTimestamp, roundValue } from '../../shared/aqi';
import type { AirQualityData } from '../../shared/types';
import { Card, Chip } from './ui';

const SEGMENTS = AQI_BANDS.map((band) => ({ label: band.label, color: band.color, width: 100 / AQI_BANDS.length }));

export function AqiOverview({ data }: { data: AirQualityData }) {
  const style = LEVEL_STYLE[data.category.level];
  const marker = data.aqi === null ? 0 : Math.min(100, Math.max(0, (data.aqi / 300) * 100));
  return (
    <Card className="overflow-hidden">
      <div className="grid gap-6 p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:p-8">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
            <MapPin className="h-4 w-4" aria-hidden="true" />
            <span className="font-semibold text-ink">{data.location.name}</span>
            {data.location.region ? <span>· {data.location.region}</span> : null}
            {data.location.country ? <span>· {data.location.country}</span> : null}
          </div>
          <div className="mt-5 flex items-end gap-4">
            <div>
              <p className="label">Current US AQI</p>
              <span className="sr-only">{data.aqi === null ? 'US AQI unavailable' : `US AQI ${Math.round(data.aqi)}`}</span>
              <p className="mt-1 text-6xl font-extrabold leading-none tracking-tighter" aria-hidden="true">
                {data.aqi === null ? '—' : Math.round(data.aqi)}
              </p>
            </div>
            <Chip className={`mb-2 ${style.chip}`} title={data.category.range}>
              <span className="sr-only">Index range {data.category.range}.</span>
              <span className={`h-2 w-2 rounded-full ${style.dot}`} aria-hidden="true" />
              {data.category.label}
            </Chip>
          </div>
          <div className="mt-6" aria-hidden="true">
            <div className="flex h-2.5 w-full overflow-hidden rounded-full">
              {SEGMENTS.map((segment) => (
                <div key={segment.label} style={{ width: `${segment.width}%`, backgroundColor: segment.color }} />
              ))}
            </div>
            {data.aqi !== null ? (
              <div className="relative h-4">
                <span
                  className="absolute -top-1 h-4 w-1.5 rounded-full bg-ink shadow ring-2 ring-surface"
                  style={{ left: `calc(${marker}% - 3px)` }}
                />
              </div>
            ) : null}
          </div>
          <p className="mt-2 text-xs text-muted">
            Marker position uses a 0–300 scale. Categories are the provider&apos;s US EPA AQI bands: 0–50, 51–100, 101–150, 151–200, 201–300, 301+.
          </p>
        </div>

        <div className="flex flex-col justify-between gap-5 rounded-xl bg-elevated p-5">
          <div>
            <p className="label mb-2 flex items-center gap-1.5"><Info className="h-3.5 w-3.5" aria-hidden="true" /> What this means</p>
            <p className="text-sm leading-relaxed">{data.category.explanation} {data.category.guidance}</p>
          </div>
          <dl className="grid gap-3 border-t border-line pt-4 text-xs text-muted sm:grid-cols-2">
            <div className="flex items-start gap-2">
              <Clock3 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div>
                <dt className="font-semibold text-ink">Observed</dt>
                <dd>{formatTimestamp(data.observedAt)}</dd>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Database className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div>
                <dt className="font-semibold text-ink">Source</dt>
                <dd>
                  <a className="underline decoration-dotted underline-offset-2 hover:text-brand-600" href={data.sourceUrl} target="_blank" rel="noreferrer">
                    {data.source}
                  </a>
                </dd>
              </div>
            </div>
          </dl>
        </div>
      </div>
      {data.notes.length ? (
        <ul className="list-disc space-y-1 border-t border-line bg-amber-50/60 px-6 py-3 text-xs text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
          {data.notes.map((note) => <li key={note}>{note}</li>)}
        </ul>
      ) : null}
    </Card>
  );
}

export function PollutantGrid({ data }: { data: AirQualityData }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      {POLLUTANTS.map((pollutant) => {
        const value = data.pollutants[pollutant.key];
        return (
          <Card key={pollutant.key} className="card-hover p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold">{pollutant.label}</h3>
              <span className="text-[10px] font-medium text-muted">{pollutant.unit}</span>
            </div>
            <p className="mt-3 text-2xl font-bold tabular-nums">
              <span className="sr-only">{pollutant.label} concentration: </span>
              {roundValue(value, value !== null && value < 10 ? 2 : 1)}
              <span className="sr-only"> {pollutant.unit}</span>
            </p>
            <p className="mt-2 text-xs leading-relaxed text-muted">{pollutant.description}</p>
          </Card>
        );
      })}
    </div>
  );
}
