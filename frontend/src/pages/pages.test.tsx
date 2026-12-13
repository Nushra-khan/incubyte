import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError } from '../api/client';
import { makeBooking, makeEvent } from '../test/fixtures';
import { admin, renderPage, riya } from '../test/renderWithProviders';
import { AdminPage } from './AdminPage';
import { LoginPage, RegisterPage } from './AuthPages';
import { EventsPage } from './EventsPage';
import { MyBookingsPage } from './MyBookingsPage';
import { EventDetailsPage } from './EventDetailsPage';
import { ProfilePage } from './ProfilePage';
import { TicketPage } from './TicketPage';

vi.mock('../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/client')>();
  return {
    ...actual,
    api: Object.fromEntries(Object.keys(actual.api).map((key) => [key, vi.fn()])) as unknown as typeof actual.api,
  };
});

const mocked = vi.mocked(api);
// Events far in the future so they are always bookable whatever today's date is.
const upcoming = (overrides = {}) => makeEvent({ startsAt: '2099-02-14T14:00:00.000Z', ...overrides });

beforeEach(() => vi.clearAllMocks());

describe('LoginPage', () => {
  it('logs in and stores the session', async () => {
    mocked.login.mockResolvedValue({ user: riya, token: 'jwt' });
    renderPage(<LoginPage />, { path: '/login' });

    await userEvent.type(screen.getByLabelText('Email'), 'riya@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'secret-pass');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    await waitFor(() => expect(localStorage.getItem('token')).toBe('jwt'));
    expect(mocked.login).toHaveBeenCalledWith({ email: 'riya@example.com', password: 'secret-pass' });
  });

  it('shows the error from the server', async () => {
    mocked.login.mockRejectedValue(new ApiError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.'));
    renderPage(<LoginPage />, { path: '/login' });

    await userEvent.type(screen.getByLabelText('Email'), 'riya@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'wrong');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Email or password is incorrect.');
  });
});

describe('RegisterPage', () => {
  it('checks the password length before calling the server', async () => {
    renderPage(<RegisterPage />, { path: '/register' });
    await userEvent.type(screen.getByLabelText('Name'), 'Riya');
    await userEvent.type(screen.getByLabelText('Email'), 'riya@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'short');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(screen.getByText('Password must be at least 8 characters.')).toBeInTheDocument();
    expect(mocked.register).not.toHaveBeenCalled();
  });

  it('checks every field at once and moves focus to the first problem', async () => {
    renderPage(<RegisterPage />, { path: '/register' });
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(screen.getByText('Enter your name.')).toBeInTheDocument();
    expect(screen.getByText('Enter your email address.')).toBeInTheDocument();
    expect(screen.getByText('Password must be at least 8 characters.')).toBeInTheDocument();
    expect(screen.getByText('Accept the Terms and the Privacy Policy to create an account.')).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toHaveFocus();
    expect(screen.getByLabelText('Name')).toHaveAttribute('aria-invalid', 'true');
    expect(mocked.register).not.toHaveBeenCalled();
  });

  it('catches an invalid email before calling the server, and clears the message while typing', async () => {
    renderPage(<RegisterPage />, { path: '/register' });
    await userEvent.type(screen.getByLabelText('Name'), 'Riya');
    await userEvent.type(screen.getByLabelText('Email'), 'riya@bad');
    await userEvent.type(screen.getByLabelText('Password'), 'long-enough-1');
    await userEvent.click(screen.getByRole('checkbox', { name: /I agree to the Terms/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(screen.getByText('Enter a valid email address, like name@example.com.')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveFocus();
    expect(mocked.register).not.toHaveBeenCalled();

    await userEvent.type(screen.getByLabelText('Email'), '.com');
    expect(screen.queryByText('Enter a valid email address, like name@example.com.')).not.toBeInTheDocument();
  });

  it('offers to log in instead when the email already has an account', async () => {
    mocked.register.mockRejectedValue(new ApiError(409, 'EMAIL_TAKEN', 'An account with this email already exists.'));
    renderPage(<RegisterPage />, { path: '/register' });
    await userEvent.type(screen.getByLabelText('Name'), 'Riya');
    await userEvent.type(screen.getByLabelText('Email'), 'riya@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'long-enough-1');
    await userEvent.click(screen.getByRole('checkbox', { name: /I agree to the Terms/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText(/An account with this email already exists/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Log in instead' })).toHaveAttribute('href', '/login');
    expect(screen.getByLabelText('Email')).toHaveFocus();
  });

  it('shows field errors from the server next to the field', async () => {
    mocked.register.mockRejectedValue(
      new ApiError(400, 'VALIDATION_ERROR', 'Some fields are invalid.', [
        { field: 'email', message: 'Enter a valid email address.' },
      ]),
    );
    renderPage(<RegisterPage />, { path: '/register' });
    await userEvent.type(screen.getByLabelText('Name'), 'Riya');
    await userEvent.type(screen.getByLabelText('Email'), 'riya@example.c');
    await userEvent.type(screen.getByLabelText('Password'), 'long-enough-1');
    await userEvent.click(screen.getByRole('checkbox', { name: /I agree to the Terms/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText('Enter a valid email address.')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveFocus();
  });

  it('can show the password while typing it', async () => {
    renderPage(<RegisterPage />, { path: '/register' });
    const password = screen.getByLabelText('Password');
    expect(password).toHaveAttribute('type', 'password');

    await userEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(password).toHaveAttribute('type', 'text');
    await userEvent.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(password).toHaveAttribute('type', 'password');
  });

  it('needs the terms accepted, with the box unticked to start', async () => {
    renderPage(<RegisterPage />, { path: '/register' });
    const terms = screen.getByRole('checkbox', { name: /I agree to the Terms/ });
    expect(terms).not.toBeChecked();
    expect(screen.getByRole('link', { name: 'Terms' })).toHaveAttribute('href', '/terms');
    expect(screen.getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute('href', '/privacy');

    await userEvent.type(screen.getByLabelText('Name'), 'Riya');
    await userEvent.type(screen.getByLabelText('Email'), 'riya@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'long-enough-1');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(screen.getByText('Accept the Terms and the Privacy Policy to create an account.')).toBeInTheDocument();
    expect(terms).toHaveAttribute('aria-invalid', 'true');
    expect(mocked.register).not.toHaveBeenCalled();
  });

  it('creates the account once the terms are accepted', async () => {
    mocked.register.mockResolvedValue({ user: riya, token: 'jwt' });
    renderPage(<RegisterPage />, { path: '/register' });
    await userEvent.type(screen.getByLabelText('Name'), 'Riya');
    await userEvent.type(screen.getByLabelText('Email'), 'riya@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'long-enough-1');
    await userEvent.click(screen.getByRole('checkbox', { name: /I agree to the Terms/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));

    await waitFor(() => expect(localStorage.getItem('token')).toBe('jwt'));
    expect(mocked.register).toHaveBeenCalledWith({
      name: 'Riya',
      email: 'riya@example.com',
      password: 'long-enough-1',
      acceptTerms: true,
    });
  });
});

describe('EventsPage', () => {
  it('shows the upcoming events on the board', async () => {
    mocked.listEvents.mockResolvedValue([upcoming(), upcoming({ id: 'evt-2', name: 'DevCon India', category: 'CONFERENCE' })]);
    renderPage(<EventsPage />, { user: riya });

    expect(await screen.findByText('Rock Night Live')).toBeInTheDocument();
    expect(screen.getByText('DevCon India')).toBeInTheDocument();
    expect(screen.getByText('2 upcoming events')).toBeInTheDocument();
  });

  it('books tickets and refreshes the board', async () => {
    mocked.listEvents.mockResolvedValueOnce([upcoming()]).mockResolvedValueOnce([upcoming({ seatsAvailable: 118 })]);
    mocked.book.mockResolvedValue({} as never);
    renderPage(<EventsPage />, { user: riya });

    await userEvent.click(await screen.findByRole('button', { name: 'Book Rock Night Live' }));
    await userEvent.click(screen.getByRole('button', { name: 'Add a ticket' }));
    await userEvent.click(screen.getByRole('button', { name: 'Book 2 tickets' }));

    expect(mocked.book).toHaveBeenCalledWith('evt-1', 2);
    expect(await screen.findByRole('status')).toHaveTextContent('Booked 2 tickets for Rock Night Live');
    expect(screen.getByRole('button', { name: 'View my bookings' })).toBeInTheDocument();
    expect(await screen.findByText('118')).toBeInTheDocument();
  });

  it('searches with the filters', async () => {
    mocked.listEvents.mockResolvedValue([upcoming()]);
    mocked.searchEvents.mockResolvedValue([]);
    renderPage(<EventsPage />, { user: riya });
    await screen.findByText('Rock Night Live');

    await userEvent.type(screen.getByLabelText('Venue'), 'Pune');
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));

    expect(await screen.findByText(/Nothing matches those filters/)).toBeInTheDocument();
    expect(mocked.searchEvents).toHaveBeenCalledWith(expect.objectContaining({ venue: 'Pune' }));
  });

  it('says how many events match the filters', async () => {
    mocked.listEvents.mockResolvedValue([upcoming()]);
    mocked.searchEvents.mockResolvedValue([upcoming()]);
    renderPage(<EventsPage />, { user: riya });
    await screen.findByText('Rock Night Live');

    await userEvent.type(screen.getByLabelText('Venue'), 'Mumbai');
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));

    expect(await screen.findByText('1 event matches your filters')).toBeInTheDocument();
  });

  it('offers a retry when the board cannot load', async () => {
    mocked.listEvents.mockRejectedValueOnce(new Error('Cannot reach the server.')).mockResolvedValueOnce([upcoming()]);
    renderPage(<EventsPage />, { user: riya });

    await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Rock Night Live')).toBeInTheDocument();
  });
});

describe('MyBookingsPage', () => {
  const booking = makeBooking({ event: { ...makeBooking().event, startsAt: '2099-02-14T14:00:00.000Z' } });

  it('shows an empty state with a link to the board', async () => {
    mocked.myBookings.mockResolvedValue([]);
    renderPage(<MyBookingsPage />, { user: riya });
    expect(await screen.findByRole('link', { name: 'Browse upcoming events' })).toBeInTheDocument();
  });

  it('splits upcoming bookings from past and cancelled ones, with a summary', async () => {
    const cancelled = makeBooking({
      id: 'bkg-2',
      status: 'CANCELLED',
      event: { ...makeBooking().event, name: 'Hamlet', startsAt: '2099-03-01T14:00:00.000Z' },
    });
    mocked.myBookings.mockResolvedValue([cancelled, booking]);
    renderPage(<MyBookingsPage />, { user: riya });

    const upcomingSection = await screen.findByRole('region', { name: 'Upcoming' });
    expect(within(upcomingSection).getByText('Rock Night Live')).toBeInTheDocument();
    const pastSection = screen.getByRole('region', { name: 'Past and cancelled' });
    expect(within(pastSection).getByText('Hamlet')).toBeInTheDocument();
    expect(screen.getByText('1 upcoming booking · 2 tickets · ₹2,400')).toBeInTheDocument();
  });

  it('asks for confirmation, then cancels the booking', async () => {
    mocked.myBookings
      .mockResolvedValueOnce([booking])
      .mockResolvedValueOnce([{ ...booking, status: 'CANCELLED' }]);
    mocked.cancelBooking.mockResolvedValue({} as never);
    renderPage(<MyBookingsPage />, { user: riya });

    await userEvent.click(await screen.findByRole('button', { name: 'Cancel booking' }));
    const dialog = screen.getByRole('dialog', { name: 'Cancel this booking?' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel booking' }));

    expect(mocked.cancelBooking).toHaveBeenCalledWith('bkg-1');
    expect(await screen.findByText('Cancelled')).toBeInTheDocument();
  });

  it('shows the server error if cancelling fails', async () => {
    mocked.myBookings.mockResolvedValue([booking]);
    mocked.cancelBooking.mockRejectedValue(new ApiError(409, 'EVENT_ALREADY_STARTED', 'This event has already started.'));
    renderPage(<MyBookingsPage />, { user: riya });

    await userEvent.click(await screen.findByRole('button', { name: 'Cancel booking' }));
    const dialog = screen.getByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel booking' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('This event has already started.');
  });
});

describe('AdminPage', () => {
  beforeEach(() => mocked.listEvents.mockResolvedValue([upcoming()]));

  it('adds an event with the price converted to paise', async () => {
    mocked.createEvent.mockResolvedValue(upcoming());
    renderPage(<AdminPage />, { user: admin });

    await userEvent.click(await screen.findByRole('button', { name: 'Add event' }));
    const dialog = screen.getByRole('dialog', { name: 'New event' });
    await userEvent.type(within(dialog).getByLabelText('Event code'), 'thr-macbeth');
    await userEvent.type(within(dialog).getByLabelText('Name'), 'Macbeth');
    await userEvent.type(within(dialog).getByLabelText('Venue'), 'Prithvi Theatre');
    await userEvent.selectOptions(within(dialog).getByLabelText('Category'), 'THEATRE');
    await userEvent.type(within(dialog).getByLabelText('Date and time'), '2099-03-01T19:30');
    await userEvent.type(within(dialog).getByLabelText('Ticket price (₹)'), '650');
    await userEvent.type(within(dialog).getByLabelText('Seats available'), '90');
    await userEvent.type(within(dialog).getByLabelText("Organiser's site (optional)"), 'https://example.com/macbeth');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add event' }));

    await waitFor(() =>
      expect(mocked.createEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          code: 'thr-macbeth',
          category: 'THEATRE',
          ticketPrice: 65000,
          seatsAvailable: 90,
          organiserUrl: 'https://example.com/macbeth',
        }),
      ),
    );
  });

  it('shows a duplicate code error on the code field', async () => {
    mocked.updateEvent.mockRejectedValue(
      new ApiError(409, 'EVENT_CODE_TAKEN', 'Another event already uses the code CNC-JAZZ.'),
    );
    renderPage(<AdminPage />, { user: admin });

    await userEvent.click(await screen.findByRole('button', { name: 'Edit' }));
    const dialog = screen.getByRole('dialog', { name: 'Edit event' });
    expect(within(dialog).getByLabelText('Seats available')).toBeDisabled();
    await userEvent.clear(within(dialog).getByLabelText('Event code'));
    await userEvent.type(within(dialog).getByLabelText('Event code'), 'CNC-JAZZ');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save changes' }));

    expect(await within(dialog).findByText('Another event already uses the code CNC-JAZZ.')).toBeInTheDocument();
    expect(mocked.updateEvent.mock.calls[0][1]).not.toHaveProperty('seatsAvailable');
  });

  it('adds seats', async () => {
    mocked.addSeats.mockResolvedValue(upcoming({ seatsAvailable: 170 }));
    renderPage(<AdminPage />, { user: admin });

    await userEvent.click(await screen.findByRole('button', { name: 'Add seats' }));
    const dialog = screen.getByRole('dialog', { name: 'Add seats' });
    await userEvent.type(within(dialog).getByLabelText('Seats to add'), '50');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add seats' }));

    expect(mocked.addSeats).toHaveBeenCalledWith('evt-1', 50);
  });

  it('refuses a non-whole number of seats', async () => {
    renderPage(<AdminPage />, { user: admin });
    await userEvent.click(await screen.findByRole('button', { name: 'Add seats' }));
    const dialog = screen.getByRole('dialog', { name: 'Add seats' });
    await userEvent.type(within(dialog).getByLabelText('Seats to add'), '2.5');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add seats' }));

    expect(within(dialog).getByRole('alert')).toHaveTextContent('whole number');
    expect(mocked.addSeats).not.toHaveBeenCalled();
  });

  it('explains why an event with bookings cannot be deleted', async () => {
    mocked.deleteEvent.mockRejectedValue(
      new ApiError(409, 'EVENT_HAS_BOOKINGS', 'This event has bookings, so it cannot be deleted.'),
    );
    renderPage(<AdminPage />, { user: admin });

    await userEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete this event?' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete event' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('cannot be deleted');
  });

  it('cancels an event after a warning', async () => {
    mocked.cancelEvent.mockResolvedValue(upcoming({ cancelledAt: '2027-01-10T12:00:00.000Z' }));
    renderPage(<AdminPage />, { user: admin });

    await userEvent.click(await screen.findByRole('button', { name: 'Cancel event' }));
    const dialog = screen.getByRole('dialog', { name: 'Cancel this event?' });
    expect(dialog).toHaveTextContent('Everyone who booked gets a notification');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel event' }));

    await waitFor(() => expect(mocked.cancelEvent).toHaveBeenCalledWith('evt-1'));
    expect(await screen.findByText('Cancelled Rock Night Live')).toBeInTheDocument();
  });

  it('shows who booked an event, with their photo', async () => {
    mocked.eventBookings.mockResolvedValue([
      {
        ...makeBooking({ id: 'bkg-1', tickets: 2, totalPrice: 240000 }),
        user: { id: 'usr-1', name: 'Riya Sharma', email: 'riya@example.com', avatar: 'data:image/png;base64,AAAA' },
      },
      {
        ...makeBooking({ id: 'bkg-2', tickets: 1, status: 'CANCELLED', cancelledAt: '2027-01-06T10:00:00.000Z' }),
        user: { id: 'usr-2', name: 'Arjun Mehta', email: 'arjun@example.com', avatar: null },
      },
    ]);
    renderPage(<AdminPage />, { user: admin });

    await userEvent.click(await screen.findByRole('button', { name: 'Bookings' }));
    const dialog = await screen.findByRole('dialog', { name: /Bookings for/ });

    expect(mocked.eventBookings).toHaveBeenCalledWith('evt-1');
    expect(await within(dialog).findByText('Riya Sharma')).toBeInTheDocument();
    expect(within(dialog).getByRole('img', { name: 'Riya Sharma' })).toHaveAttribute('src', 'data:image/png;base64,AAAA');
    expect(within(dialog).getByText('AM')).toBeInTheDocument();
    expect(within(dialog).getByText('Cancelled')).toBeInTheDocument();
    expect(within(dialog).getByText('2 tickets confirmed')).toBeInTheDocument();
  });
});

describe('ProfilePage', () => {
  beforeEach(() => {
    mocked.myProfile.mockResolvedValue({ ...riya, avatar: null, createdAt: '2026-11-02T10:00:00.000Z' });
    mocked.myBookings.mockResolvedValue([
      makeBooking({ tickets: 2, totalPrice: 240000, event: { ...makeBooking().event, startsAt: '2099-02-14T14:00:00.000Z' } }),
    ]);
  });

  it('shows my details and booking totals', async () => {
    renderPage(<ProfilePage />, { user: riya });

    expect(await screen.findByDisplayValue('Riya')).toBeInTheDocument();
    expect(screen.getByText('riya@example.com')).toBeInTheDocument();
    expect(screen.getByText('Member since November 2026')).toBeInTheDocument();
    expect(await screen.findByText('₹2,400')).toBeInTheDocument();
  });

  it('saves my contact details and shows the new display name', async () => {
    mocked.updateProfile.mockResolvedValue({ ...riya, name: 'Dr Riya Sharma', prefix: 'Dr', firstName: 'Riya', lastName: 'Sharma' });
    renderPage(<ProfilePage />, { user: riya });

    await userEvent.type(await screen.findByLabelText('Prefix'), 'Dr');
    await userEvent.type(screen.getByLabelText('Last name'), 'Sharma');
    await userEvent.type(screen.getByLabelText(/Social handle/), '@riya.travels');
    await userEvent.type(screen.getByLabelText(/Address/), '12 Marine Drive');
    expect(screen.getByText('Dr Riya Sharma')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Save details' }));

    await waitFor(() =>
      expect(mocked.updateProfile).toHaveBeenCalledWith({
        prefix: 'Dr',
        firstName: 'Riya',
        lastName: 'Sharma',
        suffix: '',
        socialHandle: '@riya.travels',
        address: '12 Marine Drive',
      }),
    );
    expect(JSON.parse(localStorage.getItem('user')!).name).toBe('Dr Riya Sharma');
  });

  it('needs a first name before saving details', async () => {
    renderPage(<ProfilePage />, { user: riya });

    await userEvent.clear(await screen.findByLabelText('First name'));
    await userEvent.click(screen.getByRole('button', { name: 'Save details' }));

    expect(await screen.findByText('First name is required.')).toBeInTheDocument();
    expect(mocked.updateProfile).not.toHaveBeenCalled();
  });

  it('removes my photo', async () => {
    mocked.myProfile.mockResolvedValue({ ...riya, avatar: 'data:image/png;base64,AAAA' });
    mocked.updateProfile.mockResolvedValue({ ...riya, avatar: null });
    renderPage(<ProfilePage />, { user: riya });

    await userEvent.click(await screen.findByRole('button', { name: 'Remove photo' }));
    await waitFor(() => expect(mocked.updateProfile).toHaveBeenCalledWith({ avatar: null }));
  });

  it('changes my password once the new one is typed twice', async () => {
    mocked.changePassword.mockResolvedValue(undefined);
    renderPage(<ProfilePage />, { user: riya });

    await userEvent.type(await screen.findByLabelText('Current password'), 'old-password');
    await userEvent.type(screen.getByLabelText('New password', { exact: true }), 'new-password-1');
    await userEvent.type(screen.getByLabelText('Repeat new password'), 'new-password-2');
    await userEvent.click(screen.getByRole('button', { name: 'Change password' }));
    expect(await screen.findByText('The new passwords do not match.')).toBeInTheDocument();
    expect(mocked.changePassword).not.toHaveBeenCalled();

    await userEvent.clear(screen.getByLabelText('Repeat new password'));
    await userEvent.type(screen.getByLabelText('Repeat new password'), 'new-password-1');
    await userEvent.click(screen.getByRole('button', { name: 'Change password' }));
    await waitFor(() =>
      expect(mocked.changePassword).toHaveBeenCalledWith({ currentPassword: 'old-password', newPassword: 'new-password-1' }),
    );
  });
});

describe('ProfilePage: your data', () => {
  beforeEach(() => {
    mocked.myProfile.mockResolvedValue({ ...riya, avatar: null });
    mocked.myBookings.mockResolvedValue([]);
  });

  it('downloads my data as a JSON file', async () => {
    mocked.exportMyData.mockResolvedValue({ profile: riya, bookings: [] });
    const createUrl = vi.fn(() => 'blob:my-data');
    Object.assign(URL, { createObjectURL: createUrl, revokeObjectURL: vi.fn() });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    renderPage(<ProfilePage />, { user: riya });

    await userEvent.click(await screen.findByRole('button', { name: 'Download my data' }));

    await waitFor(() => expect(click).toHaveBeenCalled());
    expect(mocked.exportMyData).toHaveBeenCalled();
    expect(createUrl).toHaveBeenCalled();
  });

  it('deletes my account after I enter my password, then logs me out', async () => {
    mocked.deleteAccount.mockResolvedValue(undefined);
    renderPage(<ProfilePage />, { user: riya });

    await userEvent.click(await screen.findByRole('button', { name: 'Delete account' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete your account?' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete my account' }));
    expect(within(dialog).getByRole('alert')).toHaveTextContent('Enter your password to delete your account.');
    expect(mocked.deleteAccount).not.toHaveBeenCalled();

    await userEvent.type(within(dialog).getByLabelText('Your password'), 'my-password');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete my account' }));

    await waitFor(() => expect(mocked.deleteAccount).toHaveBeenCalledWith('my-password'));
    await waitFor(() => expect(localStorage.getItem('token')).toBeNull());
  });

  it('does not offer account deletion to admins', async () => {
    mocked.myProfile.mockResolvedValue({ ...admin, avatar: null });
    renderPage(<ProfilePage />, { user: admin });
    expect(await screen.findByText('Change password', { selector: 'h2' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete account' })).not.toBeInTheDocument();
  });
});

describe('EventDetailsPage', () => {
  it('shows the full description, the organiser link and Book', async () => {
    mocked.getEvent.mockResolvedValue(
      upcoming({ description: 'Classic rock covers.\nDoors open at 7 pm.', organiserUrl: 'https://example.com/rock' }),
    );
    renderPage(<EventDetailsPage />, { user: riya, path: '/events/evt-1', route: '/events/:id' });

    expect(await screen.findByRole('heading', { name: 'Rock Night Live' })).toBeInTheDocument();
    expect(screen.getByText(/Doors open at 7 pm/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Organiser's site/ })).toHaveAttribute('href', 'https://example.com/rock');
    expect(screen.getByRole('button', { name: 'Book Rock Night Live' })).toBeEnabled();
  });

  it('says so when the event does not exist', async () => {
    mocked.getEvent.mockRejectedValue(new ApiError(404, 'NOT_FOUND', 'Event was not found.'));
    renderPage(<EventDetailsPage />, { user: riya, path: '/events/missing', route: '/events/:id' });
    expect(await screen.findByRole('alert')).toHaveTextContent('Event was not found.');
  });
});

describe('TicketPage', () => {
  it('shows a printable ticket with a QR code', async () => {
    mocked.myBookings.mockResolvedValue([makeBooking({ id: 'bkg-42', tickets: 2, totalPrice: 240000 })]);
    const print = vi.spyOn(window, 'print').mockImplementation(() => {});
    renderPage(<TicketPage />, { user: riya, path: '/bookings/bkg-42/ticket', route: '/bookings/:id/ticket' });

    expect(await screen.findByText('Rock Night Live')).toBeInTheDocument();
    expect(await screen.findByRole('img', { name: 'QR code for booking bkg-42' })).toHaveAttribute(
      'src',
      expect.stringContaining('data:image/svg+xml'),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Print ticket' }));
    expect(print).toHaveBeenCalled();
  });
});
