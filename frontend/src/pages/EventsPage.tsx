import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { api } from '../api/client';
import type { EventFilters, TicketEvent } from '../api/types';
import { Board, EmptyBoard, ErrorBoard, LoadingBoard } from '../components/BoardStates';
import { BookingModal } from '../components/BookingModal';
import { EventRow } from '../components/EventRow';
import { FilterBar } from '../components/FilterBar';
import { useToast } from '../context/ToastContext';
import { useNow } from '../hooks/useNow';

const hasFilters = (filters: EventFilters) => Object.values(filters).some((value) => value);

function resultsLabel(count: number, filtered: boolean): string {
  if (filtered) return `${count} ${count === 1 ? 'event matches' : 'events match'} your filters`;
  return `${count} upcoming ${count === 1 ? 'event' : 'events'}`;
}

/** The home page: every upcoming event on a departures board, with search and booking. */
export function EventsPage() {
  const now = useNow();
  const toast = useToast();
  const navigate = useNavigate();
  const [filters, setFilters] = useState<EventFilters>({});
  const [events, setEvents] = useState<TicketEvent[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [booking, setBooking] = useState<TicketEvent | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setEvents(hasFilters(filters) ? await api.searchEvents(filters) : await api.listEvents());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load events.');
    }
  }, [filters]);

  useEffect(() => {
    void load();
  }, [load]);

  async function confirmBooking(tickets: number) {
    if (!booking) return;
    await api.book(booking.id, tickets);
    toast.show(`Booked ${tickets} ${tickets === 1 ? 'ticket' : 'tickets'} for ${booking.name}`, 'success', {
      label: 'View my bookings',
      onClick: () => navigate('/bookings'),
    });
    setBooking(null);
    await load();
  }

  return (
    <>
      <div className="mb-6">
        <h1 className="font-board text-3xl font-semibold sm:text-4xl">Upcoming events</h1>
        <p className="mt-1 text-muted">Pick an event and book your tickets.</p>
      </div>

      <FilterBar onSearch={setFilters} />

      {error ? (
        <ErrorBoard message={error} onRetry={load} />
      ) : !events ? (
        <LoadingBoard />
      ) : events.length === 0 ? (
        <EmptyBoard>
          {hasFilters(filters)
            ? 'No events match these filters. Clear filters to see the full board.'
            : 'No upcoming events yet. Check back soon.'}
        </EmptyBoard>
      ) : (
        <>
          <p className="mb-3 text-sm font-semibold text-muted" aria-live="polite">
            {resultsLabel(events.length, hasFilters(filters))}
          </p>
          <Board
            columns={['Date', 'Time', 'Event', 'Category', 'Price', 'Seats', '']}
            template="md:grid-cols-[7.5rem_4.5rem_minmax(0,1fr)_5rem_6.5rem_6rem_8rem]"
          >
            {events.map((event) => (
              <EventRow key={event.id} event={event} now={now} onBook={setBooking} />
            ))}
          </Board>
        </>
      )}

      {booking && <BookingModal event={booking} onConfirm={confirmBooking} onClose={() => setBooking(null)} />}
    </>
  );
}
