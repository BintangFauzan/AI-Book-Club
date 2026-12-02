import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { AppState } from 'react-native';

import { useToast } from '@/contexts/ToastContext';
import {
  bestStreak,
  currentStreak,
  daysLabel,
  formatMinutes,
  isHabitDone,
  isScheduled,
  lastWeeks,
  minutesOn,
  monthSummary,
  reminderLabel,
  totalMinutes,
  weeklyMinutes,
} from '@/helpers/habit';
import type { HeatCell } from '@/helpers/habit';
import { loadHabits, saveHabits } from '@/services/habits';
import type { Habit, HabitsState } from '@/services/habits';
import {
  cancelHabitReminder,
  configureNotificationHandler,
  prepareNotifications,
  scheduleHabitReminder,
} from '@/services/reminders';
import type { ReminderStatus } from '@/services/reminders';
import { logError, logStart, logSuccess } from '@/helpers/log';

const FLUSH_INTERVAL_MS = 60_000;

export type NewHabit = {
  title: string;
  goalMinutes: number;
  days: number[];
  reminder: string | null;
};

export type AddHabitResult = ReminderStatus | 'off';

export type TodayRitual = {
  habit: Habit;
  minutes: number;
  done: boolean;
};

export type HabitSummary = {
  streak: number;
  best: number;
  month: { done: number; scheduled: number };
  minutes: number[];
  chartMax: number;
  weeks: HeatCell[][];
  consistency: number;
  scheduleLabel: string;
  totalLabel: string;
  weekLabel: string;
  reminderLabel: string;
};

type HabitContextValue = {
  loaded: boolean;
  habits: Habit[];
  state: HabitsState;
  todaysRituals: TodayRitual[];
  addHabit: (input: NewHabit) => Promise<AddHabitResult>;
  removeHabit: (habitId: string) => void;
  getHabitSummary: (habit: Habit) => HabitSummary;
  startReading: () => void;
  stopReading: () => void;
};

const HabitContext = createContext<HabitContextValue | null>(null);

