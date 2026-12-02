import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { DesignColors, Fonts, Type } from '@/constants/theme';
import { PressableScale } from '@/components/PressableScale';
import { useHabits } from '@/contexts/HabitContext';
import { isValidTime, WEEK_LABELS, WEEK_ORDER } from '@/helpers/habit';

const TEMPLATES = [15, 20, 30] as const;

type NewHabitSheetProps = {
  onClose: () => void;
};

export function NewHabitSheet({ onClose }: NewHabitSheetProps) {
  const { addHabit } = useHabits();
  const [title, setTitle] = useState('Baca 20 menit');
  const [goalMinutes, setGoalMinutes] = useState(20);
  const [days, setDays] = useState<number[]>([...WEEK_ORDER]);
  const [reminderOn, setReminderOn] = useState(false);
  const [reminder, setReminder] = useState('21:00');
  const [saving, setSaving] = useState(false);

  function chooseTemplate(minutes: number) {
    setGoalMinutes(minutes);
    setTitle((current) =>
      current.trim() === '' || /^baca \d+ menit$/i.test(current.trim())
        ? `Baca ${minutes} menit`
        : current,
    );
  }

  function toggleDay(day: number) {
    setDays((current) =>
      current.includes(day) ? current.filter((item) => item !== day) : [...current, day],
    );
  }

  function changeGoal(delta: number) {
    setGoalMinutes((current) => Math.max(1, Math.min(180, current + delta)));
  }

  const timeValid = !reminderOn || isValidTime(reminder);
  const canSave = title.trim().length > 0 && days.length > 0 && timeValid && !saving;

  async function handleSave() {
    if (!canSave) return;
    setSaving(true);
    await addHabit({
      title: title.trim(),
      goalMinutes,
      days,
      reminder: reminderOn ? reminder : null,
    });
    setSaving(false);
    onClose();
  }

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.sheet} accessibilityViewIsModal>
          <View style={styles.grabber} />
          <View style={styles.titleRow}>
            <Text style={styles.title}>Ritual baru</Text>
            <PressableScale
              style={styles.closeButton}
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Tutup"
            >
              <Text style={styles.closeText}>×</Text>
            </PressableScale>
          </View>
          <Text style={styles.subtitle}>Kecil, berulang, dan ramah pada diri sendiri.</Text>

          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={styles.label}>Template</Text>
            <View style={styles.chips}>
              {TEMPLATES.map((minutes) => {
                const active = goalMinutes === minutes;
                return (
                  <PressableScale
                    key={minutes}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => chooseTemplate(minutes)}
                    accessibilityRole="button"
                    accessibilityLabel={`Template ${minutes} menit`}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {minutes} menit
                    </Text>
                  </PressableScale>
                );
              })}
            </View>

            <Text style={styles.label}>Nama ritual</Text>
            <TextInput
              style={styles.input}
              value={title}
              onChangeText={setTitle}
              placeholder="Baca 20 menit"
              placeholderTextColor={DesignColors.muted}
              accessibilityLabel="Nama ritual"
            />

            <View style={styles.fieldRow}>
              <View style={styles.fieldBox}>
                <Text style={styles.label}>Target</Text>
                <View style={styles.goalRow}>
                  <Text style={styles.goalValue}>{goalMinutes}</Text>
                  <Text style={styles.goalUnit}>menit</Text>
                  <View style={styles.stepper}>
                    <PressableScale
                      style={styles.stepButton}
                      onPress={() => changeGoal(-5)}
                      accessibilityRole="button"
                      accessibilityLabel="Kurangi target"
                    >
                      <Text style={styles.stepText}>−</Text>
                    </PressableScale>
                    <PressableScale
                      style={styles.stepButton}
                      onPress={() => changeGoal(5)}
                      accessibilityRole="button"
                      accessibilityLabel="Tambah target"
                    >
                      <Text style={styles.stepText}>＋</Text>
                    </PressableScale>
                  </View>
                </View>
              </View>

              <View style={styles.fieldBox}>
                <View style={styles.reminderHead}>
                  <Text style={styles.label}>Pengingat</Text>
                  <PressableScale
                    style={[styles.switch, reminderOn && styles.switchOn]}
                    onPress={() => setReminderOn((value) => !value)}
                    accessibilityRole="switch"
                    accessibilityState={{ checked: reminderOn }}
                    accessibilityLabel="Pengingat"
                  >
                    <View style={[styles.knob, reminderOn && styles.knobOn]} />
                  </PressableScale>
                </View>
                <TextInput
                  style={[styles.timeInput, !reminderOn && styles.timeDisabled]}
                  value={reminder}
                  onChangeText={setReminder}
                  editable={reminderOn}
                  placeholder="21:00"
                  placeholderTextColor={DesignColors.muted}
                  keyboardType="numbers-and-punctuation"
                  maxLength={5}
                  accessibilityLabel="Jam pengingat"
                />
              </View>
            </View>

            {!timeValid ? <Text style={styles.error}>Format jam harus HH:MM, misal 21:00.</Text> : null}

            <Text style={styles.label}>Ulangi</Text>
            <View style={styles.days}>
              {WEEK_LABELS.map((label, index) => {
                const day = WEEK_ORDER[index];
                const active = days.includes(day);
                return (
                  <PressableScale
                    key={`${label}-${day}`}
                    style={[styles.day, active && styles.dayActive]}
                    onPress={() => toggleDay(day)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={`Hari ${label}`}
                  >
                    <Text style={[styles.dayText, active && styles.dayTextActive]}>{label}</Text>
                  </PressableScale>
                );
              })}
            </View>

            <PressableScale
              style={[styles.saveButton, !canSave && styles.saveDisabled]}
              onPress={handleSave}
              disabled={!canSave}
              accessibilityRole="button"
              accessibilityLabel="Buat ritual"
            >
              <Text style={styles.saveText}>{saving ? 'Menyimpan...' : 'Buat ritual'}</Text>
            </PressableScale>
            <Text style={styles.footer}>Bisa diubah kapan saja</Text>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(7,7,7,0.45)',
  },
  sheet: {
    backgroundColor: DesignColors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 20,
    maxHeight: '92%',
  },
  grabber: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D9D4CA',
    marginBottom: 20,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontFamily: Fonts.serif,
    fontSize: 26,
    lineHeight: 30,
    color: DesignColors.ink,
  },
  closeButton: {
    padding: 6,
  },
  closeText: {
    fontSize: 20,
    lineHeight: 22,
    color: DesignColors.muted,
  },
  subtitle: {
    ...Type.muted,
    color: DesignColors.muted,
    marginTop: 4,
    marginBottom: 18,
  },
  label: {
    ...Type.eyebrow,
    color: DesignColors.muted,
    marginTop: 14,
    marginBottom: 8,
  },
  chips: {
    flexDirection: 'row',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 18,
    backgroundColor: '#E8E2D7',
  },
  chipActive: {
    backgroundColor: DesignColors.ink,
  },
  chipText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    color: DesignColors.ink,
  },
  chipTextActive: {
    color: DesignColors.paper,
    fontWeight: '700',
  },
  input: {
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#DDD8CD',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 15,
    fontSize: 14,
    lineHeight: 18,
    color: DesignColors.ink,
  },
  fieldRow: {
    flexDirection: 'row',
    gap: 10,
  },
  fieldBox: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#DDD8CD',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingBottom: 10,
  },
  goalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  goalValue: {
    fontFamily: Fonts.serif,
    fontSize: 20,
    lineHeight: 24,
    color: DesignColors.ink,
  },
  goalUnit: {
    ...Type.tiny,
    color: DesignColors.muted,
    flex: 1,
  },
  stepper: {
    flexDirection: 'row',
    gap: 4,
  },
  stepButton: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#E8E2D7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: {
    fontSize: 12,
    lineHeight: 14,
    color: DesignColors.ink,
    fontWeight: '700',
  },
  reminderHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  switch: {
    width: 36,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#D9D4CA',
    padding: 2,
    justifyContent: 'center',
    marginTop: 14,
    marginBottom: 8,
  },
  switchOn: {
    backgroundColor: DesignColors.ink,
    justifyContent: 'center',
  },
  knob: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#FFFFFF',
  },
  knobOn: {
    alignSelf: 'flex-end',
    backgroundColor: DesignColors.paper,
  },
  timeInput: {
    fontFamily: Fonts.serif,
    fontSize: 20,
    lineHeight: 24,
    color: DesignColors.ink,
    padding: 0,
  },
  timeDisabled: {
    color: DesignColors.muted,
  },
  error: {
    ...Type.tiny,
    color: DesignColors.brown,
    marginTop: 6,
  },
  days: {
    flexDirection: 'row',
    gap: 8,
  },
  day: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: DesignColors.brown,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayActive: {
    backgroundColor: DesignColors.ink,
    borderColor: DesignColors.ink,
  },
  dayText: {
    fontSize: 12,
    lineHeight: 14,
    fontWeight: '700',
    color: DesignColors.ink,
  },
  dayTextActive: {
    color: DesignColors.paper,
  },
  saveButton: {
    marginTop: 22,
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: DesignColors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveDisabled: {
    opacity: 0.4,
  },
  saveText: {
    fontSize: 15,
    lineHeight: 19,
    fontWeight: '700',
    color: DesignColors.paper,
  },
  footer: {
    ...Type.tiny,
    color: DesignColors.muted,
    textAlign: 'center',
    marginTop: 12,
  },
});
