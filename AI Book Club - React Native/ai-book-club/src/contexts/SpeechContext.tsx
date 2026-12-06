import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import * as Speech from 'expo-speech';

import { useBooks } from '@/contexts/BookContext';
import type { Book } from '@/contexts/BookContext';
import { useToast } from '@/contexts/ToastContext';
import {
  logComplete,
  logError,
  logInput,
  logOutput,
  logStart,
  logSuccess,
} from '@/helpers/log';
import { buildSpeechChunks } from '@/helpers/speech';
import type { SpeechChunk } from '@/helpers/speech';
import { loadBookText } from '@/services/bookStorage';

/* Android expo-speech memakai Locale.Builder().setLanguage(), jadi pakai kode bahasa saja ("id"), bukan "id-ID". */
export type SpeechLanguage = 'id' | 'en';
export type SpeechStatus = 'idle' | 'playing' | 'paused' | 'finished';

const RATES = [0.75, 1, 1.25, 1.5];
const EMPTY_CHUNKS: SpeechChunk[] = [];

type SpeechContextValue = {
  book: Book | undefined;
  loaded: boolean;
  status: SpeechStatus;
  language: SpeechLanguage;
  rate: number;
  chunks: SpeechChunk[];
  chunkIndex: number;
  currentPage: number;
  hasText: boolean;
  toggle: () => void;
  skip: (delta: number) => void;
  cycleRate: () => void;
  setLanguage: (language: SpeechLanguage) => void;
};

const SpeechContext = createContext<SpeechContextValue | null>(null);

