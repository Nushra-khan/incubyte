import { useState, type FormEvent } from 'react';
import type { EventCategory, EventFilters } from '../api/types';
import { routeLetter, ticketColour } from '../utils/categoryStyle';
import { CATEGORIES, categoryName, rupeesToPaise } from '../utils/format';

interface FilterBarProps {
  onSearch: (filters: EventFilters) => void;
}

const empty = { name: '', venue: '', category: '', dateFrom: '', dateTo: '', minPrice: '', maxPrice: '' };

/**
 * Search by name, venue, category, date range and price range.
 * Dates are whole local days; prices are typed in rupees and sent in paise.
 */
export function FilterBar({ onSearch }: FilterBarProps) {
  const [form, setForm] = useState(empty);
  const [error, setError] = useState<string | null>(null);
  // On phones the filters start folded behind a "Filters" button so the board is visible first.
  const [open, setOpen] = useState(false);
  const set = (key: keyof typeof empty) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  function submit(e: FormEvent) {
    e.preventDefault();
    const minPrice = form.minPrice ? rupeesToPaise(form.minPrice) : undefined;
    const maxPrice = form.maxPrice ? rupeesToPaise(form.maxPrice) : undefined;
    if (Number.isNaN(minPrice) || Number.isNaN(maxPrice)) return setError('Prices must be numbers, like 1200.');
    if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice)
      return setError('The lowest price must not be more than the highest price.');
    if (form.dateFrom && form.dateTo && form.dateFrom > form.dateTo)
      return setError('The start date must be on or before the end date.');

    setError(null);
    onSearch({
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category as EventFilters['category'],
      dateFrom: form.dateFrom ? new Date(`${form.dateFrom}T00:00:00`).toISOString() : undefined,
      dateTo: form.dateTo ? new Date(`${form.dateTo}T23:59:59.999`).toISOString() : undefined,
      minPrice: minPrice !== undefined ? String(minPrice) : undefined,
      maxPrice: maxPrice !== undefined ? String(maxPrice) : undefined,
    });
  }

  function clear() {
    setForm(empty);
    setError(null);
    onSearch({});
  }

  const fieldClass =
    'block w-full min-h-11 rounded-sm border-2 border-ticket-ink bg-[#f3f2ef] px-3 font-board text-sm text-ticket-ink placeholder:text-ticket-ink/50 focus:bg-white focus:outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ticket-ink';
  const labelClass = 'mb-1 block font-board text-[11px] font-semibold uppercase tracking-wide';

  return (
    <form
      onSubmit={submit}
      className="relative mb-8 overflow-hidden rounded-md bg-ticket-paper text-ticket-ink [color-scheme:light] shadow-[0_14px_32px_-20px_rgba(0,0,0,0.6)] lg:grid lg:grid-cols-[minmax(0,1fr)_11rem] lg:ticket-notch lg:[--tear:calc(100%-11rem)]"
      aria-label="Search events"
    >
      <div className="relative p-4 pl-6 sm:p-5 sm:pl-7">
        <span aria-hidden="true" className="absolute inset-y-0 left-0 flex w-2 flex-col">
          <span className="flex-1 bg-ticket-concert" />
          <span className="flex-1 bg-ticket-conference" />
          <span className="flex-1 bg-ticket-sports" />
          <span className="flex-1 bg-ticket-theatre" />
        </span>
        <div className="flex items-center justify-between gap-3">
          <p className="font-board text-sm font-semibold uppercase tracking-wide">Find your ticket</p>
          <button
            type="button"
            className="btn min-h-9 border-2 border-ticket-ink px-3 text-sm md:hidden"
            aria-expanded={open}
            aria-controls="event-filters"
            onClick={() => setOpen((o) => !o)}
          >
            {open ? 'Hide filters' : 'Filters'}
          </button>
        </div>
        <div id="event-filters" className={`${open ? 'mt-4 block' : 'hidden'} md:mt-4 md:block`}>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_2fr_1.3fr_1.3fr_1fr_1fr]">
            <label>
              <span className={labelClass}>Event name</span>
              <input className={fieldClass} value={form.name} onChange={set('name')} placeholder="Rock night" />
            </label>
            <label>
              <span className={labelClass}>Venue</span>
              <input className={fieldClass} value={form.venue} onChange={set('venue')} placeholder="Mumbai" />
            </label>
            <label>
              <span className={labelClass}>From</span>
              <input type="date" className={fieldClass} value={form.dateFrom} onChange={set('dateFrom')} />
            </label>
            <label>
              <span className={labelClass}>To</span>
              <input type="date" className={fieldClass} value={form.dateTo} onChange={set('dateTo')} />
            </label>
            <label>
              <span className={labelClass}>Min ₹</span>
              <input inputMode="decimal" className={fieldClass} value={form.minPrice} onChange={set('minPrice')} placeholder="0" />
            </label>
            <label>
              <span className={labelClass}>Max ₹</span>
              <input inputMode="decimal" className={fieldClass} value={form.maxPrice} onChange={set('maxPrice')} placeholder="5000" />
            </label>
          </div>

          <fieldset className="mt-4">
            <legend className={labelClass}>Category</legend>
            <div className="flex flex-wrap gap-2">
              {[{ value: '', label: 'Any' }, ...CATEGORIES.map((c) => ({ value: c, label: categoryName(c) }))].map((option) => (
                <label
                  key={option.value || 'any'}
                  className="flex cursor-pointer items-center gap-2 rounded-full border-2 border-ticket-ink py-1 pl-1 pr-3 font-board text-xs font-semibold has-[:checked]:border-ticket-action has-[:checked]:bg-ticket-action has-[:checked]:text-white has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ticket-ink"
                >
                  <input
                    type="radio"
                    name="category"
                    value={option.value}
                    checked={form.category === option.value}
                    onChange={set('category')}
                    className="sr-only"
                  />
                  {option.value ? (
                    <span aria-hidden="true" className={`inline-grid h-6 w-6 place-items-center rounded-full border-2 border-ticket-ink text-ticket-ink ${ticketColour[option.value as EventCategory]}`}>
                      {routeLetter[option.value as EventCategory]}
                    </span>
                  ) : (
                    <span aria-hidden="true" className="inline-grid h-6 w-6 place-items-center rounded-full border-2 border-current">
                      ✱
                    </span>
                  )}
                  {option.label}
                </label>
              ))}
            </div>
          </fieldset>
          {error && (
            <p role="alert" className="mt-3 rounded-sm bg-ticket-ink px-3 py-2 text-sm font-semibold text-white">
              {error}
            </p>
          )}
        </div>
      </div>

      <div
        className={`${open ? 'flex' : 'hidden'} flex-col gap-2 border-t-2 border-dashed border-ticket-ink/70 p-4 md:flex lg:justify-center lg:border-l-2 lg:border-t-0`}
      >
        <span className="hidden font-board text-[11px] font-semibold uppercase tracking-wide lg:block">Admit one</span>
        <button type="submit" className="btn w-full bg-ticket-action text-white hover:brightness-110">
          Search
        </button>
        <button type="button" className="btn w-full border-2 border-ticket-ink" onClick={clear}>
          Clear filters
        </button>
        <span aria-hidden="true" className="barcode mt-1 hidden h-6 w-full lg:block" />
      </div>
    </form>
  );
}
