import { useMemo, useRef, useState } from 'react';
import { Bot, CircleAlert, Send, Sparkles, Trash2, UserRound } from 'lucide-react';
import { useAirQuality, useProfile } from '../context/AppContext';
import { Card, Chip, ErrorPanel, PageHeader } from '../components/ui';
import { api, ApiError } from '../lib/api';
import { deterministicAdvice } from '../../shared/planning';
import type { AssistantAdvice, AssistantContext } from '../../shared/types';

interface Message {
  id: number;
  role: 'user' | 'assistant';
  text: string;
  advice?: AssistantAdvice;
}

const SUGGESTIONS = [
  'Is it safe to go for a morning walk today?',
  'How can I improve indoor air quality?',
  'Should I keep my windows open?',
  'What precautions should my family take today?',
  'How can I reduce pollution exposure during commuting?',
];

export function buildContext(
  question: string,
  context: Pick<AssistantContext, 'location' | 'aqi' | 'category' | 'pollutants' | 'hourly' | 'profile'>,
  history: ReadonlyArray<Pick<Message, 'role' | 'text'>>,
  now = new Date(),
): AssistantContext {
  return {
    ...context,
    question,
    localTime: now.toLocaleString(),
    history: history.slice(-6).map(({ role, text }) => ({ role, text })),
  };
}

