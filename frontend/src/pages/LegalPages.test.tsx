import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderPage } from '../test/renderWithProviders';
import { CookiePage, PrivacyPage, TermsPage } from './LegalPages';

describe('Legal pages', () => {
  it('explains what is collected and how to download or delete it', () => {
    renderPage(<PrivacyPage />);
    expect(screen.getByRole('heading', { level: 1, name: 'Privacy Policy' })).toBeInTheDocument();
    expect(screen.getByText(/No advertising, analytics or tracking/)).toBeInTheDocument();
    expect(screen.getByText(/Download my data/)).toBeInTheDocument();
    expect(screen.getByText(/Delete account/)).toBeInTheDocument();
  });

  it('shows the terms for accounts and bookings', () => {
    renderPage(<TermsPage />);
    expect(screen.getByRole('heading', { level: 1, name: 'Terms' })).toBeInTheDocument();
    expect(screen.getByText(/Departures doesn't take payment/)).toBeInTheDocument();
  });

  it('lists every item kept in browser storage and says why there is no banner', () => {
    renderPage(<CookiePage />);
    for (const key of ['token', 'user', 'theme', 'sound', 'splash-seen']) {
      expect(screen.getAllByText(key, { selector: 'code' }).length).toBeGreaterThan(0);
    }
    expect(screen.getByRole('heading', { name: "Why there's no cookie banner" })).toBeInTheDocument();
  });
});
