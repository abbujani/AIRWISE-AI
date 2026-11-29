import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { AppProvider } from '../../src/context/AppContext';
import { Profile } from '../../src/pages/Profile';
import { defaultProfile } from '../../shared/planning';

function renderProfile() {
  vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(() => {})));
  return render(
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AppProvider>
        <Profile />
      </AppProvider>
    </MemoryRouter>,
  );
}

describe('family profile form', () => {
  it('validates member input and supports add/remove', async () => {
    const user = userEvent.setup();
    renderProfile();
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
    const { container } = renderProfile();
    const fields = Array.from(container.querySelectorAll('input, select, textarea'));
    const sensitive = fields.filter((field) =>
      /medical|diagnos|condition|medication/i.test(
        `${field.getAttribute('id') ?? ''} ${field.getAttribute('name') ?? ''} ${field.getAttribute('aria-label') ?? ''}`,
      ),
    );
    expect(sensitive).toHaveLength(0);
    expect(screen.queryByLabelText(/medical/i)).not.toBeInTheDocument();
    expect(screen.getByText(/No medical information/i)).toBeInTheDocument();
  });

  it('rejects whitespace-only labels and supports Enter to add', async () => {
    const user = userEvent.setup();
    renderProfile();
    const input = screen.getByLabelText(/new member label/i);
    const add = screen.getByRole('button', { name: /add household member/i });
    await user.type(input, '   ');
    expect(add).toBeDisabled();
    await user.clear(input);
    await user.type(input, 'Teen{Enter}');
    expect(screen.getByDisplayValue('Teen')).toBeInTheDocument();
    expect(input).toHaveValue('');
  });

  it('caps the household at 12 members', async () => {
    const user = userEvent.setup();
    const members = Array.from({ length: 11 }, (_, index) => ({
      id: `existing-${index}`,
      label: `Member ${index}`,
      outdoorPreference: 'medium' as const,
    }));
    window.localStorage.setItem('airwise.profile', JSON.stringify({ ...defaultProfile(), members }));
    renderProfile();
    const input = screen.getByLabelText(/new member label/i);
    await user.type(input, 'Teen');
    await user.click(screen.getByRole('button', { name: /add household member/i }));

    expect(await screen.findByText(/Maximum of 12 members reached/i)).toBeInTheDocument();
    expect(screen.getByDisplayValue('Teen')).toBeInTheDocument();
    expect(input).toBeDisabled();
    expect(screen.getByRole('button', { name: /add household member/i })).toBeDisabled();
  });

  it('resets preferences and persists changes across remounts', async () => {
    const user = userEvent.setup();
    const first = renderProfile();
    fireEvent.change(screen.getByLabelText(/household name/i), { target: { value: 'Changed family' } });
    await user.type(screen.getByLabelText(/new member label/i), 'Teen');
    await user.click(screen.getByRole('button', { name: /add household member/i }));
    expect(screen.getByDisplayValue('Teen')).toBeInTheDocument();
    first.unmount();

    renderProfile();
    expect(screen.getByDisplayValue('Changed family')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Teen')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /reset/i }));
    expect(screen.getByDisplayValue('Our family')).toBeInTheDocument();
    expect(screen.queryByDisplayValue('Teen')).not.toBeInTheDocument();
    expect(await screen.findByText(/Preferences saved/i)).toBeInTheDocument();
  });
});
