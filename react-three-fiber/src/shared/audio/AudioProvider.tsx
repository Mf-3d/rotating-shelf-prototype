import { useEffect, useState, type ReactNode } from "react";
import { AudioContext } from "./AudioContext";
import { audioManager } from "./audioInstance";
import { audioAssets } from "./audioAssets";
import { resolveAssetPath } from "../assets/resolveAssetPath";

type AudioProviderProps = {
  children: ReactNode;
};

export function AudioProvider({ children }: AudioProviderProps): React.JSX.Element {
  const [isAudioReady, setIsAudioReady] = useState(false);
  const [isAudioUnlocked, setIsAudioUnlocked] = useState(false);

  useEffect(() => {
    let isMounted = true;

    Promise.all(
      Object.values(audioAssets).map((asset) =>
        audioManager.loadSound(asset.id, resolveAssetPath(asset.src))
      )
    )
      .then(() => {
        if (isMounted) {
          setIsAudioReady(true);
        }
      })
      .catch((error: unknown) => {
        console.error("Failed to load audio assets:", error);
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

  return (
    <AudioContext.Provider value={{ isAudioReady, isAudioUnlocked }}>
      {children}
    </AudioContext.Provider>
  );
}
