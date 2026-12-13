import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError, setUnauthorizedHandler, tokenStore } from './client';

function mockFetch(status: number, body?: unknown) {
  const fetchMock = vi.fn().mockResolvedValue({
    status,
    ok: status >= 200 && status < 300,
    json: () => Promise.resolve(body),
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

describe('api client', () => {
  it('sends the token and a JSON body', async () => {
    tokenStore.set('jwt-123');
    const fetchMock = mockFetch(201, { id: 'b1' });

    await api.book('evt-1', 2);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/events/evt-1/book');
    expect(init.headers.Authorization).toBe('Bearer jwt-123');
    expect(JSON.parse(init.body)).toEqual({ tickets: 2 });
  });

  it('builds a search query from the filters that are set', async () => {
    const fetchMock = mockFetch(200, []);
    await api.searchEvents({ name: 'rock', venue: '', category: 'CONCERT' });
    expect(fetchMock.mock.calls[0][0]).toBe('/api/events/search?name=rock&category=CONCERT');
  });

  it('turns an error response into an ApiError', async () => {
    mockFetch(409, { error: { code: 'INSUFFICIENT_SEATS', message: 'Only 3 seats are left.' } });
    await expect(api.book('evt-1', 5)).rejects.toMatchObject({
      status: 409,
      code: 'INSUFFICIENT_SEATS',
      message: 'Only 3 seats are left.',
    });
  });

  it('logs out when a stored token is rejected', async () => {
    tokenStore.set('expired');
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);
    mockFetch(401, { error: { code: 'UNAUTHENTICATED', message: 'Log in to continue.' } });

    await expect(api.myBookings()).rejects.toBeInstanceOf(ApiError);
    expect(onUnauthorized).toHaveBeenCalled();
  });

  it('reports a network failure clearly', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(api.listEvents()).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
  });

  it('returns nothing for 204 responses', async () => {
    mockFetch(204);
    await expect(api.deleteEvent('evt-1')).resolves.toBeUndefined();
  });

  it('reads and marks notifications', async () => {
    const fetchMock = mockFetch(200, { notifications: [], unreadCount: 0 });
    await api.notifications();
    expect(fetchMock.mock.calls[0][0]).toBe('/api/notifications');

    mockFetch(204);
    await api.markNotificationRead('ntf-1');
    expect(vi.mocked(fetch).mock.calls[0]).toEqual(['/api/notifications/ntf-1/read', expect.objectContaining({ method: 'POST' })]);

    mockFetch(204);
    await api.markAllNotificationsRead();
    expect(vi.mocked(fetch).mock.calls[0][0]).toBe('/api/notifications/read-all');
  });

  it('cancels an event', async () => {
    const fetchMock = mockFetch(200, {});
    await api.cancelEvent('evt-1');
    expect(fetchMock.mock.calls[0]).toEqual(['/api/events/evt-1/cancel', expect.objectContaining({ method: 'POST' })]);
  });
});
