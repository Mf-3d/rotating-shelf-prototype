export class ShelfSoundController {
  private context: AudioContext;
  private buffer: AudioBuffer | null = null;
  private source: AudioBufferSourceNode | null = null;
  private gain: GainNode;
  private isStarting = false;
  private isDisposed = false;
  private loadPromise: Promise<void> | null = null;

  constructor() {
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

      const bytes = await response.arrayBuffer();

      const buffer = await this.context.decodeAudioData(bytes);

      if (this.isDisposed) return;

      this.buffer = buffer;
    })();

    return this.loadPromise;
  }

  async play() {
    if (this.source || this.isStarting || this.isDisposed) return;

    this.isStarting = true;

    try {
      if (!this.buffer && this.loadPromise) {
        await this.loadPromise;
      }

      if (!this.buffer) return;

      if (this.context.state === "suspended") {
        await this.context.resume();
      }

      if (this.isDisposed) return;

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
    this.gain.disconnect();

    void this.context.close();
  }

  setVolume(velocity: number) {
    if (this.isDisposed) return;

    const maxVolume = 0.65;
    const maxVelocity = 0.08;

    const volume = Math.min(Math.abs(velocity) / maxVelocity, 1) * maxVolume;

    this.gain.gain.setTargetAtTime(volume, this.context.currentTime, 0.08);
  }

  get isLoaded() {
    return this.buffer !== null;
  }
}