export function SpeechProvider({ children }: { children: ReactNode }) {
  const { lastReadBook } = useBooks();
  const { showToast } = useToast();
  const bookId = lastReadBook?.id;
  const startPage = lastReadBook?.currentPage ?? 1;
  const [chunksState, setChunksState] = useState<{
    bookId: string;
    chunks: SpeechChunk[];
  } | null>(null);
  const [statusState, setStatus] = useState<SpeechStatus>('idle');
  const [indexState, setChunkIndex] = useState(0);
  const [language, setLanguage] = useState<SpeechLanguage>('id');
  const [rate, setRate] = useState(1);
  const generation = useRef(0);
  const chunkIndexRef = useRef(0);
  const chunksRef = useRef<SpeechChunk[]>([]);
  const startRef = useRef<(index: number) => void>(function noop() {});
  const chunksMatch = !!bookId && chunksState?.bookId === bookId;
  const chunks = useMemo(
    function selectChunks() {
      return chunksMatch && chunksState ? chunksState.chunks : EMPTY_CHUNKS;
    },
    [chunksMatch, chunksState]
  );
  const loaded = !bookId || chunksMatch;
  const status: SpeechStatus = bookId && loaded ? statusState : 'idle';
  const chunkIndex =
    bookId && chunksMatch && chunks.length > 0 ? Math.min(indexState, chunks.length - 1) : 0;

  useEffect(
    function syncChunksRef() {
      chunksRef.current = chunks;
    },
    [chunks]
  );

  useEffect(
    function syncChunkIndexRef() {
      chunkIndexRef.current = chunkIndex;
    },
    [chunkIndex]
  );

  useEffect(
    function loadSpeechText() {
      if (!bookId) return;

      let cancelled = false;
      generation.current += 1;
      void Speech.stop();
      logStart('SPEECH', 'load book text');
      logInput('SPEECH', 'bookId', bookId);

      loadBookText(bookId)
        .then(function applyText(text) {
          if (cancelled) return;
          const nextChunks = buildSpeechChunks(text, startPage);
          setChunksState({ bookId, chunks: nextChunks });
          setChunkIndex(0);
          setStatus('idle');
          logOutput('SPEECH', 'chunkCount', nextChunks.length);
          logSuccess('SPEECH', 'load book text');
          logComplete('SPEECH', 'load book text');
        })
        .catch(function onTextError(err: unknown) {
          if (cancelled) return;
          setChunksState({ bookId, chunks: [] });
          setChunkIndex(0);
          setStatus('idle');
          logError('SPEECH', 'Failed to load book text', {
            functionName: 'loadSpeechText()',
            reason: err instanceof Error ? err.message : String(err),
            stack: err instanceof Error ? err.stack : undefined,
          });
        });

      return function cancelLoad() {
        cancelled = true;
      };
    },
    [bookId, startPage]
  );

  useEffect(function stopOnUnmount() {
    return function cleanup() {
      generation.current += 1;
      void Speech.stop();
    };
  }, []);

  const start = useCallback(
    function start(index: number, overrideRate?: number, overrideLanguage?: SpeechLanguage) {
      const chunk = chunksRef.current[index];
      if (!chunk) return;

      const speechRate = overrideRate ?? rate;
      const speechLanguage = overrideLanguage ?? language;
      const currentGeneration = generation.current + 1;
      generation.current = currentGeneration;

      async function speakChunk() {
        await Speech.stop();
        if (currentGeneration !== generation.current) return;
        setChunkIndex(index);
        setStatus('playing');
        logStart('SPEECH', 'speak chunk');
        logInput('SPEECH', 'chunkIndex', index);
        logInput('SPEECH', 'page', chunk.page);
        Speech.speak(chunk.text, {
          language: speechLanguage,
          rate: speechRate,
          onDone: function handleDone() {
            if (currentGeneration !== generation.current) return;
            const next = index + 1;
            if (next < chunksRef.current.length) {
              startRef.current(next);
              return;
            }
            setStatus('finished');
            logOutput('SPEECH', 'chunksSpoken', chunksRef.current.length);
            logSuccess('SPEECH', 'speak chunk');
          },
          onStopped: function handleStopped() {
            if (currentGeneration !== generation.current) return;
            setStatus('paused');
          },
          onError: function handleError(error) {
            if (currentGeneration !== generation.current) return;
            setStatus('idle');
            showToast('Gagal memutar suara');
            logError('SPEECH', 'Failed to speak chunk', {
              functionName: 'speakChunk()',
              reason: error.message,
            });
          },
        });
      }

      void speakChunk();
    },
    [language, rate, showToast]
  );

  useEffect(
    function syncStartRef() {
      startRef.current = start;
    },
    [start]
  );

  const toggle = useCallback(
    function toggle() {
      if (status === 'playing') {
        generation.current += 1;
        void Speech.stop();
        setStatus('paused');
        return;
      }
      if (chunks.length === 0) return;
      const next = status === 'finished' ? 0 : chunkIndex;
      start(next);
    },
    [chunks.length, chunkIndex, start, status]
  );

  const jumpTo = useCallback(
    function jumpTo(index: number) {
      if (chunks.length === 0) return;
      const next = Math.max(0, Math.min(index, chunks.length - 1));
      if (status === 'playing') {
        start(next);
        return;
      }
      setChunkIndex(next);
      if (status === 'finished') setStatus('paused');
    },
    [chunks.length, start, status]
  );

  const skip = useCallback(
    function skip(delta: number) {
      jumpTo(chunkIndexRef.current + delta);
    },
    [jumpTo]
  );

  const cycleRate = useCallback(
    function cycleRate() {
      const nextRate = RATES[(RATES.indexOf(rate) + 1) % RATES.length];
      setRate(nextRate);
      if (status === 'playing') start(chunkIndexRef.current, nextRate);
    },
    [rate, start, status]
  );

  const selectLanguage = useCallback(
    function selectLanguage(value: SpeechLanguage) {
      setLanguage(value);
      if (status === 'playing') start(chunkIndexRef.current, undefined, value);
    },
    [start, status]
  );

  const currentPage = chunks[chunkIndex]?.page ?? startPage;
  const value = useMemo(
    () => ({
      book: lastReadBook,
      loaded,
      status,
      language,
      rate,
      chunks,
      chunkIndex,
      currentPage,
      hasText: chunks.length > 0,
      toggle,
      skip,
      cycleRate,
      setLanguage: selectLanguage,
    }),
    [
      lastReadBook,
      loaded,
      status,
      language,
      rate,
      chunks,
      chunkIndex,
      currentPage,
      toggle,
      skip,
      cycleRate,
      selectLanguage,
    ]
  );

  return <SpeechContext.Provider value={value}>{children}</SpeechContext.Provider>;
}

export function useSpeech() {
  const context = useContext(SpeechContext);
  if (!context) {
    throw new Error('useSpeech must be used within a SpeechProvider');
  }
  return context;
}
