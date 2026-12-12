import type { BookingWithEvent } from '../api/types';
import { ticketColour } from '../utils/categoryStyle';
import { departsIn } from '../utils/departures';
import { canCancel } from '../utils/eventStatus';
import { boardDate, formatPrice, longDate } from '../utils/format';
import { FlapWord } from './Flap';
import { Link } from 'react-router';
import { RouteBullet } from './RouteBullet';

interface BookingRowProps {
  booking: BookingWithEvent;
  now: Date;
  onCancel: (booking: BookingWithEvent) => void;
}

/** One booking as a ticket you hold. Cancel only appears while the booking can still be cancelled. */
export function BookingRow({ booking, now, onCancel }: BookingRowProps) {
  const date = boardDate(booking.event.startsAt);
  const cancelled = booking.status === 'CANCELLED';
  const countdown = cancelled ? null : departsIn(booking.event.startsAt, now);
  const paper = cancelled ? 'bg-ticket-void' : ticketColour[booking.event.category];

  return (
    <li
      className={`relative grid grid-cols-[4.5rem_minmax(0,1fr)] rounded-md text-ticket-ink sm:grid-cols-[4.5rem_minmax(0,1fr)_12rem] md:ticket-notch md:[--tear:calc(100%-12rem)] ${paper}`}
    >
      <div
        className="flex flex-col items-center justify-center border-r-2 border-ticket-ink/80 px-2 py-3 font-board leading-none"
        role="img"
        aria-label={`${date.weekday} ${date.day} ${date.month}`}
      >
        <span className="text-xs font-semibold">{date.month}</span>
        <span className="my-1 text-3xl font-semibold">{Number(date.day)}</span>
        <span className="text-xs">{date.time}</span>
      </div>

      <div className="min-w-0 px-4 py-3">
        <div className="mb-1 flex items-center gap-2">
          <RouteBullet category={booking.event.category} className="h-6 w-6 text-xs" />
          {countdown && (
            <span className="rounded-full border-2 border-ticket-ink px-2 font-board text-xs font-semibold">{countdown}</span>
          )}
        </div>
        <p className="truncate font-board text-lg font-semibold uppercase [font-stretch:75%]">{booking.event.name}</p>
        <p className="truncate text-sm">
          {longDate(booking.event.startsAt)} · {booking.event.venue}
        </p>
      </div>

      <div className="col-span-2 flex flex-wrap items-center gap-x-4 gap-y-2 border-t-2 border-dashed border-ticket-ink/70 px-4 py-3 sm:col-span-1 sm:flex-col sm:items-start sm:justify-center sm:border-l-2 sm:border-t-0">
        <span className="flex items-center gap-2 font-board text-xs font-semibold">
          ADMIT
          <FlapWord
            text={String(booking.tickets).padStart(2, '0')}
            size="sm"
            label={`${booking.tickets} ${booking.tickets === 1 ? 'ticket' : 'tickets'}`}
          />
        </span>
        <span className="tabular font-board text-xl font-semibold">{formatPrice(booking.totalPrice)}</span>
        {cancelled ? (
          <span className="-rotate-6 rounded-sm border-[3px] border-[#8a0f1f] px-2 font-board text-sm font-semibold uppercase text-[#8a0f1f]">
            Cancelled
          </span>
        ) : (
          <span className="rounded-sm bg-ticket-ink px-2 font-board text-xs font-semibold text-white">Confirmed</span>
        )}
        {!cancelled && (
          <Link
            to={`/bookings/${booking.id}/ticket`}
            className="btn min-h-9 bg-ticket-ink px-3 text-sm text-white hover:bg-black sm:w-full"
          >
            View ticket
          </Link>
        )}
        {canCancel(booking, now) && (
          <button
            type="button"
            className="btn min-h-9 border-2 border-ticket-ink px-3 text-sm text-ticket-ink hover:bg-ticket-ink hover:text-white sm:w-full"
            onClick={() => onCancel(booking)}
          >
            Cancel booking
          </button>
        )}
      </div>
    </li>
  );
}
