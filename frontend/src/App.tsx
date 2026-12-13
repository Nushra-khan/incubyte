import { lazy, Suspense, type ReactNode } from "react";
import { BrowserRouter, Route, Routes } from "react-router";
import { LoadingBoard } from "./components/BoardStates";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { Layout } from "./components/Layout";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import { ToastProvider } from "./context/ToastContext";
import { LoginPage, RegisterPage } from "./pages/AuthPages";
import { HomePage } from "./pages/LandingPage";
import { NotFoundPage } from "./pages/StatusPages";

// Pages most visitors never open first are split into their own files and fetched on demand,
// so the landing page, the board and the log-in form load faster.
const AdminPage = lazy(() =>
  import("./pages/AdminPage").then((m) => ({ default: m.AdminPage })),
);
const EventDetailsPage = lazy(() =>
  import("./pages/EventDetailsPage").then((m) => ({
    default: m.EventDetailsPage,
  })),
);
const MyBookingsPage = lazy(() =>
  import("./pages/MyBookingsPage").then((m) => ({ default: m.MyBookingsPage })),
);
const ProfilePage = lazy(() =>
  import("./pages/ProfilePage").then((m) => ({ default: m.ProfilePage })),
);
const TicketPage = lazy(() =>
  import("./pages/TicketPage").then((m) => ({ default: m.TicketPage })),
);
const PrivacyPage = lazy(() =>
  import("./pages/LegalPages").then((m) => ({ default: m.PrivacyPage })),
);
const TermsPage = lazy(() =>
  import("./pages/LegalPages").then((m) => ({ default: m.TermsPage })),
);
const CookiePage = lazy(() =>
  import("./pages/LegalPages").then((m) => ({ default: m.CookiePage })),
);

function Page({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<LoadingBoard label="Loading the page…" />}>
      {children}
    </Suspense>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <ToastProvider>
          <BrowserRouter>
            <Routes>
              <Route element={<Layout />}>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route
                  path="/privacy"
                  element={
                    <Page>
                      <PrivacyPage />
                    </Page>
                  }
                />
                <Route
                  path="/terms"
                  element={
                    <Page>
                      <TermsPage />
                    </Page>
                  }
                />
                <Route
                  path="/cookies"
                  element={
                    <Page>
                      <CookiePage />
                    </Page>
                  }
                />
                <Route path="/" element={<HomePage />} />
                <Route element={<ProtectedRoute />}>
                  <Route
                    path="/bookings"
                    element={
                      <Page>
                        <MyBookingsPage />
                      </Page>
                    }
                  />
                  <Route
                    path="/profile"
                    element={
                      <Page>
                        <ProfilePage />
                      </Page>
                    }
                  />
                  <Route
                    path="/events/:id"
                    element={
                      <Page>
                        <EventDetailsPage />
                      </Page>
                    }
                  />
                  <Route
                    path="/bookings/:id/ticket"
                    element={
                      <Page>
                        <TicketPage />
                      </Page>
                    }
                  />
                </Route>
                <Route element={<ProtectedRoute adminOnly />}>
                  <Route
                    path="/admin"
                    element={
                      <Page>
                        <AdminPage />
                      </Page>
                    }
                  />
                </Route>
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </ToastProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
