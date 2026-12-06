import type { Habit, HabitsState } from '@/services/habits';

export const WEEK_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const;
/* Urutan tampilan Senin-Minggu, berbeda dari urutan getDay() yang dipakai data. */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;
const DAYS_MONDAY_FIRST: number[] = [...WEEK_ORDER];
const DAY_NAMES = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'] as const;

const MAX_STREAK_DAYS = 400;

/** Mengubah tanggal menjadi kunci `YYYY-MM-DD` (waktu lokal), dipakai untuk lookup data harian. */
export function dateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Mengembalikan salinan tanggal yang digeser `amount` hari; nilai negatif berarti mundur. */
export function addDays(date: Date, amount: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return next;
}

/** Mengecek apakah habit dijadwalkan pada hari dari tanggal tersebut (`days` berisi indeks getDay()). */
export function isScheduled(habit: Habit, date: Date): boolean {
  return habit.days.includes(date.getDay());
}

/** Menghitung menit baca (dibulatkan ke bawah) pada tanggal tertentu. */
export function minutesOn(state: HabitsState, date: Date): number {
  return Math.floor((state.readingSeconds[dateKey(date)] ?? 0) / 60);
}

/** Mengecek apakah habit dijadwalkan pada tanggal itu dan target menitnya sudah terpenuhi. */
export function isHabitDone(habit: Habit, state: HabitsState, date: Date): boolean {
  return isScheduled(habit, date) && minutesOn(state, date) >= habit.goalMinutes;
}

/** Menandai hari sebagai hari baca jika ada detik membaca tercatat pada tanggal itu. */
export function isReadingDay(state: HabitsState, date: Date): boolean {
  return (state.readingSeconds[dateKey(date)] ?? 0) > 0;
}

/**
 * Menghitung streak membaca global: hari berurutan yang punya aktivitas baca, mundur dari hari ini.
 * Hari ini yang belum membaca belum memutus streak, sama seperti `currentStreak`.
 */
