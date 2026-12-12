import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { api } from '../api/client';
import type { BookingWithEvent, User } from '../api/types';
import { Avatar } from '../components/Avatar';
import { ErrorBoard, LoadingBoard } from '../components/BoardStates';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useNow } from '../hooks/useNow';
import { splitBookings } from '../utils/departures';
import { formatPrice } from '../utils/format';
import { photoToAvatar } from '../utils/image';

function memberSince(iso?: string): string | null {
  if (!iso) return null;
  return `Member since ${new Date(iso).toLocaleString('en-GB', { month: 'long', year: 'numeric' })}`;
}

/** Your profile: photo, name, account details and what you have booked. */
export function ProfilePage() {
  const { updateUser } = useAuth();
  const toast = useToast();
  const now = useNow();
  const [profile, setProfile] = useState<User | null>(null);
  const [bookings, setBookings] = useState<BookingWithEvent[] | null>(null);
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  async function load() {
    setError(null);
    try {
      const [me, mine] = await Promise.all([api.myProfile(), api.myBookings()]);
      setProfile(me);
      setName(me.name);
      setBookings(mine);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load your profile.');
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function save(changes: { name?: string; avatar?: string | null }, message: string) {
    setPending(true);
    setFormError(null);
    try {
      const updated = await api.updateProfile(changes);
      setProfile(updated);
      setName(updated.name);
      updateUser(updated);
      toast.show(message, 'success');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save your profile.');
    } finally {
      setPending(false);
    }
  }

  async function choosePhoto(file: File | undefined) {
    if (!file) return;
    try {
      await save({ avatar: await photoToAvatar(file) }, 'Photo updated');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not use that photo.');
    } finally {
      if (fileInput.current) fileInput.current.value = '';
    }
  }

  function saveName(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setFormError('Name is required.');
    void save({ name: name.trim() }, 'Name saved');
  }

  if (error) return <ErrorBoard message={error} onRetry={load} />;
  if (!profile || !bookings) return <LoadingBoard label="Loading your profile…" />;

  const confirmed = bookings.filter((b) => b.status === 'CONFIRMED');
  const { upcoming } = splitBookings(bookings, now);
  const stats = [
    { label: 'Upcoming trips', value: String(upcoming.length) },
    { label: 'Tickets booked', value: String(confirmed.reduce((sum, b) => sum + b.tickets, 0)) },
    { label: 'Total spent', value: formatPrice(confirmed.reduce((sum, b) => sum + b.totalPrice, 0)) },
  ];

  return (
    <>
      <h1 className="mb-6 font-board text-4xl font-semibold uppercase leading-none [font-stretch:75%] sm:text-6xl">
        Your profile
      </h1>

      <section
        aria-label="Profile"
        className="grid overflow-hidden rounded-lg bg-ticket-paper text-ticket-ink shadow-[0_14px_32px_-20px_rgba(0,0,0,0.6)] [color-scheme:light] md:grid-cols-[minmax(0,1fr)_15rem] md:ticket-notch md:[--tear:calc(100%-15rem)]"
      >
        <div className="grid gap-6 p-6 sm:grid-cols-[auto_minmax(0,1fr)] sm:p-8">
          <div className="grid justify-items-center gap-3">
            <Avatar name={profile.name} avatar={profile.avatar} size="lg" />
            <input
              ref={fileInput}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              id="profile-photo"
              onChange={(e) => void choosePhoto(e.target.files?.[0])}
            />
            <label
              htmlFor="profile-photo"
              className="btn min-h-9 cursor-pointer border-2 border-ticket-ink px-3 text-sm has-[:focus-visible]:outline"
            >
              {profile.avatar ? 'Change photo' : 'Add photo'}
            </label>
            {profile.avatar && (
              <button
                type="button"
                className="text-sm font-semibold underline underline-offset-4"
                disabled={pending}
                onClick={() => void save({ avatar: null }, 'Photo removed')}
              >
                Remove photo
              </button>
            )}
          </div>

          <div className="min-w-0">
            <form onSubmit={saveName} className="flex flex-wrap items-end gap-3">
              <label className="min-w-0 flex-1">
                <span className="mb-1 block font-board text-[11px] font-semibold uppercase tracking-wide">Name</span>
                <input
                  className="block min-h-11 w-full rounded-sm border-2 border-ticket-ink bg-[#f3f2ef] px-3 font-board text-ticket-ink"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={100}
                />
              </label>
              <button type="submit" className="btn bg-ticket-action text-white" disabled={pending || name.trim() === profile.name}>
                Save name
              </button>
            </form>
            <dl className="mt-5 grid gap-3 font-board text-sm">
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-ticket-ink/60">Email</dt>
                <dd>{profile.email}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-ticket-ink/60">Account</dt>
                <dd>
                  <span className="rounded-full bg-ticket-ink px-2 py-0.5 text-xs font-semibold text-white">
                    {profile.role === 'ADMIN' ? 'Admin' : 'Traveller'}
                  </span>
                </dd>
              </div>
            </dl>
            {memberSince(profile.createdAt) && <p className="mt-4 text-sm text-ticket-ink/70">{memberSince(profile.createdAt)}</p>}
            {formError && (
              <p role="alert" className="mt-3 rounded-sm bg-ticket-ink px-3 py-2 text-sm font-semibold text-white">
                {formError}
              </p>
            )}
          </div>
        </div>

        <div className="grid content-center gap-4 border-t-2 border-dashed border-ticket-ink/30 p-6 md:border-l-2 md:border-t-0">
          {stats.map((stat) => (
            <div key={stat.label}>
              <p className="font-board text-[11px] font-semibold uppercase tracking-wide text-ticket-ink/60">{stat.label}</p>
              <p className="tabular font-board text-3xl font-semibold">{stat.value}</p>
            </div>
          ))}
          <Link to="/bookings" className="font-board text-sm font-semibold underline underline-offset-4">
            See my bookings
          </Link>
        </div>
      </section>

      <ChangePasswordForm />
    </>
  );
}

/** Change your password: current one, then the new one twice so a typo can't lock you out. */
function ChangePasswordForm() {
  const toast = useToast();
  const [form, setForm] = useState({ current: '', next: '', repeat: '' });
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (form.next.length < 8) return setError('Password must be at least 8 characters.');
    if (form.next !== form.repeat) return setError('The new passwords do not match.');
    setPending(true);
    setError(null);
    try {
      await api.changePassword({ currentPassword: form.current, newPassword: form.next });
      setForm({ current: '', next: '', repeat: '' });
      toast.show('Password changed', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not change your password.');
    } finally {
      setPending(false);
    }
  }

  const field = 'block min-h-11 w-full rounded-md border border-hairline bg-panel px-3 text-ink';
  return (
    <section aria-labelledby="password-title" className="mt-8 max-w-xl rounded-lg border border-hairline p-6">
      <h2 id="password-title" className="mb-4 font-board text-lg font-semibold">
        Change password
      </h2>
      <form onSubmit={submit} className="grid gap-4" noValidate>
        <label>
          <span className="label">Current password</span>
          <input type="password" autoComplete="current-password" className={field} value={form.current} onChange={set('current')} />
        </label>
        <label>
          <span className="label">New password</span>
          <input type="password" autoComplete="new-password" className={field} value={form.next} onChange={set('next')} />
        </label>
        <label>
          <span className="label">Repeat new password</span>
          <input type="password" autoComplete="new-password" className={field} value={form.repeat} onChange={set('repeat')} />
        </label>
        {error && (
          <p role="alert" className="text-sm text-stop-text">
            {error}
          </p>
        )}
        <div>
          <button type="submit" className="btn-primary" disabled={pending || !form.current || !form.next}>
            {pending ? 'Changing…' : 'Change password'}
          </button>
        </div>
      </form>
    </section>
  );
}
