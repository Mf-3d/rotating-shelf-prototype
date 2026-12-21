export class ShelfSoundController {
  private buffer: AudioBuffer | null = null;
  private source: AudioBufferSourceNode | null = null;
  private context: AudioContext | null = null;
  private gain: GainNode | null = null;
  private audioData: ArrayBuffer | null = null;
  private isStarting = false;
  private isDisposed = false;
  private loadPromise: Promise<void> | null = null;

  constructor() {}

  private initialize() {
    if (this.context) return;

    this.context = new AudioContext();
    this.gain = this.context.createGain();

    this.gain.connect(this.context.destination);
  }

  load(url: string) {
    this.loadPromise = (async () => {
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`Failed to load sound: ${response.status}`);
      }

      this.audioData = await response.arrayBuffer();
    })();

    return this.loadPromise;
  }

  async unlock() {
    if (this.isDisposed) return;

    this.initialize();

    if (this.context?.state === "suspended") {
      await this.context.resume();
    }
  }

  async play() {
    if (this.source || this.isStarting || this.isDisposed) return;

    this.isStarting = true;

    try {
      await this.unlock();

      if (!this.buffer && this.loadPromise) {
        await this.loadPromise;

        if (this.audioData && this.context) {
          this.buffer = await this.context.decodeAudioData(this.audioData);
          this.audioData = null;
        }
      }

      if (!this.buffer || this.isDisposed || !this.context || !this.gain) {
        return;
      }

      const source = this.context.createBufferSource();

      source.buffer = this.buffer;
      source.loop = true;
      source.connect(this.gain);

      source.start();

      this.source = source;
    } catch (error) {
      console.error("Failed to play shelf sound:", error);
    } finally {
      this.isStarting = false;
    }
  }

  stop() {
    if (!this.source) return;

    this.source.stop();
    this.source.disconnect();
    this.source = null;
  }

  dispose() {
    if (this.isDisposed) return;

    this.isDisposed = true;

    this.stop();
    this.gain?.disconnect();

    if (this.context) {
      void this.context.close();
    }
  }

  setVolume(velocity: number) {
    if (this.isDisposed || !this.gain || !this.context) return;

    const maxVolume = 0.65;
    const maxVelocity = 0.08;

    const volume = Math.min(Math.abs(velocity) / maxVelocity, 1) * maxVolume;

    this.gain.gain.setTargetAtTime(volume, this.context.currentTime, 0.08);
  }

  playSelect() {
    if (this.isDisposed || !this.context) return;

    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();

    const now = this.context.currentTime;

    oscillator.type = "square";
    oscillator.frequency.setValueAtTime(880, now);
    oscillator.frequency.exponentialRampToValueAtTime(1320, now + 0.06);

    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    oscillator.connect(gain);
    gain.connect(this.context.destination);

    oscillator.start(now);
    oscillator.stop(now + 0.12);

    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
    };
  }
}
