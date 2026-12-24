import { useEffect, useState, type ReactNode } from "react";
import { AudioContext } from "./AudioContext";
import { audioManager } from "./audioInstance";
import { audioAssets } from "./audioAssets";

type AudioProviderProps = {
  children: ReactNode;
};

export function AudioProvider({ children }: AudioProviderProps): React.JSX.Element {
  const [isAudioReady, setIsAudioReady] = useState(false);
  const [isAudioUnlocked, setIsAudioUnlocked] = useState(false);

  useEffect(() => {
    let isMounted = true;

    Promise.all(
      Object.values(audioAssets).map((asset) => audioManager.loadSound(asset.id, asset.src))
    ).then(() => {
      if (isMounted) {
        setIsAudioReady(true);
      }
    });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    const unlockAudio = async (): Promise<void> => {
      try {
        await audioManager.resume();
        setIsAudioUnlocked(true);
      } catch (error) {
        console.error("Failed to unlock audio:", error);
      }
    };

    document.addEventListener("pointerdown", unlockAudio);

    return () => {
      document.removeEventListener("pointerdown", unlockAudio);
    };
  }, []);

  useEffect(() => {
    if (!isAudioReady || !isAudioUnlocked) return;

    audioManager.playPlaylist(["drift-ice", "ice-interlude", "frozen-world"]);
  }, [isAudioReady, isAudioUnlocked]);

  return (
    <AudioContext.Provider value={{ isAudioReady, isAudioUnlocked }}>
      {children}
    </AudioContext.Provider>
  );
}
