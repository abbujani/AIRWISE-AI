import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { AppProvider } from '../../src/context/AppContext';
import { Profile } from '../../src/pages/Profile';

describe('family profile form', () => {
  it('validates member input and supports add/remove', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(() => {})));
    render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppProvider>
          <Profile />
        </AppProvider>
      </MemoryRouter>,
    );
    const add = screen.getByRole('button', { name: /add household member/i });
    expect(add).toBeDisabled();
    const input = screen.getByLabelText(/new member label/i);
    await user.type(input, 'Teen');
    expect(add).toBeEnabled();
    await user.click(add);
    expect(screen.getByDisplayValue('Teen')).toBeInTheDocument();
    expect(await screen.findByText(/Preferences saved/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /remove teen/i }));
    expect(screen.queryByDisplayValue('Teen')).not.toBeInTheDocument();
  });

  it('never requests medical information through form fields', async () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(() => {})));
    const { container } = render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppProvider>
          <Profile />
        </AppProvider>
      </MemoryRouter>,
    );
    const fields = Array.from(container.querySelectorAll('input, select, textarea'));
    const sensitive = fields.filter((field) =>
      /medical|diagnos|condition|medication/i.test(
        `${field.getAttribute('id') ?? ''} ${field.getAttribute('name') ?? ''} ${field.getAttribute('aria-label') ?? ''}`,
      ),
    );
    expect(sensitive).toHaveLength(0);
    expect(screen.queryByLabelText(/medical/i)).not.toBeInTheDocument();
  });
});
