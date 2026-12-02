import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Platform } from 'react-native';
import { getDocumentAsync } from 'expo-document-picker';

import { importBook } from '@/services/pdf';
import { loadBooksMeta, saveBookText, saveBooksMeta, toBookMeta } from '@/services/bookStorage';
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
import { useToast } from '@/contexts/ToastContext';

const BOOKS_STORAGE_LABEL = '@folio_books';

export type Book = {
  id: string;
  title: string;
  author: string;
  coverColor: string;
  coverText: string;
  uri: string;
  totalPages: number;
  currentPage: number;
  progressPercent: number;
  /* Hanya ada saat buku baru diimpor; teks disimpan terpisah di file. */
  text?: string;
  addedAt: string;
  /* Diisi setiap buku dibuka atau halamannya berubah; dipakai Home untuk "lanjut membaca". */
  lastReadAt?: string;
};

type BookContextValue = {
  books: Book[];
  loaded: boolean;
  importing: boolean;
  importProgress: number;
  /* Buku terakhir dibaca; sebelum pernah dibaca, buku yang terakhir ditambahkan. */
  lastReadBook: Book | undefined;
  addBook: (book: Book) => Promise<void>;
  updateProgress: (bookId: string, currentPage: number, progressPercent: number) => void;
  importBookFromDevice: () => Promise<Book | null>;
  searchBooks: (query: string) => Book[];
};

const BookContext = createContext<BookContextValue | null>(null);

