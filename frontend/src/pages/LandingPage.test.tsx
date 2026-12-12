import { screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api/client';
import { renderPage, riya } from '../test/renderWithProviders';
import { HomePage, LandingPage } from './LandingPage';

vi.mock('../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/client')>();
  return { ...actual, api: { ...actual.api, listEvents: vi.fn(), searchEvents: vi.fn() } };
});

afterEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
});

describe('HomePage', () => {
  it('shows the landing page to visitors who are not logged in', () => {
    renderPage(<HomePage />);
    expect(screen.getByRole('heading', { level: 1, name: /Your next event leaves from here/ })).toBeInTheDocument();
    expect(api.listEvents).not.toHaveBeenCalled();
  });

  it('shows the events board to logged-in users', async () => {
    vi.mocked(api.listEvents).mockResolvedValue([]);
    renderPage(<HomePage />, { user: riya });
    expect(await screen.findByRole('heading', { level: 1, name: 'Upcoming events' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /Your next event leaves from here/ })).not.toBeInTheDocument();
  });
});

describe('LandingPage', () => {
  it('sends visitors to sign up or log in', () => {
    renderPage(<LandingPage />);
    const hero = screen.getByRole('region', { name: /Your next event leaves from here/ });
    expect(within(hero).getByRole('link', { name: 'Create an account' })).toHaveAttribute('href', '/register');
    expect(within(hero).getByRole('link', { name: 'Log in' })).toHaveAttribute('href', '/login');
  });

  it('explains the three steps in order', () => {
    renderPage(<LandingPage />);
    const steps = within(screen.getByRole('list', { name: 'How it works' })).getAllByRole('listitem');
    expect(steps.map((step) => within(step).getByRole('heading').textContent)).toEqual(['Find', 'Book', 'Board']);
  });

  it('shows the four lines', () => {
    renderPage(<LandingPage />);
    const lines = within(screen.getByRole('list', { name: 'The four lines' })).getAllByRole('listitem');
    expect(lines.map((line) => within(line).getByRole('heading').textContent)).toEqual([
      'Concerts',
      'Conferences',
      'Sports',
      'Theatre',
    ]);
  });

  it('says booking is free and payment happens on the organiser site', () => {
    renderPage(<LandingPage />);
    expect(screen.getByText(/any payment happens on the organiser's own site/)).toBeInTheDocument();
  });
});
