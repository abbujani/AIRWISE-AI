import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LocationSearch } from '../../src/components/LocationSearch';
import { AppProvider } from '../../src/context/AppContext';
import { sampleAirQuality } from '../fixtures';

const originalGeolocation = navigator.geolocation;

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

function stubFetch() {
  vi.stubGlobal(
    'fetch',
    vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/reverse-geocode')) {
        return Promise.resolve(
          jsonResponse({
            id: '28.6139,77.2090',
            name: 'New Delhi',
            region: 'Delhi',
            country: 'India',
            latitude: 28.6139,
            longitude: 77.209,
          }),
        );
      }
      return Promise.resolve(jsonResponse(sampleAirQuality));
    }),
  );
}

function renderSearch() {
  return render(
    <AppProvider>
      <LocationSearch />
    </AppProvider>,
  );
}

afterEach(() => {
  Object.defineProperty(navigator, 'geolocation', { configurable: true, value: originalGeolocation });
  vi.unstubAllGlobals();
});

describe('location picker', () => {
  it('browse by state selects a city and updates the live location', async () => {
    stubFetch();
    const user = userEvent.setup();
    renderSearch();

    await user.click(screen.getByLabelText(/search for a city, area, state/i));
    await user.selectOptions(screen.getByLabelText(/indian states and union territories/i), 'Maharashtra');
    await user.click(screen.getByRole('button', { name: 'Pune' }));

    expect(await screen.findByPlaceholderText(/current: Pune/i)).toBeInTheDocument();
  });

  it('uses browser geolocation and reverse geocodes the current area', async () => {
    stubFetch();
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: (success: PositionCallback) => {
          success({ coords: { latitude: 28.6139, longitude: 77.209 } } as GeolocationPosition);
        },
      },
    });
    const user = userEvent.setup();
    renderSearch();

    await user.click(screen.getByRole('button', { name: /use my current location/i }));

    expect(await screen.findByPlaceholderText(/current: New Delhi/i)).toBeInTheDocument();
  });

  it('distinguishes a failed city search from an empty result set', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) =>
        String(input).includes('/api/places')
          ? Promise.resolve(jsonResponse({ error: 'Provider unavailable' }, 500))
          : Promise.resolve(jsonResponse(sampleAirQuality)),
      ),
    );
    const user = userEvent.setup();
    renderSearch();
    await user.type(screen.getByRole('combobox', { name: /search for a city/i }), 'Pune');
    expect(await screen.findByText(/City search is unavailable right now/i)).toBeInTheDocument();
    expect(screen.queryByText(/No matching cities found/i)).not.toBeInTheDocument();
  });

  it('supports keyboard selection through the city listbox', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) =>
        String(input).includes('/api/places')
          ? Promise.resolve(jsonResponse({
              results: [
                { id: '1', name: 'Delhi', region: 'Delhi', country: 'India', latitude: 28.6, longitude: 77.2 },
                { id: '2', name: 'Mumbai', region: 'Maharashtra', country: 'India', latitude: 19.1, longitude: 72.9 },
              ],
            }))
          : Promise.resolve(jsonResponse(sampleAirQuality)),
      ),
    );
    const user = userEvent.setup();
    renderSearch();
    const input = screen.getByRole('combobox', { name: /search for a city/i });
    await user.type(input, 'Del');
    await screen.findByRole('option', { name: /Mumbai/i });
    const list = screen.getByRole('listbox', { name: /city results/i });
    expect(input).toHaveAttribute('aria-expanded', 'true');
    expect(input).toHaveAttribute('aria-controls', list.id);
    expect(input).toHaveAttribute('aria-autocomplete', 'list');

    await user.keyboard('{ArrowDown}');
    const mumbai = screen.getByRole('option', { name: /Mumbai/i });
    expect(mumbai).toHaveAttribute('aria-selected', 'true');
    expect(input).toHaveAttribute('aria-activedescendant', mumbai.id);

    await user.keyboard('{Enter}');
    expect(await screen.findByPlaceholderText(/current: Mumbai/i)).toBeInTheDocument();
  });

  it('surfaces a hidden place-lookup failure after locating by coordinates', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/api/reverse-geocode')) {
          return Promise.resolve(jsonResponse({ error: 'Lookup unavailable' }, 503));
        }
        return Promise.resolve(jsonResponse(sampleAirQuality));
      }),
    );
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: (success: PositionCallback) => {
          success({ coords: { latitude: 28.6139, longitude: 77.209 } } as GeolocationPosition);
        },
      },
    });
    const user = userEvent.setup();
    renderSearch();

    await user.click(screen.getByRole('button', { name: /use my current location/i }));
    expect(await screen.findByText(/Place lookup was unavailable/i)).toBeInTheDocument();
    expect(await screen.findByPlaceholderText(/current: Current location/i)).toBeInTheDocument();
  });
});
