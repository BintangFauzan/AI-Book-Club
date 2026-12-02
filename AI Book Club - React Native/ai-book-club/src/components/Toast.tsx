import { View, Text, StyleSheet } from 'react-native';
import { DesignColors, Fonts } from '@/constants/theme';
import type { ToastVariant } from '@/contexts/ToastContext';

type ToastProps = {
  visible: boolean;
  message: string;
  variant?: ToastVariant;
  timerLabel?: string;
};

function ReadingToast({ message, timerLabel }: { message: string; timerLabel: string }) {
  return (
    <View
      style={styles.readingContainer}
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
      accessibilityLabel={`${message}. Menit baca tercatat otomatis. Timer berjalan.`}
      pointerEvents="none"
    >
      <View style={styles.badge}>
        <View style={styles.clock}>
          <View style={styles.clockHandV} />
          <View style={styles.clockHandH} />
        </View>
      </View>
      <View style={styles.readingText}>
        <Text style={styles.eyebrow}>SESI MEMBACA</Text>
        <Text style={styles.title} numberOfLines={1}>
          {message}
        </Text>
        <Text style={styles.subtitle} numberOfLines={1}>
          Menit baca tercatat otomatis
        </Text>
      </View>
      <View style={styles.divider} />
      <View style={styles.timerWrap}>
        <Text style={styles.timer}>{timerLabel}</Text>
        <Text style={styles.status}>BERJALAN</Text>
      </View>
    </View>
  );
}

export function Toast({
  visible,
  message,
  variant = 'default',
  timerLabel = '00:00',
}: ToastProps) {
  if (!visible) return null;
  if (variant === 'reading') return <ReadingToast message={message} timerLabel={timerLabel} />;
  return (
    <View
      style={styles.container}
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
      pointerEvents="none"
    >
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    zIndex: 30,
    bottom: 20,
    alignSelf: 'center',
    backgroundColor: DesignColors.ink,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 99,
    maxWidth: '92%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.19,
    shadowRadius: 10,
    elevation: 6,
  },
  text: {
    color: DesignColors.white,
    fontSize: 13,
    lineHeight: 17,
    textAlign: 'center',
  },
  readingContainer: {
    position: 'absolute',
    zIndex: 30,
    bottom: 20,
    alignSelf: 'center',
    width: '92%',
    maxWidth: 350,
    backgroundColor: DesignColors.white,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 17,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    shadowColor: DesignColors.ink,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.18,
    shadowRadius: 14,
    elevation: 12,
  },
  badge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: DesignColors.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clock: {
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
  readingText: {
    flex: 1,
  },
  eyebrow: {
    fontSize: 9,
    lineHeight: 12,
    letterSpacing: 1.3,
    fontWeight: '700',
    color: DesignColors.brown,
  },
  title: {
    fontFamily: Fonts.serif,
    fontSize: 17,
    lineHeight: 20,
    color: DesignColors.ink,
    marginTop: 1,
  },
  subtitle: {
    fontSize: 11,
    lineHeight: 14,
    color: DesignColors.muted,
    marginTop: 2,
  },
  divider: {
    width: 1,
    height: 50,
    backgroundColor: '#E4DDD5',
  },
  timerWrap: {
    width: 52,
    alignItems: 'flex-end',
  },
  timer: {
    fontSize: 15,
    lineHeight: 18,
    letterSpacing: 0.2,
    fontWeight: '700',
    color: DesignColors.ink,
    fontVariant: ['tabular-nums'],
  },
  status: {
    fontSize: 8,
    lineHeight: 10,
    letterSpacing: 1.1,
    fontWeight: '700',
    color: DesignColors.orange,
    marginTop: 2,
  },
});
