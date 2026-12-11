import type { BookingWithEvent, TicketEvent } from '../api/types';

export const NOW = new Date('2027-01-10T12:00:00Z');

export function makeEvent(overrides: Partial<TicketEvent> = {}): TicketEvent {
  return {
    id: 'evt-1',
    code: 'CNC-ROCK',
    name: 'Rock Night Live',
    venue: 'Phoenix Arena, Mumbai',
    category: 'CONCERT',
    startsAt: '2027-02-14T14:00:00.000Z',
    ticketPrice: 120000,
    seatsAvailable: 120,
    ...overrides,
  };
}

export function makeBooking(overrides: Partial<BookingWithEvent> = {}): BookingWithEvent {
  return {
    id: 'bkg-1',
    userId: 'usr-1',
    eventId: 'evt-1',
    tickets: 2,
    totalPrice: 240000,
    status: 'CONFIRMED',
    bookedAt: '2027-01-05T10:00:00.000Z',
    cancelledAt: null,
    event: {
      id: 'evt-1',
      code: 'CNC-ROCK',
      name: 'Rock Night Live',
      venue: 'Phoenix Arena, Mumbai',
      category: 'CONCERT',
      startsAt: '2027-02-14T14:00:00.000Z',
    },
    ...overrides,
  };
}
