import type { TicketEvent } from '../api/types';
import { routeLetter, ticketColour } from '../utils/categoryStyle';
import { departsIn } from '../utils/departures';
import { bookability, LOW_SEATS_THRESHOLD } from '../utils/eventStatus';
import { boardDate } from '../utils/format';
import { FlapWord } from './Flap';

/** Characters of destination shown per screen size, so the board never overflows. */
const DESTINATION_WIDTH = { phone: 13, tablet: 16, desktop: 22 };

function fit(text: string, width: number): string {
  const upper = text.toUpperCase();
  return upper.length > width ? upper.slice(0, width - 1) + '…' : upper.padEnd(width, ' ');
}

function boardStatus(event: TicketEvent, now: Date): { text: string; tone: 'signal' | 'go' | 'hot' | 'stop' } {
  const status = bookability(event, now);
  if (!status.canBook) return { text: status.reason === 'Sold out' ? 'SOLD OUT' : 'STARTED', tone: 'stop' };
  if (event.seatsAvailable <= LOW_SEATS_THRESHOLD) return { text: `${event.seatsAvailable} LEFT`, tone: 'hot' };
  return departsIn(event.startsAt, now) ? { text: 'BOARDING', tone: 'go' } : { text: 'ON SALE', tone: 'signal' };
}

/**
 * The hero: a split-flap departures board showing the next few events and the time.
 * It repeats what the tickets below say, so it is hidden from screen readers.
 */
export function DepartureBoard({ events, now }: { events: TicketEvent[]; now: Date }) {
  const next = events.slice(0, 4);
  const clock = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });

  return (
    <div aria-hidden="true" className="mb-8 overflow-hidden rounded-lg border-4 border-[#0e0f12] bg-[#0e0f12] shadow-[0_18px_40px_-20px_rgba(0,0,0,0.8)]">
      <div className="flex items-center justify-between gap-4 bg-[#16181c] px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="grid h-8 w-8 place-items-center rounded-sm bg-signal font-board text-lg font-semibold text-on-signal">→</span>
          <span className="sm:hidden">
            <FlapWord text="DEPARTURES" tone="signal" size="sm" label="" />
          </span>
          <span className="hidden sm:block">
            <FlapWord text="DEPARTURES" tone="signal" label="" />
          </span>
        </div>
        <span className="hidden sm:block">
          <FlapWord text={clock} tone="signal" label="" />
        </span>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-2 px-4 py-4 font-board text-[11px] font-semibold text-[#8b9099] sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:gap-x-4 lg:grid-cols-[auto_minmax(0,1fr)_auto_auto]">
        <span className="hidden lg:block">TIME</span>
        <span>DESTINATION</span>
        <span>LINE</span>
        <span className="hidden sm:block">STATUS</span>
        {next.map((event) => {
          const date = boardDate(event.startsAt);
          const status = boardStatus(event, now);
          return (
            <div key={event.id} className="contents">
              <span className="hidden lg:block">
                <FlapWord text={date.time} size="sm" tone="signal" label="" />
              </span>
              <span className="min-w-0 overflow-hidden">
                <span className="sm:hidden">
                  <FlapWord text={fit(event.name, DESTINATION_WIDTH.phone)} size="sm" label="" />
                </span>
                <span className="hidden sm:block lg:hidden">
                  <FlapWord text={fit(event.name, DESTINATION_WIDTH.tablet)} size="sm" label="" />
                </span>
                <span className="hidden lg:block">
                  <FlapWord text={fit(event.name, DESTINATION_WIDTH.desktop)} size="sm" label="" />
                </span>
              </span>
              <span
                className={`inline-grid h-6 w-6 place-items-center rounded-full border-2 border-ticket-ink text-xs text-ticket-ink ${ticketColour[event.category]}`}
              >
                {routeLetter[event.category]}
              </span>
              <span className="hidden sm:block">
                <FlapWord text={status.text.padEnd(8, ' ')} size="sm" tone={status.tone} label="" />
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
