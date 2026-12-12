import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router';
import type { User } from '../api/types';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';

/** Renders a page inside the app's providers, optionally logged in. */
export function renderPage(
  ui: ReactElement,
  { path = '/', user, route = '*' }: { path?: string; user?: User; route?: string } = {},
) {
  if (user) {
    localStorage.setItem('token', 'test-token');
    localStorage.setItem('user', JSON.stringify(user));
  }
  return render(
    <AuthProvider>
      <ToastProvider>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path={route} element={ui} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    </AuthProvider>,
  );
}

export const riya: User = { id: 'usr-1', name: 'Riya', email: 'riya@example.com', role: 'USER' };
export const admin: User = { id: 'adm-1', name: 'Admin', email: 'admin@example.com', role: 'ADMIN' };
