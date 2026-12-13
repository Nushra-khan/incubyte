import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { api } from '../api/client';
import type { BookingWithEvent } from '../api/types';
import { EmptyBoard, ErrorBoard, LoadingBoard } from '../components/BoardStates';
import { BookingRow } from '../components/BookingRow';
import { Modal } from '../components/Modal';
import { useToast } from '../context/ToastContext';
import { useNow } from '../hooks/useNow';
import { bookingSummary, splitBookings } from '../utils/departures';
import { formatPrice, longDate } from '../utils/format';
import { usePageTitle } from '../hooks/usePageTitle';

function summaryLine(bookings: BookingWithEvent[]): string {
  const { bookings: count, tickets, totalPrice } = bookingSummary(bookings);
  return `${count} upcoming ${count === 1 ? 'booking' : 'bookings'} · ${tickets} ${tickets === 1 ? 'ticket' : 'tickets'} · ${formatPrice(totalPrice)}`;
}

function BookingSection(props: {
  id: string;
  title: string;
  bookings: BookingWithEvent[];
  now: Date;
  onCancel: (booking: BookingWithEvent) => void;
  empty: ReactNode;
}) {
  return (
    <section aria-labelledby={props.id} className="mb-8">
      <h2 id={props.id} className="mb-3 font-board text-lg font-semibold">
        {props.title}
      </h2>
      {props.bookings.length === 0 ? (
        <EmptyBoard>{props.empty}</EmptyBoard>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {props.bookings.map((booking) => (
            <BookingRow key={booking.id} booking={booking} now={props.now} onCancel={props.onCancel} />
          ))}
        </ul>
      )}
    </section>
  );
}

export function MyBookingsPage() {
  usePageTitle('My bookings');
  const now = useNow();
  const toast = useToast();
  const [bookings, setBookings] = useState<BookingWithEvent[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState<BookingWithEvent | null>(null);
  const [pending, setPending] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      setBookings(await api.myBookings());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'We couldn\'t load your bookings.');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const split = bookings ? splitBookings(bookings, now) : null;

  async function confirmCancel() {
    if (!cancelling) return;
    setPending(true);
    try {
      await api.cancelBooking(cancelling.id);
      toast.show(`Cancelled your booking for ${cancelling.event.name}`);
      setCancelling(null);
      await load();
    } catch (err) {
      toast.show(err instanceof Error ? err.message : 'That booking couldn\'t be cancelled. Try again in a moment.', 'error');
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <div className="mb-6">
        <h1 className="font-board text-3xl font-semibold sm:text-4xl">My bookings</h1>
        {split && split.upcoming.length > 0 && <p className="mt-1 text-muted">{summaryLine(split.upcoming)}</p>}
      </div>

      {error ? (
        <ErrorBoard message={error} onRetry={load} />
      ) : !bookings ? (
        <LoadingBoard label="Loading your bookings…" />
      ) : bookings.length === 0 ? (
        <EmptyBoard>
          You haven&apos;t booked anything yet.{' '}
          <Link to="/" className="font-semibold text-signal-text underline">
            Browse upcoming events
          </Link>
        </EmptyBoard>
      ) : (
        split && (
          <>
            <BookingSection
              id="upcoming-heading"
              title="Upcoming"
              bookings={split.upcoming}
              now={now}
              onCancel={setCancelling}
              empty={
                <>
                  Nothing coming up for you.{' '}
                  <Link to="/" className="font-semibold text-signal-text underline">
                    Browse upcoming events
                  </Link>
                </>
              }
            />
            {split.past.length > 0 && (
              <BookingSection
                id="past-heading"
                title="Past and cancelled"
                bookings={split.past}
                now={now}
                onCancel={setCancelling}
                empty={null}
              />
            )}
          </>
        )
      )}

      {cancelling && (
        <Modal title="Cancel this booking?" tone="stop" onClose={() => setCancelling(null)}>
          <p className="mb-2 font-semibold">{cancelling.event.name}</p>
          <p className="mb-5 text-muted">
            {cancelling.tickets} {cancelling.tickets === 1 ? 'ticket' : 'tickets'} · {formatPrice(cancelling.totalPrice)} ·{' '}
            {longDate(cancelling.event.startsAt)}. The seats go back on sale and this can't be undone.
          </p>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn-danger" onClick={confirmCancel} disabled={pending}>
              {pending ? 'Cancelling…' : 'Cancel booking'}
            </button>
            <button type="button" className="btn-quiet" onClick={() => setCancelling(null)}>
              Keep booking
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