export function BookProvider({ children }: { children: ReactNode }) {
  const { showToast } = useToast();
  const [books, setBooks] = useState<Book[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);

  useEffect(() => {
    logStart('BOOK_STORAGE', 'load books');
    logInput('BOOK_STORAGE', 'storageKey', BOOKS_STORAGE_LABEL);
    loadBooksMeta()
      .then((storedBooks) => {
        setBooks(storedBooks);
        logOutput('BOOK_STORAGE', 'loadedBooks', storedBooks.length);
        logSuccess('BOOK_STORAGE', 'load books');
      })
      .catch((err: unknown) => {
        setBooks([]);
        logError('BOOK_STORAGE', 'Failed to load books', {
          functionName: 'useBooks()',
          reason: err instanceof Error ? err.message : String(err),
          stack: err instanceof Error ? err.stack : undefined,
        });
        logComplete('BOOK_STORAGE', 'load books');
      })
      .finally(() => setLoaded(true));
  }, []);

  const addBook = useCallback(function addBook(book: Book): Promise<void> {
    logStart('BOOK_STORAGE', 'add book');
    logInput('BOOK_STORAGE', 'bookId', book.id);
    logInput('BOOK_STORAGE', 'title', book.title);
    logInput('BOOK_STORAGE', 'totalPages', book.totalPages);
    const text = book.text;
    const meta = toBookMeta(book);
    /* Teks ditulis dulu supaya reader yang langsung membuka buku ini sudah menemukannya. */
    const saveText = text ? saveBookText(book.id, text) : Promise.resolve();
    return saveText
      .then(function persistMeta() {
        setBooks((prev) => {
          const next = [meta, ...prev];
          saveBooksMeta(next).catch((err: unknown) => {
            logError('BOOK_STORAGE', 'Failed to persist added book', {
              functionName: 'addBook()',
              reason: err instanceof Error ? err.message : String(err),
              stack: err instanceof Error ? err.stack : undefined,
            });
          });
          logOutput('BOOK_STORAGE', 'totalBooks', next.length);
          logSuccess('BOOK_STORAGE', 'add book');
          return next;
        });
      })
      .catch((err: unknown) => {
        logError('BOOK_STORAGE', 'Failed to save book text', {
          functionName: 'addBook()',
          reason: err instanceof Error ? err.message : String(err),
          stack: err instanceof Error ? err.stack : undefined,
        });
        throw err;
      });
  }, []);

  const updateProgress = useCallback(
    function updateProgress(bookId: string, currentPage: number, progressPercent: number) {
      logStart('BOOK_STORAGE', 'update progress');
      logInput('BOOK_STORAGE', 'bookId', bookId);
      logInput('BOOK_STORAGE', 'currentPage', currentPage);
      logInput('BOOK_STORAGE', 'progressPercent', progressPercent);
      setBooks((prev) => {
        const lastReadAt = new Date().toISOString();
        const next = prev.map((b) =>
          b.id === bookId ? { ...b, currentPage, progressPercent, lastReadAt } : b
        );
        saveBooksMeta(next).catch((err: unknown) => {
          logError('BOOK_STORAGE', 'Failed to persist progress update', {
            functionName: 'updateProgress()',
            reason: err instanceof Error ? err.message : String(err),
            stack: err instanceof Error ? err.stack : undefined,
          });
        });
        const updated = next.find((b) => b.id === bookId);
        logOutput('BOOK_STORAGE', 'bookFound', !!updated);
        logSuccess('BOOK_STORAGE', 'update progress');
        return next;
      });
    },
    []
  );

  const importBookFromDevice = useCallback(
    async function importBookFromDevice(): Promise<Book | null> {
      logStart('PDF_IMPORT', 'file picker');
      setImportProgress(0);
      try {
        logInfo('PDF_IMPORT', 'Opening device file picker (PDF only)');
        const result = await getDocumentAsync({
          type: 'application/pdf',
          copyToCacheDirectory: Platform.OS !== 'android',
        });
        if (result.canceled || result.assets.length === 0) {
          logWarn('PDF_IMPORT', 'File picker cancelled or no asset selected');
          return null;
        }
        setImporting(true);
        const asset = result.assets[0];
        logInput('PDF_IMPORT', 'fileName', asset.name ?? 'Buku PDF');
        logInput('PDF_IMPORT', 'uri', asset.uri);
        logOutput('PDF_IMPORT', 'assetSelected', asset.name ?? 'Buku PDF');

        function handleProgress(percent: number) {
          setImportProgress(percent);
        }

        const book = await importBook(asset.uri, asset.name ?? 'Buku PDF', handleProgress);
        setImporting(false);
        await addBook(book);
        showToast('Buku ditambahkan ke rak');
        logInput('READER', 'bookId', book.id);
        logOutput('PDF_IMPORT', 'navigateTo', `/reader?bookId=${book.id}`);
        logSuccess('PDF_IMPORT', 'file picker');
        return book;
      } catch (err: unknown) {
        logError('PDF_IMPORT', 'Failed to process PDF', {
          functionName: 'importBookFromDevice()',
          reason: err instanceof Error ? err.message : 'Unknown error',
          stack: err instanceof Error ? err.stack : undefined,
        });
        showToast('Gagal memproses PDF');
        return null;
      } finally {
        setImporting(false);
        logComplete('PDF_IMPORT', 'file picker');
      }
    },
    [addBook, showToast]
  );

  const searchBooks = useCallback(
    function searchBooks(query: string): Book[] {
      const normalizedQuery = query.trim().toLowerCase();
      if (!normalizedQuery) {
        return books;
      }
      logStart('BOOK_SEARCH', 'search books');
      logInput('BOOK_SEARCH', 'query', normalizedQuery);
      const result = books.filter(
        (book) =>
          book.title.toLowerCase().includes(normalizedQuery) ||
          book.author.toLowerCase().includes(normalizedQuery)
      );
      logOutput('BOOK_SEARCH', 'resultCount', result.length);
      logSuccess('BOOK_SEARCH', 'search books');
      return result;
    },
    [books]
  );

  const lastReadBook = useMemo(
    function selectLastReadBook() {
      return books.reduce<Book | undefined>(function newer(latest, candidate) {
        if (!latest) return candidate;
        const latestTime = latest.lastReadAt ?? latest.addedAt;
        const candidateTime = candidate.lastReadAt ?? candidate.addedAt;
        return candidateTime > latestTime ? candidate : latest;
      }, undefined);
    },
    [books]
  );

  const value = useMemo(
    () => ({
      books,
      loaded,
      importing,
      importProgress,
      lastReadBook,
      addBook,
      updateProgress,
      importBookFromDevice,
      searchBooks,
    }),
    [
      books,
      loaded,
      importing,
      importProgress,
      lastReadBook,
      addBook,
      updateProgress,
      importBookFromDevice,
      searchBooks,
    ]
  );

  return <BookContext.Provider value={value}>{children}</BookContext.Provider>;
}

export function useBooks() {
  const context = useContext(BookContext);
  if (!context) {
    throw new Error('useBooks must be used within a BookProvider');
  }
  return context;
}
