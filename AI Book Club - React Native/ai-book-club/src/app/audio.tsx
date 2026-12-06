import { View, Text, ScrollView, StyleSheet } from 'react-native';
import type { DimensionValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DesignColors, Type } from '@/constants/theme';
import { MiniCover } from '@/components/MiniCover';
import { LyricsCard } from '@/components/LyricsCard';
import { BrandHeader } from '@/components/BrandHeader';
import { Toast } from '@/components/Toast';
import { PressableScale } from '@/components/PressableScale';
import { TourBubble, tourRing } from '@/components/TourBubble';
import { useAudio } from '@/contexts/AudioContext';
import { useSpeech } from '@/contexts/SpeechContext';
import { useToast } from '@/contexts/ToastContext';
import { useTour } from '@/contexts/TourContext';

export default function AudioScreen() {
  const insets = useSafeAreaInsets();
  const { pauseMusic } = useAudio();
  const { toast, showToast } = useToast();
  const {
    book,
    loaded,
    status,
    language,
    rate,
    chunks,
    chunkIndex,
    currentPage,
    hasText,
    toggle,
    skip,
    cycleRate,
    setLanguage,
  } = useSpeech();
  const { step } = useTour();

  const progress = chunks.length === 0 ? 0 : status === 'finished' ? 1 : chunkIndex / chunks.length;
  const progressWidth: DimensionValue = `${Math.round(progress * 100)}%`;
  const coverText = book?.coverText || book?.title.toUpperCase() || 'FOLIO';

  function handleToggle() {
    if (status !== 'playing') pauseMusic();
    toggle();
  }

  return (
    <View style={styles.container}>
      <Toast
        visible={toast.visible}
        message={toast.message}
        variant={toast.variant}
        timerLabel={toast.timerLabel}
      />
      <ScrollView contentContainerStyle={styles.scroll} style={styles.scrollView}>
        <View style={[styles.padding, { paddingTop: insets.top + 8 }]}>
          <BrandHeader onProfile={() => showToast('Profile and reading preferences')} />
          <Text style={styles.eyebrow}>{status === 'playing' ? 'NOW PLAYING' : 'READ ALOUD'}</Text>
          <Text style={styles.h1}>Listen, and let{'\n'}the words settle.</Text>

          {book ? (
            <>
              <View style={[styles.audioArt, { backgroundColor: book.coverColor }]}>
                <MiniCover text={coverText} backgroundColor={book.coverColor} width={124} fontSize={19} />
              </View>

              <View style={styles.center}>
                <Text style={styles.title}>{book.title}</Text>
                <Text style={styles.muted}>{book.author}</Text>
              </View>

              <Text style={styles.chapter}>
                <Text style={styles.strong}>Halaman {currentPage}</Text>
                {' · '}dari {book.totalPages}
              </Text>

              {loaded && !hasText ? (
                <Text style={styles.notice}>
                  Buku ini tidak punya teks yang bisa dibacakan.
                </Text>
              ) : (
                <>
                  <View style={styles.playerBlock}>
                    <LyricsCard
                      chunks={chunks}
                      chunkIndex={chunkIndex}
                      title={book.title}
                    />
                    <View
                      style={styles.sliderTrack}
                      accessibilityRole="progressbar"
                      accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}
                    >
                      <View style={[styles.sliderFill, { width: progressWidth }]} />
                      <View style={[styles.sliderThumb, { left: progressWidth }]} />
                    </View>
                    <View style={styles.timeRow}>
                      <Text style={styles.tiny}>
                        Paragraf {chunks.length === 0 ? 0 : chunkIndex + 1}/{chunks.length}
                      </Text>
                      <Text style={styles.tiny}>Hal. {currentPage}/{book.totalPages}</Text>
                    </View>
                  </View>

                  <View style={styles.controls}>
                    <PressableScale
                      style={styles.controlBtn}
                      onPress={() => skip(-1)}
                      accessibilityRole="button"
                      accessibilityLabel="Paragraf sebelumnya"
                    >
                      <Text style={styles.controlText}>‹ Paragraf</Text>
                    </PressableScale>
                    <PressableScale
                      style={[styles.playBtn, step?.id === 'listen-play' && tourRing]}
                      onPress={handleToggle}
                      accessibilityRole="button"
                      accessibilityLabel={status === 'playing' ? 'Jeda bacaan' : 'Mulai bacakan'}
                    >
                      <Text style={styles.playText}>{status === 'playing' ? 'Ⅱ' : '▶'}</Text>
                    </PressableScale>
                    <PressableScale
                      style={styles.controlBtn}
                      onPress={() => skip(1)}
                      accessibilityRole="button"
                      accessibilityLabel="Paragraf berikutnya"
                    >
                      <Text style={styles.controlText}>Paragraf ›</Text>
                    </PressableScale>
                  </View>

                  <TourBubble stepId="listen-play" />

                  <View style={styles.optionsRow}>
                    <PressableScale style={styles.optionLink} onPress={() => showToast('Sleep timer options')}>
                      <Text style={styles.optionText}>Sleep timer</Text>
                    </PressableScale>
                    <PressableScale style={styles.optionLink} onPress={cycleRate}>
                      <Text style={styles.optionText}>{rate}× speed</Text>
                    </PressableScale>
                    <PressableScale
                      style={styles.optionLink}
                      onPress={() => setLanguage(language === 'id' ? 'en' : 'id')}
                      accessibilityRole="button"
                      accessibilityLabel="Ganti bahasa suara"
                    >
                      <Text style={styles.optionText}>Suara: {language === 'id' ? 'ID' : 'EN'}</Text>
                    </PressableScale>
                  </View>
                </>
              )}
            </>
          ) : (
            <View style={styles.empty}>
              <MiniCover text="FOLIO" backgroundColor={DesignColors.blue} width={124} fontSize={19} />
              <Text style={styles.emptyTitle}>Belum ada buku untuk dibacakan</Text>
              <Text style={styles.muted}>
                Tambahkan PDF dari Library, lalu mulai membaca. Buku terakhir yang kamu baca akan
                muncul di sini.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DesignColors.paper,
  },
  scrollView: {
    flex: 1,
  },
  scroll: {
    paddingBottom: 24,
  },
  padding: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  eyebrow: {
    ...Type.eyebrow,
    color: DesignColors.muted,
    marginBottom: 6,
  },
  h1: {
    ...Type.h1,
    color: DesignColors.ink,
    marginBottom: 18,
  },
  audioArt: {
    height: 210,
    borderRadius: 22,
    backgroundColor: DesignColors.blue,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 14,
  },
  center: {
    alignItems: 'center',
  },
  title: {
    ...Type.h2,
    color: DesignColors.ink,
    marginBottom: 5,
    textAlign: 'center',
  },
  muted: {
    ...Type.muted,
    color: DesignColors.muted,
    textAlign: 'center',
  },
  chapter: {
    ...Type.muted,
    color: DesignColors.ink,
    marginTop: 24,
    textAlign: 'center',
  },
  strong: {
    fontWeight: '700',
  },
  notice: {
    ...Type.muted,
    color: DesignColors.muted,
    marginTop: 24,
    textAlign: 'center',
  },
  playerBlock: {
    marginTop: 24,
  },
  sliderTrack: {
    height: 6,
    backgroundColor: 'rgba(7,7,7,0.12)',
    borderRadius: 8,
    overflow: 'visible',
  },
  sliderFill: {
    height: 6,
    backgroundColor: DesignColors.brown,
    borderRadius: 8,
  },
  sliderThumb: {
    position: 'absolute',
    top: -4,
    width: 14,
    height: 14,
    marginLeft: -7,
    borderRadius: 7,
    backgroundColor: DesignColors.brown,
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
    marginBottom: 20,
  },
  tiny: {
    ...Type.tiny,
    color: DesignColors.muted,
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 20,
    marginBottom: 14,
  },
  controlBtn: {
    backgroundColor: 'rgba(255,255,255,0.66)',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    minHeight: 44,
    justifyContent: 'center',
  },
  controlText: {
    fontSize: 13,
    lineHeight: 17,
    color: DesignColors.ink,
  },
  playBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: DesignColors.ink,
    justifyContent: 'center',
    alignItems: 'center',
  },
  playText: {
    color: '#fff',
    fontSize: 17,
    lineHeight: 20,
  },
  optionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  optionLink: {
    paddingVertical: 6,
  },
  optionText: {
    fontSize: 13,
    lineHeight: 17,
    fontWeight: '700',
    color: DesignColors.brown,
  },
  empty: {
    alignItems: 'center',
    gap: 12,
    paddingTop: 24,
  },
  emptyTitle: {
    ...Type.h3,
    color: DesignColors.ink,
    marginTop: 8,
    textAlign: 'center',
  },
});
