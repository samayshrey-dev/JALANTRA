import { createContext, useCallback, useContext, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import { TOAST_VARIANTS } from '../motion/motionTokens';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    ({ title, description = '', tone, variant, duration = 3500 }) => {
      const resolvedTone = tone || variant || 'info';
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, description, tone: resolvedTone }]);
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
        <AnimatePresence mode="popLayout">
          {toasts.map((t) => {
            const Icon =
              t.tone === 'success'
                ? CheckCircle2
                : t.tone === 'warning' || t.tone === 'error'
                  ? AlertTriangle
                  : Info;
            const borderTone =
              t.tone === 'success'
                ? 'border-emerald-400/35'
                : t.tone === 'warning'
                  ? 'border-amber-400/35'
                  : t.tone === 'error'
                    ? 'border-rose-400/40'
                    : 'border-[#28D7FF]/35';
            const iconTone =
              t.tone === 'success'
                ? 'text-emerald-400'
                : t.tone === 'warning'
                  ? 'text-amber-400'
                  : t.tone === 'error'
                    ? 'text-rose-400'
                    : 'text-[#28D7FF]';

            return (
              <motion.div
                key={t.id}
                layout
                role="status"
                variants={TOAST_VARIANTS}
                initial="initial"
                animate="animate"
                exit="exit"
                className={`pointer-events-auto flex items-start gap-2.5 rounded-lg border ${borderTone} bg-[#071326]/95 p-3 shadow-2xl`}
              >
                <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconTone}`} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-[#F4F8FF]">{t.title}</p>
                  {t.description && (
                    <p className="mt-0.5 text-[11px] text-[#A8BCD6]">{t.description}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(t.id)}
                  aria-label="Dismiss notification"
                  className="rounded p-0.5 text-[#8DA3C0] transition-colors duration-150 hover:bg-white/5 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return { pushToast: () => { }, dismissToast: () => { } };
  }
  return ctx;
}
