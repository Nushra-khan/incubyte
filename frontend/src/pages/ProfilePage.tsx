import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { api } from '../api/client';
import type { BookingWithEvent, ProfileChanges, User } from '../api/types';
import { Avatar } from '../components/Avatar';
import { ErrorBoard, LoadingBoard } from '../components/BoardStates';
import { Modal } from '../components/Modal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useNow } from '../hooks/useNow';
import { splitBookings } from '../utils/departures';
import { formatPrice } from '../utils/format';
import { photoToAvatar } from '../utils/image';
import { usePageTitle } from '../hooks/usePageTitle';

function memberSince(iso?: string): string | null {
  if (!iso) return null;
  return `Member since ${new Date(iso).toLocaleString('en-GB', { month: 'long', year: 'numeric' })}`;
}

// Paper panels keep the ticket look in both light and dark mode.
const paper = 'rounded-lg bg-ticket-paper text-ticket-ink shadow-[0_14px_32px_-20px_rgba(0,0,0,0.6)] [color-scheme:light]';
const fieldClass =
  'block min-h-11 w-full rounded-md border-2 border-ticket-ink/15 bg-[#f3f2ef] px-3 text-ticket-ink placeholder:text-ticket-ink/40 focus:border-ticket-action focus:outline-none';
const labelClass = 'mb-1 block text-sm font-semibold text-ticket-ink/70';
const saveButton = 'btn bg-ticket-action text-white disabled:opacity-40';

/** Your profile: photo and account on a ticket, then contact details and password. */
export function ProfilePage() {
  usePageTitle('Your profile');
  const { updateUser } = useAuth();
  const toast = useToast();
  const now = useNow();
  const [profile, setProfile] = useState<User | null>(null);
  const [bookings, setBookings] = useState<BookingWithEvent[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  async function load() {
    setError(null);
    try {
      const [me, mine] = await Promise.all([api.myProfile(), api.myBookings()]);
      setProfile(me);
      setBookings(mine);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load your profile.');
    }
  }

  useEffect(() => {
    void load();
  }, []);

  /** Saves changes, refreshes the header's copy of me and confirms. Throws so forms can show the error. */
  async function save(changes: ProfileChanges, message: string) {
    const updated = await api.updateProfile(changes);
    setProfile(updated);
    updateUser(updated);
    toast.show(message, 'success');
  }

  async function savePhoto(avatar: string | null, message: string) {
    setPending(true);
    setPhotoError(null);
    try {
      await save({ avatar }, message);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Could not save your photo.');
    } finally {
      setPending(false);
    }
  }

  async function choosePhoto(file: File | undefined) {
    if (!file) return;
    try {
      await savePhoto(await photoToAvatar(file), 'Photo updated');
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Could not use that photo.');
    } finally {
      if (fileInput.current) fileInput.current.value = '';
    }
  }

  if (error) return <ErrorBoard message={error} onRetry={load} />;
  if (!profile || !bookings) return <LoadingBoard label="Loading your profile…" />;

  const confirmed = bookings.filter((b) => b.status === 'CONFIRMED');
  const { upcoming } = splitBookings(bookings, now);
  const totalSpent = confirmed.reduce((sum, b) => sum + b.totalPrice, 0);
  const stats = [
    { label: 'Upcoming trips', value: String(upcoming.length) },
    { label: 'Tickets booked', value: String(confirmed.reduce((sum, b) => sum + b.tickets, 0)) },
    { label: 'Total spent', value: totalSpent === 0 ? '₹0' : formatPrice(totalSpent) },
  ];

  return (
    <>
      <h1 className="mb-6 font-board text-4xl font-semibold uppercase leading-none [font-stretch:75%] sm:text-6xl">
        Your profile
      </h1>

      <section
        aria-label="Profile"
        className={`grid overflow-hidden ${paper} md:grid-cols-[minmax(0,1fr)_15rem] md:ticket-notch md:[--tear:calc(100%-15rem)]`}
      >
        <div className="grid items-center gap-6 p-6 sm:grid-cols-[auto_minmax(0,1fr)] sm:p-8">
          <div className="grid justify-items-center gap-3">
            <Avatar
              name={profile.name}
              avatar={profile.avatar}
              firstName={profile.firstName}
              lastName={profile.lastName}
              size="lg"
            />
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
                onClick={() => void savePhoto(null, 'Photo removed')}
              >
                Remove photo
              </button>
            )}
          </div>

          <div className="min-w-0">
            <p className="font-board text-[11px] font-semibold uppercase tracking-wide text-ticket-ink/60">Passenger</p>
            <h2 className="break-words font-board text-3xl font-semibold leading-tight sm:text-4xl">{profile.name}</h2>
            <dl className="mt-4 grid gap-x-8 gap-y-3 font-board text-sm sm:grid-cols-2">
              <Detail label="Email">{profile.email}</Detail>
              <Detail label="Account">
                <span className="rounded-full bg-ticket-ink px-2 py-0.5 text-xs font-semibold text-white">
                  {profile.role === 'ADMIN' ? 'Admin' : 'Traveller'}
                </span>
              </Detail>
              {profile.socialHandle && <Detail label="Social">{profile.socialHandle}</Detail>}
            </dl>
            {memberSince(profile.createdAt) && <p className="mt-4 text-sm text-ticket-ink/70">{memberSince(profile.createdAt)}</p>}
            {photoError && (
              <p role="alert" className="mt-3 rounded-sm bg-ticket-ink px-3 py-2 text-sm font-semibold text-white">
                {photoError}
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

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <ContactDetailsForm key={profile.name + (profile.socialHandle ?? '') + (profile.address ?? '')} profile={profile} onSave={save} />
        <div className="grid gap-6">
          <ChangePasswordForm />
          {profile.role !== 'ADMIN' && <YourDataPanel />}
        </div>
      </div>
    </>
  );
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-semibold uppercase tracking-wide text-ticket-ink/60">{label}</dt>
      <dd className="break-words">{children}</dd>
    </div>
  );
}

