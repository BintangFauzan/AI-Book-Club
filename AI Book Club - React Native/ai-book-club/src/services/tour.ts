export type TourPhase = 'import' | 'reader';

export type TourStepId =
  | 'import-home'
  | 'import-library'
  | 'read-font'
  | 'read-highlight'
  | 'listen-play';

export type TourStep = {
  id: TourStepId;
  phase: TourPhase;
  text: string;
};

export const TOUR_STEPS: TourStep[] = [
  {
    id: 'import-home',
    phase: 'import',
    text: 'Tekan di sini untuk memilih PDF dari perangkat. Buku akan otomatis terbuka di tab Read.',
  },
  {
    id: 'import-library',
    phase: 'import',
    text: 'Bisa juga menambah buku dari rak ini kapan saja.',
  },
  {
    id: 'read-font',
    phase: 'reader',
    text: 'Ketuk Aa untuk mengatur ukuran teks, jenis font, warna highlight, dan bahasa terjemahan.',
  },
  {
    id: 'read-highlight',
    phase: 'reader',
    text: 'Dobel ketuk kata awal, lalu kata akhir untuk menyorot. Simpan kutipan dan muncul di Home.',
  },
  {
    id: 'listen-play',
    phase: 'reader',
    text: 'Tekan play untuk mendengarkan buku terakhir dibaca. Atur kecepatan dan bahasa di bawahnya.',
  },
];

export function firstStep(phase: TourPhase): TourStep | undefined {
  return TOUR_STEPS.find((step) => step.phase === phase);
}

/* Langkah berikutnya hanya di fase yang sama; undefined berarti fase selesai. */
export function nextStep(id: TourStepId): TourStep | undefined {
  const index = TOUR_STEPS.findIndex((step) => step.id === id);
  if (index === -1) return undefined;
  const next = TOUR_STEPS[index + 1];
  return next && next.phase === TOUR_STEPS[index].phase ? next : undefined;
}
