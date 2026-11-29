import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Bot,
  CalendarCheck2,
  ChartNoAxesCombined,
  House,
  Leaf,
  ShieldCheck,
  Sparkles,
  Wind,
} from 'lucide-react';
import { useAirQuality } from '../context/AppContext';
import { formatTimestamp } from '../../shared/aqi';

const FEATURES = [
  {
    to: '/planner',
    icon: CalendarCheck2,
    title: 'Navigate winter smog',
    text: 'A pollution-aware routine that moves exercise and errands into cleaner hours and suggests lower-emission ways to travel.',
    accent: 'from-emerald-500/15 to-transparent',
  },
  {
    to: '/indoor',
    icon: House,
    title: 'Improve indoor air',
    text: 'Affordable, source-control first steps: when to ventilate, how to filter, and simple cleaning and kitchen habits.',
    accent: 'from-teal-500/15 to-transparent',
  },
  {
    to: '/insights',
    icon: ChartNoAxesCombined,
    title: 'Understand exposure',
    text: 'See ambient trends, peak hours and how recommended routines change — with clear labels for what is measured versus estimated.',
    accent: 'from-sky-500/15 to-transparent',
  },
];

export function Landing() {
  const { data, location } = useAirQuality();

  return (
    <div className="overflow-hidden">
      <section className="relative -mx-4 border-b border-line bg-gradient-to-b from-brand-50 via-surface to-canvas px-4 pb-14 pt-12 dark:from-brand-950/40 dark:via-canvas dark:to-canvas sm:-mx-6 sm:px-6 lg:pt-16">
        <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
            <span className="chip bg-brand-100 text-brand-800 dark:bg-brand-500/15 dark:text-brand-200">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Built for families in smog-prone cities
            </span>
            <h1 className="mt-5 max-w-3xl text-4xl font-extrabold leading-[1.08] sm:text-5xl lg:text-6xl">
              Breathe easier with a plan that <span className="text-brand-600 dark:text-brand-300">fits your family.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
              AirWise AI turns live city air-quality readings into practical daily choices — when to go out, how to travel, and what actually helps indoors.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/dashboard" className="btn-primary px-5 py-3">
                Open live dashboard <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link to="/assistant" className="btn-secondary px-5 py-3">
                <Bot className="h-4 w-4" aria-hidden="true" /> Ask the family assistant
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted">
              <span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-brand-600" aria-hidden="true" /> No medical data required</span>
              <span className="flex items-center gap-1.5"><Wind className="h-4 w-4 text-brand-600" aria-hidden="true" /> Real Open-Meteo readings</span>
              <span className="flex items-center gap-1.5"><Leaf className="h-4 w-4 text-brand-600" aria-hidden="true" /> Low-emission routines</span>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5, delay: 0.1 }} className="card relative overflow-hidden p-6 shadow-lift">
            <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-brand-200/50 blur-3xl dark:bg-brand-500/10" aria-hidden="true" />
            <div className="relative">
              <p className="label">Today&apos;s starting point</p>
              <p className="mt-2 text-2xl font-bold">{location.name}</p>
              {data && data.aqi !== null ? (
                <>
                  <div className="mt-6 flex items-end gap-3">
                    <span className="text-5xl font-extrabold tracking-tight">{Math.round(data.aqi)}</span>
                    <span className="mb-1.5 text-sm font-semibold text-muted">US AQI · {data.category.label}</span>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-muted">{data.category.guidance}</p>
                  <p className="mt-5 border-t border-line pt-4 text-xs text-muted">
                    Observed {formatTimestamp(data.observedAt)} · {data.source}
                  </p>
                </>
              ) : (
                <>
                  <p className="mt-6 text-sm leading-relaxed text-muted">
                    Live readings are being fetched. If the provider is unavailable, AirWise shows an explicit unavailable state instead of invented numbers.
                  </p>
                  <Link to="/dashboard" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-brand-600 hover:underline dark:text-brand-300">
                    Check dashboard status <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </>
              )}
            </div>
          </motion.div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <p className="label text-brand-600 dark:text-brand-300">The problem we solve</p>
        <h2 className="mt-2 max-w-2xl text-2xl font-bold sm:text-3xl">Winter smog changes ordinary family decisions.</h2>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted sm:text-base">
          A number alone does not tell a parent whether to open a window, cycle to school, or move a football session indoors. AirWise connects the index to routines, indoor actions and clear explanations.
        </p>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {FEATURES.map((feature) => (
            <Link key={feature.to} to={feature.to} className={`card card-hover group relative overflow-hidden bg-gradient-to-br ${feature.accent} p-6`}>
              <feature.icon className="h-6 w-6 text-brand-600 dark:text-brand-300" aria-hidden="true" />
              <h3 className="mt-4 text-lg font-bold">{feature.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{feature.text}</p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 group-hover:gap-2.5 dark:text-brand-300">
                Explore <ArrowRight className="h-4 w-4 transition-all" aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-surface">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-14 sm:px-6 lg:grid-cols-2">
          <div>
            <p className="label text-brand-600 dark:text-brand-300">How it works</p>
            <h2 className="mt-2 text-2xl font-bold sm:text-3xl">Live data, deterministic rules, then AI personalisation.</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Pollution categories and alerts are computed with fixed US EPA AQI bands. Gemini receives only the readings and preferences you provide, and explains what to do in plain language.
            </p>
          </div>
          <ol className="space-y-4">
            {[
              ['1', 'Pick a place', 'Search any city or area, browse by Indian state, or use your current location. Readings come from Open-Meteo CAMS data.'],
              ['2', 'Review the plan', 'The planner highlights a lower-index window and indoor alternatives for poor-air days.'],
              ['3', 'Ask a question', 'The assistant uses current readings, forecast hours and your household preferences.'],
            ].map(([number, title, text]) => (
              <li key={number} className="flex gap-4 rounded-xl border border-line bg-canvas p-4">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-600 text-sm font-bold text-white">{number}</span>
                <div>
                  <p className="font-semibold">{title}</p>
                  <p className="mt-1 text-sm text-muted">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 text-center sm:px-6">
        <h2 className="text-2xl font-bold sm:text-3xl">Make the next smoggy morning easier.</h2>
        <p className="mx-auto mt-3 max-w-xl text-sm text-muted">
          Start with the dashboard, then save your family preferences so every recommendation reflects how you actually live.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/dashboard" className="btn-primary px-5 py-3">View dashboard <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
          <Link to="/profile" className="btn-secondary px-5 py-3">Set up family profile</Link>
        </div>
      </section>
    </div>
  );
}
