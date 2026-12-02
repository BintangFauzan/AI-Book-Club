import { View, Text, StyleSheet } from 'react-native';

import { DesignColors, Fonts, Type } from '@/constants/theme';
import { PressableScale } from '@/components/PressableScale';
import { useHabits } from '@/contexts/HabitContext';

type TodayRitualsProps = {
  onOpenHabit: (habitId: string) => void;
  onAdd: () => void;
};

export function TodayRituals({ onOpenHabit, onAdd }: TodayRitualsProps) {
  const { todaysRituals, loaded } = useHabits();

  return (
    <View>
      <View style={styles.sectionHead}>
        <Text style={styles.h2}>Today&apos;s rituals</Text>
        <PressableScale
          style={styles.addButton}
          onPress={onAdd}
          accessibilityRole="button"
          accessibilityLabel="Tambah ritual"
        >
          <Text style={styles.addText}>＋</Text>
        </PressableScale>
      </View>

      {loaded && todaysRituals.length === 0 ? (
        <PressableScale
          style={styles.emptyCard}
          onPress={onAdd}
          accessibilityRole="button"
          accessibilityLabel="Buat ritual pertama"
        >
          <Text style={styles.emptyTitle}>Buat ritual pertama</Text>
          <Text style={styles.emptyHint}>Target kecil yang diulang tiap hari.</Text>
        </PressableScale>
      ) : (
        <View style={styles.card}>
          {todaysRituals.map(({ habit, minutes, done }, index) => {
            return (
              <PressableScale
                key={habit.id}
                style={[styles.row, index > 0 && styles.rowDivider]}
                onPress={() => onOpenHabit(habit.id)}
                accessibilityRole="button"
                accessibilityLabel={`${habit.title}, ${minutes} dari ${habit.goalMinutes} menit`}
              >
                <View style={[styles.check, done ? styles.checkDone : styles.checkEmpty]}>
                  {done ? <Text style={styles.checkMark}>✓</Text> : null}
                </View>
                <View style={styles.rowInfo}>
                  <Text style={styles.rowTitle}>{habit.title}</Text>
                  <Text style={styles.rowMeta}>
                    {minutes} of {habit.goalMinutes} minutes
                  </Text>
                </View>
                <Text style={[styles.rowRight, done && styles.rowRightDone]}>
                  {done ? 'Done' : `${Math.max(habit.goalMinutes - minutes, 0)} min`}
                </Text>
              </PressableScale>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  sectionHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 12,
  },
  h2: {
    ...Type.h2,
    color: DesignColors.ink,
  },
  addButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: DesignColors.sand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addText: {
    color: DesignColors.brown,
    fontSize: 18,
    lineHeight: 20,
    fontWeight: '700',
  },
  card: {
    backgroundColor: DesignColors.sand,
    borderRadius: 18,
    paddingVertical: 4,
    paddingHorizontal: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 13,
  },
  rowDivider: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(7,7,7,0.12)',
  },
  check: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkDone: {
    backgroundColor: DesignColors.orange,
  },
  checkEmpty: {
    borderWidth: 1.5,
    borderColor: DesignColors.brown,
  },
  checkMark: {
    fontSize: 13,
    lineHeight: 14,
    fontWeight: '700',
    color: DesignColors.ink,
  },
  rowInfo: {
    flex: 1,
    minWidth: 0,
  },
  rowTitle: {
    fontFamily: Fonts.serif,
    fontSize: 17,
    lineHeight: 21,
    color: DesignColors.ink,
  },
  rowMeta: {
    ...Type.muted,
    color: DesignColors.muted,
    marginTop: 2,
  },
  rowRight: {
    ...Type.tiny,
    color: DesignColors.muted,
    fontWeight: '700',
  },
  rowRightDone: {
    color: DesignColors.brown,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  emptyCard: {
    borderRadius: 18,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: DesignColors.muted,
    paddingVertical: 22,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  emptyTitle: {
    fontFamily: Fonts.serif,
    fontSize: 17,
    lineHeight: 22,
    color: DesignColors.ink,
  },
  emptyHint: {
    ...Type.muted,
    color: DesignColors.muted,
    marginTop: 2,
  },
});
