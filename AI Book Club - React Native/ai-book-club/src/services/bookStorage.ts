import AsyncStorage from '@react-native-async-storage/async-storage';

import type { Book } from '@/contexts/BookContext';

const BOOKS_KEY = '@folio_books';
const TEXT_KEY_PREFIX = '@folio_book_text:';

type StoredBook = Book & { text?: string };

export function bookTextKey(bookId: string): string {
  return `${TEXT_KEY_PREFIX}${bookId}`;
}

export function toBookMeta(book: Book): Book {
  const meta: StoredBook = { ...book };
  delete meta.text;
  return meta;
}

export async function saveBookText(bookId: string, text: string): Promise<void> {
  await AsyncStorage.setItem(bookTextKey(bookId), text);
}

export async function loadBookText(bookId: string): Promise<string> {
  const text = await AsyncStorage.getItem(bookTextKey(bookId));
  return text ?? '';
}

export async function saveBooksMeta(books: Book[]): Promise<void> {
  await AsyncStorage.setItem(BOOKS_KEY, JSON.stringify(books.map(toBookMeta)));
}

/*
  Buku lama menyimpan teks di key metadata. Pindahkan teks ke key per buku dulu,
  baru metadata ditimpa, supaya migrasi yang gagal di tengah tidak menghapus teks.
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
