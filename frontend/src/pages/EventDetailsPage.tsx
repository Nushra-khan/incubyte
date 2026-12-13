import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api } from '../api/client';
import type { TicketEvent } from '../api/types';
import { ErrorBoard, LoadingBoard } from '../components/BoardStates';
import { BookingModal } from '../components/BookingModal';
import { RouteBullet } from '../components/RouteBullet';
import { useToast } from '../context/ToastContext';
import { useNow } from '../hooks/useNow';
import { ticketColour } from '../utils/categoryStyle';
import { departsIn } from '../utils/departures';
import { bookability, seatsLabel } from '../utils/eventStatus';
import { categoryName, formatPrice, longDate } from '../utils/format';
import { usePageTitle } from '../hooks/usePageTitle';

/** One event in full: description, date, venue, price, seats, the organiser link and Book. */
export function EventDetailsPage() {
  const { id = '' } = useParams();
  const now = useNow();
  const toast = useToast();
  const navigate = useNavigate();
  const [event, setEvent] = useState<TicketEvent | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [booking, setBooking] = useState(false);
  usePageTitle(event?.name ?? 'Event');

  const load = useCallback(async () => {
    setError(null);
    try {
      setEvent(await api.getEvent(id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load this event.');
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function confirmBooking(tickets: number) {
    if (!event) return;
    await api.book(event.id, tickets);
    toast.show(`Booked ${tickets} ${tickets === 1 ? 'ticket' : 'tickets'} for ${event.name}`, 'success', {
      label: 'View my bookings',
      onClick: () => navigate('/bookings'),
    });
    setBooking(false);
    await load();
  }

  const back = (
    <Link to="/" className="mb-5 inline-block font-board text-sm font-semibold underline underline-offset-4">
      ← All events
    </Link>
  );

  if (error)
    return (
      <>
        {back}
        <ErrorBoard message={error} onRetry={load} />
      </>
    );
  if (!event) return <LoadingBoard label="Loading the event…" />;

  const status = bookability(event, now);
  const seats = seatsLabel(event.seatsAvailable);
  const countdown = departsIn(event.startsAt, now);
  const paper = status.canBook ? ticketColour[event.category] : 'bg-ticket-void';

  return (
    <>
      {back}
      <article
        className={`grid overflow-hidden rounded-lg text-ticket-ink shadow-[0_14px_32px_-20px_rgba(0,0,0,0.6)] md:grid-cols-[minmax(0,1fr)_16rem] md:ticket-notch md:[--tear:calc(100%-16rem)] ${paper}`}
      >
        <div className="p-6 sm:p-8">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <RouteBullet category={event.category} />
            <span className="font-board text-xs font-semibold uppercase">{categoryName(event.category)}</span>
            <span className="font-board text-xs">{event.code}</span>
            {countdown && (
              <span className="rounded-full border-2 border-ticket-ink px-2 font-board text-xs font-semibold">{countdown}</span>
            )}
          </div>
          <h1 className="font-board text-4xl font-semibold uppercase leading-none [font-stretch:75%] sm:text-6xl">{event.name}</h1>
          <p className="mt-4 inline-block max-w-full rounded-sm bg-ticket-ink px-2 py-1 font-board text-xs font-semibold uppercase tracking-wide text-white">
            {event.venue}
          </p>
          <p className="mt-3 font-board text-sm font-semibold">{longDate(event.startsAt)}</p>
          <div className="mt-6 max-w-[65ch] whitespace-pre-line leading-relaxed">
            {event.description || 'No description from the organiser yet.'}
          </div>
          {event.organiserUrl && (
            <a
              href={event.organiserUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-block font-board text-sm font-semibold underline decoration-2 underline-offset-4"
            >
              Organiser's site ↗<span className="sr-only"> (opens in a new tab)</span>
            </a>
          )}
        </div>

        <div className="flex flex-col gap-3 border-t-2 border-dashed border-ticket-ink/70 p-6 md:border-l-2 md:border-t-0">
          <span className="font-board text-xs font-semibold">ADMIT ONE</span>
          <span className="tabular font-board text-4xl font-semibold">{formatPrice(event.ticketPrice)}</span>
          <span className="tabular font-board text-sm font-semibold">
            {seats.text}
            {seats.tone === 'normal' && ' seats left'}
          </span>
          <button
            type="button"
            className="btn mt-auto w-full bg-ticket-ink text-white hover:bg-black disabled:border-2 disabled:border-dashed disabled:border-ticket-ink disabled:bg-transparent disabled:text-ticket-ink"
            disabled={!status.canBook}
            onClick={() => setBooking(true)}
            aria-label={status.canBook ? `Book ${event.name}` : `${status.reason}: ${event.name}`}
          >
            {status.canBook ? 'Book' : status.reason}
          </button>
          <span aria-hidden="true" className="barcode h-6 w-full" />
        </div>
      </article>

      {booking && <BookingModal event={event} onConfirm={confirmBooking} onClose={() => setBooking(false)} />}
    </>
  );
}
