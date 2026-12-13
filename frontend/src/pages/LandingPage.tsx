import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import type { EventCategory } from '../api/types';
import { FlapWord } from '../components/Flap';
import { RouteBullet } from '../components/RouteBullet';
import { LongTrainIcon } from '../components/TrainIcon';
import { useAuth } from '../context/AuthContext';
import { ticketColour } from '../utils/categoryStyle';
import { EventsPage } from './EventsPage';
import { usePageTitle } from '../hooks/usePageTitle';

/** The home page: the events board for logged-in users, the landing page for everyone else. */
export function HomePage() {
  const { user } = useAuth();
  return user ? <EventsPage /> : <LandingPage />;
}

const LINES: { category: EventCategory; name: string; platform: string; about: string }[] = [
  { category: 'CONCERT', name: 'Concerts', platform: '1', about: 'Anything from a loud rock night to a full orchestra.' },
  { category: 'CONFERENCE', name: 'Conferences', platform: '2', about: 'Tech talks, design meetups and the odd fintech summit.' },
  { category: 'SPORTS', name: 'Sports', platform: '3', about: 'Cricket, football, kabaddi, and a 10K run at midnight.' },
  { category: 'THEATRE', name: 'Theatre', platform: '4', about: 'Shakespeare, Tughlaq, Andha Yug and more.' },
];

const STEPS = [
  { title: 'Find', text: 'Look up an event or a venue, or just scroll a line. You can filter by date and price too.' },
  { title: 'Book', text: 'Pick how many tickets you want and hit Book. The seats are yours right away, so nobody else can grab them.' },
  { title: 'Board', text: 'Print your ticket or pull it up on your phone. Plans changed? Cancel any time before it starts.' },
];

// Status flaps that cycle on the board, padded so every word fills the same number of tiles.
const STATUSES = ['BOARDING', 'ON TIME ', 'NOW OPEN'];

function useReducedMotion(): boolean {
  const [reduced] = useState(() => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  return Boolean(reduced);
}

/** A station departures board with one row per line. Decorative: the same lines are listed in text below. */
function DeparturesBoard() {
  const reduced = useReducedMotion();
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (reduced) return;
    const timer = window.setInterval(() => setTick((t) => t + 1), 2600);
    return () => window.clearInterval(timer);
  }, [reduced]);

  return (
    <div aria-hidden="true" className="rounded-xl bg-[#17181c] p-4 text-[#e9e8e4] shadow-[0_24px_48px_-24px_rgba(0,0,0,0.7)] sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <FlapWord text="DEPARTURES" label="" size="sm" tone="signal" />
        <span className="hidden font-board text-xs text-[#a9abb2] sm:inline">Line · Platform · Status</span>
      </div>
      <ul className="grid gap-3">
        {LINES.map((line, index) => (
          <li key={line.category} className="flex items-center gap-2 sm:gap-3">
            <RouteBullet category={line.category} />
            <span className="min-w-0 flex-1 truncate font-board text-sm font-semibold uppercase sm:text-base">{line.name}</span>
            <span className="hidden sm:contents">
              <FlapWord text={line.platform} label="" size="sm" />
            </span>
            <FlapWord text={STATUSES[(tick + index) % STATUSES.length]} label="" size="sm" tone="go" />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A track running the width of the page, with the train passing along it. */
function Track() {
  return (
    <div aria-hidden="true" className="relative my-14 h-16 overflow-hidden sm:h-20">
      <div className="absolute inset-x-0 bottom-2 h-1.5 rounded-full bg-ink/80" />
      <div className="absolute inset-x-0 bottom-0 h-1 [background:repeating-linear-gradient(90deg,var(--hairline)_0_10px,transparent_10px_22px)]" />
      <div className="landing-train absolute inset-x-0 bottom-3">
        <LongTrainIcon className="h-12 w-[21rem] sm:h-16 sm:w-[28rem]" />
      </div>
    </div>
  );
}

const primary = 'btn-primary px-6';
const secondary = 'btn-quiet px-6';

/** What Departures is, for visitors who haven't logged in yet. No event data: the assignment keeps events behind login. */
export function LandingPage() {
  usePageTitle();
  return (
    <>
      <section aria-labelledby="landing-title" className="grid items-center gap-10 pt-2 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:pt-8">
        <div>
          <FlapWord text="NOW BOARDING" label="" className="mb-6" />
          <h1
            id="landing-title"
            className="font-board text-5xl font-semibold uppercase leading-[0.92] [font-stretch:75%] sm:text-7xl"
          >
            Your next event leaves from here
          </h1>
          <p className="mt-6 max-w-[46ch] text-lg text-muted">
            Gigs, talks, matches and plays, all on one board. Find something you like, grab your seats, and you&apos;re
            sorted. Your ticket comes with a QR code you can print or keep on your phone.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/register" className={primary}>
              Create an account
            </Link>
            <Link to="/login" className={secondary}>
              Log in
            </Link>
          </div>
        </div>
        <DeparturesBoard />
      </section>

      <Track />

      <section aria-labelledby="how-title">
        <h2 id="how-title" className="font-board text-2xl font-semibold sm:text-3xl">
          How it works
        </h2>
        <ol aria-label="How it works" className="mt-6 grid gap-4 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title} className="grid grid-cols-[auto_minmax(0,1fr)] gap-4 rounded-lg bg-ticket-paper p-5 text-ticket-ink [color-scheme:light]">
              <span aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-full bg-ticket-ink font-board text-lg font-semibold text-white">
                {index + 1}
              </span>
              <div>
                <h3 className="font-board text-lg font-semibold">{step.title}</h3>
                <p className="mt-1 text-sm text-ticket-ink/75">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="lines-title" className="mt-16">
        <h2 id="lines-title" className="font-board text-2xl font-semibold sm:text-3xl">
          What&apos;s on
        </h2>
        <ul aria-label="The four lines" className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {LINES.map((line) => (
            <li key={line.category} className={`rounded-lg p-5 text-ticket-ink ${ticketColour[line.category]}`}>
              <div className="flex items-center justify-between">
                <RouteBullet category={line.category} />
                <span className="font-board text-xs font-semibold">Platform {line.platform}</span>
              </div>
              <h3 className="mt-4 font-board text-xl font-semibold">{line.name}</h3>
              <p className="mt-1 text-sm">{line.about}</p>
            </li>
          ))}
        </ul>
      </section>

      <section
        aria-labelledby="board-title"
        className="mt-16 grid overflow-hidden rounded-lg bg-ticket-paper text-ticket-ink [color-scheme:light] sm:grid-cols-[minmax(0,1fr)_14rem] sm:ticket-notch sm:[--tear:calc(100%-14rem)]"
      >
        <div className="p-6 sm:p-8">
          <h2 id="board-title" className="font-board text-2xl font-semibold sm:text-3xl">
            Ready to board?
          </h2>
          <p className="mt-2 max-w-[52ch] text-ticket-ink/75">
            It costs nothing to book here. If an event has a ticket price, you pay the organiser on their own site, not us.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 border-t-2 border-dashed border-ticket-ink/30 p-6 sm:flex-col sm:items-stretch sm:justify-center sm:border-l-2 sm:border-t-0">
          <Link to="/register" className="btn bg-ticket-action text-white">
            Create an account
          </Link>
          <Link to="/login" className="btn border-2 border-ticket-ink">
            Log in
          </Link>
        </div>
      </section>
    </>
  );
}
