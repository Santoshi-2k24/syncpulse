"use client";
import React, { createContext, useContext, useRef } from "react";

interface AudioContextType {
  audioRef: React.RefObject<HTMLAudioElement | null>;
  seekTo: (seconds: number) => void;
}

const AudioCtx = createContext<AudioContextType>({
  audioRef: { current: null },
  seekTo: () => {},
});

export function AudioProvider({ children }: { children: React.ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const seekTo = (seconds: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = seconds;
      audioRef.current.play();
    }
  };

  return (
    <AudioCtx.Provider value={{ audioRef, seekTo }}>
      {children}
    </AudioCtx.Provider>
  );
}

export const useAudio = () => useContext(AudioCtx);