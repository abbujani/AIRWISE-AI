import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { AppProvider } from '../../src/context/AppContext';
import { Dashboard } from '../../src/pages/Dashboard';
import { sampleAirQuality } from '../fixtures';

function renderPage() {
  return render(
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AppProvider>
        <Dashboard />
      </AppProvider>
    </MemoryRouter>,
  );
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

describe('AQI dashboard', () => {
  it('renders live readings and labels the index standard', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(jsonResponse({ ...sampleAirQuality, hourly: [] })),
    );
    renderPage();
    expect((await screen.findAllByText('168')).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/US AQI/i).length).toBeGreaterThan(0);
    expect(screen.getByText('PM2.5')).toBeInTheDocument();
    expect(screen.getByText(/Open-Meteo Air Quality API/i)).toBeInTheDocument();
  });

  it('shows an explicit unavailable state with retry when the API fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent('Live data is unavailable');
    expect(screen.getByRole('button', { name: /retry/i })).toBeEnabled();
    expect(screen.queryByText('168')).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
  });

  it('shows loading state before data resolves', async () => {
    let resolve!: (value: Response) => void;
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((done) => { resolve = done; })));
    renderPage();
    expect(screen.getByRole('status')).toHaveTextContent('Loading air-quality data');
    resolve(jsonResponse(sampleAirQuality));
    await waitFor(() => expect(screen.queryByText('Loading air-quality data…')).not.toBeInTheDocument());
  });

  it('renders an explicit unavailable snapshot returned with HTTP 200', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse({
          ...sampleAirQuality,
          aqi: null,
          category: { level: 'unknown', label: 'Data unavailable', range: '—', explanation: 'x', guidance: 'y' },
          hourly: [],
          daily: [],
          live: false,
          stale: true,
          observedAt: null,
          notes: ['Live data unavailable: offline. No example readings are substituted.'],
        }),
      ),
    );
    renderPage();
    expect(await screen.findByText('Data unavailable')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(/No example readings are substituted/);
    expect(screen.getByText('No forecast window available')).toBeInTheDocument();
    expect(screen.queryByText('168')).not.toBeInTheDocument();
  });
});
