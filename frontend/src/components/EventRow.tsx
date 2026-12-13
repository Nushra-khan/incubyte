import type { TicketEvent } from '../api/types';
import { ticketColour } from '../utils/categoryStyle';
import { departsIn } from '../utils/departures';
import { bookability, isNewEvent, seatsLabel } from '../utils/eventStatus';
import { boardDate, categoryName, formatPrice } from '../utils/format';
import { Link } from 'react-router';
import { RouteBullet } from './RouteBullet';

interface EventRowProps {
  event: TicketEvent;
  now: Date;
  onBook: (event: TicketEvent) => void;
}

/** One event as a printed admit-one ticket: date block, the event, and a tear-off stub with the Book button. */
export function EventRow({ event, now, onBook }: EventRowProps) {
  const date = boardDate(event.startsAt);
  const year = new Date(event.startsAt).getFullYear();
  const status = bookability(event, now);
  const seats = seatsLabel(event.seatsAvailable);
  const countdown = departsIn(event.startsAt, now);
  const paper = status.canBook ? ticketColour[event.category] : 'bg-ticket-void';

  return (
    <article
      className={`relative grid grid-cols-[4.5rem_minmax(0,1fr)] text-ticket-ink sm:grid-cols-[5.5rem_minmax(0,1fr)_10.5rem] md:ticket-notch md:[--tear:calc(100%-10.5rem)] ${paper} rounded-md shadow-[0_10px_24px_-14px_rgba(0,0,0,0.7)] transition-transform hover:-translate-y-1`}
    >
      {/* Date block */}
      <div
        className="flex flex-col items-center justify-center border-r-2 border-ticket-ink/80 px-2 py-4 font-board leading-none"
        role="img"
        aria-label={`${date.weekday} ${date.day} ${date.month}, ${date.time}`}
      >
        <span className="text-sm font-semibold">{date.month}</span>
        <span className="my-1 text-4xl font-semibold sm:text-5xl">{Number(date.day)}</span>
        <span className="text-xs">{year}</span>
        <span className="mt-2 rounded-sm bg-ticket-ink px-1.5 py-0.5 text-xs text-white">{date.time}</span>
      </div>

      {/* The event */}
      <div className="min-w-0 px-4 py-4">
        <div className="mb-2 flex items-center gap-2">
          <RouteBullet category={event.category} />
          <span className="font-board text-xs font-semibold uppercase">{categoryName(event.category)}</span>
          {isNewEvent(event, now) && (
            <span className="rounded-sm bg-ticket-action px-1.5 py-0.5 font-board text-[11px] font-semibold text-white">New</span>
          )}
          {countdown && (
            <span className="ml-auto rounded-full border-2 border-ticket-ink px-2 font-board text-xs font-semibold">
              {countdown}
            </span>
          )}
        </div>
        <p className="font-board text-xl font-semibold uppercase leading-tight [font-stretch:75%] sm:text-2xl">
          <Link to={`/events/${event.id}`} className="hover:underline hover:decoration-2 hover:underline-offset-4">
            {event.name}
          </Link>
        </p>
        <p className="mt-2 inline-block max-w-full truncate rounded-sm bg-ticket-ink px-2 py-0.5 font-board text-[11px] font-semibold uppercase tracking-wide text-white">
          {event.venue}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 font-board text-xs">
          <span>{event.code}</span>
          {event.organiserUrl && (
            <a
              href={event.organiserUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Organiser's site for ${event.name} (opens in a new tab)`}
              className="font-semibold underline decoration-2 underline-offset-4 hover:decoration-4"
            >
              Organiser's site ↗
            </a>
          )}
        </div>
      </div>

      {/* Tear-off stub */}
      <div className="col-span-2 flex flex-col gap-2 border-t-2 border-dashed border-ticket-ink/70 px-4 py-4 sm:col-span-1 sm:border-l-2 sm:border-t-0">
        <span className="font-board text-xs font-semibold">ADMIT ONE</span>
        <div className="flex items-baseline justify-between gap-2 sm:flex-col sm:items-start sm:gap-0">
          <span className="tabular font-board text-2xl font-semibold">{formatPrice(event.ticketPrice)}</span>
          <span className="tabular font-board text-sm font-semibold">
            <span className={seats.tone === 'low' ? 'rounded-sm bg-ticket-ink px-1 text-white' : ''}>{seats.text}</span>
            {seats.tone === 'normal' && ' seats'}
          </span>
        </div>
        <button
          type="button"
          className="btn mt-auto w-full bg-ticket-ink text-white hover:bg-black disabled:bg-transparent disabled:text-ticket-ink disabled:border-2 disabled:border-dashed disabled:border-ticket-ink"
          disabled={!status.canBook}
          onClick={() => onBook(event)}
          aria-label={status.canBook ? `Book ${event.name}` : `${status.reason}: ${event.name}`}
        >
          {status.canBook ? 'Book' : status.reason}
        </button>
        <span aria-hidden="true" className="barcode hidden h-6 w-full sm:block" />
      </div>

      {!status.canBook && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-3 rotate-6 rounded-sm border-[3px] border-[#8a0f1f] px-2 font-board text-lg font-semibold uppercase text-[#8a0f1f] sm:right-[11.5rem]"
        >
          {status.reason}
        </span>
      )}
    </article>
  );
}
