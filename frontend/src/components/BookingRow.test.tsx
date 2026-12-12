import { render as rtlRender, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { makeBooking, NOW } from '../test/fixtures';
import { BookingRow } from './BookingRow';

// Tickets contain links, so they render inside a router.
const render = (ui: ReactElement) => rtlRender(ui, { wrapper: MemoryRouter });

describe('BookingRow', () => {
  it('shows tickets, total and a Confirmed status', () => {
    render(<BookingRow booking={makeBooking()} now={NOW} onCancel={vi.fn()} />);
    expect(screen.getByText('Rock Night Live')).toBeInTheDocument();
    expect(screen.getByText('₹2,400')).toBeInTheDocument();
    expect(screen.getByText('Confirmed')).toBeInTheDocument();
  });

  it('offers Cancel on a confirmed booking for an upcoming event', async () => {
    const onCancel = vi.fn();
    const booking = makeBooking();
    render(<BookingRow booking={booking} now={NOW} onCancel={onCancel} />);
    await userEvent.click(screen.getByRole('button', { name: /cancel booking/i }));
    expect(onCancel).toHaveBeenCalledWith(booking);
  });

  it('does not offer Cancel on a cancelled booking', () => {
    render(<BookingRow booking={makeBooking({ status: 'CANCELLED' })} now={NOW} onCancel={vi.fn()} />);
    expect(screen.getByText('Cancelled')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /cancel/i })).not.toBeInTheDocument();
  });

  it('does not offer Cancel once the event has started', () => {
    const booking = makeBooking();
    booking.event.startsAt = '2027-01-01T00:00:00.000Z';
    render(<BookingRow booking={booking} now={NOW} onCancel={vi.fn()} />);
    expect(screen.queryByRole('button', { name: /cancel/i })).not.toBeInTheDocument();
  });
});
