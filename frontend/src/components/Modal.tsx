import { useEffect, useId, useRef, type ReactNode } from 'react';

interface ModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** Colour of the rule along the top: signal for normal actions, stop for destructive ones. */
  tone?: 'signal' | 'stop' | 'platform';
}

const rules = { signal: 'bg-signal', stop: 'bg-stop', platform: 'bg-platform' };

/** Accessible dialog: labelled by its title, closes on Escape or a backdrop click, focuses its first control. */
export function Modal({ title, onClose, children, tone = 'signal' }: ModalProps) {
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    panel.current?.querySelector<HTMLElement>('input, select, button:not([data-close])')?.focus();
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previous?.focus();
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-40 grid place-items-end bg-black/60 p-0 sm:place-items-center sm:p-6"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-lg overflow-hidden rounded-t-xl bg-panel text-ink shadow-2xl sm:rounded-xl"
      >
        <div className={`h-1 ${rules[tone]}`} />
        <div className="max-h-[85vh] overflow-y-auto p-5 sm:p-6">
          <div className="mb-4 flex items-start justify-between gap-4">
            <h2 id={titleId} className="font-board text-xl font-semibold">
              {title}
            </h2>
            <button type="button" data-close onClick={onClose} className="btn-quiet min-h-9 px-3 text-sm" aria-label="Close">
              Close
            </button>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
