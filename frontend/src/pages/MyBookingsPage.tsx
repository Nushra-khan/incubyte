import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api/client';
import type { BookingWithEvent } from '../api/types';
import { Board, EmptyBoard, ErrorBoard, LoadingBoard } from '../components/BoardStates';
import { BookingRow } from '../components/BookingRow';
import { Modal } from '../components/Modal';
import { useToast } from '../context/ToastContext';
import { useNow } from '../hooks/useNow';
import { formatPrice, longDate } from '../utils/format';

export function MyBookingsPage() {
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
      setError(err instanceof Error ? err.message : 'Could not load your bookings.');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function confirmCancel() {
    if (!cancelling) return;
    setPending(true);
    try {
      await api.cancelBooking(cancelling.id);
      toast.show(`Cancelled your booking for ${cancelling.event.name}`);
      setCancelling(null);
      await load();
    } catch (err) {
      toast.show(err instanceof Error ? err.message : 'Could not cancel the booking.', 'error');
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <h1 className="mb-6 font-board text-3xl font-semibold sm:text-4xl">My bookings</h1>

      {error ? (
        <ErrorBoard message={error} onRetry={load} />
      ) : !bookings ? (
        <LoadingBoard />
      ) : bookings.length === 0 ? (
        <EmptyBoard>
          You have no bookings yet.{' '}
          <Link to="/" className="font-semibold text-signal-text underline">
            Browse upcoming events
          </Link>
        </EmptyBoard>
      ) : (
        <Board
          columns={['Date', 'Event', 'Tickets', 'Total', 'Status', '']}
          template="md:grid-cols-[7.5rem_minmax(0,1fr)_4rem_7rem_7rem_10rem]"
        >
          {bookings.map((booking) => (
            <BookingRow key={booking.id} booking={booking} now={now} onCancel={setCancelling} />
          ))}
        </Board>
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
