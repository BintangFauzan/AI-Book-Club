import { describe, expect, it } from '@jest/globals';

import {
  bestStreak,
  currentStreak,
  dateKey,
  daysLabel,
  formatMinutes,
  isHabitDone,
  isValidTime,
  lastWeeks,
  monthSummary,
  readingStreak,
  readingWeek,
  reminderLabel,
  weeklyMinutes,
} from '@/helpers/habit';
import type { Habit, HabitsState } from '@/services/habits';

/** Membuat data habit uji dengan nilai default, lalu menimpa sebagian field sesuai kebutuhan test. */
function makeHabit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: 'habit-1',
    title: 'Baca 20 menit',
    goalMinutes: 20,
    days: [0, 1, 2, 3, 4, 5, 6],
    reminder: null,
    createdAt: new Date(2025, 11, 1).toISOString(),
    ...overrides,
  };
}

/**
 * Membuat state habit uji dari peta tanggal ke menit baca,
 * dengan mengubah menit menjadi detik sesuai bentuk data asli.
 */
function makeState(minutesByDate: Record<string, number>): HabitsState {
  const readingSeconds: Record<string, number> = {};
  Object.entries(minutesByDate).forEach(([key, minutes]) => {
    readingSeconds[key] = minutes * 60;
  });
  return { habits: [makeHabit()], readingSeconds };
}

describe('habit helpers', () => {
  const habit = makeHabit();
  const today = new Date(2026, 0, 15, 10, 0, 0);

  it('counts whole minutes and checks the daily goal', () => {
    const state = makeState({ '2026-01-15': 20 });
    expect(isHabitDone(habit, state, today)).toBe(true);
    expect(isHabitDone(habit, makeState({ '2026-01-15': 19 }), today)).toBe(false);
    expect(dateKey(today)).toBe('2026-01-15');
  });

  it('keeps the streak when today is not finished yet', () => {
    const state = makeState({ '2026-01-13': 25, '2026-01-14': 30 });
    expect(currentStreak(habit, state, today)).toBe(2);
  });

  it('adds today to the streak once the goal is met', () => {
    const state = makeState({ '2026-01-13': 25, '2026-01-14': 30, '2026-01-15': 20 });
    expect(currentStreak(habit, state, today)).toBe(3);
  });

  it('skips days the habit is not scheduled', () => {
    const weekdayHabit = makeHabit({ days: [1, 2, 3, 4, 5] });
    const monday = new Date(2026, 0, 19, 9, 0, 0);
    const state = makeState({ '2026-01-15': 20, '2026-01-16': 20 });
    expect(currentStreak(weekdayHabit, state, monday)).toBe(2);
  });

  it('finds the best streak in history', () => {
    const state = makeState({
      '2026-01-05': 20,
      '2026-01-06': 20,
      '2026-01-07': 20,
      '2026-01-09': 20,
    });
    expect(bestStreak(habit, state, today)).toBe(3);
  });

  it('summarizes the current month', () => {
    const state = makeState({ '2026-01-13': 20, '2026-01-14': 20 });
    expect(monthSummary(habit, state, today)).toEqual({ done: 2, scheduled: 15 });
  });

  it('builds five weeks of heatmap cells', () => {
    const state = makeState({ '2026-01-14': 20, '2026-01-15': 5 });
    const weeks = lastWeeks(habit, state, today);
    expect(weeks).toHaveLength(5);
    expect(weeks[4]).toHaveLength(7);
    expect(weeks[4][2].status).toBe('done'); // Rabu 14
    expect(weeks[4][3].status).toBe('partial'); // Kamis 15
    expect(weeks[4][4].status).toBe('future'); // Jumat 16 (besok)
    expect(weeks[4][6].status).toBe('future'); // Minggu 18
  });

  it('reads weekly minutes in Monday-first order', () => {
    const state = makeState({ '2026-01-12': 10, '2026-01-15': 30 });
    expect(weeklyMinutes(state, today)).toEqual([10, 0, 0, 30, 0, 0, 0]);
  });

  it('counts a global reading streak across days', () => {
    expect(readingStreak(makeState({}), today)).toBe(0);
    expect(readingStreak(makeState({ '2026-01-13': 1, '2026-01-14': 1 }), today)).toBe(2);
    expect(
      readingStreak(makeState({ '2026-01-13': 1, '2026-01-14': 1, '2026-01-15': 1 }), today),
    ).toBe(3);
    expect(readingStreak(makeState({ '2026-01-12': 1, '2026-01-15': 1 }), today)).toBe(1);
  });

  it('marks reading days in the current Monday-first week', () => {
    const state = makeState({ '2026-01-12': 1, '2026-01-15': 1 });
    expect(readingWeek(state, today)).toEqual([true, false, false, true, false, false, false]);
  });

  it('formats labels and minutes', () => {
    expect(formatMinutes(18)).toBe('18m');
    expect(formatMinutes(220)).toBe('3h 40m');
    expect(isValidTime('21:00')).toBe(true);
    expect(isValidTime('24:10')).toBe(false);
    expect(daysLabel(makeHabit())).toBe('Setiap hari');
    expect(reminderLabel(makeHabit({ reminder: '21:00' }))).toBe('Setiap hari · 21:00');
    expect(daysLabel(makeHabit({ days: [1, 3] }))).toBe('Sen, Rab');
  });
});
