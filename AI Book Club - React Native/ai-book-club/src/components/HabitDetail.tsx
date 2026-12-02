import { Alert, Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DesignColors, Fonts, Type } from '@/constants/theme';
import { PressableScale } from '@/components/PressableScale';
import { useHabits } from '@/contexts/HabitContext';
import type { Habit } from '@/services/habits';
import { WEEK_LABELS } from '@/helpers/habit';

const HEAT_COLORS = {
  done: DesignColors.orange,
  partial: '#DDB69E',
  missed: '#EFEDE9',
  off: '#F4F2EE',
  future: '#F4F2EE',
} as const;

type HabitDetailProps = {
  habit: Habit | undefined;
  onClose: () => void;
  onRead: () => void;
};

export function HabitDetail({ habit, onClose, onRead }: HabitDetailProps) {
  const insets = useSafeAreaInsets();
  const { getHabitSummary, removeHabit } = useHabits();

  if (!habit) return null;

  const summary = getHabitSummary(habit);
  const { streak, best, month, minutes, chartMax, weeks, consistency, scheduleLabel } = summary;

  function confirmRemove() {
    Alert.alert('Hapus ritual?', `“${habit?.title}” akan dihapus dari daftar.`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: function remove() {
          if (habit) removeHabit(habit.id);
          onClose();
        },
      },
    ]);
  }

  return (
    <Modal visible={!!habit} animationType="slide" onRequestClose={onClose}>
      <View style={styles.container}>
        <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 8 }]}>
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <PressableScale
                style={styles.backButton}
                onPress={onClose}
                accessibilityRole="button"
                accessibilityLabel="Kembali"
              >
                <Text style={styles.backText}>‹</Text>
              </PressableScale>
              <Text style={styles.eyebrow}>Daily ritual</Text>
            </View>
            <PressableScale
              style={styles.deleteButton}
              onPress={confirmRemove}
              accessibilityRole="button"
              accessibilityLabel="Hapus ritual"
            >
              <Text style={styles.deleteText}>Hapus</Text>
            </PressableScale>
          </View>

          <Text style={styles.title}>{habit.title}</Text>
          <Text style={styles.subtitle}>
            {scheduleLabel} · target {habit.goalMinutes} menit
          </Text>

          <View style={styles.streakCard}>
            <View style={styles.streakLeft}>
              <Text style={styles.streakNumber}>{streak}</Text>
              <Text style={styles.streakLabel}>day streak</Text>
            </View>
            <View style={styles.streakDivider} />
            <View style={styles.streakRight}>
              <Text style={styles.statLabel}>Best</Text>
              <Text style={styles.statValue}>{best} days</Text>
              <Text style={styles.statLabel}>This month</Text>
              <Text style={styles.statValue}>
                {month.done} of {month.scheduled}
              </Text>
              <Text style={styles.statLabel}>Total</Text>
              <Text style={styles.statValue}>{summary.totalLabel}</Text>
            </View>
          </View>

          <View style={styles.weekCard}>
            <View style={styles.weekHead}>
              <Text style={styles.weekTitle}>This week</Text>
              <Text style={styles.weekTotal}>{summary.weekLabel} read</Text>
            </View>
            <View style={styles.bars}>
              {minutes.map((value, index) => {
                const height = Math.max(Math.round((value / chartMax) * 78), 6);
                return (
                  <View key={`${WEEK_LABELS[index]}-${index}`} style={styles.barColumn}>
                    <View
                      style={[
                        styles.bar,
                        { height },
                        value >= habit.goalMinutes ? styles.barDone : styles.barPartial,
                      ]}
                    />
                    <Text style={styles.barLabel}>{WEEK_LABELS[index]}</Text>
                  </View>
                );
              })}
            </View>
          </View>

          <View style={styles.consistencyHead}>
            <Text style={styles.consistencyTitle}>Last 5 weeks</Text>
            <Text style={styles.consistencyPercent}>
              {consistency}%
            </Text>
          </View>
          <View style={styles.weekdayRow}>
            {WEEK_LABELS.map((label, index) => (
              <Text key={`${label}-${index}`} style={styles.weekdayLabel}>
                {label}
              </Text>
            ))}
          </View>
          {weeks.map((row, rowIndex) => (
            <View key={rowIndex} style={styles.heatRow}>
              {row.map((cell) => (
                <View
                  key={cell.date.toISOString()}
                  style={[styles.heatCell, { backgroundColor: HEAT_COLORS[cell.status] }]}
                />
              ))}
            </View>
          ))}

          <View style={styles.reminderRow}>
            <View style={styles.clockCircle}>
              <View style={styles.clockFace}>
                <View style={styles.clockHandV} />
                <View style={styles.clockHandH} />
              </View>
            </View>
            <View style={styles.reminderInfo}>
              <Text style={styles.reminderTitle}>Pengingat</Text>
              <Text style={styles.reminderMeta}>{summary.reminderLabel}</Text>
            </View>
          </View>

          <PressableScale
            style={styles.cta}
            onPress={onRead}
            accessibilityRole="button"
            accessibilityLabel="Lanjut membaca"
          >
            <Text style={styles.ctaText}>Lanjut membaca</Text>
          </PressableScale>
          <Text style={styles.hint}>Menit baca tercatat otomatis saat kamu membuka tab Read.</Text>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DesignColors.paper,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 36,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  backButton: {
    width: 24,
  },
  backText: {
    fontFamily: Fonts.serif,
    fontSize: 26,
    lineHeight: 30,
    color: DesignColors.ink,
  },
  eyebrow: {
    ...Type.eyebrow,
    color: DesignColors.muted,
  },
  deleteButton: {
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  deleteText: {
    ...Type.tiny,
    color: DesignColors.brown,
    fontWeight: '700',
  },
  title: {
    ...Type.h1,
    color: DesignColors.ink,
    marginTop: 16,
  },
  subtitle: {
    ...Type.muted,
    color: DesignColors.muted,
    marginTop: 8,
  },
  streakCard: {
    marginTop: 22,
    backgroundColor: DesignColors.ink,
    borderRadius: 20,
    padding: 20,
    flexDirection: 'row',
    minHeight: 156,
  },
  streakLeft: {
    flex: 1,
    justifyContent: 'flex-start',
  },
  streakNumber: {
    fontFamily: Fonts.serif,
    fontSize: 62,
    lineHeight: 64,
    fontWeight: '700',
    color: DesignColors.orange,
  },
  streakLabel: {
    fontSize: 13,
    lineHeight: 17,
    color: '#DDDDDD',
    marginTop: 4,
  },
  streakDivider: {
    width: 1,
    backgroundColor: '#2E2E2E',
    marginHorizontal: 18,
  },
  streakRight: {
    width: 118,
    gap: 2,
  },
  statLabel: {
    fontSize: 9,
    lineHeight: 11,
    letterSpacing: 1,
    textTransform: 'uppercase',
    fontWeight: '700',
    color: '#8A8A8A',
    marginTop: 6,
  },
  statValue: {
    fontFamily: Fonts.serif,
    fontSize: 15,
    lineHeight: 19,
    color: '#FFFFFF',
  },
  weekCard: {
    marginTop: 14,
    backgroundColor: DesignColors.white,
    borderRadius: 18,
    padding: 16,
  },
  weekHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  weekTitle: {
    fontSize: 15,
    lineHeight: 19,
    fontWeight: '700',
    color: DesignColors.ink,
  },
  weekTotal: {
    ...Type.tiny,
    color: DesignColors.muted,
  },
  bars: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: 14,
    paddingHorizontal: 4,
    height: 102,
  },
  barColumn: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    width: 26,
  },
  bar: {
    width: 24,
    borderRadius: 7,
  },
  barDone: {
    backgroundColor: DesignColors.orange,
  },
  barPartial: {
    backgroundColor: DesignColors.sand,
  },
  barLabel: {
    ...Type.tiny,
    fontSize: 9,
    color: DesignColors.muted,
    marginTop: 6,
  },
  consistencyHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 24,
    marginBottom: 8,
  },
  consistencyTitle: {
    fontFamily: Fonts.serif,
    fontSize: 21,
    lineHeight: 25,
    color: DesignColors.ink,
  },
  consistencyPercent: {
    ...Type.muted,
    color: DesignColors.brown,
    fontWeight: '700',
  },
  weekdayRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 6,
  },
  weekdayLabel: {
    ...Type.tiny,
    fontSize: 9,
    color: DesignColors.muted,
    width: 34,
    textAlign: 'center',
  },
  heatRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 6,
  },
  heatCell: {
    width: 34,
    height: 24,
    borderRadius: 6,
  },
  reminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 18,
  },
  clockCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: DesignColors.sand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clockFace: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.4,
    borderColor: DesignColors.ink,
  },
  clockHandV: {
    position: 'absolute',
    left: 7,
    top: 2,
    width: 1.4,
    height: 6,
    borderRadius: 1,
    backgroundColor: DesignColors.ink,
  },
  clockHandH: {
    position: 'absolute',
    left: 8,
    top: 8,
    width: 5,
    height: 1.4,
    borderRadius: 1,
    backgroundColor: DesignColors.ink,
  },
  reminderInfo: {
    flex: 1,
  },
  reminderTitle: {
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
    color: DesignColors.ink,
  },
  reminderMeta: {
    ...Type.tiny,
    color: DesignColors.muted,
    marginTop: 2,
  },
  cta: {
    marginTop: 24,
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: DesignColors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaText: {
    fontSize: 15,
    lineHeight: 19,
    fontWeight: '700',
    color: DesignColors.paper,
  },
  hint: {
    ...Type.tiny,
    color: DesignColors.muted,
    textAlign: 'center',
    marginTop: 12,
  },
});
