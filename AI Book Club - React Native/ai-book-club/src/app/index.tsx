import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { DesignColors, Fonts, Type } from '@/constants/theme';
import { Streak } from '@/components/Streak';
import { BookCard } from '@/components/BookCard';
import { Tag } from '@/components/Tag';
import { TodayRituals } from '@/components/TodayRituals';
import { HabitDetail } from '@/components/HabitDetail';
import { NewHabitSheet } from '@/components/NewHabitSheet';
import { BrandHeader } from '@/components/BrandHeader';
import { Toast } from '@/components/Toast';
import { PressableScale } from '@/components/PressableScale';
import { TourBubble, tourRing } from '@/components/TourBubble';
import { useBooks } from '@/contexts/BookContext';
import { useTour } from '@/contexts/TourContext';
import { useHighlights } from '@/contexts/HighlightContext';
import { useHabits } from '@/contexts/HabitContext';
import { readingStreak, readingWeek, WEEK_LABELS } from '@/helpers/habit';
import { useToast } from '@/contexts/ToastContext';
import { useAudio } from '@/contexts/AudioContext';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { toast, showToast } = useToast();
  const { books, loaded, importing, importProgress, lastReadBook, importBookFromDevice } =
    useBooks();
  const { currentQuote } = useHighlights();
  const { habits, state } = useHabits();
  const { playing, togglePlay } = useAudio();
  const { step } = useTour();
  const [currentDate, setCurrentDate] = React.useState(new Date());
  const [selectedHabitId, setSelectedHabitId] = React.useState<string | null>(null);
  const [newHabitOpen, setNewHabitOpen] = React.useState(false);

  React.useEffect(() => {
    const timer = setInterval(() => setCurrentDate(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  function handleDismissImport() {
    // Impor tidak bisa dibatalkan di tengah jalan.
  }

  async function handlePickPdf() {
    const book = await importBookFromDevice();
    if (book) {
      router.push(`/reader?bookId=${encodeURIComponent(book.id)}`);
    }
  }

  function formatDate(date: Date) {
    return date
      .toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
      .toUpperCase();
  }

  const currentQuoteBook = currentQuote
    ? books.find((book) => book.id === currentQuote.bookId)
    : undefined;
  const streakDays = readingStreak(state, currentDate);

  function handleReadHabit() {
    setSelectedHabitId(null);
    if (lastReadBook) {
      router.push(`/reader?bookId=${encodeURIComponent(lastReadBook.id)}`);
    } else {
      router.push('/library');
    }
  }

  return (
    <View style={styles.container}>
      <Toast
        visible={toast.visible}
        message={toast.message}
        variant={toast.variant}
        timerLabel={toast.timerLabel}
      />
      <Modal
        visible={importing}
        transparent
        animationType="fade"
        onRequestClose={handleDismissImport}
      >
        <View style={styles.importOverlay}>
          <View style={styles.importPanel} accessibilityViewIsModal>
            <ActivityIndicator size="large" color={DesignColors.brown} />
            <Text style={styles.importTitle}>Mengimpor buku</Text>
            <Text style={styles.importPercent}>
              {importProgress > 0 ? `${importProgress}%` : 'Menyiapkan file...'}
            </Text>
            <Text style={styles.importHint}>Buku besar butuh waktu lebih lama.</Text>
          </View>
        </View>
      </Modal>
      <ScrollView contentContainerStyle={styles.scroll} style={styles.scrollView}>
        <View style={[styles.padding, { paddingTop: insets.top + 8 }]}>
          <BrandHeader onProfile={() => showToast('Profile and reading preferences')} />

          <Text style={styles.eyebrow}>{formatDate(currentDate)}</Text>
          {/*<Text style={styles.h1}>Make room{'\n'}for a good story.</Text>*/}

          <Streak
            days={streakDays}
            message={
              streakDays > 0
                ? 'Your reading rhythm is growing'
                : 'Start your reading streak today'
            }
            dayLetters={[...WEEK_LABELS]}
            doneDays={readingWeek(state, currentDate)}
          />

          <TodayRituals
            onOpenHabit={setSelectedHabitId}
            onAdd={() => setNewHabitOpen(true)}
          />

          <View style={styles.sectionHead}>
            <Text style={styles.h2}>Pick up where you left off</Text>
            <Tag>Reading</Tag>
          </View>

          {loaded ? (
            lastReadBook ? (
              <BookCard
                coverText={lastReadBook.coverText}
                coverColor={lastReadBook.coverColor}
                author={lastReadBook.author}
                title={lastReadBook.title}
                subtitle={`${lastReadBook.progressPercent}% selesai · Halaman ${lastReadBook.currentPage} / ${lastReadBook.totalPages}`}
                progressPercent={lastReadBook.progressPercent}
                page={String(lastReadBook.currentPage)}
                totalPage={String(lastReadBook.totalPages)}
                onContinue={() => router.push(`/reader?bookId=${lastReadBook.id}`)}
              />
            ) : (
              <PressableScale
                style={[
                  styles.startButton,
                  step?.id === 'import-home' && tourRing,
                ]}
                onPress={handlePickPdf}
                disabled={importing}
                accessibilityRole="button"
                accessibilityLabel="Mulai Membaca"
              >
                <Text style={styles.startButtonText}>Mulai Membaca</Text>
              </PressableScale>
            )
          ) : null}

          <TourBubble stepId="import-home" />

          <View style={styles.sectionHead}>
            <Text style={styles.h2}>Today&apos;s thought</Text>
          </View>

          <View style={styles.quoteBlock}>
            {currentQuote ? (
              <View style={styles.savedQuote}>
                <Text style={styles.quote}>“{currentQuote.text}”</Text>
                <Text style={styles.quoteBook}>{currentQuoteBook?.title ?? ''}</Text>
              </View>
            ) : (
              <Text style={styles.muted}>Belum ada kutipan tersimpan.</Text>
            )}
          </View>
        </View>
      </ScrollView>
      <HabitDetail
        habit={habits.find((habit) => habit.id === selectedHabitId)}
        onClose={() => setSelectedHabitId(null)}
        onRead={handleReadHabit}
      />
      {newHabitOpen ? <NewHabitSheet onClose={() => setNewHabitOpen(false)} /> : null}
      <PressableScale
        style={[styles.musicButton, { bottom: insets.bottom }]}
        onPress={togglePlay}
        accessibilityRole="button"
        accessibilityLabel={playing ? 'Jeda musik' : 'Putar musik'}
      >
        <Text style={styles.musicIcon}>{playing ? '❚❚' : '▶'}</Text>
      </PressableScale>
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
  h2: {
    ...Type.h2,
    color: DesignColors.ink,
  },
  h3: {
    ...Type.h3,
    color: DesignColors.ink,
    marginBottom: 4,
  },
  muted: {
    ...Type.muted,
    color: DesignColors.muted,
  },
  sectionHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 12,
    gap: 12,
  },
  quoteBlock: {
    borderLeftWidth: 2,
    borderLeftColor: DesignColors.orange,
    paddingLeft: 13,
    paddingVertical: 2,
  },
  quote: {
    fontFamily: Fonts.serif,
    fontSize: 17,
    lineHeight: 25,
    color: DesignColors.ink,
  },
  savedQuote: {
    marginBottom: 12,
  },
  quoteBook: {
    ...Type.tiny,
    color: DesignColors.brown,
    fontWeight: '700',
    marginTop: 5,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  startButton: {
    alignSelf: 'center',
    paddingVertical: 16,
    paddingHorizontal: 28,
    borderRadius: 14,
    backgroundColor: DesignColors.sand,
  },
  startButtonText: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '700',
    color: DesignColors.ink,
    textAlign: 'center',
  },
  importOverlay: {
    flex: 1,
    backgroundColor: 'rgba(7,7,7,0.44)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  importPanel: {
    backgroundColor: DesignColors.white,
    borderRadius: 22,
    padding: 26,
    width: '100%',
    maxWidth: 300,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.25,
    shadowRadius: 30,
    elevation: 12,
  },
  importTitle: {
    fontFamily: Fonts.serif,
    fontSize: 22,
    lineHeight: 26,
    color: DesignColors.ink,
    marginTop: 16,
  },
  importPercent: {
    ...Type.h2,
    color: DesignColors.brown,
    marginTop: 6,
  },
  importHint: {
    ...Type.muted,
    color: DesignColors.muted,
    marginTop: 8,
    textAlign: 'center',
  },
  musicButton: {
    position: 'absolute',
    right: 20,
    width: 56,
    height: 48,
    borderRadius: 28,
    backgroundColor: DesignColors.brown,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 8,
  },
  musicIcon: {
    color: DesignColors.paper,
    fontSize: 25,
    lineHeight: 24,
  },
});
