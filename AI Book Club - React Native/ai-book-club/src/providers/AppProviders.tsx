import type { ReactNode } from 'react';

import { ToastProvider } from '@/contexts/ToastContext';
import { BookProvider } from '@/contexts/BookContext';
import { HighlightProvider } from '@/contexts/HighlightContext';
import { HabitProvider } from '@/contexts/HabitContext';
import { ReaderProvider } from '@/contexts/ReaderContext';
import { ClubProvider } from '@/contexts/ClubContext';
import { AudioProvider } from '@/contexts/AudioContext';
import { SpeechProvider } from '@/contexts/SpeechContext';

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <BookProvider>
        <HighlightProvider>
          <HabitProvider>
            <ReaderProvider>
              <ClubProvider>
                <AudioProvider>
                  <SpeechProvider>{children}</SpeechProvider>
                </AudioProvider>
              </ClubProvider>
            </ReaderProvider>
          </HabitProvider>
        </HighlightProvider>
      </BookProvider>
    </ToastProvider>
  );
}
