import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import QRCode from 'qrcode';
import { api } from '../api/client';
import type { BookingWithEvent } from '../api/types';
import { ErrorBoard, LoadingBoard } from '../components/BoardStates';
import { RouteBullet } from '../components/RouteBullet';
import { ticketColour } from '../utils/categoryStyle';
import { categoryName, formatPrice, longDate } from '../utils/format';
import { usePageTitle } from '../hooks/usePageTitle';

/** What the QR code holds: enough for staff at the door to look the booking up. */
function ticketText(booking: BookingWithEvent): string {
  return [
    'DEPARTURES TICKET',
    `Booking: ${booking.id}`,
    `Event: ${booking.event.code} ${booking.event.name}`,
    `Starts: ${booking.event.startsAt}`,
    `Tickets: ${booking.tickets}`,
  ].join('\n');
}

/** A printable ticket for one of your bookings, with a QR code. */
export function TicketPage() {
  usePageTitle('Your ticket');
  const { id = '' } = useParams();
  const [booking, setBooking] = useState<BookingWithEvent | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const found = (await api.myBookings()).find((b) => b.id === id);
      if (!found) throw new Error('This ticket was not found in your bookings.');
      setBooking(found);
      // SVG needs no canvas, so the same code works in every browser and in tests.
      const svg = await QRCode.toString(ticketText(found), { type: 'svg', margin: 1, errorCorrectionLevel: 'M' });
      setQr(`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load this ticket.');
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  if (error) return <ErrorBoard message={error} onRetry={load} />;
  if (!booking) return <LoadingBoard label="Printing your ticket…" />;

  const cancelled = booking.status === 'CANCELLED';
  const paper = cancelled ? 'bg-ticket-void' : ticketColour[booking.event.category];

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link to="/bookings" className="font-board text-sm font-semibold underline underline-offset-4">
          ← My bookings
        </Link>
        <button type="button" className="btn-primary" onClick={() => window.print()} disabled={cancelled}>
          Print ticket
        </button>
      </div>

      <article
        className={`relative mx-auto grid max-w-3xl overflow-hidden rounded-lg text-ticket-ink shadow-[0_14px_32px_-20px_rgba(0,0,0,0.6)] [print-color-adjust:exact] print:shadow-none sm:grid-cols-[minmax(0,1fr)_14rem] sm:ticket-notch sm:[--tear:calc(100%-14rem)] ${paper}`}
      >
        <div className="p-6 sm:p-8">
          <div className="mb-3 flex items-center gap-2">
            <RouteBullet category={booking.event.category} />
            <span className="font-board text-xs font-semibold uppercase">{categoryName(booking.event.category)}</span>
            <span className="ml-auto font-board text-xs font-semibold">DEPARTURES</span>
          </div>
          <h1 className="font-board text-3xl font-semibold uppercase leading-none [font-stretch:75%] sm:text-5xl">
            {booking.event.name}
          </h1>
          <p className="mt-4 inline-block max-w-full rounded-sm bg-ticket-ink px-2 py-1 font-board text-xs font-semibold uppercase tracking-wide text-white">
            {booking.event.venue}
          </p>
          <dl className="mt-5 grid grid-cols-2 gap-4 font-board text-sm">
            <div>
              <dt className="text-[11px] font-semibold uppercase opacity-80">When</dt>
              <dd className="font-semibold">{longDate(booking.event.startsAt)}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase opacity-80">Admits</dt>
              <dd className="font-semibold">
                {booking.tickets} {booking.tickets === 1 ? 'person' : 'people'}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase opacity-80">Paid</dt>
              <dd className="tabular font-semibold">{formatPrice(booking.totalPrice)}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase opacity-80">Event code</dt>
              <dd className="font-semibold">{booking.event.code}</dd>
            </div>
          </dl>
        </div>

        <div className="grid justify-items-center gap-2 border-t-2 border-dashed border-ticket-ink/70 p-6 sm:border-l-2 sm:border-t-0">
          {qr ? (
            <img src={qr} alt={`QR code for booking ${booking.id}`} className="h-40 w-40 rounded-sm bg-white p-1" />
          ) : (
            <span className="h-40 w-40" />
          )}
          <span className="max-w-full break-all text-center font-board text-[10px]">{booking.id}</span>
          <span className="font-board text-xs font-semibold">SHOW THIS AT THE DOOR</span>
        </div>

        {cancelled && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-12 rounded-sm border-4 border-[#8a0f1f] px-4 font-board text-4xl font-semibold uppercase text-[#8a0f1f]"
          >
            Cancelled
          </span>
        )}
      </article>
      {cancelled && <p className="mt-4 text-center text-muted print:hidden">This booking was cancelled, so the ticket is no longer valid.</p>}
    </>
  );
}
