import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LocationSearch } from '../../src/components/LocationSearch';
import { AppProvider } from '../../src/context/AppContext';
import { sampleAirQuality } from '../fixtures';

function stubFetch() {
  vi.stubGlobal(
    'fetch',
    vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/api/reverse-geocode')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              id: '28.6139,77.2090',
              name: 'New Delhi',
              region: 'Delhi',
              country: 'India',
              latitude: 28.6139,
              longitude: 77.209,
            }),
            { status: 200 },
          ),
        );
      }
      return Promise.resolve(new Response(JSON.stringify(sampleAirQuality), { status: 200 }));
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
});
