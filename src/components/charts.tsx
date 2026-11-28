import { useId } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatDay, formatHour } from '../../shared/aqi';
import type { DaySummary, HourSample } from '../../shared/types';

interface Point {
  label: string;
  aqi: number | null;
  pm25: number | null;
}

const axisStyle = { fontSize: 11, fill: 'rgb(var(--muted))' };

function AccessibleTable({ points, title }: { points: Point[]; title: string }) {
  return (
    <table className="sr-only">
      <caption>{title}</caption>
      <thead>
        <tr>
          <th scope="col">Time</th>
          <th scope="col">US AQI</th>
          <th scope="col">PM2.5 µg/m³</th>
        </tr>
      </thead>
      <tbody>
        {points.map((point) => (
          <tr key={point.label}>
            <th scope="row">{point.label}</th>
            <td>{point.aqi ?? 'unavailable'}</td>
            <td>{point.pm25 ?? 'unavailable'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function HourlyTrend({ hourly, limit = 24 }: { hourly: HourSample[]; limit?: number }) {
  const id = useId();
  const points: Point[] = hourly
    .filter((sample) => sample.aqi !== null)
    .slice(0, limit)
    .map((sample) => ({
      label: formatHour(sample.time),
      aqi: sample.aqi,
      pm25: sample.pollutants.pm2_5,
    }));

  if (!points.length) return <p className="py-10 text-center text-sm text-muted">No hourly readings available.</p>;

  return (
    <div>
      <div aria-hidden="true" className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={points} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
            <defs>
              <linearGradient id={`aqi-${id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0d9488" stopOpacity={0.35} />
                <stop offset="100%" stopColor="#0d9488" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 5" stroke="rgb(var(--line))" vertical={false} />
            <XAxis dataKey="label" tick={axisStyle} tickLine={false} axisLine={false} interval="preserveStartEnd" />
            <YAxis tick={axisStyle} tickLine={false} axisLine={false} width={44} />
            <Tooltip
              contentStyle={{ borderRadius: 12, border: '1px solid rgb(var(--line))', background: 'rgb(var(--surface))', color: 'rgb(var(--ink))', fontSize: 12 }}
              formatter={(value, name) => [`${value ?? '—'}${name === 'US AQI' ? '' : ' µg/m³'}`, name]}
            />
            <Area type="monotone" dataKey="aqi" name="US AQI" stroke="#0d9488" strokeWidth={2.5} fill={`url(#aqi-${id})`} connectNulls />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <AccessibleTable points={points} title="Hourly US AQI and PM2.5 values" />
    </div>
  );
}

export function DailyTrend({ daily }: { daily: DaySummary[] }) {
  const points = daily
    .filter((day) => day.meanAqi !== null)
    .map((day) => ({ label: formatDay(day.date), aqi: day.meanAqi, pm25: day.meanPm25 }));
  if (!points.length) return <p className="py-10 text-center text-sm text-muted">No daily history available.</p>;

  return (
    <div>
      <div aria-hidden="true" className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={points} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 5" stroke="rgb(var(--line))" vertical={false} />
            <XAxis dataKey="label" tick={axisStyle} tickLine={false} axisLine={false} />
            <YAxis tick={axisStyle} tickLine={false} axisLine={false} width={44} />
            <Tooltip
              contentStyle={{ borderRadius: 12, border: '1px solid rgb(var(--line))', background: 'rgb(var(--surface))', color: 'rgb(var(--ink))', fontSize: 12 }}
            />
            <Line type="monotone" dataKey="aqi" name="Mean US AQI" stroke="#0d9488" strokeWidth={2.5} dot={{ r: 3 }} />
            <Line type="monotone" dataKey="pm25" name="Mean PM2.5" stroke="#f59e0b" strokeWidth={2} dot={{ r: 3 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <AccessibleTable points={points} title="Daily mean US AQI and PM2.5 values" />
    </div>
  );
}
