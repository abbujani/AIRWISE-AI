import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { AppProvider } from '../../src/context/AppContext';
import { Assistant } from '../../src/pages/Assistant';
import { sampleAirQuality } from '../fixtures';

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
    expect(await screen.findByText(/Rule-based/i)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText(/Showing deterministic guidance/i)).toBeInTheDocument());
  });

  it('disables the send button until a question is entered', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response(sampleAirQuality)));
    renderPage();
    await screen.findByText(/Family air assistant/i);
    expect(screen.getByRole('button', { name: /send question/i })).toBeDisabled();
  });
});
