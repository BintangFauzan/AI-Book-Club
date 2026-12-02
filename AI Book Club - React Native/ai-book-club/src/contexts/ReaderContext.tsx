import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { AppState } from 'react-native';
import { useGlobalSearchParams } from 'expo-router';

import { DesignColors, Fonts } from '@/constants/theme';
import { useBooks } from '@/contexts/BookContext';
import type { Book } from '@/contexts/BookContext';
import { useHighlights } from '@/contexts/HighlightContext';
import { useToast } from '@/contexts/ToastContext';
import { computeProgress } from '@/helpers/book';
import {
  groupHighlightsByParagraph,
  groupRangesByParagraph,
  tokenize,
} from '@/helpers/reader';
import type { PendingSelection, Range, TextToken } from '@/helpers/reader';
import {
  logComplete,
  logError,
  logInfo,
  logInput,
  logOutput,
  logStart,
  logSuccess,
  logWarn,
} from '@/helpers/log';
import { mapHighlightRanges } from '@/helpers/translation';
import type { HighlightRange } from '@/helpers/translation';
import { loadBookText } from '@/services/bookStorage';
import type { Highlight } from '@/services/highlights';
import {
  isLanguageInstalled,
  loadPageTranslation,
  savePageTranslation,
  translatePage,
} from '@/services/translation';
import type { LanguageCode, PageTranslation } from '@/services/translation';

export type ReaderLanguage = LanguageCode | 'or';
export type TranslationStatus = 'idle' | 'downloading' | 'translating';

type ReaderContextValue = {
  book: Book | undefined;
  loaded: boolean;
  hasReadableText: boolean;
  current: number;
  total: number;
  percent: number;
  paragraphs: string[];
  goTo: (page: number) => void;
  changePage: (page: number) => void;
  bookHighlights: Highlight[];
  tokensByParagraph: TextToken[][];
  highlightsByParagraph: Map<number, Highlight[]>;
  rangesByParagraph: Map<number, HighlightRange[]>;
  selection: Range | null;
  pending: PendingSelection | null;
  highlightColor: string;
  setHighlightColor: (color: string) => void;
  draftColor: string;
  setDraftColor: (color: string) => void;
  draftNote: string;
  setDraftNote: (note: string) => void;
  openEditorFor: (highlight: Highlight) => void;
  openEditorById: (id: string) => void;
  closeEditor: () => void;
  handleWordPress: (
    page: number,
    index: number,
    start: number,
    end: number,
    tapTime: number
  ) => void;
  saveHighlight: (tapTime: number) => void;
  removeHighlight: () => void;
  fontFamily: string;
  fontSize: number;
  setFontFamily: (fontFamily: string) => void;
  changeFontSize: (delta: number) => void;
  language: ReaderLanguage;
  setLanguage: (language: ReaderLanguage) => void;
  translating: boolean;
  translationStatus: TranslationStatus;
  displayParagraphs: string[];
  translatedHighlights: HighlightRange[];
};

/* Jeda simpan progress supaya pindah halaman tidak menulis storage tiap ketukan. */
const PROGRESS_SAVE_DELAY_MS = 800;

const ReaderContext = createContext<ReaderContextValue | null>(null);

