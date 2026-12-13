import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api } from '../api/client';
import type { BookingWithAttendee, EventInput, TicketEvent } from '../api/types';
import { Avatar } from '../components/Avatar';
import { Board, EmptyBoard, ErrorBoard, LoadingBoard } from '../components/BoardStates';
import { EventFormModal } from '../components/EventFormModal';
import { FlapWord } from '../components/Flap';
import { Modal } from '../components/Modal';
import { RouteBullet } from '../components/RouteBullet';
import { useToast } from '../context/ToastContext';
import { boardDate, formatPrice, longDate } from '../utils/format';
import { usePageTitle } from '../hooks/usePageTitle';

type Dialog =
  | { kind: 'create' }
  | { kind: 'edit'; event: TicketEvent }
  | { kind: 'seats'; event: TicketEvent }
  | { kind: 'delete'; event: TicketEvent }
  | { kind: 'cancel'; event: TicketEvent }
  | { kind: 'bookings'; event: TicketEvent }
  | null;

/** Admin-only: add, edit, cancel and delete events, and add seats. */
export function AdminPage() {
  usePageTitle('Manage events');
  const toast = useToast();
  const [events, setEvents] = useState<TicketEvent[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setEvents(await api.listEvents());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load events.');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const close = () => setDialog(null);
  async function done(message: string) {
    toast.show(message);
    close();
    await load();
  }

  async function save(input: EventInput) {
    if (dialog?.kind === 'edit') {
      const { seatsAvailable: _seats, ...changes } = input;
      await api.updateEvent(dialog.event.id, changes);
      await done(`Saved ${input.name}`);
    } else {
      await api.createEvent(input);
      await done(`Added ${input.name}`);
    }
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-board text-3xl font-semibold sm:text-4xl">Manage events</h1>
          <p className="mt-1 text-muted">Everything that hasn&apos;t happened yet. Past events are kept, along with who booked them.</p>
        </div>
        <button type="button" className="btn-primary" onClick={() => setDialog({ kind: 'create' })}>
          Add event
        </button>
      </div>

      {error ? (
        <ErrorBoard message={error} onRetry={load} />
      ) : !events ? (
        <LoadingBoard />
      ) : events.length === 0 ? (
        <EmptyBoard>The board&apos;s empty. Add an event to get it started.</EmptyBoard>
      ) : (
        <Board
          columns={['Date', 'Event', 'Price', 'Seats', '']}
          template="md:grid-cols-[7.5rem_minmax(0,1fr)_6.5rem_5rem_18rem]"
        >
          {events.map((event) => {
            const date = boardDate(event.startsAt);
            return (
              <li
                key={event.id}
                className="grid gap-3 border-t border-hairline px-4 py-4 first:border-t-0 md:grid-cols-[7.5rem_minmax(0,1fr)_6.5rem_5rem_18rem] md:items-center md:gap-x-4"
              >
                <FlapWord text={date.day + date.month} label={`${date.day} ${date.month}`} />
                <div className="flex min-w-0 items-center gap-3">
                  <RouteBullet category={event.category} />
                  <div className="min-w-0">
                    <p className="truncate font-board text-[15px] font-semibold">{event.name}</p>
                    <p className="truncate text-sm text-muted">
                      {event.code} · {longDate(event.startsAt)} · {event.venue}
                    </p>
                  </div>
                </div>
                <span className="tabular font-board">{formatPrice(event.ticketPrice)}</span>
                <span className="tabular font-board">{event.seatsAvailable}</span>
                <div className="flex flex-wrap gap-2 md:justify-end">
                  <button type="button" className="btn-quiet min-h-9 px-3 text-sm" onClick={() => setDialog({ kind: 'bookings', event })}>
                    Bookings
                  </button>
                  <button type="button" className="btn-quiet min-h-9 px-3 text-sm" onClick={() => setDialog({ kind: 'edit', event })}>
                    Edit
                  </button>
                  <button type="button" className="btn-quiet min-h-9 px-3 text-sm" onClick={() => setDialog({ kind: 'seats', event })}>
                    Add seats
                  </button>
                  <button
                    type="button"
                    className="btn-quiet min-h-9 px-3 text-sm text-stop-text"
                    onClick={() => setDialog({ kind: 'cancel', event })}
                  >
                    Cancel event
                  </button>
                  <button
                    type="button"
                    className="btn-quiet min-h-9 px-3 text-sm text-stop-text"
                    onClick={() => setDialog({ kind: 'delete', event })}
                  >
                    Delete
                  </button>
                </div>
              </li>
            );
          })}
        </Board>
      )}

      {(dialog?.kind === 'create' || dialog?.kind === 'edit') && (
        <EventFormModal event={dialog.kind === 'edit' ? dialog.event : undefined} onSave={save} onClose={close} />
      )}
      {dialog?.kind === 'seats' && (
        <AddSeatsModal
          event={dialog.event}
          onClose={close}
          onSave={async (seats) => {
            await api.addSeats(dialog.event.id, seats);
            await done(`Added ${seats} seats to ${dialog.event.name}`);
          }}
        />
      )}
      {dialog?.kind === 'bookings' && <AttendeesModal event={dialog.event} onClose={close} />}
      {dialog?.kind === 'cancel' && (
        <CancelEventModal
          event={dialog.event}
          onClose={close}
          onConfirm={async () => {
            await api.cancelEvent(dialog.event.id);
            await done(`Cancelled ${dialog.event.name}`);
          }}
        />
      )}
      {dialog?.kind === 'delete' && (
        <DeleteModal
          event={dialog.event}
          onClose={close}
          onConfirm={async () => {
            await api.deleteEvent(dialog.event.id);
            await done(`Deleted ${dialog.event.name}`);
          }}
        />
      )}
    </>
  );
}

function AddSeatsModal(props: { event: TicketEvent; onSave: (seats: number) => Promise<void>; onClose: () => void }) {
  const [seats, setSeats] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const value = Number(seats);
    if (!Number.isInteger(value) || value < 1) return setError('Add a whole number of seats, 1 or more.');
    setPending(true);
    try {
      await props.onSave(value);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add seats.');
      setPending(false);
    }
  }

  return (
    <Modal title="Add seats" tone="platform" onClose={props.onClose}>
      <form onSubmit={submit} className="space-y-4">
        <p>
          <span className="font-semibold">{props.event.name}</span>{' '}
          <span className="text-muted">has {props.event.seatsAvailable} seats available.</span>
        </p>
        <label className="block">
          <span className="label">Seats to add</span>
          <input inputMode="numeric" className="field" value={seats} onChange={(e) => setSeats(e.target.value)} placeholder="50" />
        </label>
        {error && (
          <p role="alert" className="text-stop-text">
            {error}
          </p>
        )}
        <button type="submit" className="btn-primary" disabled={pending}>
          {pending ? 'Adding…' : 'Add seats'}
        </button>
      </form>
    </Modal>
  );
}

