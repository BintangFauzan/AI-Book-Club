import { createContext, useCallback, useContext, useEffect, useMemo } from 'react';
import type { ReactNode } from 'react';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';

const MUSIC = require('../../assets/audio/always-with-me.mp3');

type AudioContextValue = {
  playing: boolean;
  togglePlay: () => void;
  pauseMusic: () => void;
};

const AudioContext = createContext<AudioContextValue | null>(null);

export function AudioProvider({ children }: { children: ReactNode }) {
  const player = useAudioPlayer(MUSIC);
  const status = useAudioPlayerStatus(player);

  useEffect(
    function startMusic() {
      // expo-audio tidak punya opsi loop di hook; set imperatif setelah player dibuat.
      // eslint-disable-next-line react-hooks/immutability
      player.loop = true;
      player.play();
    },
    [player]
  );

  const togglePlay = useCallback(
    function togglePlay() {
      if (status.playing) {
        player.pause();
      } else {
        player.play();
      }
    },
    [player, status.playing]
  );

  const pauseMusic = useCallback(
    function pauseMusic() {
      player.pause();
    },
    [player]
  );

  const value = useMemo(
    () => ({ playing: status.playing, togglePlay, pauseMusic }),
    [status.playing, togglePlay, pauseMusic]
  );

  return <AudioContext.Provider value={value}>{children}</AudioContext.Provider>;
}

export function useAudio() {
  const context = useContext(AudioContext);
  if (!context) {
    throw new Error('useAudio must be used within an AudioProvider');
  }
  return context;
}
