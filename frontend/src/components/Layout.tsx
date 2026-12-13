import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../hooks/useTheme';
import { Avatar } from './Avatar';
import { Footer } from './Footer';
import { NotificationBell } from './NotificationBell';
import { playSound, setSoundEnabled, soundEnabled, soundFor } from '../utils/sound';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-3 py-2 text-sm font-semibold ${isActive ? 'bg-panel text-ink shadow-[inset_0_-3px_0_var(--signal)]' : 'text-muted hover:text-ink'}`;

export function Layout() {
  const { user, isAdmin, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const [sound, setSound] = useState(soundEnabled);

  // One listener for the whole app: every button and link clacks like a split-flap tile.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const kind = soundFor(event.target);
      if (kind) playSound(kind);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  function toggleSound() {
    setSoundEnabled(!sound);
    setSound(!sound);
  }

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-signal px-4 py-2 font-semibold text-on-signal focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to main content
      </a>
      <header className="border-b border-hairline print:hidden">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link to="/" className="flex items-center gap-2">
            {/* Logo: DEP on three violet split-flap tiles, clear on both the day and night boards. */}
            <span aria-hidden="true" className="flex gap-[2px]">
              {['D', 'E', 'P'].map((letter) => (
                <span
                  key={letter}
                  className="relative grid h-7 w-[1.35rem] place-items-center rounded-[3px] bg-ticket-action font-board text-sm font-bold text-white"
                >
                  {letter}
                  <span className="absolute inset-x-0 top-1/2 h-px bg-black/25" />
                </span>
              ))}
            </span>
            <span className="font-board text-sm font-semibold">Departures</span>
            <span className="sr-only">, home</span>
          </Link>
          {user && (
            <nav className="flex flex-wrap gap-1" aria-label="Main">
              <NavLink to="/" end className={linkClass}>
                Events
              </NavLink>
              <NavLink to="/bookings" className={linkClass}>
                My bookings
              </NavLink>
              {isAdmin && (
                <NavLink to="/admin" className={linkClass}>
                  Manage events
                </NavLink>
              )}
            </nav>
          )}
          <div className="ml-auto flex items-center gap-2">
            {user && <NotificationBell />}
            <button
              type="button"
              className="btn-quiet min-h-9 px-3 text-sm"
              onClick={toggleSound}
              aria-pressed={sound}
              title={sound ? 'Turn button sounds off' : 'Turn button sounds on'}
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
                {sound ? <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" /> : <path d="M17 9l5 6M22 9l-5 6" />}
              </svg>
              <span className="sr-only sm:not-sr-only">Sounds</span>
            </button>
            <button type="button" className="btn-quiet min-h-9 px-3 text-sm" onClick={toggle}>
              {theme === 'dark' ? 'Day board' : 'Night board'}
            </button>
            {!user && (
              <>
                <NavLink to="/login" className={linkClass}>
                  Log in
                </NavLink>
                <Link to="/register" className="btn-primary min-h-9 px-3 text-sm">
                  Sign up
                </Link>
              </>
            )}
            {user && (
              <>
                <NavLink
                  to="/profile"
                  className={({ isActive }) =>
                    `flex items-center gap-2 rounded-full py-1 pl-1 pr-3 text-sm font-semibold hover:bg-panel ${isActive ? 'bg-panel' : ''}`
                  }
                >
                  <span aria-hidden="true" className="contents">
                    <Avatar name={user.name} avatar={user.avatar} firstName={user.firstName} lastName={user.lastName} size="sm" />
                  </span>
                  <span className="sr-only">Your profile: </span>
                  <span className="sr-only max-w-[10rem] truncate sm:not-sr-only">{user.name}</span>
                  {isAdmin && (
                    <span className="hidden rounded-full bg-platform px-2 py-0.5 text-xs font-semibold text-on-platform sm:inline">
                      Admin
                    </span>
                  )}
                </NavLink>
                <button type="button" className="btn-quiet min-h-9 px-3 text-sm" onClick={logout}>
                  Log out
                </button>
              </>
            )}
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[1240px] flex-1 px-4 py-6 focus:outline-none sm:py-10">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
