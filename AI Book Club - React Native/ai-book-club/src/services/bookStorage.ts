import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  documentDirectory,
  getInfoAsync,
  makeDirectoryAsync,
  readAsStringAsync,
  writeAsStringAsync,
} from 'expo-file-system/legacy';

import type { Book } from '@/contexts/BookContext';
import { logError } from '@/helpers/log';

const BOOKS_KEY = '@folio_books';
const TEXT_KEY_PREFIX = '@folio_book_text:';
const BOOK_DIR = `${documentDirectory ?? ''}books/`;
const HAS_STORAGE = documentDirectory != null;

type StoredBook = Book & { text?: string };

export function bookTextKey(bookId: string): string {
  return `${TEXT_KEY_PREFIX}${bookId}`;
}

export function bookTextFile(bookId: string): string {
  return `${BOOK_DIR}${bookId}.txt`;
}

export function toBookMeta(book: Book): Book {
  const meta: StoredBook = { ...book };
  delete meta.text;
  return meta;
}

async function ensureBookDir(): Promise<void> {
  const info = await getInfoAsync(BOOK_DIR);
  if (!info.exists) await makeDirectoryAsync(BOOK_DIR, { intermediates: true });
}

export async function saveBookText(bookId: string, text: string): Promise<void> {
  if (!HAS_STORAGE) {
    await AsyncStorage.setItem(bookTextKey(bookId), text);
    return;
  }
  await ensureBookDir();
  await writeAsStringAsync(bookTextFile(bookId), text);
  // Key lama tidak dipakai lagi; hapus setelah file tersimpan.
  await AsyncStorage.removeItem(bookTextKey(bookId));
}

export async function loadBookText(bookId: string): Promise<string> {
  if (HAS_STORAGE) {
    const info = await getInfoAsync(bookTextFile(bookId));
    if (info.exists) return readAsStringAsync(bookTextFile(bookId));
  }
  const legacy = await AsyncStorage.getItem(bookTextKey(bookId));
  if (legacy === null) return '';

  try {
    await saveBookText(bookId, legacy);
  } catch (err: unknown) {
    // File gagal ditulis: teks lama tetap dibaca supaya buku tidak tampil kosong.
    logError('BOOK_STORAGE', 'Failed to migrate book text to file', {
      functionName: 'loadBookText()',
      reason: err instanceof Error ? err.message : String(err),
      stack: err instanceof Error ? err.stack : undefined,
    });
  }
  return legacy;
}

export async function saveBooksMeta(books: Book[]): Promise<void> {
  await AsyncStorage.setItem(BOOKS_KEY, JSON.stringify(books.map(toBookMeta)));
}

/*
  Buku lama menyimpan teks di key metadata atau key AsyncStorage per buku.
  Pindahkan teks ke file dulu, baru metadata ditimpa, supaya migrasi yang gagal
  di tengah tidak menghapus teks.
*/
export async function loadBooksMeta(): Promise<Book[]> {
  const raw = await AsyncStorage.getItem(BOOKS_KEY);
  if (!raw) return [];
  const parsed = JSON.parse(raw) as StoredBook[];
  const legacy = parsed.filter((book) => typeof book.text === 'string');
  if (legacy.length === 0) return parsed.map(toBookMeta);

  for (const book of legacy) {
    await saveBookText(book.id, book.text ?? '');
  }
  const meta = parsed.map(toBookMeta);
  await saveBooksMeta(meta);
  return meta;
}
