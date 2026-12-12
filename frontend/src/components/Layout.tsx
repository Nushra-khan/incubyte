import { Link, NavLink, Outlet } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../hooks/useTheme';
import { Avatar } from './Avatar';
import { Footer } from './Footer';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-3 py-2 text-sm font-semibold ${isActive ? 'bg-panel text-ink shadow-[inset_0_-3px_0_var(--signal)]' : 'text-muted hover:text-ink'}`;

export function Layout() {
  const { user, isAdmin, logout } = useAuth();
  const { theme, toggle } = useTheme();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-hairline print:hidden">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link to="/" className="flex items-center gap-2" aria-label="Departures, event tickets, home">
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
            <button type="button" className="btn-quiet min-h-9 px-3 text-sm" onClick={toggle}>
              {theme === 'dark' ? 'Day board' : 'Night board'}
            </button>
            {user && (
              <>
                <NavLink
                  to="/profile"
                  className={({ isActive }) =>
                    `flex items-center gap-2 rounded-full py-1 pl-1 pr-3 text-sm font-semibold hover:bg-panel ${isActive ? 'bg-panel' : ''}`
                  }
                  aria-label={`Your profile, ${user.name}`}
                >
                  <Avatar name={user.name} avatar={user.avatar} firstName={user.firstName} lastName={user.lastName} size="sm" />
                  <span className="hidden max-w-[10rem] truncate sm:inline">{user.name}</span>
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
      <main className="mx-auto w-full max-w-[1240px] flex-1 px-4 py-6 sm:py-10">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
