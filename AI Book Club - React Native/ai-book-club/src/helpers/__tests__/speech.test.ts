import { describe, expect, it } from '@jest/globals';

import { buildSpeechChunks, MAX_SPEECH_CHUNK_LENGTH } from '@/helpers/speech';

describe('buildSpeechChunks', () => {
  it('returns no chunks for empty text', () => {
    expect(buildSpeechChunks('', 1)).toEqual([]);
    expect(buildSpeechChunks('   \n\n  ', 1)).toEqual([]);
  });

  it('splits pages and paragraphs and keeps page numbers', () => {
    const chunks = buildSpeechChunks('Satu\n\nDua\n\n\nTiga', 1);

    expect(chunks).toEqual([
      { page: 1, text: 'Satu' },
      { page: 2, text: 'Dua' },
      { page: 3, text: 'Tiga' },
    ]);
  });

  it('starts from the requested page and clamps out-of-range pages', () => {
    const text = 'Satu\n\nDua\n\nTiga';

    expect(buildSpeechChunks(text, 2).map((chunk) => chunk.page)).toEqual([2, 3]);
    expect(buildSpeechChunks(text, 99).map((chunk) => chunk.page)).toEqual([3]);
    expect(buildSpeechChunks(text, 0).map((chunk) => chunk.page)).toEqual([1, 2, 3]);
  });

  it('splits long paragraphs without cutting words', () => {
    const text = 'kata '.repeat(1000).trim();
    const chunks = buildSpeechChunks(text, 1);

    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks) {
      expect(chunk.text.length).toBeLessThanOrEqual(MAX_SPEECH_CHUNK_LENGTH);
      expect(chunk.text.startsWith('kata')).toBe(true);
      expect(chunk.text.endsWith('kata')).toBe(true);
    }
  });
});
