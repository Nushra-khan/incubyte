import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { makeEvent } from '../test/fixtures';
import { BookingModal } from './BookingModal';

function renderModal(seatsAvailable = 3, onConfirm = vi.fn().mockResolvedValue(undefined)) {
  render(<BookingModal event={makeEvent({ seatsAvailable })} onConfirm={onConfirm} onClose={vi.fn()} />);
  return { onConfirm };
}

describe('BookingModal', () => {
  it('starts at 1 ticket and shows the total', () => {
    renderModal();
    expect(screen.getByLabelText('Tickets: 1')).toBeInTheDocument();
    expect(screen.getByText('₹1,200')).toBeInTheDocument();
  });

  it('updates the total as the quantity changes', async () => {
    renderModal();
    await userEvent.click(screen.getByRole('button', { name: 'Add a ticket' }));
    expect(screen.getByLabelText('Tickets: 2')).toBeInTheDocument();
    expect(screen.getByText('₹2,400')).toBeInTheDocument();
  });

  it('cannot go below 1 or above the seats available', async () => {
    renderModal(2);
    expect(screen.getByRole('button', { name: 'Remove a ticket' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Add a ticket' }));
    expect(screen.getByRole('button', { name: 'Add a ticket' })).toBeDisabled();
  });

  it('says how many tickets can be booked', () => {
    renderModal(3);
    expect(screen.getByText('3 seats left')).toBeInTheDocument();
  });

  it('books the chosen number of tickets', async () => {
    const { onConfirm } = renderModal();
    await userEvent.click(screen.getByRole('button', { name: 'Add a ticket' }));
    await userEvent.click(screen.getByRole('button', { name: 'Book 2 tickets' }));
    expect(onConfirm).toHaveBeenCalledWith(2);
  });

  it('shows the server error if booking fails', async () => {
    const onConfirm = vi.fn().mockRejectedValue(new Error('Only 1 seat is left. Choose 1 or fewer.'));
    renderModal(3, onConfirm);
    await userEvent.click(screen.getByRole('button', { name: 'Book 1 ticket' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Only 1 seat is left');
  });
});
