import type { HighlightRange } from '@/helpers/translation';
import type { Highlight } from '@/services/highlights';

export type TextToken = {
  text: string;
  start: number;
  end: number;
};

export type Range = {
  page: number;
  index: number;
  start: number;
  end: number;
};

export type PendingSelection = Range & { id?: string };

/**
 * Memecah teks menjadi token kata beserta posisi awal/akhir karakternya,
 * sehingga pengguna bisa memblok sebagian teks. Spasi setelah kata ikut masuk token.
 */
export function tokenize(text: string): TextToken[] {
  const tokens: TextToken[] = [];
  const pattern = /\S+\s*/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    tokens.push({ text: match[0], start: match.index, end: match.index + match[0].length });
  }
  return tokens;
}

/**
 * Mengelompokkan highlight milik satu halaman berdasarkan indeks paragraf,
 * supaya saat render paragraf tidak perlu memfilter seluruh daftar highlight.
 */
export function groupHighlightsByParagraph(
  highlights: Highlight[],
  page: number
): Map<number, Highlight[]> {
  const grouped = new Map<number, Highlight[]>();
  for (const highlight of highlights) {
    if (highlight.page !== page) continue;
    const list = grouped.get(highlight.index);
    if (list) {
      list.push(highlight);
    } else {
      grouped.set(highlight.index, [highlight]);
    }
  }
  return grouped;
}

/** Mengelompokkan rentang highlight berdasarkan indeks paragrafnya. */
export function groupRangesByParagraph(ranges: HighlightRange[]): Map<number, HighlightRange[]> {
  const grouped = new Map<number, HighlightRange[]>();
  for (const range of ranges) {
    const list = grouped.get(range.index);
    if (list) {
      list.push(range);
    } else {
      grouped.set(range.index, [range]);
    }
  }
  return grouped;
}
