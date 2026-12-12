import type { TicketEvent } from '../api/types';
import { ticketColour } from '../utils/categoryStyle';
import { bookability } from '../utils/eventStatus';
import { MetroMap } from './MetroMap';

const CATEGORIES = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE'] as const;

/**
 * The top of the Events page, printed as one wide ticket: the four category colours run
 * down its edge, the headline and a metro map of the next events sit in the middle, and
 * the stub counts what is on sale.
 */
export function Hero({ events, now }: { events: TicketEvent[] | null; now: Date }) {
  const onSale = events?.filter((event) => bookability(event, now).canBook).length;

  return (
    <section
      aria-labelledby="page-title"
      className="mb-8 grid overflow-hidden rounded-lg bg-ticket-paper text-ticket-ink shadow-[0_14px_32px_-20px_rgba(0,0,0,0.6)] sm:grid-cols-[0.75rem_minmax(0,1fr)_12rem] sm:ticket-notch sm:[--tear:calc(100%-12rem)]"
    >
      <div aria-hidden="true" className="flex h-3 sm:h-auto sm:flex-col">
        {CATEGORIES.map((category) => (
          <span key={category} className={`flex-1 ${ticketColour[category]}`} />
        ))}
      </div>
      <div className="px-5 py-6 sm:px-8 sm:py-8">
        <h1 id="page-title" className="font-board text-4xl font-semibold uppercase leading-[0.95] [font-stretch:75%] sm:text-6xl">
          Upcoming events
        </h1>
        <p className="mt-3 max-w-[48ch] text-ticket-ink/70">
          Concerts, conferences, sports and theatre. Pick an event below, choose how many tickets you need and book in one step.
        </p>
        {events && events.length > 0 && (
          <div className="mt-6 hidden lg:block">
            <MetroMap events={events} />
          </div>
        )}
      </div>
      <div className="flex items-center justify-between gap-4 border-t-2 border-dashed border-ticket-ink/30 px-5 py-4 sm:flex-col sm:items-start sm:justify-center sm:border-l-2 sm:border-t-0 sm:px-6">
        <span className="font-board text-[11px] font-semibold uppercase text-ticket-ink/70">On sale now</span>
        <span className="font-board text-5xl font-semibold leading-none tabular">{onSale ?? '–'}</span>
        <span className="text-sm text-ticket-ink/70">{onSale === 1 ? 'event' : 'events'} you can book</span>
      </div>
    </section>
  );
}
