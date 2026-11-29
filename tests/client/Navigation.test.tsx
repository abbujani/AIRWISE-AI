import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import App from '../../src/App';
import { AppProvider } from '../../src/context/AppContext';
import { sampleAirQuality } from '../fixtures';

function renderApp(route = '/dashboard') {
  return render(
    <MemoryRouter initialEntries={[route]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AppProvider>
        <App />
      </AppProvider>
    </MemoryRouter>,
  );
}

describe('application navigation', () => {
  it('renders all functional page links', async () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(() => {})));
    renderApp();
    const nav = screen.getByRole('navigation', { name: /main navigation/i });
    const links = Array.from(nav.querySelectorAll('a')).map((link) => link.getAttribute('href'));
    expect(links).toEqual([
      '/dashboard',
      '/assistant',
      '/planner',
      '/indoor',
      '/insights',
      '/alerts',
      '/profile',
      '/about',
    ]);
  });

  it('switches pages through the sidebar', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(() => {})));
    renderApp();
    await screen.findByRole('heading', { level: 1, name: /air quality in delhi/i });
    await user.click(screen.getByRole('navigation', { name: /main navigation/i }).querySelector('a[href="/indoor"]') as HTMLElement);
    expect(await screen.findByRole('heading', { level: 1, name: /calmer, cleaner home/i })).toBeInTheDocument();
  });

  it('opens the mobile menu, focuses a link and closes it with Escape', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(() => {})));
    renderApp();
    const toggle = screen.getByRole('button', { name: /open navigation menu/i });
    await user.click(toggle);
    const menu = screen.getByRole('navigation', { name: /mobile navigation/i });
    expect(menu).toBeVisible();
    expect(document.activeElement).toBe(menu.querySelector('a'));
    await user.keyboard('{Escape}');
    expect(menu).not.toBeVisible();
    expect(toggle).toHaveFocus();
  });

  it('renders the landing page call to action', async () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(() => {})));
    renderApp('/');
    expect(await screen.findByRole('heading', { level: 1, name: /breathe easier/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /open live dashboard/i })).toHaveAttribute('href', '/dashboard');
  });

  it('renders live dashboard data through the shared context', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response(JSON.stringify(sampleAirQuality), { status: 200 }))),
    );
    renderApp();
    expect((await screen.findAllByText('168')).length).toBeGreaterThan(0);
  });
});
