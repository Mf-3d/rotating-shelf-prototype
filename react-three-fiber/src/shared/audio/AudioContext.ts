import { createContext } from "react";

export type AudioContextValue = {
  isAudioReady: boolean;
  isAudioUnlocked: boolean;
};

export const AudioContext = createContext<AudioContextValue | null>(null);