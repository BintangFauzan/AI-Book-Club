import { describe, expect, it } from '@jest/globals';

import { TOUR_STEPS, firstStep, nextStep } from '../tour';

describe('tour', function tourSuite() {
  it('memulai fase impor dari Home', function firstImportStep() {
    expect(firstStep('import')?.id).toBe('import-home');
  });

  it('memulai fase reader dari pengaturan font', function firstReaderStep() {
    expect(firstStep('reader')?.id).toBe('read-font');
  });

  it('berhenti di akhir fase impor', function importEnds() {
    expect(nextStep('import-home')?.id).toBe('import-library');
    expect(nextStep('import-library')).toBeUndefined();
  });

  it('berhenti di akhir fase reader', function readerEnds() {
    expect(nextStep('read-font')?.id).toBe('read-highlight');
    expect(nextStep('read-highlight')?.id).toBe('listen-play');
    expect(nextStep('listen-play')).toBeUndefined();
  });

  it('setiap langkah punya teks dan fase yang valid', function stepsComplete() {
    for (const step of TOUR_STEPS) {
      expect(step.text.length).toBeGreaterThan(0);
      expect(['import', 'reader']).toContain(step.phase);
    }
  });
});
