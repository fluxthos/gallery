import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Toast } from 'design-system';

/**
 * D11 (settings-screen tech-plan): a minimal app-local toast system rendering the DS `Toast` —
 * bottom-center per the desktop kit's placement. Replace-latest semantics only (no queue): the
 * feature's two consumers (Forget / Change confirmations) can never plausibly overlap, and a
 * queue would be machinery without a user.
 *
 * Split in two pieces for correct positioning: `ToastProvider` holds the state high in the tree
 * (anything can call useToast()), while `<ToastHost />` renders the active toast INSIDE the app
 * shell — its absolute positioning anchors to the shell's positioned container, not to whatever
 * distant ancestor happens to sit above the provider.
 *
 * Auto-dismiss 4.2s per the DS kit demo; replacing a visible toast restarts the timer.
 */

export interface ToastInput {
  tone?: 'info' | 'success' | 'warning' | 'danger';
  title: string;
  description?: string;
}

interface ActiveToast extends ToastInput {
  /** Key forces a fresh DOM node (and its entry animation) on replace-latest. */
  key: number;
}

interface ToastContextValue {
  showToast: (toast: ToastInput) => void;
  active: ActiveToast | null;
  dismiss: () => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const AUTO_DISMISS_MS = 4200;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [active, setActive] = useState<ActiveToast | null>(null);
  const timerRef = useRef<number | null>(null);

  const dismiss = useCallback(() => {
    setActive(null);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const showToast = useCallback(
    (toast: ToastInput) => {
      setActive({ ...toast, key: Date.now() });
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setActive(null), AUTO_DISMISS_MS);
    },
    [],
  );

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const value = useMemo<ToastContextValue>(() => ({ showToast, active, dismiss }), [showToast, active, dismiss]);

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}

export function useToast(): Pick<ToastContextValue, 'showToast'> {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast() must be called within a <ToastProvider>');
  return ctx;
}

/** Renders the active toast inside the app shell (bottom-center float). No-op when none. */
export function ToastHost() {
  const ctx = useContext(ToastContext);
  if (!ctx || !ctx.active) return null;
  const { active, dismiss } = ctx;
  return (
    <div
      // Bottom-center float over the shell content; above the Viewer overlay and the mobile
      // TabBar so it stays visible in every context that can produce one.
      style={{
        position: 'absolute',
        left: '50%',
        transform: 'translateX(-50%)',
        bottom: 24,
        zIndex: 40,
        maxWidth: 'min(420px, calc(100% - 24px))',
      }}
    >
      <Toast
        key={active.key}
        tone={active.tone}
        title={active.title}
        description={active.description}
        onDismiss={dismiss}
      />
    </div>
  );
}
