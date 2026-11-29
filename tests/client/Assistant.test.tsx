import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { AppProvider } from '../../src/context/AppContext';
import { Assistant, buildContext } from '../../src/pages/Assistant';
import { assistantContext, sampleAirQuality } from '../fixtures';

function renderPage() {
  return render(
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AppProvider>
        <Assistant />
      </AppProvider>
    </MemoryRouter>,
  );
}

function response(body: unknown) {
  return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
}

describe('AI assistant page', () => {
  it('answers a suggested question with structured advice', async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      'fetch',
      vi.fn((input: string | URL) =>
        Promise.resolve(
          String(input).includes('/aqi')
            ? response(sampleAirQuality)
            : response({
                answer: 'Keep outdoor time brief today because the index is elevated.',
                bullets: ['Move exercise indoors', 'Keep windows closed', 'Combine errands'],
                bestWindow: '08:00–10:00',
                confidence: 'medium',
                dataUsed: ['US AQI 168'],
                fallback: false,
              }),
        ),
      ),
    );
    renderPage();
    const question = await screen.findByRole('button', { name: /morning walk today/i });
    await user.click(question);
    expect(await screen.findByText(/Keep outdoor time brief today/i)).toBeInTheDocument();
    expect(screen.getByText(/Best window: 08:00–10:00/)).toBeInTheDocument();
    expect(screen.getByText(/Confidence: medium/)).toBeInTheDocument();
  });

  it('uses deterministic guidance when the assistant endpoint fails', async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      'fetch',
      vi.fn((input: string | URL) =>
        String(input).includes('/aqi')
          ? Promise.resolve(response(sampleAirQuality))
          : Promise.resolve(new Response(JSON.stringify({ error: 'Assistant busy' }), { status: 429 })),
      ),
    );
    renderPage();
    const question = await screen.findByRole('button', { name: /indoor air quality/i });
    await user.click(question);
    expect(await screen.findByText(/^Rule-based$/i)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText(/Showing deterministic guidance/i)).toBeInTheDocument());
  });

  it('disables the send button until a question is entered', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response(sampleAirQuality)));
    renderPage();
    await screen.findByText(/Family air assistant/i);
    expect(screen.getByRole('button', { name: /send question/i })).toBeDisabled();
  });

  it('announces a busy state and blocks duplicate submissions while awaiting a response', async () => {
    const user = userEvent.setup();
    let resolveAssistant!: (value: Response) => void;
    const assistantPending = new Promise<Response>((done) => {
      resolveAssistant = done;
    });
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) =>
        String(input).includes('/aqi')
          ? Promise.resolve(response(sampleAirQuality))
          : assistantPending,
      ),
    );
    renderPage();
    const question = await screen.findByRole('button', { name: /morning walk today/i });
    await user.click(question);

    expect(await screen.findByText('AirWise is thinking…')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /send question/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /indoor air quality/i })).toBeDisabled();

    resolveAssistant(
      response({
        answer: 'Keep plans short today.',
        bullets: [],
        bestWindow: 'unavailable',
        confidence: 'low',
        dataUsed: ['US AQI 168'],
        fallback: false,
      }),
    );
    expect(await screen.findByText(/Keep plans short today/i)).toBeInTheDocument();
  });

  it('sends typed questions and includes earlier user turns in the next request', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn((input: RequestInfo | URL, _init?: RequestInit) =>
      Promise.resolve(
        String(input).includes('/aqi')
          ? response(sampleAirQuality)
          : response({
              answer: 'Keep plans short today.',
              bullets: [],
              bestWindow: '08:00–10:00',
              confidence: 'medium',
              dataUsed: ['US AQI 168'],
              fallback: false,
            }),
      ),
    );
    vi.stubGlobal('fetch', fetchMock);
    renderPage();
    await screen.findByText(/Family air assistant/i);

    await user.type(screen.getByLabelText(/your question/i), 'Should we walk?');
    await user.click(screen.getByRole('button', { name: /send question/i }));
    expect(await screen.findByText('Should we walk?')).toBeInTheDocument();
    expect(await screen.findByText(/Keep plans short today/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/your question/i), 'What about cycling?');
    await user.click(screen.getByRole('button', { name: /send question/i }));
    expect(await screen.findByText('What about cycling?')).toBeInTheDocument();

    const assistantCalls = fetchMock.mock.calls.filter(([url]) => String(url).includes('/assistant'));
    expect(assistantCalls).toHaveLength(2);
    const secondBody = JSON.parse((assistantCalls[1]?.[1] as RequestInit).body as string) as {
      context: { question: string; history: Array<{ role: string; text: string }> };
    };
    expect(secondBody.context.question).toBe('What about cycling?');
    expect(secondBody.context.history).toEqual(
      expect.arrayContaining([
        { role: 'user', text: 'Should we walk?' },
        { role: 'assistant', text: 'Keep plans short today.' },
      ]),
    );
  });

  it('clears the conversation and shows an unavailable AQI without a fabricated zero', async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) =>
        Promise.resolve(
          String(input).includes('/aqi')
            ? response({
                ...sampleAirQuality,
                aqi: null,
                category: { level: 'unknown', label: 'Data unavailable', range: '—', explanation: 'x', guidance: 'y' },
              })
            : response({
                answer: 'Check a fresh local reading first.',
                bullets: [],
                bestWindow: 'unavailable',
                confidence: 'low',
                dataUsed: ['US AQI unavailable'],
                fallback: true,
              }),
        ),
      ),
    );
    renderPage();
    expect(await screen.findByText(/Context: AQI unavailable · Delhi/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /morning walk today/i }));
    expect(await screen.findByText(/Check a fresh local reading first/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /clear chat/i }));
    expect(screen.getByText(/Start with a question/i)).toBeInTheDocument();
    expect(screen.queryByText(/Check a fresh local reading first/i)).not.toBeInTheDocument();
  });

  it('builds a bounded assistant context from a single injected clock', () => {
    const now = new Date('2026-11-30T09:00:00.000Z');
    const history = Array.from({ length: 8 }, (_, index) => ({
      role: index % 2 === 0 ? ('user' as const) : ('assistant' as const),
      text: `turn ${index}`,
    }));
    const built = buildContext(
      'Should we walk?',
      {
        location: assistantContext.location,
        aqi: assistantContext.aqi,
        category: assistantContext.category,
        pollutants: assistantContext.pollutants,
        hourly: assistantContext.hourly,
        profile: assistantContext.profile,
      },
      history,
      now,
    );
    expect(built.question).toBe('Should we walk?');
    expect(built.localTime).toBe(now.toLocaleString());
    expect(built.history).toHaveLength(6);
    expect(built.history.at(-1)?.text).toBe('turn 7');
  });
});
