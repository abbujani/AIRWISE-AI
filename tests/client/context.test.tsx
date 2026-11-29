import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppProvider, useAirQuality, useProfile } from '../../src/context/AppContext';

interface RenderCounts {
  profile: number;
  air: number;
}

function ProfileControls({ counts }: { counts: RenderCounts }) {
  const { profile, updateProfile } = useProfile();
  counts.profile += 1;
  return (
    <button type="button" onClick={() => updateProfile({ ...profile, householdName: 'Updated home' })}>
      Update household
    </button>
  );
}

function AirQualityProbe({ counts }: { counts: RenderCounts }) {
  useAirQuality();
  counts.air += 1;
  return null;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('context isolation', () => {
  it('does not re-render air-quality consumers when only a profile preference changes', async () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(() => {})));
    const counts: RenderCounts = { profile: 0, air: 0 };
    const user = userEvent.setup();
    render(
      <AppProvider>
        <ProfileControls counts={counts} />
        <AirQualityProbe counts={counts} />
      </AppProvider>,
    );

    const profileBefore = counts.profile;
    const airBefore = counts.air;
    expect(airBefore).toBeGreaterThan(0);
    await user.click(screen.getByRole('button', { name: /update household/i }));

    expect(counts.profile).toBeGreaterThan(profileBefore);
    expect(counts.air).toBe(airBefore);
  });
});
