import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { renderPage, riya } from '../test/renderWithProviders';
import { Layout } from './Layout';

afterEach(() => localStorage.clear());

describe('Layout', () => {
  it('starts with a skip link to the main content', () => {
    renderPage(<Layout />, { user: riya });
    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveAttribute('href', '#main');
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main');
  });

  it('offers log in and sign up to visitors', () => {
    renderPage(<Layout />);
    const header = screen.getByRole('banner');
    expect(within(header).getByRole('link', { name: 'Log in' })).toHaveAttribute('href', '/login');
    expect(within(header).getByRole('link', { name: 'Sign up' })).toHaveAttribute('href', '/register');
  });

  it('turns button sounds off and on, remembering the choice', async () => {
    renderPage(<Layout />, { user: riya });
    const toggle = screen.getByRole('button', { name: 'Sounds' });
    expect(toggle).toHaveAttribute('aria-pressed', 'true');

    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    expect(localStorage.getItem('sound')).toBe('off');

    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
    expect(localStorage.getItem('sound')).toBeNull();
  });
});
