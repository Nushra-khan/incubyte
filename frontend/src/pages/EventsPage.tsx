import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { api } from '../api/client';
import type { EventFilters, TicketEvent } from '../api/types';
import { EmptyBoard, ErrorBoard, LoadingBoard } from '../components/BoardStates';
import { BookingModal } from '../components/BookingModal';
import { EventRow } from '../components/EventRow';
import { FilterBar } from '../components/FilterBar';
import { Hero } from '../components/Hero';
import { useToast } from '../context/ToastContext';
import { useNow } from '../hooks/useNow';
import { ticketColour } from '../utils/categoryStyle';
import { usePageTitle } from '../hooks/usePageTitle';

const hasFilters = (filters: EventFilters) => Object.values(filters).some((value) => value);

function resultsLabel(count: number, filtered: boolean): string {
  if (filtered) return `${count} ${count === 1 ? 'event matches' : 'events match'} your filters`;
  return `${count} upcoming ${count === 1 ? 'event' : 'events'}`;
}

/** The home page: every upcoming event as a ticket, with search and booking. */
export function EventsPage() {
  usePageTitle('Upcoming events');
  const now = useNow();
  const toast = useToast();
  const navigate = useNavigate();
  const [filters, setFilters] = useState<EventFilters>({});
  const [events, setEvents] = useState<TicketEvent[] | null>(null);
  // The unfiltered list, kept so the on-sale count stays the same while filters are applied.
  const [allEvents, setAllEvents] = useState<TicketEvent[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [booking, setBooking] = useState<TicketEvent | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      if (hasFilters(filters)) {
        setEvents(await api.searchEvents(filters));
      } else {
        const upcoming = await api.listEvents();
        setEvents(upcoming);
        setAllEvents(upcoming);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'We couldn\'t load the events.');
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
      <Hero events={hasFilters(filters) ? allEvents : events} now={now} />

      <FilterBar onSearch={setFilters} />

      {error ? (
        <ErrorBoard message={error} onRetry={load} />
      ) : !events ? (
        <LoadingBoard />
      ) : events.length === 0 ? (
        <EmptyBoard>
          {hasFilters(filters)
            ? 'Nothing matches those filters. Clear them to see everything again.'
            : 'Nothing on the board right now. Check back in a few days.'}
        </EmptyBoard>
      ) : (
        <>
          <p className="mb-3 text-sm font-semibold text-muted" aria-live="polite">
            {resultsLabel(events.length, hasFilters(filters))}
          </p>
          {/* On wide screens the tickets hang off a railway track, one station stop per event. */}
          <ul className="relative grid gap-5 lg:pl-20" aria-label="Events">
            <span aria-hidden="true" className="rail-track-vertical absolute inset-y-0 left-6 hidden w-8 lg:block" />
            {events.map((event) => (
              <li key={event.id} className="relative">
                <span aria-hidden="true" className="absolute -left-[1.625rem] top-1/2 hidden h-[3px] w-[1.625rem] -translate-y-1/2 bg-ink lg:block" />
                <span
                  aria-hidden="true"
                  className={`absolute -left-[3.375rem] top-1/2 hidden h-7 w-7 -translate-y-1/2 rounded-full border-[5px] border-ink lg:block ${ticketColour[event.category]}`}
                />
                <EventRow event={event} now={now} onBook={setBooking} />
              </li>
            ))}
          </ul>
        </>
      )}

      {booking && <BookingModal event={booking} onConfirm={confirmBooking} onClose={() => setBooking(null)} />}
    </>
  );
}
