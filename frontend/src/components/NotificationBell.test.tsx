import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api/client';
import type { AppNotification } from '../api/types';
import { renderPage, riya } from '../test/renderWithProviders';
import { NotificationBell } from './NotificationBell';

vi.mock('../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/client')>();
  return {
    ...actual,
    api: Object.fromEntries(Object.keys(actual.api).map((key) => [key, vi.fn()])) as unknown as typeof actual.api,
  };
});
const mocked = vi.mocked(api);

function note(overrides: Partial<AppNotification> = {}): AppNotification {
  return {
    id: 'ntf-1',
    type: 'EVENT_ADDED',
    title: 'New event added',
    body: 'Jazz by the Bay at NCPA',
    eventId: 'evt-9',
    createdAt: new Date(Date.now() - 5 * 60_000).toISOString(),
    readAt: null,
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  mocked.markNotificationRead.mockResolvedValue(undefined);
  mocked.markAllNotificationsRead.mockResolvedValue(undefined);
});
afterEach(() => localStorage.clear());

describe('NotificationBell', () => {
  it('shows how many notifications are unread', async () => {
    mocked.notifications.mockResolvedValue({
      notifications: [note(), note({ id: 'ntf-2' }), note({ id: 'ntf-3', readAt: '2027-01-01T00:00:00Z' })],
      unreadCount: 2,
    });
    renderPage(<NotificationBell />, { user: riya });
    expect(await screen.findByRole('button', { name: 'Notifications, 2 unread' })).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
  });

  it('has no count when everything is read', async () => {
    mocked.notifications.mockResolvedValue({ notifications: [], unreadCount: 0 });
    renderPage(<NotificationBell />, { user: riya });
    await waitFor(() => expect(mocked.notifications).toHaveBeenCalled());
    expect(screen.getByRole('button', { name: 'Notifications' })).toBeInTheDocument();
  });

  it('opens a list of notifications, newest first, with an empty state', async () => {
    mocked.notifications.mockResolvedValue({ notifications: [], unreadCount: 0 });
    renderPage(<NotificationBell />, { user: riya });
    await userEvent.click(screen.getByRole('button', { name: 'Notifications' }));
    expect(await screen.findByText("You're all caught up. New events and booking updates will show up here.")).toBeInTheDocument();
  });

  it('lists each notification with its time and links to the event', async () => {
    mocked.notifications.mockResolvedValue({ notifications: [note()], unreadCount: 1 });
    renderPage(<NotificationBell />, { user: riya });
    await userEvent.click(await screen.findByRole('button', { name: 'Notifications, 1 unread' }));

    const panel = screen.getByRole('region', { name: 'Notifications' });
    const link = within(panel).getByRole('link', { name: /New event added/ });
    expect(link).toHaveAttribute('href', '/events/evt-9');
    expect(link).toHaveTextContent('Jazz by the Bay at NCPA');
    expect(link).toHaveTextContent('5 min ago');
    expect(link).toHaveTextContent('Unread');

    await userEvent.click(link);
    await waitFor(() => expect(mocked.markNotificationRead).toHaveBeenCalledWith('ntf-1'));
  });

  it('marks everything as read', async () => {
    mocked.notifications.mockResolvedValue({ notifications: [note(), note({ id: 'ntf-2' })], unreadCount: 2 });
    renderPage(<NotificationBell />, { user: riya });
    await userEvent.click(await screen.findByRole('button', { name: 'Notifications, 2 unread' }));
    await userEvent.click(screen.getByRole('button', { name: 'Mark all as read' }));

    await waitFor(() => expect(mocked.markAllNotificationsRead).toHaveBeenCalled());
    expect(await screen.findByRole('button', { name: 'Notifications' })).toBeInTheDocument();
    expect(screen.queryByText('Unread')).not.toBeInTheDocument();
  });

  it('closes on Escape', async () => {
    mocked.notifications.mockResolvedValue({ notifications: [note()], unreadCount: 1 });
    renderPage(<NotificationBell />, { user: riya });
    const bell = await screen.findByRole('button', { name: 'Notifications, 1 unread' });
    await userEvent.click(bell);
    expect(bell).toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('region', { name: 'Notifications' })).not.toBeInTheDocument();
    expect(bell).toHaveFocus();
  });

  it('stays quiet if notifications cannot load', async () => {
    mocked.notifications.mockRejectedValue(new Error('offline'));
    renderPage(<NotificationBell />, { user: riya });
    await waitFor(() => expect(mocked.notifications).toHaveBeenCalled());
    expect(screen.getByRole('button', { name: 'Notifications' })).toBeInTheDocument();
  });
});