/** A paper panel with a title row and a perforated line under it, like the ticket above. */
function Panel({ id, title, hint, children }: { id: string; title: string; hint: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className={paper}>
      <header className="border-b-2 border-dashed border-ticket-ink/20 px-6 py-4">
        <h2 id={id} className="font-board text-lg font-semibold">
          {title}
        </h2>
        <p className="text-sm text-ticket-ink/60">{hint}</p>
      </header>
      <div className="p-6">{children}</div>
    </section>
  );
}

type ContactFields = Required<Omit<ProfileChanges, 'avatar'>>;

/** Older accounts may have no first and last name yet, so start from the display name. */
function contactFieldsOf(profile: User): ContactFields {
  const [first = '', ...rest] = profile.name.trim().split(/\s+/);
  return {
    prefix: profile.prefix ?? '',
    firstName: profile.firstName ?? first,
    lastName: profile.lastName ?? (profile.firstName ? '' : rest.join(' ')),
    suffix: profile.suffix ?? '',
    socialHandle: profile.socialHandle ?? '',
    address: profile.address ?? '',
  };
}

function ContactDetailsForm({
  profile,
  onSave,
}: {
  profile: User;
  onSave: (changes: ProfileChanges, message: string) => Promise<void>;
}) {
  const initial = contactFieldsOf(profile);
  const [form, setForm] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const set = (key: keyof ContactFields) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const trimmed = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()])) as ContactFields;
  const preview = [trimmed.prefix, trimmed.firstName, trimmed.lastName, trimmed.suffix].filter(Boolean).join(' ');
  const changed = (Object.keys(form) as (keyof ContactFields)[]).some((key) => trimmed[key] !== initial[key]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!trimmed.firstName) return setError('First name is required.');
    if (/\s/.test(trimmed.socialHandle)) return setError('Social handle cannot contain spaces.');
    setPending(true);
    setError(null);
    try {
      await onSave(trimmed, 'Details saved');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your details.');
    } finally {
      setPending(false);
    }
  }

  return (
    <Panel id="contact-title" title="Contact details" hint="This is the name that goes on your tickets. Everything else here is optional.">
      <form onSubmit={submit} className="grid gap-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-[6rem_minmax(0,1fr)_minmax(0,1fr)_6rem]">
          <label>
            <span className={labelClass}>Prefix</span>
            <input className={fieldClass} list="name-prefixes" value={form.prefix} onChange={set('prefix')} maxLength={20} />
            <datalist id="name-prefixes">
              {['Mr', 'Ms', 'Mrs', 'Mx', 'Dr', 'Prof'].map((p) => (
                <option key={p} value={p} />
              ))}
            </datalist>
          </label>
          <label>
            <span className={labelClass}>First name</span>
            <input className={fieldClass} autoComplete="given-name" value={form.firstName} onChange={set('firstName')} maxLength={60} />
          </label>
          <label>
            <span className={labelClass}>Last name</span>
            <input className={fieldClass} autoComplete="family-name" value={form.lastName} onChange={set('lastName')} maxLength={60} />
          </label>
          <label>
            <span className={labelClass}>Suffix</span>
            <input className={fieldClass} placeholder="Jr, PhD" value={form.suffix} onChange={set('suffix')} maxLength={20} />
          </label>
        </div>

        <p className="text-sm text-ticket-ink/70">
          Shown as <span className="font-board font-semibold text-ticket-ink">{preview || '…'}</span>
        </p>

        <label>
          <span className={labelClass}>Social handle (optional)</span>
          <input
            className={fieldClass}
            placeholder="@yourname"
            value={form.socialHandle}
            onChange={set('socialHandle')}
            maxLength={100}
          />
        </label>
        <label>
          <span className={labelClass}>Address (optional)</span>
          <textarea
            className={`${fieldClass} min-h-24 py-2`}
            autoComplete="street-address"
            value={form.address}
            onChange={set('address')}
            maxLength={300}
            rows={3}
          />
        </label>

        {error && (
          <p role="alert" className="rounded-sm bg-ticket-ink px-3 py-2 text-sm font-semibold text-white">
            {error}
          </p>
        )}
        <div>
          <button type="submit" className={saveButton} disabled={pending || !changed}>
            {pending ? 'Saving…' : 'Save details'}
          </button>
        </div>
      </form>
    </Panel>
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

  return (
    <Panel id="password-title" title="Change password" hint="At least 8 characters, different from your current one.">
      <form onSubmit={submit} className="grid gap-4" noValidate>
        <label>
          <span className={labelClass}>Current password</span>
          <input type="password" autoComplete="current-password" className={fieldClass} value={form.current} onChange={set('current')} />
        </label>
        <label>
          <span className={labelClass}>New password</span>
          <input type="password" autoComplete="new-password" className={fieldClass} value={form.next} onChange={set('next')} />
        </label>
        <label>
          <span className={labelClass}>Repeat new password</span>
          <input type="password" autoComplete="new-password" className={fieldClass} value={form.repeat} onChange={set('repeat')} />
        </label>
        {error && (
          <p role="alert" className="rounded-sm bg-ticket-ink px-3 py-2 text-sm font-semibold text-white">
            {error}
          </p>
        )}
        <div>
          <button type="submit" className={saveButton} disabled={pending || !form.current || !form.next}>
            {pending ? 'Changing…' : 'Change password'}
          </button>
        </div>
      </form>
    </Panel>
  );
}