export function readingStreak(state: HabitsState, today: Date = new Date()): number {
  let cursor = new Date(today);
  if (!isReadingDay(state, cursor)) cursor = addDays(cursor, -1);
  let streak = 0;
  for (let i = 0; i < MAX_STREAK_DAYS; i += 1) {
    if (!isReadingDay(state, cursor)) break;
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

/** Menyusun status hari baca untuk minggu berjalan, urut Senin-Minggu seperti `WEEK_LABELS`. */
export function readingWeek(state: HabitsState, today: Date = new Date()): boolean[] {
  return weekDays(today).map((date) => isReadingDay(state, date));
}

/**
 * Menghitung streak berjalan: hari terjadwal yang berurutan dan tuntas, mundur dari hari ini
 * sampai ada hari terjadwal yang gagal atau tanggal pembuatan habit tercapai.
 * Hari yang tidak dijadwalkan tidak memutus streak; hari ini yang belum selesai juga belum memutus.
 * Dibatasi `MAX_STREAK_DAYS` iterasi agar tetap cepat walau data lama.
 */
export function currentStreak(habit: Habit, state: HabitsState, today: Date = new Date()): number {
  let cursor = new Date(today);
  if (isScheduled(habit, cursor) && !isHabitDone(habit, state, cursor)) {
    cursor = addDays(cursor, -1);
  }
  const createdKey = dateKey(new Date(habit.createdAt));
  let streak = 0;
  for (let i = 0; i < MAX_STREAK_DAYS; i += 1) {
    if (dateKey(cursor) < createdKey) break;
    if (isScheduled(habit, cursor)) {
      if (!isHabitDone(habit, state, cursor)) break;
      streak += 1;
    }
    cursor = addDays(cursor, -1);
  }
  return streak;
}

/**
 * Mencari streak terpanjang sepanjang riwayat habit, dari tanggal pembuatan sampai hari ini.
 * Hanya hari terjadwal yang dihitung; hari gagal mereset hitungan berjalan.
 */
export function bestStreak(habit: Habit, state: HabitsState, today: Date = new Date()): number {
  let cursor = new Date(new Date(habit.createdAt).setHours(0, 0, 0, 0));
  let best = 0;
  let run = 0;
  for (let i = 0; i < MAX_STREAK_DAYS && dateKey(cursor) <= dateKey(today); i += 1) {
    if (isScheduled(habit, cursor)) {
      run = isHabitDone(habit, state, cursor) ? run + 1 : 0;
      best = Math.max(best, run);
    }
    cursor = addDays(cursor, 1);
  }
  return best;
}

/**
 * Menghitung ringkasan bulan berjalan: jumlah hari terjadwal dan jumlah yang tuntas,
 * mulai tanggal 1 sampai hari ini.
 */
export function monthSummary(
  habit: Habit,
  state: HabitsState,
  today: Date = new Date(),
): { done: number; scheduled: number } {
  let done = 0;
  let scheduled = 0;
  const cursor = new Date(today.getFullYear(), today.getMonth(), 1);
  while (dateKey(cursor) <= dateKey(today)) {
    if (isScheduled(habit, cursor)) {
      scheduled += 1;
      if (isHabitDone(habit, state, cursor)) done += 1;
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return { done, scheduled };
}

/** Mengembalikan tujuh tanggal minggu berjalan, diurutkan Senin sampai Minggu. */
export function weekDays(today: Date = new Date()): Date[] {
  const mondayOffset = (today.getDay() + 6) % 7;
  const monday = addDays(today, -mondayOffset);
  return WEEK_ORDER.map((_, index) => addDays(monday, index));
}

/** Menyusun menit baca tiap hari pada minggu berjalan, dengan urutan Senin-Minggu. */
export function weeklyMinutes(state: HabitsState, today: Date = new Date()): number[] {
  return weekDays(today).map((date) => minutesOn(state, date));
}

export type HeatCell = {
  date: Date;
  status: 'done' | 'partial' | 'missed' | 'off' | 'future';
};

/**
 * Membentuk grid heatmap untuk beberapa minggu terakhir (default 5), tiap baris satu minggu
 * Senin-Minggu dan baris terakhir adalah minggu berjalan. Status sel ditentukan dari jadwal,
 * target menit, dan apakah tanggalnya sudah lewat.
 */
export function lastWeeks(
  habit: Habit,
  state: HabitsState,
  today: Date = new Date(),
  weeks = 5,
): HeatCell[][] {
  const currentWeek = weekDays(today);
  const rows: HeatCell[][] = [];
  for (let week = weeks - 1; week >= 0; week -= 1) {
    const row = currentWeek.map((_, index) => {
      const cellDate = addDays(currentWeek[index], -week * 7);
      let status: HeatCell['status'];
      if (dateKey(cellDate) > dateKey(today)) {
        status = 'future';
      } else if (!isScheduled(habit, cellDate)) {
        status = 'off';
      } else if (isHabitDone(habit, state, cellDate)) {
        status = 'done';
      } else if (minutesOn(state, cellDate) > 0) {
        status = 'partial';
      } else {
        status = 'missed';
      }
      return { date: cellDate, status };
    });
    rows.push(row);
  }
  return rows;
}

/** Menjumlahkan seluruh detik baca yang tercatat lalu mengubahnya menjadi menit. */
export function totalMinutes(state: HabitsState): number {
  return Math.floor(
    Object.values(state.readingSeconds).reduce((sum, seconds) => sum + seconds, 0) / 60,
  );
}

/** Memformat menit menjadi label singkat seperti `18m`, `2h`, atau `3h 40m`. */
export function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest}m`;
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`;
}

/**
 * Menyusun label hari jadwal habit, misalnya "Sen, Rab", atau "Setiap hari" jika ketujuh hari dipilih.
 * Urutan nama hari mengikuti tampilan Senin-Minggu.
 */
export function daysLabel(habit: Habit): string {
  if (habit.days.length === 7) return 'Setiap hari';
  const names = [...habit.days]
    .sort((a, b) => DAYS_MONDAY_FIRST.indexOf(a) - DAYS_MONDAY_FIRST.indexOf(b))
    .map((day) => DAY_NAMES[day])
    .join(', ');
  return names;
}

/** Menyusun label pengingat berisi hari jadwal dan jam, atau "Pengingat mati" jika tidak ada. */
export function reminderLabel(habit: Habit): string {
  if (!habit.reminder) return 'Pengingat mati';
  return `${daysLabel(habit)} · ${habit.reminder}`;
}

/** Memvalidasi jam format 24 jam `HH:MM` (00:00-23:59). */
export function isValidTime(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}
