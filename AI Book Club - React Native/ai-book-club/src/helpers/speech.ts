export type SpeechChunk = {
  page: number;
  text: string;
};

/* Batas aman di bawah maxSpeechInputLength Android (~4000 karakter). */
export const MAX_SPEECH_CHUNK_LENGTH = 3500;

function splitLongText(text: string): string[] {
  if (text.length <= MAX_SPEECH_CHUNK_LENGTH) return [text];

  const parts: string[] = [];
  let rest = text;
  while (rest.length > MAX_SPEECH_CHUNK_LENGTH) {
    const slice = rest.slice(0, MAX_SPEECH_CHUNK_LENGTH);
    const cut = slice.lastIndexOf(' ');
    const index = cut > 0 ? cut : MAX_SPEECH_CHUNK_LENGTH;
    parts.push(rest.slice(0, index).trim());
    rest = rest.slice(index).trim();
  }
  if (rest) parts.push(rest);
  return parts;
}

/**
 * Memecah teks buku menjadi potongan per paragraf, mulai dari halaman tertentu.
 * Satu halaman dipisah dengan "\n\n" dan paragraf dengan "\n", sama seperti Reader.
 */
export function buildSpeechChunks(text: string, startPage: number): SpeechChunk[] {
  if (!text.trim()) return [];

  const pages = text.split('\n\n');
  const firstPage = Math.max(1, Math.min(startPage, pages.length));
  const chunks: SpeechChunk[] = [];

  for (let index = firstPage - 1; index < pages.length; index += 1) {
    const paragraphs = pages[index]
      .split('\n')
      .map((paragraph) => paragraph.trim())
      .filter(Boolean);

    for (const paragraph of paragraphs) {
      for (const part of splitLongText(paragraph)) {
        chunks.push({ page: index + 1, text: part });
      }
    }
  }

  return chunks;
}
