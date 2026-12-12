import { useState, type FormEvent } from 'react';
import { ApiError } from '../api/client';
import type { EventCategory, EventInput, TicketEvent } from '../api/types';
import { CATEGORIES, categoryName, paiseToRupees, rupeesToPaise } from '../utils/format';
import { FlapWord } from './Flap';
import { Modal } from './Modal';

interface EventFormModalProps {
  /** The event being edited, or undefined to create a new one. */
  event?: TicketEvent;
  onSave: (input: EventInput) => Promise<void>;
  onClose: () => void;
}

/** ISO string -> value for <input type="datetime-local"> in the viewer's time zone. */
function toLocalInput(iso: string): string {
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Create or edit an event. Seats can only be set when creating; afterwards they change through Add seats. */
export function EventFormModal({ event, onSave, onClose }: EventFormModalProps) {
  const editing = Boolean(event);
  const [form, setForm] = useState({
    code: event?.code ?? '',
    name: event?.name ?? '',
    venue: event?.venue ?? '',
    category: (event?.category ?? 'CONCERT') as EventCategory,
    startsAt: event ? toLocalInput(event.startsAt) : '',
    price: event ? paiseToRupees(event.ticketPrice) : '',
    seats: event ? String(event.seatsAvailable) : '',
    organiserUrl: event?.organiserUrl ?? '',
    description: event?.description ?? '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    const ticketPrice = rupeesToPaise(form.price);
    const seatsAvailable = Number(form.seats);
    const local: Record<string, string> = {};
    if (Number.isNaN(ticketPrice)) local.ticketPrice = 'Enter a price in rupees, like 1200 or 499.50.';
    if (!editing && (!Number.isInteger(seatsAvailable) || seatsAvailable < 0 || form.seats === ''))
      local.seatsAvailable = 'Seats must be a whole number, 0 or more.';
    if (!form.startsAt) local.startsAt = 'Choose a date and time.';
    if (Object.keys(local).length) return setErrors(local);

    setPending(true);
    setErrors({});
    try {
      await onSave({
        code: form.code,
        name: form.name,
        venue: form.venue,
        category: form.category,
        startsAt: new Date(form.startsAt).toISOString(),
        ticketPrice,
        seatsAvailable,
        // An empty box clears the link.
        organiserUrl: form.organiserUrl.trim() || null,
        description: form.description.trim() || null,
      });
    } catch (err) {
      if (err instanceof ApiError && err.details.length) {
        setErrors(Object.fromEntries(err.details.map((d) => [d.field, d.message])));
      } else if (err instanceof ApiError && err.code === 'EVENT_CODE_TAKEN') {
        setErrors({ code: err.message });
      } else {
        setErrors({ form: err instanceof Error ? err.message : 'Could not save the event.' });
      }
      setPending(false);
    }
  }

  const error = (field: string) =>
    errors[field] && <p className="mt-1 text-sm text-stop-text">{errors[field]}</p>;

  return (
    <Modal title={editing ? 'Edit event' : 'New event'} tone="platform" onClose={onClose}>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
        <div className="sm:col-span-1">
          <label htmlFor="ev-event-code" className="label">Event code</label>
          <input id="ev-event-code" className="field font-board uppercase" value={form.code} onChange={set('code')} placeholder="CNC-ROCK" required />
          {form.code && <FlapWord text={form.code.toUpperCase().slice(0, 12)} size="sm" label="" className="mt-2" />}
          {error('code')}
        </div>
        <div>
          <label htmlFor="ev-category" className="label">Category</label>
          <select id="ev-category" className="field" value={form.category} onChange={set('category')}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {categoryName(c)}
              </option>
            ))}
          </select>
          {error('category')}
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="ev-name" className="label">Name</label>
          <input id="ev-name" className="field" value={form.name} onChange={set('name')} required />
          {error('name')}
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="ev-venue" className="label">Venue</label>
          <input id="ev-venue" className="field" value={form.venue} onChange={set('venue')} required />
          {error('venue')}
        </div>
        <div>
          <label htmlFor="ev-date-and-time" className="label">Date and time</label>
          <input id="ev-date-and-time" type="datetime-local" className="field" value={form.startsAt} onChange={set('startsAt')} required />
          {error('startsAt')}
        </div>
        <div>
          <label htmlFor="ev-ticket-price" className="label">Ticket price (₹)</label>
          <input id="ev-ticket-price" inputMode="decimal" className="field" value={form.price} onChange={set('price')} placeholder="1200" required />
          {error('ticketPrice')}
        </div>
        <div>
          <label htmlFor="ev-seats-available" className="label">Seats available</label>
          <input id="ev-seats-available"
            inputMode="numeric"
            className="field"
            value={form.seats}
            onChange={set('seats')}
            disabled={editing}
            required={!editing}
          />
          {editing && <p className="mt-1 text-sm text-muted">Use Add seats to change this.</p>}
          {error('seatsAvailable')}
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="ev-description" className="label">Description (optional)</label>
          <textarea
            id="ev-description"
            className="field min-h-24 py-2"
            value={form.description}
            onChange={set('description')}
            maxLength={2000}
            placeholder="What to expect, timings, age limits…"
          />
          {error('description')}
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="ev-organiser-url" className="label">Organiser's site (optional)</label>
          <input
            id="ev-organiser-url"
            type="url"
            inputMode="url"
            className="field"
            value={form.organiserUrl}
            onChange={set('organiserUrl')}
            placeholder="https://organiser.example/tickets"
          />
          <p className="mt-1 text-sm text-muted">Shown on the ticket so people can see details or pay on the organiser's own page.</p>
          {error('organiserUrl')}
        </div>
        {errors.form && (
          <p role="alert" className="text-stop-text sm:col-span-2">
            {errors.form}
          </p>
        )}
        <div className="flex gap-3 sm:col-span-2">
          <button type="submit" className="btn-primary" disabled={pending}>
            {pending ? 'Saving…' : editing ? 'Save changes' : 'Add event'}
          </button>
          <button type="button" className="btn-quiet" onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </Modal>
  );
}
