import { StyleSheet, Text, View } from 'react-native';
import type { ViewStyle } from 'react-native';

import { PressableScale } from '@/components/PressableScale';
import { DesignColors, Type } from '@/constants/theme';
import { useTour } from '@/contexts/TourContext';
import { nextStep } from '@/services/tour';
import type { TourStepId } from '@/services/tour';

export const tourRing: ViewStyle = {
  borderWidth: 2,
  borderColor: DesignColors.orange,
  borderRadius: 14,
};

export function TourBubble({
  stepId,
  placement = 'below',
}: {
  stepId: TourStepId;
  placement?: 'above' | 'below';
}) {
  const { step, advance, skip } = useTour();
  if (step?.id !== stepId) return null;
  const isLast = nextStep(stepId) === undefined;

  return (
    <View style={[styles.bubble, placement === 'above' ? styles.above : styles.below]}>
      <Text style={styles.text}>{step.text}</Text>
      <View style={styles.actions}>
        <PressableScale
          style={styles.skip}
          onPress={skip}
          accessibilityRole="button"
          accessibilityLabel="Lewati tutorial"
        >
          <Text style={styles.skipText}>Lewati</Text>
        </PressableScale>
        <PressableScale
          style={styles.next}
          onPress={advance}
          accessibilityRole="button"
          accessibilityLabel={isLast ? 'Selesai, tutup tutorial' : 'Lanjut ke petunjuk berikutnya'}
        >
          <Text style={styles.nextText}>{isLast ? 'Mengerti' : 'Lanjut'}</Text>
        </PressableScale>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    backgroundColor: DesignColors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(7,7,7,0.08)',
    paddingVertical: 12,
    paddingHorizontal: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 6,
  },
  above: {
    marginBottom: 12,
  },
  below: {
    marginTop: 12,
  },
  text: {
    ...Type.muted,
    color: DesignColors.ink,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  skip: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  skipText: {
    ...Type.muted,
    color: DesignColors.muted,
    fontWeight: '700',
  },
  next: {
    minHeight: 36,
    justifyContent: 'center',
    backgroundColor: DesignColors.ink,
    borderRadius: 10,
    paddingHorizontal: 14,
  },
  nextText: {
    ...Type.tiny,
    color: DesignColors.white,
    fontWeight: '800',
  },
});
