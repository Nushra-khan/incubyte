/** Shapes returned by the backend API. Dates are ISO 8601 strings; prices are in paise. */

export type Role = 'USER' | 'ADMIN';
export type EventCategory = 'CONCERT' | 'CONFERENCE' | 'SPORTS' | 'THEATRE';
export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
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

export interface EventFilters {
  name?: string;
  venue?: string;
  category?: EventCategory | '';
  dateFrom?: string;
  dateTo?: string;
  minPrice?: string;
  maxPrice?: string;
}

export type EventInput = Omit<TicketEvent, 'id'>;
