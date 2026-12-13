import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  /** What the Reload button does. Tests pass a spy; the app reloads the page. */
  onReload?: () => void;
}

/**
 * Catches a crash while a page renders and shows a way out, instead of leaving a blank screen.
 * React only supports this as a class component.
 */
export class ErrorBoundary extends Component<Props, { crashed: boolean }> {
  state = { crashed: false };

  static getDerivedStateFromError() {
    return { crashed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack);
  }

  render() {
    if (!this.state.crashed) return this.props.children;
    const reload = this.props.onReload ?? (() => window.location.reload());
    return (
      <div role="alert" className="mx-auto grid max-w-xl gap-4 px-4 py-16 text-center">
        <p className="font-board text-sm font-semibold text-muted">Signal failure</p>
        <h1 className="font-board text-3xl font-semibold">Something broke on our side</h1>
        <p className="text-muted">
          This page hit an error it couldn&apos;t recover from. Reloading usually fixes it. Your bookings are safe.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button type="button" className="btn-primary" onClick={reload}>
            Reload the page
          </button>
          <a href="/" className="btn-quiet">
            Go to the home page
          </a>
        </div>
      </div>
    );
  }
}
