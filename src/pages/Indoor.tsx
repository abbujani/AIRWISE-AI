import { useMemo, useState } from 'react';
import { CheckCircle2, CircleDollarSign, Clock3, Filter, House, ShieldAlert, Sparkles, Wrench } from 'lucide-react';
import { useAirQuality, useProfile } from '../context/AppContext';
import { Card, Chip, EmptyState, PageHeader } from '../components/ui';
import { buildIndoorTips, ventilationAdvice } from '../../shared/planning';
import type { Budget, IndoorTip } from '../../shared/types';
import { BUDGET_OPTIONS, BUDGET_SHORT_LABEL, readOption } from '../lib/profileOptions';

const CATEGORIES: Array<{ id: IndoorTip['category'] | 'all'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'ventilation', label: 'Ventilation' },
  { id: 'filtration', label: 'Filtration' },
  { id: 'cleaning', label: 'Cleaning' },
  { id: 'kitchen', label: 'Kitchen' },
  { id: 'humidity', label: 'Humidity' },
  { id: 'smoke', label: 'Smoke' },
];

const budgetLabel = (value: Budget) => BUDGET_SHORT_LABEL[value];
const COST_STYLE: Record<Budget, string> = {
  free: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-100',
  low: 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-100',
  medium: 'bg-violet-100 text-violet-800 dark:bg-violet-500/20 dark:text-violet-100',
};

export function Indoor() {
  const { data } = useAirQuality();
  const { profile, updateProfile } = useProfile();
  const [category, setCategory] = useState<IndoorTip['category'] | 'all'>('all');

  const tips = useMemo(() => {
    if (!data) return [];
    return buildIndoorTips(data);
  }, [data]);
  const filtered = category === 'all' ? tips : tips.filter((tip) => tip.category === category);
  const ventilation = data ? ventilationAdvice(data) : null;

  return (
    <div>
      <PageHeader
        eyebrow="Indoor air quality centre"
        title="A calmer, cleaner home — without expensive gadgets"
        description="Each step explains what to do, why it helps, when to do it and roughly what it costs. Ventilation advice follows the outdoor air, not a rule of thumb."
      />

      {ventilation ? (
        <Card className={`mb-5 overflow-hidden border-l-4 ${ventilation.openWindows ? 'border-l-brand-500' : 'border-l-amber-500'} p-5`}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="label">Ventilation decision for {data?.location.name}</p>
              <h2 className="mt-1 text-xl font-bold">{ventilation.title}</h2>
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">{ventilation.detail}</p>
            </div>
            <div className="rounded-xl bg-elevated px-4 py-3 text-center">
              <p className="label">Suggested duration</p>
              <p className="mt-1 text-sm font-bold">{ventilation.duration}</p>
            </div>
          </div>
        </Card>
      ) : null}

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <span className="flex items-center gap-1.5 text-xs font-semibold text-muted"><Filter className="h-4 w-4" aria-hidden="true" /> Filter</span>
        {CATEGORIES.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setCategory(item.id)}
            aria-pressed={category === item.id}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
              category === item.id
                ? 'border-brand-600 bg-brand-600 text-white'
                : 'border-line bg-surface text-muted hover:text-ink'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {!data ? (
        <div className="mb-5"><EmptyState title="Live context unavailable" detail="General indoor steps still apply. Ventilation timing needs a fresh outdoor reading." /></div>
      ) : null}

      {data && filtered.length === 0 ? <EmptyState title="No guidance in this category" detail="Choose another filter to see the full indoor guide." /> : null}
      {!data ? (
        <div className="grid gap-4 md:grid-cols-2">
          {CATEGORIES.filter((item) => item.id !== 'all').slice(0, 6).map((item) => (
            <Card key={item.id} className="p-5">
              <h3 className="font-bold">{item.label}</h3>
              <p className="mt-2 text-sm text-muted">Live context is required before this guidance can be tailored.</p>
            </Card>
          ))}
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((tip) => (
          <Card key={tip.id} className="card-hover flex flex-col p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Chip className="bg-brand-50 text-brand-800 dark:bg-brand-500/15 dark:text-brand-200">
                <Wrench className="h-3 w-3" aria-hidden="true" /> {CATEGORIES.find((item) => item.id === tip.category)?.label}
              </Chip>
              <Chip className={COST_STYLE[tip.cost]}><CircleDollarSign className="h-3 w-3" aria-hidden="true" /> {budgetLabel(tip.cost)}</Chip>
            </div>
            <h3 className="mt-4 text-lg font-bold">{tip.title}</h3>
            <div className="mt-3 flex-1 space-y-2.5 text-sm">
              <p><strong className="text-ink">What: </strong><span className="text-muted">{tip.what}</span></p>
              <p><strong className="text-ink">Why: </strong><span className="text-muted">{tip.why}</span></p>
              <p className="flex items-start gap-1.5"><Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600 dark:text-brand-300" aria-hidden="true" /><span className="text-muted">{tip.when}</span></p>
            </div>
            <div className="mt-4 border-t border-line pt-4">
              <p className="label mb-2">Implementation</p>
              <ol className="space-y-1.5">
                {tip.steps.map((step, index) => (
                  <li key={step} className="flex gap-2 text-xs leading-relaxed text-muted">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600 dark:text-brand-300" aria-hidden="true" />
                    <span>{index + 1}. {step}</span>
                  </li>
                ))}
              </ol>
              {tip.caution ? (
                <p className="mt-3 flex items-start gap-1.5 rounded-lg bg-amber-50 p-2.5 text-xs text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
                  <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" /> {tip.caution}
                </p>
              ) : null}
            </div>
          </Card>
        ))}
      </div>

      <Card className="mt-6 flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="flex items-start gap-3">
          <House className="mt-0.5 h-5 w-5 shrink-0 text-brand-600 dark:text-brand-300" aria-hidden="true" />
          <div>
            <p className="font-semibold">Match tips to your budget</p>
            <p className="mt-1 text-sm text-muted">Your current preference: {budgetLabel(profile.budget)}. This is used by the assistant, not a spend tracker.</p>
          </div>
        </div>
        <label htmlFor="budget-select" className="sr-only">Budget preference</label>
        <select
          id="budget-select"
          className="input max-w-[200px]"
          value={profile.budget}
          onChange={(event) => {
            const value = readOption(event.target.value, BUDGET_OPTIONS);
            if (value) updateProfile({ ...profile, budget: value });
          }}
        >
          {BUDGET_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
      </Card>

      <p className="mt-4 flex items-center gap-1.5 text-xs text-muted">
        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> AirWise never recommends ozone generators or ionising air cleaners.
      </p>
    </div>
  );
}
