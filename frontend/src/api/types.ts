/** Shapes returned by the backend API. Dates are ISO 8601 strings; prices are in paise. */

export type Role = 'USER' | 'ADMIN';
export type EventCategory = 'CONCERT' | 'CONFERENCE' | 'SPORTS' | 'THEATRE';
export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  /** Profile photo as an image data URL, or null for none. */
  avatar?: string | null;
  prefix?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  suffix?: string | null;
  socialHandle?: string | null;
  address?: string | null;
  createdAt?: string;
}

/** What the profile page can change. Empty text clears an optional detail. */
export interface ProfileChanges {
  prefix?: string;
  firstName?: string;
  lastName?: string;
  suffix?: string;
  socialHandle?: string;
  address?: string;
  avatar?: string | null;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface TicketEvent {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  ticketPrice: number;
  seatsAvailable: number;
  /** Optional https link to the organiser's own page. */
  organiserUrl?: string | null;
  /** Optional free text for the event details page. */
  description?: string | null;
  /** When an admin cancelled the event, or null. */
  cancelledAt?: string | null;
  /** When the event was added, used for the "New" badge. */
  createdAt?: string;
}

export type NotificationType =
  | 'EVENT_ADDED'
  | 'EVENT_UPDATED'
  | 'EVENT_CANCELLED'
  | 'BOOKING_CONFIRMED'
  | 'BOOKING_CANCELLED'
  | 'ALMOST_SOLD_OUT'
  | 'STARTING_SOON'
  | 'ADMIN_BOOKING'
  | 'ADMIN_CANCELLATION';

/** One in-app notification under the bell. */
export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  eventId: string | null;
  createdAt: string;
  readAt: string | null;
}

export interface NotificationList {
  notifications: AppNotification[];
  unreadCount: number;
}

export interface Booking {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
}

export interface BookingWithEvent extends Booking {
  event: Pick<TicketEvent, 'id' | 'code' | 'name' | 'venue' | 'category' | 'startsAt'>;
}

/** A booking as the admin sees it: who made it, with their photo. */
export interface BookingWithAttendee extends Booking {
  user: Pick<User, 'id' | 'name' | 'email'> & { avatar: string | null };
}

export interface EventFilters {
  name?: string;
  venue?: string;
  category?: EventCategory | '';
  dateFrom?: string;
  dateTo?: string;
  minPrice?: string;
  maxPrice?: string;
}

export type EventInput = Omit<TicketEvent, 'id' | 'cancelledAt' | 'createdAt'>;