export function HabitProvider({ children }: { children: ReactNode }) {
  const { showToast } = useToast();
  const [state, setState] = useState<HabitsState>({ habits: [], readingSeconds: {} });
  const [loaded, setLoaded] = useState(false);
  const sessionStart = useRef<number | null>(null);
  const screenActive = useRef(false);
  const flushTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(function loadAllHabits() {
    logStart('HABITS', 'load habits');
    configureNotificationHandler();
    prepareNotifications().catch(function onChannelError(err: unknown) {
      logError('HABITS', 'Failed to prepare notification channel', {
        functionName: 'prepareNotifications()',
        reason: err instanceof Error ? err.message : String(err),
      });
    });
    loadHabits()
      .then(function applyHabits(saved) {
        setState(saved);
        logSuccess('HABITS', 'load habits');
      })
      .catch(function onLoadError(err: unknown) {
        setState({ habits: [], readingSeconds: {} });
        logError('HABITS', 'Failed to load habits', {
          functionName: 'loadAllHabits()',
          reason: err instanceof Error ? err.message : String(err),
        });
      })
      .finally(function markLoaded() {
        setLoaded(true);
      });
  }, []);

  const commit = useCallback(function commit(update: (previous: HabitsState) => HabitsState) {
    setState(function applyUpdate(previous) {
      const next = update(previous);
      saveHabits(next).catch(function onSaveError(err: unknown) {
        logError('HABITS', 'Failed to persist habits', {
          functionName: 'commit()',
          reason: err instanceof Error ? err.message : String(err),
        });
      });
      return next;
    });
  }, []);

  const addReadingSeconds = useCallback(
    function addReadingSeconds(seconds: number) {
      if (seconds <= 0) return;
      commit(function addToToday(previous) {
        // shortcut: sesi yang melewati tengah malam dihitung seluruhnya untuk tanggal saat flush.
        const today = new Date();
        const key = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
          today.getDate(),
        ).padStart(2, '0')}`;
        return {
          ...previous,
          readingSeconds: {
            ...previous.readingSeconds,
            [key]: (previous.readingSeconds[key] ?? 0) + seconds,
          },
        };
      });
    },
    [commit],
  );

  /* Menyimpan potongan sesi yang sudah berjalan; restart=true untuk flush berkala tanpa menghentikan sesi. */
  const flushSession = useCallback(
    function flushSession(restart: boolean) {
      if (sessionStart.current === null) return;
      const now = Date.now();
      const seconds = Math.floor((now - sessionStart.current) / 1000);
      sessionStart.current = restart ? now : null;
      addReadingSeconds(seconds);
    },
    [addReadingSeconds],
  );

  const beginSession = useCallback(
    function beginSession() {
      if (sessionStart.current !== null) return;
      sessionStart.current = Date.now();
      flushTimer.current = setInterval(function flushWhileReading() {
        flushSession(true);
      }, FLUSH_INTERVAL_MS);
    },
    [flushSession],
  );

  const endSession = useCallback(
    function endSession() {
      if (flushTimer.current !== null) {
        clearInterval(flushTimer.current);
        flushTimer.current = null;
      }
      flushSession(false);
    },
    [flushSession],
  );

  const startReading = useCallback(
    function startReading() {
      screenActive.current = true;
      const alreadyRunning = sessionStart.current !== null;
      beginSession();
      if (!alreadyRunning) {
        showToast('Sesi membaca dimulai', { variant: 'reading', duration: 4000 });
      }
    },
    [beginSession, showToast],
  );

  const stopReading = useCallback(
    function stopReading() {
      screenActive.current = false;
      endSession();
    },
    [endSession],
  );

  useEffect(
    function trackAppState() {
      const subscription = AppState.addEventListener('change', function onAppStateChange(next) {
        // Sesi membaca berhenti saat app di background, lalu lanjut lagi saat kembali aktif.
        if (next === 'active') {
          if (screenActive.current) beginSession();
        } else {
          endSession();
        }
      });
      return function removeListener() {
        subscription.remove();
        if (flushTimer.current !== null) clearInterval(flushTimer.current);
      };
    },
    [beginSession, endSession],
  );

  const addHabit = useCallback(
    async function addHabit(input: NewHabit): Promise<AddHabitResult> {
      const habit: Habit = {
        ...input,
        id: `habit-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
      };
      commit(function appendHabit(previous) {
        return { ...previous, habits: [...previous.habits, habit] };
      });
      logStart('HABITS', 'add habit');
      if (!habit.reminder) {
        showToast('Ritual dibuat. Selamat membaca.');
        return 'off';
      }
      const status = await scheduleHabitReminder(habit);
      if (status === 'scheduled') {
        logSuccess('HABITS', 'schedule reminder');
        showToast('Ritual dibuat. Selamat membaca.');
      } else if (status === 'denied') {
        showToast('Ritual dibuat. Izin notifikasi ditolak, pengingat tidak aktif.');
      } else if (status === 'unsupported') {
        showToast('Ritual dibuat. Pengingat butuh build ulang dev client.');
      } else {
        showToast('Ritual dibuat, tetapi pengingat gagal dijadwalkan.');
      }
      return status;
    },
    [commit, showToast],
  );

  const removeHabit = useCallback(
    function removeHabit(habitId: string) {
      const target = state.habits.find((habit) => habit.id === habitId);
      commit(function filterHabit(previous) {
        return { ...previous, habits: previous.habits.filter((habit) => habit.id !== habitId) };
      });
      if (target?.reminder) {
        cancelHabitReminder(target.id, target.days).catch(function onCancelError(err: unknown) {
          logError('HABITS', 'Failed to cancel reminder', {
            functionName: 'removeHabit()',
            reason: err instanceof Error ? err.message : String(err),
          });
        });
      }
      logSuccess('HABITS', 'remove habit');
    },
    [commit, state.habits],
  );

  const todaysRituals = useMemo(
    function selectTodayRituals(): TodayRitual[] {
      const today = new Date();
      return state.habits
        .filter((habit) => isScheduled(habit, today))
        .map((habit) => ({
          habit,
          minutes: minutesOn(state, today),
          done: isHabitDone(habit, state, today),
        }));
    },
    [state],
  );

  const getHabitSummary = useCallback(
    function getHabitSummary(habit: Habit): HabitSummary {
      const today = new Date();
      const minutes = weeklyMinutes(state, today);
      const weeks = lastWeeks(habit, state, today);
      const trackedCells = weeks
        .flat()
        .filter((cell) => cell.status !== 'off' && cell.status !== 'future');
      return {
        streak: currentStreak(habit, state, today),
        best: bestStreak(habit, state, today),
        month: monthSummary(habit, state, today),
        minutes,
        chartMax: Math.max(habit.goalMinutes, ...minutes, 1),
        weeks,
        consistency: trackedCells.length
          ? Math.round(
              (trackedCells.filter((cell) => cell.status === 'done').length / trackedCells.length) *
                100,
            )
          : 0,
        scheduleLabel: daysLabel(habit),
        totalLabel: formatMinutes(totalMinutes(state)),
        weekLabel: formatMinutes(minutes.reduce((sum, value) => sum + value, 0)),
        reminderLabel: reminderLabel(habit),
      };
    },
    [state],
  );

  const value = useMemo(
    () => ({
      loaded,
      habits: state.habits,
      state,
      todaysRituals,
      addHabit,
      removeHabit,
      getHabitSummary,
      startReading,
      stopReading,
    }),
    [
      loaded,
      state,
      todaysRituals,
      addHabit,
      removeHabit,
      getHabitSummary,
      startReading,
      stopReading,
    ],
  );

  return <HabitContext.Provider value={value}>{children}</HabitContext.Provider>;
}

export function useHabits() {
  const context = useContext(HabitContext);
  if (!context) {
    throw new Error('useHabits must be used within a HabitProvider');
  }
  return context;
}
