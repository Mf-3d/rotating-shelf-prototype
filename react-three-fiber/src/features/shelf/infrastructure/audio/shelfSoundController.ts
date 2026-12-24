import type { AudioManager } from "../../../../shared/audio/AudioManager";

export class ShelfSoundController {
  private isStarting = false;
  private isDisposed = false;
  private loadPromise: Promise<void> | null = null;
  private readonly audioManager: AudioManager;
  private readonly soundId: string;

  constructor(audioManager: AudioManager, soundId: string) {
    this.audioManager = audioManager;
    this.soundId = soundId;
  }

  load(url: string): Promise<void> {
    this.loadPromise = this.audioManager.loadSound(this.soundId, url);

    return this.loadPromise;
  }

  async unlock(): Promise<void> {
    if (this.isDisposed) return;

    await this.audioManager.resume();
  }

  async play(): Promise<void> {
    if (this.isStarting || this.isDisposed) return;

    this.isStarting = true;

    try {
      await this.unlock();

      if (this.loadPromise) {
        await this.loadPromise;
      }

      if (this.isDisposed) return;

      this.audioManager.playLoop(this.soundId);
    } catch (error) {
      console.error("Failed to play shelf sound:", error);
    } finally {
      this.isStarting = false;
    }
  }

  stop(): void {
    this.audioManager.stopLoop(this.soundId);
  }

  dispose(): void {
    if (this.isDisposed) return;

    this.isDisposed = true;
    this.stop();
  }

  setVolume(velocity: number): void {
    if (this.isDisposed) return;

    const maxVolume = 0.85;
    const maxVelocity = 0.08;
    const volume = Math.min(Math.abs(velocity) / maxVelocity, 1) * maxVolume;

    this.audioManager.setLoopVolume(this.soundId, volume);
  }
}
