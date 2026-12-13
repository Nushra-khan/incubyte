import type { EventCategory } from '../api/types';

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0 });
const rupeesWithPaise = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2 });

/** Prices are stored in paise. 120000 -> "₹1,200". */
export function formatPrice(paise: number): string {
  if (paise === 0) return 'Free';
  return (paise % 100 === 0 ? rupees : rupeesWithPaise).format(paise / 100);
}

/** "1200" or "99.99" typed in a form -> paise. Returns NaN for anything else. */
export function rupeesToPaise(value: string): number {
  if (!/^\d+(\.\d{1,2})?$/.test(value.trim())) return Number.NaN;
  return Math.round(Number(value) * 100);
}

export function paiseToRupees(paise: number): string {
  return paise % 100 === 0 ? String(paise / 100) : (paise / 100).toFixed(2);
}

const CATEGORY_CODES: Record<EventCategory, string> = {
  CONCERT: 'CNC',
  CONFERENCE: 'CNF',
  SPORTS: 'SPT',
  THEATRE: 'THR',
};

const CATEGORY_NAMES: Record<EventCategory, string> = {
  CONCERT: 'Concert',
  CONFERENCE: 'Conference',
  SPORTS: 'Sports',
  THEATRE: 'Theatre',
};

export const CATEGORIES = Object.keys(CATEGORY_CODES) as EventCategory[];

export function categoryCode(category: EventCategory): string {
  return CATEGORY_CODES[category];
}

export function categoryName(category: EventCategory): string {
  return CATEGORY_NAMES[category];
}

/** Date parts shown on the board, in the viewer's local time. */
export function boardDate(iso: string): { day: string; month: string; time: string; weekday: string } {
  const date = new Date(iso);
  return {
    day: String(date.getDate()).padStart(2, '0'),
    month: date.toLocaleString('en-GB', { month: 'short' }).toUpperCase(),
    time: date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false }),
    weekday: date.toLocaleString('en-GB', { weekday: 'short' }),
  };
}

/** "Sat 14 Feb 2027, 19:30" */
export function longDate(iso: string): string {
  return new Date(iso).toLocaleString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

/** How long ago something happened, in the short form the notification list uses. */
export function timeAgo(iso: string, now: Date): string {
  const minutes = Math.floor((now.getTime() - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? 'Yesterday' : `${days} days ago`;
}
