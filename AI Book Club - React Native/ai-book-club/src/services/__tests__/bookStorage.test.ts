import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';

import type { Book } from '@/contexts/BookContext';
import {
  bookTextFile,
  bookTextKey,
  loadBookText,
  loadBooksMeta,
  saveBookText,
  saveBooksMeta,
} from '@/services/bookStorage';

const mockStore = new Map<string, string>();
const mockFiles = new Map<string, string>();

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn((key: string) => Promise.resolve(mockStore.get(key) ?? null)),
    setItem: jest.fn((key: string, value: string) => {
      mockStore.set(key, value);
      return Promise.resolve();
    }),
    removeItem: jest.fn((key: string) => {
      mockStore.delete(key);
      return Promise.resolve();
    }),
  },
}));

jest.mock('expo-file-system/legacy', () => ({
  documentDirectory: 'file:///docs/',
  getInfoAsync: jest.fn((uri: string) =>
    Promise.resolve(uri.endsWith('/') ? { exists: true } : { exists: mockFiles.has(uri) })
  ),
  makeDirectoryAsync: jest.fn(() => Promise.resolve()),
  readAsStringAsync: jest.fn((uri: string) => Promise.resolve(mockFiles.get(uri) ?? '')),
  writeAsStringAsync: jest.fn((uri: string, text: string) => {
    mockFiles.set(uri, text);
    return Promise.resolve();
  }),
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
    mockFiles.clear();
    jest.clearAllMocks();
  });

  it('moves legacy inline text into its own file during metadata migration', async () => {
    const legacy = { ...makeBook(), text: 'Halaman satu\n\nHalaman dua' };
    mockStore.set(BOOKS_KEY, JSON.stringify([legacy]));

    const books = await loadBooksMeta();

    expect(books).toHaveLength(1);
    expect(books[0].text).toBeUndefined();
    expect(mockFiles.get(bookTextFile('book-1'))).toBe('Halaman satu\n\nHalaman dua');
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

  it('round-trips book text in a file, not AsyncStorage', async () => {
    await saveBookText('book-2', 'isi buku');

    expect(mockFiles.get(bookTextFile('book-2'))).toBe('isi buku');
    expect(mockStore.has(bookTextKey('book-2'))).toBe(false);
    await expect(loadBookText('book-2')).resolves.toBe('isi buku');
    await expect(loadBookText('book-missing')).resolves.toBe('');
  });

  it('migrates text from its old AsyncStorage key to a file', async () => {
    mockStore.set(bookTextKey('book-3'), 'teks lama');

    await expect(loadBookText('book-3')).resolves.toBe('teks lama');
    expect(mockFiles.get(bookTextFile('book-3'))).toBe('teks lama');
    expect(mockStore.has(bookTextKey('book-3'))).toBe(false);
  });

  it('still reads legacy text when the file migration fails', async () => {
    mockStore.set(bookTextKey('book-4'), 'tetap terbaca');
    const fs = jest.requireMock('expo-file-system/legacy') as {
      writeAsStringAsync: jest.MockedFunction<() => Promise<void>>;
    };
    fs.writeAsStringAsync.mockRejectedValueOnce(new Error('disk penuh'));

    await expect(loadBookText('book-4')).resolves.toBe('tetap terbaca');
  });

  it('writes metadata without text', async () => {
    await saveBooksMeta([makeBook({ text: 'tidak ikut tersimpan' })]);

    const stored = JSON.parse(mockStore.get(BOOKS_KEY) ?? '[]');
    expect(stored[0].text).toBeUndefined();
    expect(stored[0].title).toBe('Buku');
  });
});
