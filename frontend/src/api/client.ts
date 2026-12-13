import type {
  AuthResponse,
  Booking,
  BookingWithAttendee,
  BookingWithEvent,
  EventFilters,
  EventInput,
  NotificationList,
  ProfileChanges,
  TicketEvent,
  User,
} from './types';

const BASE_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');
const TOKEN_KEY = 'token';

/** An error returned by the API, carrying its stable code and any field details. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details: { field: string; message: string }[] = [],
  ) {
    super(message);
  }
}

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

/** Called when the API says the session is no longer valid (expired token). */
let onUnauthorized: () => void = () => {};
export function setUnauthorizedHandler(handler: () => void) {
  onUnauthorized = handler;
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const token = tokenStore.get();
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}/api${path}`, {
      method,
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Can\'t reach the server right now. Check your connection and try again.');
  }

  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const error = data?.error ?? {};
    if (response.status === 401 && token) onUnauthorized();
    throw new ApiError(
      response.status,
      error.code ?? 'UNKNOWN_ERROR',
      error.message ?? 'Something went wrong on our side. Please try again.',
      error.details,
    );
  }
  return data as T;
}

function toQuery(filters: EventFilters): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== '') params.set(key, String(value));
  }
  const query = params.toString();
  return query ? `?${query}` : '';
}

export const api = {
  register: (input: { name: string; email: string; password: string; acceptTerms: boolean }) =>
    request<AuthResponse>('POST', '/auth/register', input),
  login: (input: { email: string; password: string }) => request<AuthResponse>('POST', '/auth/login', input),

  listEvents: () => request<TicketEvent[]>('GET', '/events'),
  getEvent: (id: string) => request<TicketEvent>('GET', `/events/${id}`),
  searchEvents: (filters: EventFilters) => request<TicketEvent[]>('GET', `/events/search${toQuery(filters)}`),
  createEvent: (input: EventInput) => request<TicketEvent>('POST', '/events', input),
  updateEvent: (id: string, input: Partial<Omit<EventInput, 'seatsAvailable'>>) =>
    request<TicketEvent>('PUT', `/events/${id}`, input),
  deleteEvent: (id: string) => request<void>('DELETE', `/events/${id}`),
  addSeats: (id: string, seats: number) => request<TicketEvent>('POST', `/events/${id}/add-seats`, { seats }),
  cancelEvent: (id: string) => request<TicketEvent>('POST', `/events/${id}/cancel`),

  notifications: () => request<NotificationList>('GET', '/notifications'),
  markNotificationRead: (id: string) => request<void>('POST', `/notifications/${id}/read`),
  markAllNotificationsRead: () => request<void>('POST', '/notifications/read-all'),

  book: (eventId: string, tickets: number) => request<Booking>('POST', `/events/${eventId}/book`, { tickets }),
  myBookings: () => request<BookingWithEvent[]>('GET', '/bookings/me'),
  cancelBooking: (id: string) => request<Booking>('POST', `/bookings/${id}/cancel`),
  eventBookings: (eventId: string) => request<BookingWithAttendee[]>('GET', `/events/${eventId}/bookings`),

  myProfile: () => request<User>('GET', '/users/me'),
  updateProfile: (changes: ProfileChanges) => request<User>('PATCH', '/users/me', changes),
  exportMyData: () => request<unknown>('GET', '/users/me/export'),
  deleteAccount: (password: string) => request<void>('DELETE', '/users/me', { password }),
  changePassword: (input: { currentPassword: string; newPassword: string }) =>
    request<void>('POST', '/users/me/password', input),
};
