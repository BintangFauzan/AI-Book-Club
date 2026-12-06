import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { usePathname, useRouter } from 'expo-router';

import { useBooks } from '@/contexts/BookContext';
import { useReader } from '@/contexts/ReaderContext';
import { logError } from '@/helpers/log';
import {
  hasSeenOnboarding,
  hasSeenReaderTour,
  markOnboardingSeen,
  markReaderTourSeen,
} from '@/services/onboarding';
import { firstStep, nextStep } from '@/services/tour';
import type { TourStep, TourStepId } from '@/services/tour';

type TourContextValue = {
  step: TourStep | null;
  advance: () => void;
  skip: () => void;
};

const TourContext = createContext<TourContextValue | null>(null);

function persist(mark: () => Promise<void>, action: string) {
  mark().catch(function onSaveError(err: unknown) {
    logError('TOUR', `Failed to save ${action}`, {
      functionName: 'persist()',
      reason: err instanceof Error ? err.message : String(err),
    });
  });
}

export function TourProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { books, loaded: booksLoaded } = useBooks();
  const { book, loaded: readerLoaded, hasReadableText } = useReader();
  const [overrideStep, setOverrideStep] = useState<TourStep | null>(null);
  const [importSeen, setImportSeen] = useState<boolean | null>(null);
  const [readerSeen, setReaderSeen] = useState<boolean | null>(null);
  const navigatedStep = useRef<TourStepId | null>(null);

  useEffect(function loadTourFlags() {
    hasSeenOnboarding()
      .then(setImportSeen)
      .catch(function onImportError() {
        setImportSeen(true);
      });
    hasSeenReaderTour()
      .then(setReaderSeen)
      .catch(function onReaderError() {
        setReaderSeen(true);
      });
  }, []);

  /* Pengguna lama yang sudah punya buku tidak perlu tur impor. */
  useEffect(
    function markImportTourForExistingUsers() {
      if (importSeen === false && booksLoaded && books.length > 0) {
        persist(markOnboardingSeen, 'import tour');
      }
    },
    [importSeen, booksLoaded, books.length],
  );

  const autoStep = useMemo(function deriveStep(): TourStep | null {
    if (importSeen === null || booksLoaded === false || readerSeen === null) return null;

    const hasBooks = books.length > 0;
    const importPending = importSeen === false && !hasBooks;
    if (importPending) return firstStep('import') ?? null;

    const importSettled = importSeen === true || hasBooks;
    if (
      importSettled &&
      readerSeen === false &&
      pathname === '/reader' &&
      readerLoaded &&
      book &&
      hasReadableText
    ) {
      return firstStep('reader') ?? null;
    }
    return null;
  }, [importSeen, readerSeen, booksLoaded, books.length, pathname, readerLoaded, book, hasReadableText]);

  const step = overrideStep ?? autoStep;

  const finishPhase = useCallback(function finishPhase(phase: TourStep['phase']) {
    if (phase === 'import') {
      setImportSeen(true);
      persist(markOnboardingSeen, 'import tour');
    } else {
      setReaderSeen(true);
      persist(markReaderTourSeen, 'reader tour');
    }
    setOverrideStep(null);
  }, []);

  const advance = useCallback(
    function advance() {
      if (!step) return;
      const next = nextStep(step.id);
      if (next) {
        setOverrideStep(next);
        return;
      }
      finishPhase(step.phase);
    },
    [step, finishPhase],
  );

  const skip = useCallback(
    function skip() {
      if (!step) return;
      finishPhase(step.phase);
    },
    [step, finishPhase],
  );

  /* Navigasi hanya saat langkah berganti supaya user tetap bebas pindah tab. */
  useEffect(
    function navigateToStep() {
      if (!step) {
        navigatedStep.current = null;
        return;
      }
      if (navigatedStep.current === step.id) return;
      navigatedStep.current = step.id;

      if (step.id === 'import-home') {
        if (pathname !== '/') router.push('/');
      } else if (step.id === 'import-library') {
        if (pathname !== '/library') router.push('/library');
      } else if (step.id === 'listen-play') {
        if (pathname !== '/audio') router.push('/audio');
      } else if (book && pathname !== '/reader') {
        router.push(`/reader?bookId=${encodeURIComponent(book.id)}`);
      }
    },
    [step, pathname, router, book],
  );

  const value = useMemo(() => ({ step, advance, skip }), [step, advance, skip]);

  return <TourContext.Provider value={value}>{children}</TourContext.Provider>;
}

export function useTour() {
  const context = useContext(TourContext);
  if (!context) {
    throw new Error('useTour must be used within a TourProvider');
  }
  return context;
}
