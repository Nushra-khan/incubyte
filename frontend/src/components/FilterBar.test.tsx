import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FilterBar } from './FilterBar';

describe('FilterBar', () => {
  it('sends the filters with prices converted to paise', async () => {
    const onSearch = vi.fn();
    render(<FilterBar onSearch={onSearch} />);
    await userEvent.type(screen.getByLabelText('Event name'), ' rock ');
    await userEvent.selectOptions(screen.getByLabelText('Category'), 'SPORTS');
    await userEvent.type(screen.getByLabelText('Min ₹'), '500');
    await userEvent.type(screen.getByLabelText('Max ₹'), '2500');
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));

    expect(onSearch).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'rock', category: 'SPORTS', minPrice: '50000', maxPrice: '250000' }),
    );
  });

  it('turns a date range into whole local days', async () => {
    const onSearch = vi.fn();
    render(<FilterBar onSearch={onSearch} />);
    await userEvent.type(screen.getByLabelText('From'), '2027-02-01');
    await userEvent.type(screen.getByLabelText('To'), '2027-02-28');
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));

    const { dateFrom, dateTo } = onSearch.mock.calls[0][0];
    expect(new Date(dateFrom).getTime()).toBe(new Date('2027-02-01T00:00:00').getTime());
    expect(new Date(dateTo).getTime()).toBe(new Date('2027-02-28T23:59:59.999').getTime());
  });

  it('explains a reversed price range instead of searching', async () => {
    const onSearch = vi.fn();
    render(<FilterBar onSearch={onSearch} />);
    await userEvent.type(screen.getByLabelText('Min ₹'), '3000');
    await userEvent.type(screen.getByLabelText('Max ₹'), '100');
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));

    expect(screen.getByRole('alert')).toHaveTextContent('lowest price');
    expect(onSearch).not.toHaveBeenCalled();
  });

  it('rejects prices that are not numbers', async () => {
    const onSearch = vi.fn();
    render(<FilterBar onSearch={onSearch} />);
    await userEvent.type(screen.getByLabelText('Min ₹'), 'cheap');
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));
    expect(screen.getByRole('alert')).toHaveTextContent('numbers');
  });

  it('clears every filter', async () => {
    const onSearch = vi.fn();
    render(<FilterBar onSearch={onSearch} />);
    await userEvent.type(screen.getByLabelText('Venue'), 'Pune');
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));

    expect(screen.getByLabelText('Venue')).toHaveValue('');
    expect(onSearch).toHaveBeenLastCalledWith({});
  });
});

describe('FilterBar on small screens', () => {
  it('folds the filters behind a Filters button', async () => {
    render(<FilterBar onSearch={vi.fn()} />);
    const toggle = screen.getByRole('button', { name: 'Filters' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(toggle);
    expect(screen.getByRole('button', { name: 'Hide filters' })).toHaveAttribute('aria-expanded', 'true');
  });
});