export function ReaderProvider({ children }: { children: ReactNode }) {
  const params = useGlobalSearchParams();
  const bookId = typeof params.bookId === 'string' ? params.bookId : undefined;
  const { books, loaded, updateProgress } = useBooks();
  const { highlights, saveHighlight: storeHighlight, removeHighlight: deleteHighlight } = useHighlights();
  const { showToast } = useToast();
  const book = books.find((b) => b.id === bookId);
  const [page, setPage] = useState<{ bookId: string; page: number } | null>(null);
  const [fontFamily, setFontFamily] = useState<string>(Fonts.serif);
  const [fontSize, setFontSize] = useState(18);
  const [languageChoice, setLanguageChoice] = useState<{
    bookId: string | undefined;
    value: ReaderLanguage;
  }>({ bookId, value: 'or' });
  const [bookText, setBookText] = useState<{ bookId: string; text: string } | null>(null);
  const [translation, setTranslation] = useState<
    { key: string; data: PageTranslation } | { key: string; error: true } | null
  >(null);
  const [translationStatus, setTranslationStatus] = useState<TranslationStatus>('idle');
  const [highlightColor, setHighlightColor] = useState<string>(DesignColors.sand);
  const [selection, setSelection] = useState<Range | null>(null);
  const [pending, setPending] = useState<PendingSelection | null>(null);
  const [draftColor, setDraftColor] = useState<string>(DesignColors.sand);
  const [draftNote, setDraftNote] = useState('');
  const pendingProgress = useRef<{
    bookId: string;
    currentPage: number;
    progressPercent: number;
  } | null>(null);
  const updateProgressRef = useRef(updateProgress);
  const loggedBookId = useRef<string | null>(null);
  const lastTap = useRef<{ page: number; index: number; start: number; time: number } | null>(
    null
  );
  const selectionRef = useRef<Range | null>(null);
  const language: ReaderLanguage = languageChoice.bookId === bookId ? languageChoice.value : 'or';
  const setLanguage = useCallback(
    function setLanguage(value: ReaderLanguage) {
      setLanguageChoice({ bookId, value });
    },
    [bookId]
  );
  // Halaman disimpan bersama bookId supaya halaman buku lain tidak terbawa.
  const currentPage = page && page.bookId === bookId ? page.page : book?.currentPage ?? 1;

  useEffect(
    function loadBookContent() {
      if (!bookId) return;
      let cancelled = false;
      logStart('READER', 'load book text');
      logInput('READER', 'bookId', bookId);
      loadBookText(bookId)
        .then(function applyText(text) {
          if (cancelled) return;
          setBookText({ bookId, text });
          logOutput('READER', 'extractedCharacters', text.length);
          logSuccess('READER', 'load book text');
        })
        .catch(function onTextError(err: unknown) {
          if (cancelled) return;
          setBookText({ bookId, text: '' });
          logError('READER', 'Failed to load book text', {
            functionName: 'loadBookText()',
            reason: err instanceof Error ? err.message : String(err),
            stack: err instanceof Error ? err.stack : undefined,
          });
        });
      return function cancelLoad() {
        cancelled = true;
      };
    },
    [bookId]
  );

  useEffect(
    function syncUpdateProgress() {
      updateProgressRef.current = updateProgress;
    },
    [updateProgress]
  );

  useEffect(
    function persistReadingProgress() {
      if (!book || currentPage === book.currentPage) {
        logInfo('READER', 'no progress change to persist');
        return;
      }
      const progressPercent =
        book.totalPages > 0 ? Math.round((currentPage / book.totalPages) * 100) : 0;
      logStart('READER', 'persist reading progress');
      logInput('READER', 'bookId', book.id);
      logInput('READER', 'currentPage', currentPage);
      logInput('READER', 'progressPercent', progressPercent);
      pendingProgress.current = { bookId: book.id, currentPage, progressPercent };
      const timer = setTimeout(function flushProgress() {
        pendingProgress.current = null;
        updateProgressRef.current(book.id, currentPage, progressPercent);
        logOutput('READER', 'progressPercent', progressPercent);
        logSuccess('READER', 'persist reading progress');
      }, PROGRESS_SAVE_DELAY_MS);
      return function cancelFlush() {
        clearTimeout(timer);
      };
    },
    [book, currentPage]
  );

  useEffect(function flushProgressOnBackground() {
    const subscription = AppState.addEventListener('change', function onAppStateChange(state) {
      const pending = pendingProgress.current;
      if (state === 'active' || !pending) return;
      // shortcut: progress could be lost if the app is killed while still active before the debounce fires.
      pendingProgress.current = null;
      updateProgressRef.current(pending.bookId, pending.currentPage, pending.progressPercent);
    });
    return function removeListener() {
      subscription.remove();
    };
  }, []);

  const text = bookText && bookText.bookId === bookId ? bookText.text : '';
  const pages = useMemo(
    function splitPages() {
      // Jangan buang segmen kosong: satu segmen = satu halaman PDF, termasuk halaman tanpa teks.
      return text ? text.split('\n\n') : [];
    },
    [text]
  );
  const total = pages.length > 0 ? pages.length : book?.totalPages ?? 0;
  const hasReadableText = pages.some((p) => p.trim().length > 0) && total > 0;
  const current = hasReadableText ? Math.max(1, Math.min(currentPage, total)) : 0;
  const percent = hasReadableText ? computeProgress(current, total) : 0;
  const content = hasReadableText ? pages[current - 1] : '';
  const paragraphs = useMemo(
    function splitParagraphs() {
      return content.split('\n').filter(Boolean);
    },
    [content]
  );
  const textLoaded = !bookId || bookText?.bookId === bookId;

  const bookHighlights = useMemo(
    function selectBookHighlights() {
      return (bookId && highlights[bookId]) || [];
    },
    [bookId, highlights]
  );

  const tokensByParagraph = useMemo(
    function tokenizeParagraphs() {
      return paragraphs.map(tokenize);
    },
    [paragraphs]
  );

  const highlightsByParagraph = useMemo(
    function selectParagraphHighlights() {
      return groupHighlightsByParagraph(bookHighlights, current);
    },
    [bookHighlights, current]
  );

  useEffect(
    function syncSelectionRef() {
      selectionRef.current = selection;
    },
    [selection]
  );

  const pageHighlights = useMemo(
    function selectPageHighlights() {
      if (!bookId) return [];
      return (highlights[bookId] ?? []).filter((highlight) => highlight.page === current);
    },
    [bookId, current, highlights]
  );

  useEffect(
    function translateCurrentPage() {
      if (!bookId || language === 'or' || !hasReadableText) return;

      let cancelled = false;
      let poll: ReturnType<typeof setInterval> | undefined;
      const key = `${bookId}:${language}:${current}`;
      const targetLanguage: LanguageCode = language;
      const targetPage = current;
      const sourceParagraphs = (pages[targetPage - 1] ?? '').split('\n').filter(Boolean);
      const quotes = pageHighlights
        .filter((highlight) => highlight.text)
        .map((highlight) => ({ id: highlight.id, text: highlight.text }));

      function stopPoll() {
        if (poll !== undefined) {
          clearInterval(poll);
          poll = undefined;
        }
      }

      /* Tidak ada event progres dari native, jadi status unduhan dipantau lewat polling. */
      function watchModelDownload() {
        setTranslationStatus('downloading');
        poll = setInterval(function checkModel() {
          isLanguageInstalled(targetLanguage).then(function updateStatus(installed) {
            if (cancelled || !installed) return;
            stopPoll();
            setTranslationStatus('translating');
          });
        }, 2000);
      }

      function startPhase(withModelCheck: boolean): Promise<void> {
        if (!withModelCheck) {
          setTranslationStatus('translating');
          return Promise.resolve();
        }
        return isLanguageInstalled(targetLanguage).then(function setPhase(installed) {
          if (cancelled) return;
          if (installed) {
            setTranslationStatus('translating');
          } else {
            watchModelDownload();
          }
        });
      }

      function finishTranslation() {
        stopPoll();
        setTranslationStatus('idle');
      }

      loadPageTranslation(bookId, targetLanguage, targetPage)
        .then(function useCachedPage(cached) {
          if (cancelled) return null;
          if (!cached) {
            return startPhase(true).then(function runTranslation() {
              if (cancelled) return null;
              return translatePage(sourceParagraphs, quotes, targetLanguage).then(function saveNewPage(data) {
                if (cancelled) return null;
                setTranslation({ key, data });
                savePageTranslation(bookId, targetLanguage, targetPage, data);
                finishTranslation();
                return null;
              });
            });
          }
          const missingQuotes = quotes.filter((quote) => !cached.quotes[quote.id]);
          if (missingQuotes.length === 0) {
            setTranslation({ key, data: cached });
            finishTranslation();
            return null;
          }
          return startPhase(false).then(function translateMissingQuotes() {
            if (cancelled) return null;
            return translatePage([], missingQuotes, targetLanguage).then(function mergeQuotes(extra) {
              if (cancelled) return null;
              const merged = {
                paragraphs: cached.paragraphs,
                quotes: { ...cached.quotes, ...extra.quotes },
              };
              setTranslation({ key, data: merged });
              savePageTranslation(bookId, targetLanguage, targetPage, merged);
              finishTranslation();
              return null;
            });
          });
        })
        .catch(function onTranslateError(err: unknown) {
          if (cancelled) return;
          stopPoll();
          setTranslationStatus('idle');
          const code = err instanceof Error && 'code' in err ? String(err.code) : '?';
          const detail = err instanceof Error ? err.message : String(err);
          setTranslation({ key, error: true });
          // Tampilkan kode asli dari native supaya penyebab bisa dibaca langsung di HP.
          showToast(`Gagal menerjemahkan (${code}): ${detail}`);
          logError('TRANSLATION', 'Failed to translate page', {
            functionName: 'translateCurrentPage()',
            reason: `${code} ${detail}`,
          });
        });

      return function cancelTranslation() {
        cancelled = true;
        stopPoll();
        // Reset supaya status dari buku/halaman sebelumnya tidak tampil sesaat di halaman baru.
        setTranslationStatus('idle');
      };
    },
    [bookId, current, hasReadableText, language, pages, pageHighlights, showToast]
  );

  useEffect(
    function logReaderOpen() {
      if (!book) {
        if (bookId) {
          logWarn('READER', 'book not found');
          logInput('READER', 'requestedBookId', bookId);
        }
        return;
      }
      if (loggedBookId.current === book.id) return;
      loggedBookId.current = book.id;
      logStart('READER', 'open reader');
      logInput('READER', 'bookId', book.id);
      logInput('READER', 'title', book.title);
      // Buku yang baru dibuka tetap dihitung "terakhir dibaca" walau halaman belum berubah.
      updateProgressRef.current(book.id, book.currentPage, book.progressPercent);
      logInput('READER', 'totalPages', book.totalPages);
      logInput('READER', 'currentPage', book.currentPage);
      logInput('READER', 'extractedCharacters', text.length);
      logOutput('READER', 'renderedPage', current);
      logOutput('READER', 'totalRenderPages', total);
      logOutput('READER', 'progressPercent', percent);
      logSuccess('READER', 'open reader');
      if (total > 0) {
        logInfo('READER', 'reader ready');
        logComplete('READER', 'open reader');
      }
    },
    [book, bookId, current, total, percent, text]
  );

  const goTo = useCallback(
    function goTo(next: number) {
      if (!bookId) return;
      logStart('READER', 'navigate page');
      logInput('READER', 'requestedPage', next);
      logInput('READER', 'currentPage', current);
      const target = Math.max(1, Math.min(next, total));
      setPage({ bookId, page: target });
      logOutput('READER', 'targetPage', target);
      logSuccess('READER', 'navigate page');
    },
    [bookId, current, total]
  );

  const changeFontSize = useCallback(function changeFontSize(delta: number) {
    setFontSize((size) => Math.max(12, Math.min(32, size + delta)));
  }, []);

  const changePage = useCallback(
    function changePage(next: number) {
      setSelection(null);
      setPending(null);
      goTo(next);
    },
    [goTo]
  );

  const openEditorFor = useCallback(function openEditorFor(highlight: Highlight) {
    setSelection(null);
    setDraftColor(highlight.color);
    setDraftNote(highlight.note);
    setPending({
      id: highlight.id,
      page: highlight.page,
      index: highlight.index,
      start: highlight.start,
      end: highlight.end,
    });
  }, []);

  const closeEditor = useCallback(function closeEditor() {
    setPending(null);
    setSelection(null);
  }, []);

  const openEditorById = useCallback(
    function openEditorById(id: string) {
      const highlight = bookHighlights.find((item) => item.id === id);
      if (highlight) openEditorFor(highlight);
    },
    [bookHighlights, openEditorFor]
  );

  const openEditor = useCallback(
    function openEditor(range: Range) {
      const existing = bookHighlights.find(
        (h) =>
          h.page === range.page &&
          h.index === range.index &&
          h.start === range.start &&
          h.end === range.end
      );
      if (existing) {
        openEditorFor(existing);
        return;
      }
      setDraftColor(highlightColor);
      setDraftNote('');
      setPending(range);
    },
    [bookHighlights, highlightColor, openEditorFor]
  );

  const handleWordPress = useCallback(
    function handleWordPress(
      page: number,
      index: number,
      start: number,
      end: number,
      tapTime: number
    ) {
      const existing = bookHighlights.find(
        (h) => h.page === page && h.index === index && start >= h.start && start < h.end
      );
      if (existing) {
        openEditorFor(existing);
        lastTap.current = null;
        return;
      }
      const previous = lastTap.current;
      const isDoubleTap =
        previous !== null &&
        previous.page === page &&
        previous.index === index &&
        previous.start === start &&
        tapTime - previous.time < 350;
      if (!isDoubleTap) {
        lastTap.current = { page, index, start, time: tapTime };
        return;
      }
      lastTap.current = null;
      const activeSelection = selectionRef.current;
      if (activeSelection && activeSelection.page === page && activeSelection.index === index) {
        const range = {
          page,
          index,
          start: Math.min(activeSelection.start, start),
          end: Math.max(activeSelection.end, end),
        };
        setSelection(range);
        openEditor(range);
        return;
      }
      setSelection({ page, index, start, end });
      showToast('Dobel ketuk kata akhir untuk menandai kutipan');
    },
    [bookHighlights, openEditor, openEditorFor, showToast]
  );

  const saveHighlight = useCallback(
    function saveHighlight(tapTime: number) {
      if (!book || !pending) return;
      const id = pending.id ?? `${pending.page}:${pending.index}:${pending.start}:${pending.end}`;
      const highlight: Highlight = {
        id,
        page: pending.page,
        index: pending.index,
        start: pending.start,
        end: pending.end,
        color: draftColor,
        note: draftNote.trim(),
        text: paragraphs[pending.index].slice(pending.start, pending.end).trim(),
        savedAt: tapTime,
      };
      storeHighlight(book.id, highlight);
      setPending(null);
      setSelection(null);
      showToast('Kutipan disimpan');
    },
    [book, pending, paragraphs, draftColor, draftNote, storeHighlight, showToast]
  );

  const removeHighlight = useCallback(
    function removeHighlight() {
      if (!book || !pending || !pending.id) return;
      deleteHighlight(book.id, pending.id);
      setPending(null);
      setSelection(null);
      showToast('Kutipan dihapus');
    },
    [book, pending, deleteHighlight, showToast]
  );

  const translationKey = bookId ? `${bookId}:${language}:${current}` : '';
  const activeTranslation =
    translation && translation.key === translationKey && 'data' in translation
      ? translation.data
      : null;
  const translating =
    !!bookId && hasReadableText && language !== 'or' && translation?.key !== translationKey;
  const displayParagraphs = activeTranslation?.paragraphs ?? paragraphs;
  const translatedHighlights = useMemo(
    function mapTranslatedHighlights() {
      if (!activeTranslation) return [];
      return mapHighlightRanges(activeTranslation.paragraphs, activeTranslation.quotes, pageHighlights);
    },
    [activeTranslation, pageHighlights]
  );
  const rangesByParagraph = useMemo(
    function selectParagraphRanges() {
      return groupRangesByParagraph(translatedHighlights);
    },
    [translatedHighlights]
  );

  const value = useMemo(
    () => ({
      book,
      loaded: loaded && textLoaded,
      hasReadableText,
      current,
      total,
      percent,
      paragraphs,
      goTo,
      changePage,
      bookHighlights,
      tokensByParagraph,
      highlightsByParagraph,
      rangesByParagraph,
      selection,
      pending,
      highlightColor,
      setHighlightColor,
      draftColor,
      setDraftColor,
      draftNote,
      setDraftNote,
      openEditorFor,
      openEditorById,
      closeEditor,
      handleWordPress,
      saveHighlight,
      removeHighlight,
      fontFamily,
      fontSize,
      setFontFamily,
      changeFontSize,
      language,
      setLanguage,
      translating,
      translationStatus,
      displayParagraphs,
      translatedHighlights,
    }),
    [
      book,
      loaded,
      textLoaded,
      hasReadableText,
      current,
      total,
      percent,
      paragraphs,
      goTo,
      changePage,
      bookHighlights,
      tokensByParagraph,
      highlightsByParagraph,
      rangesByParagraph,
      selection,
      pending,
      highlightColor,
      draftColor,
      draftNote,
      openEditorFor,
      openEditorById,
      closeEditor,
      handleWordPress,
      saveHighlight,
      removeHighlight,
      fontFamily,
      fontSize,
      changeFontSize,
      language,
      setLanguage,
      translating,
      translationStatus,
      displayParagraphs,
      translatedHighlights,
    ]
  );

  return <ReaderContext.Provider value={value}>{children}</ReaderContext.Provider>;
}

export function useReader() {
  const context = useContext(ReaderContext);
  if (!context) {
    throw new Error('useReader must be used within a ReaderProvider');
  }
  return context;
}
