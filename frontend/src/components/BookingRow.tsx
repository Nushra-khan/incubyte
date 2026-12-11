import type { BookingWithEvent } from '../api/types';
import { canCancel } from '../utils/eventStatus';
import { boardDate, formatPrice, longDate } from '../utils/format';
import { FlapWord } from './Flap';

interface BookingRowProps {
  booking: BookingWithEvent;
  now: Date;
  onCancel: (booking: BookingWithEvent) => void;
}

/** One booking on the "My bookings" board. Cancel only appears while the booking can still be cancelled. */
export function BookingRow({ booking, now, onCancel }: BookingRowProps) {
  const date = boardDate(booking.event.startsAt);
  const cancelled = booking.status === 'CANCELLED';

  return (
    <li
      className={`grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-3 border-t border-hairline px-4 py-4 first:border-t-0 md:grid-cols-[7.5rem_minmax(0,1fr)_4rem_7rem_7rem_10rem] md:items-center md:gap-y-0 ${cancelled ? 'opacity-70' : ''}`}
    >
      <FlapWord text={date.day + date.month} label={`${date.weekday} ${date.day} ${date.month}`} className="row-span-2 md:row-span-1" />
      <div className="min-w-0">
        <p className="truncate font-board text-[15px] font-semibold">{booking.event.name}</p>
        <p className="truncate text-sm text-muted">
          {longDate(booking.event.startsAt)} · {booking.event.venue}
        </p>
      </div>
      <div className="col-start-2 flex flex-wrap items-center gap-x-4 gap-y-2 md:contents">
        <FlapWord
          text={String(booking.tickets).padStart(2, '0')}
          size="sm"
          label={`${booking.tickets} ${booking.tickets === 1 ? 'ticket' : 'tickets'}`}
        />
        <span className="tabular font-board text-[15px]">{formatPrice(booking.totalPrice)}</span>
        <span className={`font-semibold ${cancelled ? 'text-stop-text' : 'text-go-text'}`}>
          {cancelled ? 'Cancelled' : 'Confirmed'}
        </span>
        <span className="md:text-right">
          {canCancel(booking, now) && (
            <button type="button" className="btn-quiet text-sm" onClick={() => onCancel(booking)}>
              Cancel booking
            </button>
          )}
        </span>
      </div>
    </li>
  );
}
