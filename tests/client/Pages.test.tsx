import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { AppProvider } from '../../src/context/AppContext';
import { Alerts } from '../../src/pages/Alerts';
import { About } from '../../src/pages/About';
import { Indoor } from '../../src/pages/Indoor';
import { Insights } from '../../src/pages/Insights';
import { Planner } from '../../src/pages/Planner';
import { sampleAirQuality } from '../fixtures';

function renderPage(page: ReactNode) {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(
      new Response(JSON.stringify(sampleAirQuality), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    ),
  );
  return render(
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AppProvider>{page}</AppProvider>
    </MemoryRouter>,
  );
}

describe('functional pages with live context', () => {
  it('renders five personalised planner blocks and updates preferences', async () => {
    const user = userEvent.setup();
    renderPage(<Planner />);
    expect(await screen.findByRole('heading', { level: 1, name: /day shaped around cleaner hours/i })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: /morning at home/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /commuting and errands/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /evening wind-down/i })).toBeInTheDocument();
    const select = screen.getByLabelText(/preferred activity time/i);
    await user.selectOptions(select, 'morning');
    expect(select).toHaveValue('morning');
    expect(await screen.findByText(/Walk short trips where accessibility and time allow/i)).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText(/typical commute/i), 'car');
    expect(await screen.findByText(/Combine errands into one trip and use recirculated air/i)).toBeInTheDocument();
  });

  it('creates and clears alerts from live readings and preferences', async () => {
    const user = userEvent.setup();
    renderPage(<Alerts />);
    expect(await screen.findByText(/US AQI is 168/i)).toBeInTheDocument();
    const toggle = screen.getByRole('checkbox', { name: /poor aqi/i });
    expect(toggle).toBeChecked();
    await user.click(toggle);
    expect(toggle).not.toBeChecked();
    expect(screen.queryByText(/US AQI is 168/i)).not.toBeInTheDocument();
  });

  it('ties indoor guidance to outdoor air and supports category filters', async () => {
    const user = userEvent.setup();
    renderPage(<Indoor />);
    expect(await screen.findByRole('heading', { level: 1, name: /calmer, cleaner home/i })).toBeInTheDocument();
    expect((await screen.findAllByText(/keep windows closed for now/i)).length).toBeGreaterThan(0);
    await user.click(screen.getByRole('button', { name: 'Filtration' }));
    expect(screen.getByText(/use a correctly sized particle filter/i)).toBeInTheDocument();
    expect(screen.queryByText(/ventilate to match outdoor air/i)).not.toBeInTheDocument();
  });

  it('explains insights without claiming personal exposure data', async () => {
    renderPage(<Insights />);
    expect(await screen.findByRole('heading', { level: 1, name: /pattern behind the number/i })).toBeInTheDocument();
    expect(await screen.findByText(/cleanest and busiest hours/i)).toBeInTheDocument();
    expect(screen.getByText(/not a measurement of what any person actually inhaled/i)).toBeInTheDocument();
  });

  it('documents providers, index bands and limitations', async () => {
    renderPage(<About />);
    expect(await screen.findByRole('heading', { level: 1, name: /transparent by design/i })).toBeInTheDocument();
    expect(screen.getByRole('table', { name: /us epa aqi categories/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /open-meteo api documentation/i })).toHaveAttribute(
      'href',
      'https://open-meteo.com/en/docs/air-quality-api',
    );
    expect(screen.getByText(/no personal exposure sensors/i)).toBeInTheDocument();
  });
});
