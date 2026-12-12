import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Modal } from './Modal';

function renderDialog(onClose = vi.fn()) {
  render(
    <>
      <button type="button">Behind the dialog</button>
      <Modal title="Book tickets" onClose={onClose}>
        <input aria-label="Tickets" />
        <button type="button">Confirm</button>
      </Modal>
    </>,
  );
  return onClose;
}

describe('Modal', () => {
  it('focuses the first control and keeps Tab inside the dialog', async () => {
    renderDialog();
    expect(screen.getByLabelText('Tickets')).toHaveFocus();

    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Confirm' })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(screen.getByRole('button', { name: 'Confirm' })).toHaveFocus();
  });

  it('wraps from the last control back to the first', async () => {
    renderDialog();
    screen.getByRole('button', { name: 'Confirm' }).focus();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
    await userEvent.tab({ shift: true }); // Close is first, so Shift+Tab wraps to the last control
    expect(screen.getByRole('button', { name: 'Confirm' })).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Behind the dialog' })).not.toHaveFocus();
  });

  it('skips disabled controls when choosing what to focus first', () => {
    render(
      <Modal title="Book tickets" onClose={vi.fn()}>
        <button type="button" disabled>
          Fewer
        </button>
        <button type="button">More</button>
      </Modal>,
    );
    expect(screen.getByRole('button', { name: 'More' })).toHaveFocus();
  });

  it('closes on Escape', async () => {
    const onClose = renderDialog();
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });
});
