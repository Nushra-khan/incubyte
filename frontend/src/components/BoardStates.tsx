import type { ReactNode } from 'react';

/** The frame every board sits in, with a column header row on wide screens. */
export function Board({ columns, template, children }: { columns: string[]; template: string; children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-xl border border-hairline bg-panel">
      <div className={`hidden gap-x-4 border-b border-hairline px-4 py-2 text-xs font-semibold text-muted md:grid ${template}`}>
        {columns.map((column) => (
          <span key={column}>{column}</span>
        ))}
      </div>
      <ul>{children}</ul>
    </div>
  );
}

export function LoadingBoard() {
  return (
    <div role="status" className="rounded-xl border border-hairline bg-panel p-6 text-muted">
      Loading the board…
    </div>
  );
}

export function EmptyBoard({ children }: { children: ReactNode }) {
  return <div className="rounded-xl border border-dashed border-hairline p-8 text-center text-muted">{children}</div>;
}

export function ErrorBoard({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="rounded-xl border border-stop p-6">
      <p className="mb-3 text-stop-text">{message}</p>
      <button type="button" className="btn-quiet" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}