export function Assistant() {
  const { data, location } = useAirQuality();
  const { profile } = useProfile();
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nextId = useRef(1);
  const endRef = useRef<HTMLDivElement>(null);

  const base = useMemo(
    () =>
      data
        ? {
            location,
            aqi: data.aqi,
            category: data.category,
            pollutants: data.pollutants,
            hourly: data.hourly.slice(0, 24).map((hour) => ({ time: hour.time, aqi: hour.aqi })),
            profile: {
              householdName: profile.householdName,
              members: profile.members,
              preferredCommute: profile.preferredCommute,
              outdoorTime: profile.outdoorTime,
              activityTime: profile.activityTime,
              budget: profile.budget,
            },
          }
        : null,
    [data, location, profile],
  );

  const ask = async (rawQuestion: string) => {
    const question = rawQuestion.trim();
    if (!question || !base || busy) return;
    setInput('');
    setError(null);
    const userMessage: Message = { id: nextId.current, role: 'user', text: question };
    nextId.current += 1;
    const history = messages;
    setMessages((current) => [...current, userMessage]);
    setBusy(true);
    const askedAt = new Date();
    try {
      const advice = await api.assistant(buildContext(question, base, history, askedAt));
      const replyId = nextId.current;
      nextId.current += 1;
      setMessages((current) => [...current, { id: replyId, role: 'assistant', text: advice.answer, advice }]);
    } catch (caught) {
      const fallback = deterministicAdvice(buildContext(question, base, history, askedAt), askedAt);
      const notice = caught instanceof ApiError ? caught.message : 'The assistant is temporarily unavailable.';
      const replyId = nextId.current;
      nextId.current += 1;
      setMessages((current) => [
        ...current,
        {
          id: replyId,
          role: 'assistant',
          text: fallback.answer,
          advice: {
            ...fallback,
            notice: `${notice} Showing deterministic guidance instead.`,
          },
        },
      ]);
      setError(notice);
    } finally {
      setBusy(false);
      window.setTimeout(() => {
        if (typeof endRef.current?.scrollIntoView === 'function') {
          endRef.current.scrollIntoView({ block: 'nearest' });
        }
      }, 0);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="AI family assistant"
        title="Ask AirWise anything about today's air"
        description="Answers use the live index, hourly forecast and the household preferences you saved. No medical claims, no invented readings."
        action={
          messages.length ? (
            <button type="button" className="btn-secondary" onClick={() => { setMessages([]); setError(null); }}>
              <Trash2 className="h-4 w-4" aria-hidden="true" /> Clear chat
            </button>
          ) : undefined
        }
      />

      {!data ? (
        <p className="mb-5 rounded-xl border border-line bg-surface p-4 text-sm text-muted">
          Load a location before asking the assistant so answers can use real readings.
        </p>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <Card className="flex min-h-[560px] flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-600 text-white"><Bot className="h-5 w-5" aria-hidden="true" /></span>
              <div>
                <p className="text-sm font-bold">Family air assistant</p>
                <p className="text-xs text-muted">Context: {data ? `${data.aqi === null ? 'AQI unavailable' : `${Math.round(data.aqi)} AQI`} · ${location.name}` : 'awaiting data'}</p>
              </div>
            </div>
            <Chip className="bg-elevated text-muted"><Sparkles className="h-3 w-3" aria-hidden="true" /> Gemini + rules</Chip>
          </div>

          <p className="sr-only" role="status" aria-live="polite">
            {busy ? 'AirWise is thinking…' : messages.length ? 'Response ready.' : ''}
          </p>
          <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-5" aria-label="Conversation">
            {messages.length === 0 ? (
              <div className="mx-auto max-w-lg rounded-xl border border-dashed border-line p-6 text-center">
                <Bot className="mx-auto h-7 w-7 text-brand-600 dark:text-brand-300" aria-hidden="true" />
                <p className="mt-3 font-semibold">Start with a question</p>
                <p className="mt-1 text-sm text-muted">Try one of the prompts on the right. Answers are short, practical and tied to your current readings.</p>
              </div>
            ) : null}
            {messages.map((message) => (
              <article key={message.id} className={`flex gap-3 ${message.role === 'user' ? 'justify-end' : ''}`}>
                {message.role === 'assistant' ? (
                  <span className="mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-100 text-brand-700 dark:bg-brand-500/20 dark:text-brand-200" aria-hidden="true">
                    <Bot className="h-4 w-4" />
                  </span>
                ) : null}
                <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${message.role === 'user' ? 'bg-brand-600 text-white' : 'border border-line bg-surface'}`}>
                  {message.role === 'user' ? (
                    <p className="font-medium">{message.text}</p>
                  ) : (
                    <>
                      <p className="leading-relaxed">{message.text}</p>
                      {message.advice?.bullets?.length ? (
                        <ul className="mt-3 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-muted">
                          {message.advice.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}
                        </ul>
                      ) : null}
                      {message.advice ? (
                        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-line pt-3">
                          <Chip className="bg-elevated text-muted">Best window: {message.advice.bestWindow}</Chip>
                          <Chip className="bg-elevated text-muted">Confidence: {message.advice.confidence}</Chip>
                          {message.advice.fallback ? <Chip className="bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-100">Rule-based</Chip> : null}
                        </div>
                      ) : null}
                      {message.advice?.notice ? (
                        <p className="mt-2 flex items-start gap-1.5 text-xs text-amber-700 dark:text-amber-300"><CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" /> {message.advice.notice}</p>
                      ) : null}
                      {message.advice?.dataUsed?.length ? (
                        <p className="mt-2 text-[11px] text-muted">Used: {message.advice.dataUsed.join(' · ')}</p>
                      ) : null}
                    </>
                  )}
                </div>
                {message.role === 'user' ? (
                  <span className="mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-elevated text-muted" aria-hidden="true"><UserRound className="h-4 w-4" /></span>
                ) : null}
              </article>
            ))}
            {busy ? <p className="text-sm text-muted">Thinking…</p> : null}
            <div ref={endRef} />
          </div>

          <form
            className="border-t border-line p-4"
            onSubmit={(event) => {
              event.preventDefault();
              void ask(input);
            }}
          >
            <label htmlFor="assistant-question" className="sr-only">Your question</label>
            <div className="flex gap-2">
              <input
                id="assistant-question"
                className="input"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="e.g. Should we walk to school today?"
                maxLength={600}
                disabled={!data || busy}
              />
              <button type="submit" className="btn-primary px-3.5" disabled={!data || busy || !input.trim()} aria-label="Send question">
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <p className="mt-2 text-[11px] text-muted">Guidance is informational and based on ambient city-level data, not personal exposure or medical advice.</p>
          </form>
        </Card>

        <aside className="space-y-4">
          <Card className="p-5">
            <h2 className="text-sm font-bold">Suggested questions</h2>
            <div className="mt-3 flex flex-col gap-2">
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => void ask(suggestion)}
                  disabled={!data || busy}
                  className="rounded-xl border border-line px-3 py-2.5 text-left text-xs leading-relaxed transition hover:border-brand-400 hover:bg-elevated disabled:opacity-50"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </Card>
          <Card className="p-5">
            <h2 className="text-sm font-bold">What the assistant knows</h2>
            <ul className="mt-3 space-y-2 text-xs text-muted">
              <li>Current US AQI and category from the provider</li>
              <li>Available pollutant concentrations</li>
              <li>Hourly forecast and local time</li>
              <li>Your saved household preferences</li>
              <li>Only the last six conversation turns</li>
            </ul>
            <p className="mt-3 border-t border-line pt-3 text-xs text-muted">No medical information is requested or stored.</p>
          </Card>
          {error ? (
            <ErrorPanel
              message={error}
              title="Assistant request could not be completed"
              detail="A rule-based fallback was added to the conversation. No readings were invented."
            />
          ) : null}
        </aside>
      </div>
    </div>
  );
}
