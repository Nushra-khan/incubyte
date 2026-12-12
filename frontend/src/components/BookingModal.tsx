import { useState, type FormEvent } from 'react';
import type { TicketEvent } from '../api/types';
import { formatPrice, longDate } from '../utils/format';
import { FlapWord } from './Flap';
import { Modal } from './Modal';

interface BookingModalProps {
  event: TicketEvent;
  onConfirm: (tickets: number) => Promise<void>;
  onClose: () => void;
}

const plural = (n: number) => `${n} ${n === 1 ? 'ticket' : 'tickets'}`;

/** Lets the user choose 1 to seatsAvailable tickets and shows the live total before booking. */
export function BookingModal({ event, onConfirm, onClose }: BookingModalProps) {
  const [tickets, setTickets] = useState(1);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const max = event.seatsAvailable;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    try {
      await onConfirm(tickets);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Booking failed. Try again.');
      setPending(false);
    }
  }

  return (
    <Modal title="Book tickets" onClose={onClose}>
      <form onSubmit={submit} className="space-y-5">
        <div>
          <p className="font-semibold">{event.name}</p>
          <p className="text-sm text-muted">
            {longDate(event.startsAt)} · {event.venue}
          </p>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-lg border border-hairline p-4">
          <button
            type="button"
            className="btn-quiet h-12 w-12 text-2xl"
            onClick={() => setTickets((n) => n - 1)}
            disabled={tickets <= 1 || pending}
            aria-label="Remove a ticket"
          >
            −
          </button>
          <FlapWord text={String(tickets).padStart(2, '0')} size="xl" label={`Tickets: ${tickets}`} />
          <button
            type="button"
            className="btn-quiet h-12 w-12 text-2xl"
            onClick={() => setTickets((n) => n + 1)}
            disabled={tickets >= max || pending}
            aria-label="Add a ticket"
          >
            +
          </button>
        </div>
        <p className="-mt-3 text-center text-sm text-muted">
          {max} {max === 1 ? 'seat' : 'seats'} left
        </p>

        <dl className="flex items-baseline justify-between">
          <dt className="text-muted">
            {plural(tickets)} × {formatPrice(event.ticketPrice)}
          </dt>
          <dd className="tabular font-board text-2xl font-semibold">{formatPrice(event.ticketPrice * tickets)}</dd>
        </dl>

        {error && (
          <p role="alert" className="text-stop-text">
            {error}
          </p>
        )}

        <button type="submit" className="btn-primary w-full" disabled={pending}>
          {pending ? 'Booking…' : `Book ${plural(tickets)}`}
        </button>
      </form>
    </Modal>
  );
}
