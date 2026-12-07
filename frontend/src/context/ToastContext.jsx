import { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    ({ title, description = '', tone = 'info', duration = 3500 }) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, description, tone }]);
      if (duration > 0) {
        setTimeout(() => {
          dismissToast(id);
        }, duration);
      }
      return id;
    },
    [dismissToast]
  );

  return (
    <ToastContext.Provider value={{ pushToast, dismissToast }}>
      {children}
      <div
        aria-live="polite"
        aria-label="Notifications"
        className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
      >
        {toasts.map((t) => {
          const Icon =
            t.tone === 'success'
              ? CheckCircle2
              : t.tone === 'warning'
              ? AlertTriangle
              : Info;
          const borderTone =
            t.tone === 'success'
              ? 'border-emerald-200'
              : t.tone === 'warning'
              ? 'border-amber-200'
              : 'border-[#CBD5E1]';
          const iconTone =
            t.tone === 'success'
              ? 'text-emerald-600'
              : t.tone === 'warning'
              ? 'text-amber-600'
              : 'text-[#1677FF]';

          return (
            <div
              key={t.id}
              role="status"
              className={`pointer-events-auto flex items-start gap-2.5 rounded border ${borderTone} bg-white p-3 shadow-xl`}
            >
              <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconTone}`} aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-[#0B1F3A]">{t.title}</p>
                {t.description && (
                  <p className="mt-0.5 text-[11px] text-[#64748B]">{t.description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                aria-label="Dismiss notification"
                className="rounded p-0.5 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0B1F3A]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return { pushToast: () => {}, dismissToast: () => {} };
  }
  return ctx;
}
