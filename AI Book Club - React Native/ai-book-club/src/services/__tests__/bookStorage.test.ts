import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';

import type { Book } from '@/contexts/BookContext';
import {
  bookTextKey,
  loadBookText,
  loadBooksMeta,
  saveBookText,
  saveBooksMeta,
} from '@/services/bookStorage';

const mockStore = new Map<string, string>();

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn((key: string) => Promise.resolve(mockStore.get(key) ?? null)),
    setItem: jest.fn((key: string, value: string) => {
      mockStore.set(key, value);
      return Promise.resolve();
    }),
  },
}));

const BOOKS_KEY = '@folio_books';

function makeBook(overrides: Partial<Book> = {}): Book {
  return {
    id: 'book-1',
    title: 'Buku',
    author: 'Penulis',
    coverColor: '#fff',
    coverText: 'B',
    uri: 'file:///books/book-1.pdf',
    totalPages: 2,
    currentPage: 1,
    progressPercent: 0,
    addedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('bookStorage', () => {
  beforeEach(() => {
    mockStore.clear();
    jest.clearAllMocks();
  });

  it('moves legacy inline text into its own key during migration', async () => {
    const legacy = { ...makeBook(), text: 'Halaman satu\n\nHalaman dua' };
    mockStore.set(BOOKS_KEY, JSON.stringify([legacy]));

    const books = await loadBooksMeta();

    expect(books).toHaveLength(1);
    expect(books[0].text).toBeUndefined();
    expect(mockStore.get(bookTextKey('book-1'))).toBe('Halaman satu\n\nHalaman dua');
    expect(JSON.parse(mockStore.get(BOOKS_KEY) ?? '[]')[0].text).toBeUndefined();
  });

  it('keeps metadata untouched when writing legacy text fails', async () => {
    const raw = JSON.stringify([{ ...makeBook(), text: 'isi' }]);
    mockStore.set(BOOKS_KEY, raw);
    const setItem = AsyncStorage.setItem as unknown as jest.Mock;
    setItem.mockImplementationOnce(() => Promise.reject(new Error('disk penuh')));

    await expect(loadBooksMeta()).rejects.toThrow('disk penuh');
    expect(mockStore.get(BOOKS_KEY)).toBe(raw);
  });

  it('round-trips book text in its own key', async () => {
    await saveBookText('book-2', 'isi buku');
    await expect(loadBookText('book-2')).resolves.toBe('isi buku');
    await expect(loadBookText('book-missing')).resolves.toBe('');
  });

  it('writes metadata without text', async () => {
    await saveBooksMeta([makeBook({ text: 'tidak ikut tersimpan' })]);

    const stored = JSON.parse(mockStore.get(BOOKS_KEY) ?? '[]');
    expect(stored[0].text).toBeUndefined();
    expect(stored[0].title).toBe('Buku');
  });
});
