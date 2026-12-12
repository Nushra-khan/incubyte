import type { ReactNode } from 'react';
import { TrainIcon } from './TrainIcon';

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

/** While data loads: a train shuttling along a metro line between the four category stops. */
export function LoadingBoard({ label = 'Loading events…' }: { label?: string }) {
  return (
    <div role="status" className="grid justify-items-center gap-4 rounded-xl border border-dashed border-hairline px-6 py-10">
      <div aria-hidden="true" className="relative h-10 w-full max-w-md">
        <span className="absolute inset-x-0 top-[30px] h-1 rounded-full bg-ink/80" />
        {['bg-ticket-concert', 'bg-ticket-conference', 'bg-ticket-sports', 'bg-ticket-theatre'].map((colour, i) => (
          <span
            key={colour}
            className={`absolute top-[24px] h-4 w-4 -translate-x-1/2 rounded-full border-4 border-ink ${colour}`}
            style={{ left: `${12 + i * 25}%` }}
          />
        ))}
        <TrainIcon className="loading-train absolute top-0 h-8 w-[5.75rem]" />
      </div>
      <p className="font-board text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>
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
