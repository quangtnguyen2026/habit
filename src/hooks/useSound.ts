import { useCallback } from 'react';

// To enable audio: add chime.mp3 and celebrate.mp3 to assets/sounds/,
// install expo-av, and replace the no-op functions below with Audio playback.
// Haptics already provide the core reward feel without sound files.

export function useSound() {
  const playChime = useCallback(() => {}, []);
  const playCelebrate = useCallback(() => {}, []);
  return { playChime, playCelebrate };
}
