import type { ReactNode } from 'react';

import { ToastProvider } from '@/contexts/ToastContext';
import { BookProvider } from '@/contexts/BookContext';
import { HighlightProvider } from '@/contexts/HighlightContext';
import { HabitProvider } from '@/contexts/HabitContext';
import { ReaderProvider } from '@/contexts/ReaderContext';
import { ClubProvider } from '@/contexts/ClubContext';
import { AudioProvider } from '@/contexts/AudioContext';
import { SpeechProvider } from '@/contexts/SpeechContext';
import { TourProvider } from '@/contexts/TourContext';

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <BookProvider>
        <HighlightProvider>
          <HabitProvider>
            <ReaderProvider>
              <ClubProvider>
                <AudioProvider>
                  <SpeechProvider>
                    <TourProvider>{children}</TourProvider>
                  </SpeechProvider>
                </AudioProvider>
              </ClubProvider>
            </ReaderProvider>
          </HabitProvider>
        </HighlightProvider>
      </BookProvider>
    </ToastProvider>
  );
}
