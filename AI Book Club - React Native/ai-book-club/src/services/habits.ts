import AsyncStorage from '@react-native-async-storage/async-storage';

export const HABITS_KEY = '@folio_habits';

/* days memakai urutan JavaScript Date.getDay(): 0 = Minggu ... 6 = Sabtu. */
export type Habit = {
  id: string;
  title: string;
  goalMinutes: number;
  days: number[];
  /* Format "HH:mm", null kalau pengingat dimatikan. */
  reminder: string | null;
  createdAt: string;
};

export type HabitsState = {
  habits: Habit[];
  /* Detik membaca per tanggal lokal "YYYY-MM-DD". */
  readingSeconds: Record<string, number>;
};

/* Ritual contoh supaya Home tidak kosong saat fitur baru dibuka pertama kali. */
function seedHabit(): Habit {
  return {
    id: 'habit-seed',
    title: 'Baca 20 menit',
    goalMinutes: 20,
    days: [0, 1, 2, 3, 4, 5, 6],
    reminder: null,
    createdAt: new Date().toISOString(),
  };
}

export async function loadHabits(): Promise<HabitsState> {
  const raw = await AsyncStorage.getItem(HABITS_KEY);
  if (!raw) return { habits: [seedHabit()], readingSeconds: {} };
  const parsed = JSON.parse(raw) as Partial<HabitsState>;
  return {
    habits: Array.isArray(parsed.habits) ? parsed.habits : [],
    readingSeconds: parsed.readingSeconds ?? {},
  };
}

export async function saveHabits(next: HabitsState): Promise<void> {
  await AsyncStorage.setItem(HABITS_KEY, JSON.stringify(next));
}
