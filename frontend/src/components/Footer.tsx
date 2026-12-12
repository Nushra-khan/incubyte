import { Link } from 'react-router';
import { useAuth } from '../context/AuthContext';

// One station per category, in the same ticket colours used across the site.
const STATIONS = [
  { name: 'Concerts', colour: 'bg-ticket-concert' },
  { name: 'Conferences', colour: 'bg-ticket-conference' },
  { name: 'Sports', colour: 'bg-ticket-sports' },
  { name: 'Theatre', colour: 'bg-ticket-theatre' },
];

const linkClass = 'text-sm text-muted underline-offset-4 hover:text-ink hover:underline';

/** The end of the line: a track with the four categories, quick links and the payment note. */
export function Footer() {
  const { user, isAdmin } = useAuth();
  const year = new Date().getFullYear();

  return (
    <footer className="mt-16 border-t border-hairline print:hidden">
      <div className="mx-auto max-w-[1240px] px-4 pb-8 pt-10">
        {/* The track: a line with a station for each category. */}
        <div aria-hidden="true" className="relative mb-10 h-6">
          <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-ink/80" />
          <div className="relative flex h-full items-center justify-between">
            {STATIONS.map((station) => (
              <span
                key={station.name}
                className={`h-6 w-6 rounded-full border-4 border-ink ${station.colour}`}
                title={station.name}
              />
            ))}
          </div>
        </div>

        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <div className="max-w-sm">
            <p className="font-board text-lg font-semibold">Departures</p>
            <p className="mt-2 text-sm text-muted">
              Seats for concerts, conferences, sports and theatre. Ticket payment, where needed, happens on each
              organiser's own site.
            </p>
          </div>

          <nav aria-label="Footer">
            <p className="mb-2 font-board text-sm font-semibold">Travel</p>
            <ul className="grid gap-1">
              <li>
                <Link to="/" className={linkClass}>
                  All events
                </Link>
              </li>
              {user ? (
                <>
                  <li>
                    <Link to="/bookings" className={linkClass}>
                      My bookings
                    </Link>
                  </li>
                  <li>
                    <Link to="/profile" className={linkClass}>
                      Your profile
                    </Link>
                  </li>
                  {isAdmin && (
                    <li>
                      <Link to="/admin" className={linkClass}>
                        Manage events
                      </Link>
                    </li>
                  )}
                </>
              ) : (
                <>
                  <li>
                    <Link to="/login" className={linkClass}>
                      Log in
                    </Link>
                  </li>
                  <li>
                    <Link to="/register" className={linkClass}>
                      Create an account
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </nav>

          <nav aria-label="Legal">
            <p className="mb-2 font-board text-sm font-semibold">Legal</p>
            <ul className="grid gap-1">
              <li>
                <Link to="/privacy" className={linkClass}>
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className={linkClass}>
                  Terms
                </Link>
              </li>
              <li>
                <Link to="/cookies" className={linkClass}>
                  Cookie Policy
                </Link>
              </li>
            </ul>
          </nav>

          <div>
            <p className="mb-2 font-board text-sm font-semibold">Lines</p>
            <ul className="grid gap-1">
              {STATIONS.map((station) => (
                <li key={station.name} className="flex items-center gap-2 text-sm text-muted">
                  <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${station.colour}`} />
                  {station.name}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <p className="mt-10 border-t border-dashed border-hairline pt-4 text-xs text-muted">
          © {year} Departures. Built as a test-driven development exercise.
        </p>
      </div>
    </footer>
  );
}
