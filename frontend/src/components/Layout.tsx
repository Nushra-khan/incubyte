import { Link, NavLink, Outlet } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../hooks/useTheme';
import { FlapWord } from './Flap';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-3 py-2 text-sm font-semibold ${isActive ? 'bg-panel text-ink shadow-[inset_0_-3px_0_var(--signal)]' : 'text-muted hover:text-ink'}`;

export function Layout() {
  const { user, isAdmin, logout } = useAuth();
  const { theme, toggle } = useTheme();

  return (
    <div className="min-h-screen">
      <header className="border-b border-hairline">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link to="/" className="flex items-center gap-2" aria-label="Departures, event tickets, home">
            <FlapWord text="DEP" size="sm" label="" />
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
                <span className="hidden items-center gap-2 text-sm text-muted sm:inline-flex">
                  {isAdmin ? (
                    <span className="rounded-full bg-platform px-2 py-0.5 text-xs font-semibold text-on-platform">Admin</span>
                  ) : (
                    user.name
                  )}
                </span>
                <button type="button" className="btn-quiet min-h-9 px-3 text-sm" onClick={logout}>
                  Log out
                </button>
              </>
            )}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[1240px] px-4 py-6 sm:py-10">
        <Outlet />
      </main>
    </div>
  );
}