/** Your data: download everything stored about you, or delete the account. */
function YourDataPanel() {
  const { logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function download() {
    setDownloading(true);
    setError(null);
    try {
      const data = await api.exportMyData();
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'departures-my-data.json';
      link.click();
      URL.revokeObjectURL(url);
      toast.show('Downloaded. Check your downloads folder.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not download your data.');
    } finally {
      setDownloading(false);
    }
  }

  function deleted() {
    logout();
    toast.show('Your account is gone. Thanks for using Departures.', 'success');
    navigate('/login', { replace: true });
  }

  return (
    <Panel id="data-title" title="Your data" hint="Grab a copy of everything we have on you, or close your account for good.">
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn border-2 border-ticket-ink/80" onClick={() => void download()} disabled={downloading}>
          {downloading ? 'Preparing…' : 'Download my data'}
        </button>
        <button type="button" className="btn bg-stop text-on-stop hover:brightness-95" onClick={() => setConfirming(true)}>
          Delete account
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-3 rounded-sm bg-ticket-ink px-3 py-2 text-sm font-semibold text-white">
          {error}
        </p>
      )}
      {confirming && <DeleteAccountDialog onClose={() => setConfirming(false)} onDeleted={deleted} />}
    </Panel>
  );
}

function DeleteAccountDialog({ onClose, onDeleted }: { onClose: () => void; onDeleted: () => void }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!password) return setError('Enter your password to delete your account.');
    setPending(true);
    setError(null);
    try {
      await api.deleteAccount(password);
      onDeleted();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete your account.');
      setPending(false);
    }
  }

  return (
    <Modal title="Delete your account?" tone="stop" onClose={onClose}>
      <form onSubmit={submit} className="grid gap-4" noValidate>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>Your name, email, photo and contact details are wiped.</li>
          <li>Any upcoming bookings get cancelled, and those seats go back on sale.</li>
          <li>Past bookings stay in the history, but with your name taken off.</li>
          <li>There&apos;s no undo.</li>
        </ul>
        <label>
          <span className="label">Your password</span>
          <input
            type="password"
            className="field"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'delete-account-error' : undefined}
          />
        </label>
        {error && (
          <p id="delete-account-error" role="alert" className="text-sm text-stop-text">
            {error}
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          <button type="submit" className="btn-danger" disabled={pending}>
            {pending ? 'Deleting…' : 'Delete my account'}
          </button>
          <button type="button" className="btn-quiet" onClick={onClose}>
            Keep my account
          </button>
        </div>
      </form>
    </Modal>
  );
}
