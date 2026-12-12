import type { TicketEvent } from '../api/types';
import { departsIn } from '../utils/departures';
import { bookability, seatsLabel } from '../utils/eventStatus';
import { boardDate, categoryCode, categoryName, formatPrice } from '../utils/format';
import { FlapWord } from './Flap';

interface EventRowProps {
  event: TicketEvent;
  now: Date;
  onBook: (event: TicketEvent) => void;
}

const seatTone = { normal: 'text-ink', low: 'text-hot', none: 'text-stop-text' };

/** One event as a row on the departures board. Stacks into a card on narrow screens. */
export function EventRow({ event, now, onBook }: EventRowProps) {
  const date = boardDate(event.startsAt);
  const status = bookability(event, now);
  const seats = seatsLabel(event.seatsAvailable);
  const countdown = departsIn(event.startsAt, now);

  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)] hover:shadow-[inset_3px_0_0_var(--signal)] focus-within:shadow-[inset_3px_0_0_var(--signal)] gap-x-4 gap-y-3 border-t border-hairline px-4 py-4 first:border-t-0 md:grid-cols-[7.5rem_4.5rem_minmax(0,1fr)_5rem_6.5rem_6rem_8rem] md:items-center md:gap-y-0">
      <div className="row-span-2 flex flex-col items-start gap-1 md:row-span-1">
        <FlapWord text={date.day + date.month} label={`${date.weekday} ${date.day} ${date.month}`} />
        <span className="font-board text-sm text-muted md:hidden">{date.time}</span>
      </div>
      <span className="hidden font-board text-[15px] md:block">{date.time}</span>

      <div className="min-w-0">
        <p className="font-board text-[15px] font-semibold [font-stretch:85%] md:truncate">{event.name}</p>
        <p className="truncate text-sm text-muted">{event.venue}</p>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 font-board text-xs text-muted">
          {event.code}
          {countdown && (
            <span className="rounded-sm border border-signal px-1.5 font-semibold text-signal-text">{countdown}</span>
          )}
        </p>
      </div>

      <div className="col-start-2 flex flex-wrap items-center gap-x-4 gap-y-2 md:contents">
        <FlapWord text={categoryCode(event.category)} size="sm" label={`Category: ${categoryName(event.category)}`} />
        <span className="tabular font-board text-[15px]">{formatPrice(event.ticketPrice)}</span>
        <span className={`tabular font-board text-[15px] font-semibold ${seatTone[seats.tone]}`}>
          <span className="text-muted md:hidden">Seats </span>
          {seats.text}
        </span>
        <button
          type="button"
          className="btn-primary w-full sm:w-auto md:w-full"
          disabled={!status.canBook}
          onClick={() => onBook(event)}
          aria-label={status.canBook ? `Book ${event.name}` : `${status.reason}: ${event.name}`}
        >
          {status.canBook ? 'Book' : status.reason}
        </button>
      </div>
    </li>
  );
}
