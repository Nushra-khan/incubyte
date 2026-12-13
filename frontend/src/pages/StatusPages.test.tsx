import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { renderPage } from '../test/renderWithProviders';
import { LoginPage } from './AuthPages';
import { PrivacyPage } from './LegalPages';
import { NotFoundPage } from './StatusPages';

afterEach(() => vi.restoreAllMocks());

describe('NotFoundPage', () => {
  it('says the page does not exist and offers a way back', () => {
    renderPage(<NotFoundPage />);
    expect(screen.getByRole('heading', { level: 1, name: 'This stop isn’t on the map' })).toBeInTheDocument();
    expect(screen.getByText(/404/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to the home page' })).toHaveAttribute('href', '/');
  });

  it('names the page in the browser tab', () => {
    renderPage(<NotFoundPage />);
    expect(document.title).toBe('Page not found · Departures');
  });
});

describe('ErrorBoundary', () => {
  function Broken(): never {
    throw new Error('boom');
  }

  it('shows a recovery screen instead of a blank page when a page crashes', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const reload = vi.fn();
    render(
      <ErrorBoundary onReload={reload}>
        <Broken />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Something broke on our side');
    await userEvent.click(screen.getByRole('button', { name: 'Reload the page' }));
    expect(reload).toHaveBeenCalled();
  });

  it('shows its children when nothing goes wrong', () => {
    render(
      <ErrorBoundary>
        <p>All good</p>
      </ErrorBoundary>,
    );
    expect(screen.getByText('All good')).toBeInTheDocument();
  });
});

describe('page titles', () => {
  it('names each page in the browser tab', () => {
    renderPage(<LoginPage />);
    expect(document.title).toBe('Log in · Departures');
  });

  it('names the legal pages too', () => {
    renderPage(<PrivacyPage />);
    expect(document.title).toBe('Privacy Policy · Departures');
  });
});
