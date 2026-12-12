import { screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { admin, renderPage, riya } from '../test/renderWithProviders';
import { Footer } from './Footer';

afterEach(() => localStorage.clear());

const footerLinks = () => within(screen.getByRole('navigation', { name: 'Footer' })).getAllByRole('link').map((a) => a.textContent);

describe('Footer', () => {
  it('offers log in and sign up to visitors', () => {
    renderPage(<Footer />);
    expect(footerLinks()).toEqual(['All events', 'Log in', 'Create an account']);
  });

  it('links a traveller to their bookings and profile', () => {
    renderPage(<Footer />, { user: riya });
    expect(footerLinks()).toEqual(['All events', 'My bookings', 'Your profile']);
  });

  it('adds Manage events for admins', () => {
    renderPage(<Footer />, { user: admin });
    expect(footerLinks()).toContain('Manage events');
  });

  it('links to the privacy, terms and cookie pages', () => {
    renderPage(<Footer />);
    const legal = within(screen.getByRole('navigation', { name: 'Legal' }));
    expect(legal.getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute('href', '/privacy');
    expect(legal.getByRole('link', { name: 'Terms' })).toHaveAttribute('href', '/terms');
    expect(legal.getByRole('link', { name: 'Cookie Policy' })).toHaveAttribute('href', '/cookies');
  });

  it('says payment happens on the organiser site', () => {
    renderPage(<Footer />);
    expect(screen.getByText(/you pay the organiser directly/)).toBeInTheDocument();
  });
});
