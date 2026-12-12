import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { FlapWord } from '../components/Flap';

type Tone = 'success' | 'error' | 'info';

/** An optional button in the toast, for the obvious next step (e.g. "View my bookings"). */
interface ToastAction {
  label: string;
  onClick: () => void;
}

interface Toast {
  id: number;
  tone: Tone;
  message: string;
  action?: ToastAction;
}

interface ToastApi {
  show: (message: string, tone?: Tone, action?: ToastAction) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

const styles: Record<Tone, { outline: string; glyph: string; text: string }> = {
  success: { outline: 'border-go', glyph: '✓', text: 'text-go-text' },
  error: { outline: 'border-stop', glyph: '✕', text: 'text-stop-text' },
  info: { outline: 'border-platform', glyph: 'i', text: 'text-platform' },
};

/** Status messages in the bottom corner. Success and info close after 5 s; errors stay until closed. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const show = useCallback(
    (message: string, tone: Tone = 'success', action?: ToastAction) => {
      const id = nextId.current++;
      setToasts((list) => [...list, { id, tone, message, action }]);
      if (tone !== 'error') setTimeout(() => dismiss(id), 5000);
    },
    [dismiss],
  );

  const value = useMemo(() => ({ show }), [show]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-3 bottom-3 z-50 flex flex-col gap-2 sm:left-auto sm:right-6 sm:bottom-6 sm:w-96">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role={toast.tone === 'error' ? 'alert' : 'status'}
            className={`pointer-events-auto flex items-center gap-3 rounded-md border-2 bg-panel p-3 shadow-lg ${styles[toast.tone].outline}`}
          >
            <FlapWord text={styles[toast.tone].glyph} size="sm" label="" className={styles[toast.tone].text} />
            <p className="flex-1 text-sm font-semibold">{toast.message}</p>
            {toast.action && (
              <button
                type="button"
                className="btn-quiet min-h-9 px-3 text-sm"
                onClick={() => {
                  toast.action?.onClick();
                  dismiss(toast.id);
                }}
              >
                {toast.action.label}
              </button>
            )}
            <button type="button" className="text-sm text-muted underline" onClick={() => dismiss(toast.id)}>
              Close
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside <ToastProvider>');
  return context;
}
