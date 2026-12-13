import { render as rtlRender, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { makeEvent, NOW } from '../test/fixtures';
import { EventRow } from './EventRow';

// Tickets contain links, so they render inside a router.
const render = (ui: ReactElement) => rtlRender(ui, { wrapper: MemoryRouter });

function renderRow(event = makeEvent(), onBook = vi.fn()) {
  render(<EventRow event={event} now={NOW} onBook={onBook} />);
  return { onBook };
}

describe('EventRow', () => {
  it('shows the event name, venue, category code and price', () => {
    renderRow();
    expect(screen.getByText('Rock Night Live')).toBeInTheDocument();
    expect(screen.getByText('Phoenix Arena, Mumbai')).toBeInTheDocument();
    expect(screen.getByLabelText('Category: Concert')).toBeInTheDocument();
    expect(screen.getByText('₹1,200')).toBeInTheDocument();
  });

  it('opens booking when Book is pressed', async () => {
    const event = makeEvent();
    const { onBook } = renderRow(event);
    await userEvent.click(screen.getByRole('button', { name: /book/i }));
    expect(onBook).toHaveBeenCalledWith(event);
  });

  it('disables Book and says why when the event is sold out', () => {
    renderRow(makeEvent({ seatsAvailable: 0 }));
    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();
  });

  it('disables Book once the event has started', () => {
    renderRow(makeEvent({ startsAt: '2027-01-10T11:00:00.000Z' }));
    expect(screen.getByRole('button', { name: /started/i })).toBeDisabled();
  });

  it('counts down to events in the next two weeks', () => {
    renderRow(makeEvent({ startsAt: '2027-01-13T12:00:00.000Z' }));
    expect(screen.getByText('In 3 days')).toBeInTheDocument();
  });

  it("links to the organiser's site in a new tab when the event has one", () => {
    renderRow(makeEvent({ organiserUrl: 'https://example.com/rock-night' }));
    const link = screen.getByRole('link', { name: "Organiser's site for Rock Night Live (opens in a new tab)" });
    expect(link).toHaveAttribute('href', 'https://example.com/rock-night');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('shows no organiser link when the event has none', () => {
    renderRow();
    expect(screen.queryByRole('link', { name: /Organiser's site/ })).not.toBeInTheDocument();
  });

  it('warns when only a few seats are left', () => {
    renderRow(makeEvent({ seatsAvailable: 4 }));
    expect(screen.getByText('4 left')).toBeInTheDocument();
  });
});

describe('FlapWord accessibility', () => {
  it('hides purely decorative flaps from screen readers', async () => {
    const { FlapWord } = await import('./Flap');
    const { container } = render(<FlapWord text="DEP" label="" />);
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('marks an event added in the last few days as new', () => {
    renderRow(makeEvent({ createdAt: '2027-01-09T12:00:00.000Z' }));
    expect(screen.getByText('New')).toBeInTheDocument();
  });

  it('does not mark older events as new', () => {
    renderRow(makeEvent({ createdAt: '2026-12-01T12:00:00.000Z' }));
    expect(screen.queryByText('New')).not.toBeInTheDocument();
  });
});
