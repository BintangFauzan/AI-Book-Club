import { Platform } from 'react-native';

import type { Habit } from '@/services/habits';

type NotificationsModule = typeof import('expo-notifications');

export type ReminderStatus = 'scheduled' | 'denied' | 'unsupported' | 'error';

const CHANNEL_ID = 'reminders';

/* Import lazy: dev client lama belum punya native module dan tidak boleh membuat app crash. */
function getNotifications(): NotificationsModule | null {
  if (Platform.OS === 'web') return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- lazy load: dev client lama belum punya modul native ini
    return require('expo-notifications') as NotificationsModule;
  } catch {
    return null;
  }
}

export function reminderId(habitId: string, day: number): string {
  return `habit-${habitId}-${day}`;
}

/* Channel Android harus ada sebelum notifikasi pertama dijadwalkan. */
export async function prepareNotifications(): Promise<void> {
  const Notifications = getNotifications();
  if (!Notifications || Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Pengingat ritual',
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

export function configureNotificationHandler(): void {
  const Notifications = getNotifications();
  if (!Notifications) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

async function hasPermission(Notifications: NotificationsModule): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

export async function cancelHabitReminder(habitId: string, days: number[]): Promise<void> {
  const Notifications = getNotifications();
  if (!Notifications) return;
  await Promise.allSettled(
    days.map((day) => Notifications.cancelScheduledNotificationAsync(reminderId(habitId, day))),
  );
}

export async function scheduleHabitReminder(habit: Habit): Promise<ReminderStatus> {
  const Notifications = getNotifications();
  if (!Notifications) return 'unsupported';
  if (!habit.reminder) return 'error';
  const [hour, minute] = habit.reminder.split(':').map(Number);
  try {
    await prepareNotifications();
    if (!(await hasPermission(Notifications))) return 'denied';
    await cancelHabitReminder(habit.id, habit.days);
    await Promise.all(
      habit.days.map((day) =>
        Notifications.scheduleNotificationAsync({
          identifier: reminderId(habit.id, day),
          content: {
            title: habit.title,
            body: `Waktunya ${habit.title.toLowerCase()}. ${habit.goalMinutes} menit saja.`,
          },
          // expo-notifications memakai 1 = Minggu; data kita 0 = Minggu.
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
            weekday: day + 1,
            hour,
            minute,
            channelId: CHANNEL_ID,
          },
        }),
      ),
    );
    return 'scheduled';
  } catch {
    return 'error';
  }
}
