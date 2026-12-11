import { useState, type FormEvent } from 'react';
import type { EventFilters } from '../api/types';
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

  return (
    <form onSubmit={submit} className="mb-6 rounded-xl border border-hairline bg-panel p-4" aria-label="Search events">
      <button
        type="button"
        className="btn-quiet w-full md:hidden"
        aria-expanded={open}
        aria-controls="event-filters"
        onClick={() => setOpen((o) => !o)}
      >
        {open ? 'Hide filters' : 'Filters'}
      </button>
      <div id="event-filters" className={`${open ? 'mt-4 block' : 'hidden'} md:mt-0 md:block`}>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_2fr_1.3fr_1.2fr_1.2fr_1fr_1fr]">
        <label>
          <span className="label">Event name</span>
          <input className="field" value={form.name} onChange={set('name')} placeholder="Rock night" />
        </label>
        <label>
          <span className="label">Venue</span>
          <input className="field" value={form.venue} onChange={set('venue')} placeholder="Mumbai" />
        </label>
        <label>
          <span className="label">Category</span>
          <select className="field" value={form.category} onChange={set('category')}>
            <option value="">Any</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {categoryName(c)}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="label">From</span>
          <input type="date" className="field" value={form.dateFrom} onChange={set('dateFrom')} />
        </label>
        <label>
          <span className="label">To</span>
          <input type="date" className="field" value={form.dateTo} onChange={set('dateTo')} />
        </label>
        <label>
          <span className="label">Min ₹</span>
          <input inputMode="decimal" className="field" value={form.minPrice} onChange={set('minPrice')} placeholder="0" />
        </label>
        <label>
          <span className="label">Max ₹</span>
          <input inputMode="decimal" className="field" value={form.maxPrice} onChange={set('maxPrice')} placeholder="5000" />
        </label>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="submit" className="btn-primary">
          Search
        </button>
        <button type="button" className="btn-quiet" onClick={clear}>
          Clear filters
        </button>
        {error && (
          <p role="alert" className="text-sm text-stop-text">
            {error}
          </p>
        )}
      </div>
      </div>
    </form>
  );
}
