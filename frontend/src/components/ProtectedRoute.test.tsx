import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { ProtectedRoute } from './ProtectedRoute';

function renderAt(path: string, role?: 'USER' | 'ADMIN') {
  if (role) {
    localStorage.setItem('token', 'test-token');
    localStorage.setItem('user', JSON.stringify({ id: 'u1', name: 'Riya', email: 'r@example.com', role }));
  }
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/login" element={<p>Login page</p>} />
          <Route path="/" element={<p>Home page</p>} />
          <Route element={<ProtectedRoute />}>
            <Route path="/bookings" element={<p>My bookings page</p>} />
          </Route>
          <Route element={<ProtectedRoute adminOnly />}>
            <Route path="/admin" element={<p>Admin page</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );
}

describe('ProtectedRoute', () => {
  it('sends visitors who are not logged in to the login page', () => {
    renderAt('/bookings');
    expect(screen.getByText('Login page')).toBeInTheDocument();
  });

  it('shows the page to a logged-in user', () => {
    renderAt('/bookings', 'USER');
    expect(screen.getByText('My bookings page')).toBeInTheDocument();
  });

  it('keeps regular users out of admin pages', () => {
    renderAt('/admin', 'USER');
    expect(screen.queryByText('Admin page')).not.toBeInTheDocument();
    expect(screen.getByText('Home page')).toBeInTheDocument();
  });

  it('lets admins into admin pages', () => {
    renderAt('/admin', 'ADMIN');
    expect(screen.getByText('Admin page')).toBeInTheDocument();
  });
});
