import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api/client';
import type { AppNotification, NotificationType } from '../api/types';
import { useNow } from '../hooks/useNow';
import { timeAgo } from '../utils/format';

/** How often the bell checks for new notifications while the app is open. */
const POLL_MS = 60_000;

/** The status colour of each kind of notification, following "colour means status". */
const tone: Record<NotificationType, string> = {
  EVENT_ADDED: 'bg-signal',
  EVENT_UPDATED: 'bg-platform',
  EVENT_CANCELLED: 'bg-stop',
  BOOKING_CONFIRMED: 'bg-go',
  BOOKING_CANCELLED: 'bg-stop',
  ALMOST_SOLD_OUT: 'bg-hot',
  STARTING_SOON: 'bg-hot',
  ADMIN_BOOKING: 'bg-platform',
  ADMIN_CANCELLATION: 'bg-platform',
};

/** The bell in the top bar: an unread count, and a panel listing recent notifications. */
export function NotificationBell() {
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const now = useNow();
  const panelId = useId();
  const titleId = useId();
  const wrapper = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  const load = useCallback(async () => {
    try {
      const list = await api.notifications();
      setItems(list.notifications);
      setUnread(list.unreadCount);
    } catch {
      // The bell is a nice-to-have: if it can't load, the rest of the page carries on.
    }
  }, []);

  useEffect(() => {
    void load();
    const id = setInterval(() => void load(), POLL_MS);
    return () => clearInterval(id);
  }, [load]);

  // Close on Escape (returning focus to the bell) or on a click anywhere outside.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    };
    const onClick = (event: MouseEvent) => {
      if (!wrapper.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [open]);

  function toggle() {
    if (!open) void load();
    setOpen(!open);
  }

  function markRead(item: AppNotification) {
    setOpen(false);
    if (item.readAt) return;
    const readAt = new Date().toISOString();
    setItems((list) => list.map((n) => (n.id === item.id ? { ...n, readAt } : n)));
    setUnread((count) => Math.max(0, count - 1));
    api.markNotificationRead(item.id).catch(() => {});
  }

  async function markAllRead() {
    const readAt = new Date().toISOString();
    setItems((list) => list.map((n) => ({ ...n, readAt: n.readAt ?? readAt })));
    setUnread(0);
    await api.markAllNotificationsRead().catch(() => {});
  }

  return (
    <div ref={wrapper} className="relative">
      <button
        ref={button}
        type="button"
        className="btn-quiet relative min-h-9 px-3 text-sm"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
        onClick={toggle}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {unread > 0 && (
          <span
            aria-hidden="true"
            className="tabular absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-[3px] bg-flap px-1 font-board text-[11px] font-semibold text-flap-text shadow-[inset_0_-1px_0_var(--signal)]"
          >
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>

      {open && (
        <section
          id={panelId}
          aria-labelledby={titleId}
          className="absolute right-0 z-40 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-md border border-hairline bg-panel shadow-[0_18px_40px_-18px_rgba(0,0,0,0.6)]"
        >
          <div className="h-1 bg-signal" />
          <div className="flex items-center justify-between gap-2 border-b border-hairline px-4 py-3">
            <h2 id={titleId} className="font-board text-sm font-semibold">
              Notifications
            </h2>
            {unread > 0 && (
              <button type="button" className="text-sm font-semibold text-signal-text hover:underline" onClick={markAllRead}>
                Mark all as read
              </button>
            )}
          </div>
          {items.length === 0 ? (
            <p className="px-4 py-6 text-sm text-muted">You&apos;re all caught up. New events and booking updates will show up here.</p>
          ) : (
            <ul className="max-h-[min(26rem,70vh)] overflow-y-auto">
              {items.map((item) => (
                <li key={item.id} className="border-t border-hairline first:border-t-0">
                  <NotificationLink item={item} now={now} onOpen={() => markRead(item)} />
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}

function NotificationLink({ item, now, onOpen }: { item: AppNotification; now: Date; onOpen: () => void }) {
  const unread = !item.readAt;
  const content = (
    <>
      <span aria-hidden="true" className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-[2px] ${tone[item.type]} ${unread ? '' : 'opacity-30'}`} />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className={`text-sm ${unread ? 'font-semibold text-ink' : 'text-muted'}`}>{item.title}</span>
          <span className="shrink-0 text-xs text-muted">{timeAgo(item.createdAt, now)}</span>
        </span>
        <span className={`block text-sm ${unread ? 'text-ink' : 'text-muted'}`}>{item.body}</span>
        {unread && <span className="sr-only">Unread</span>}
      </span>
    </>
  );
  const className = 'flex gap-3 px-4 py-3 hover:bg-board';
  return item.eventId ? (
    <Link to={`/events/${item.eventId}`} className={className} onClick={onOpen}>
      {content}
    </Link>
  ) : (
    <button type="button" className={`${className} w-full text-left`} onClick={onOpen}>
      {content}
    </button>
  );
}