function CancelEventModal(props: { event: TicketEvent; onConfirm: () => Promise<void>; onClose: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function confirm() {
    setPending(true);
    try {
      await props.onConfirm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not cancel the event.');
      setPending(false);
    }
  }

  return (
    <Modal title="Cancel this event?" tone="stop" onClose={props.onClose}>
      <p className="mb-5 text-muted">
        <span className="font-semibold text-ink">{props.event.name}</span> will come off the board and every booking for it
        will be cancelled. Everyone who booked gets a notification. This can&apos;t be undone.
      </p>
      {error && (
        <p role="alert" className="mb-4 text-stop-text">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn-danger" onClick={confirm} disabled={pending}>
          {pending ? 'Cancelling…' : 'Cancel event'}
        </button>
        <button type="button" className="btn-quiet" onClick={props.onClose}>
          Keep event
        </button>
      </div>
    </Modal>
  );
}

function DeleteModal(props: { event: TicketEvent; onConfirm: () => Promise<void>; onClose: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function confirm() {
    setPending(true);
    try {
      await props.onConfirm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete the event.');
      setPending(false);
    }
  }

  return (
    <Modal title="Delete this event?" tone="stop" onClose={props.onClose}>
      <p className="mb-5 text-muted">
        <span className="font-semibold text-ink">{props.event.name}</span> will be removed from the board. Events that already
        have bookings can't be deleted, so their booking records are kept.
      </p>
      {error && (
        <p role="alert" className="mb-4 text-stop-text">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn-danger" onClick={confirm} disabled={pending}>
          {pending ? 'Deleting…' : 'Delete event'}
        </button>
        <button type="button" className="btn-quiet" onClick={props.onClose}>
          Keep event
        </button>
      </div>
    </Modal>
  );
}

/** Who booked an event: each person's photo, name, email, tickets and whether the booking stands. */
function AttendeesModal(props: { event: TicketEvent; onClose: () => void }) {
  const [bookings, setBookings] = useState<BookingWithAttendee[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .eventBookings(props.event.id)
      .then(setBookings)
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load the bookings.'));
  }, [props.event.id]);

  const confirmedTickets = bookings?.filter((b) => b.status === 'CONFIRMED').reduce((sum, b) => sum + b.tickets, 0) ?? 0;

  return (
    <Modal title={`Bookings for ${props.event.name}`} tone="platform" onClose={props.onClose}>
      {error ? (
        <p role="alert" className="text-stop-text">
          {error}
        </p>
      ) : !bookings ? (
        <p role="status" className="text-muted">
          Loading bookings…
        </p>
      ) : bookings.length === 0 ? (
        <p className="text-muted">Nobody has booked this event yet.</p>
      ) : (
        <>
          <p className="mb-3 font-board text-sm font-semibold">
            {confirmedTickets} {confirmedTickets === 1 ? 'ticket' : 'tickets'} confirmed
          </p>
          <ul className="grid max-h-[60vh] gap-2 overflow-y-auto">
            {bookings.map((booking) => (
              <li key={booking.id} className="flex items-center gap-3 rounded-md border border-hairline p-3">
                <Avatar name={booking.user.name} avatar={booking.user.avatar} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{booking.user.name}</p>
                  <p className="truncate text-sm text-muted">{booking.user.email}</p>
                </div>
                <div className="text-right font-board text-sm">
                  <p className="tabular font-semibold">
                    {booking.tickets} × {formatPrice(booking.totalPrice / booking.tickets)}
                  </p>
                  {booking.status === 'CANCELLED' ? (
                    <p className="text-stop-text">Cancelled</p>
                  ) : (
                    <p className="text-go-text">Confirmed</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </Modal>
  );
}
