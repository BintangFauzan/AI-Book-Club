import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';

export type ToastVariant = 'default' | 'reading';

type ToastOptions = {
  variant?: ToastVariant;
  duration?: number;
};

type ToastState = {
  visible: boolean;
  message: string;
  variant: ToastVariant;
  timerLabel: string;
};

type ToastContextValue = {
  toast: ToastState;
  showToast: (message: string, options?: ToastOptions) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

const EMPTY_TOAST: ToastState = {
  visible: false,
  message: '',
  variant: 'default',
  timerLabel: '00:00',
};

function formatElapsed(totalSeconds: number) {
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastState>(EMPTY_TOAST);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tickTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearToastTimers = useCallback(function clearToastTimers() {
    if (hideTimer.current !== null) {
      clearTimeout(hideTimer.current);
      hideTimer.current = null;
    }
    if (tickTimer.current !== null) {
      clearInterval(tickTimer.current);
      tickTimer.current = null;
    }
  }, []);

  useEffect(
    function cleanupToastTimers() {
      return function cleanup() {
        clearToastTimers();
      };
    },
    [clearToastTimers],
  );

  const showToast = useCallback(
    function showToast(message: string, options?: ToastOptions) {
      clearToastTimers();
      const variant = options?.variant ?? 'default';
      setToast({ visible: true, message, variant, timerLabel: '00:00' });

      if (variant === 'reading') {
        let elapsedSeconds = 0;
        tickTimer.current = setInterval(function tickTimer() {
          elapsedSeconds += 1;
          setToast(function updateTimer(previous) {
            if (previous.variant !== 'reading') return previous;
            return { ...previous, timerLabel: formatElapsed(elapsedSeconds) };
          });
        }, 1000);
      }

      hideTimer.current = setTimeout(function hideToast() {
        clearToastTimers();
        setToast(EMPTY_TOAST);
      }, options?.duration ?? 2400);
    },
    [clearToastTimers],
  );

  const value = useMemo(
    () => ({ toast, showToast }),
    [toast, showToast]
  );

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
