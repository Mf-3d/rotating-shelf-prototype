import type { AudioChannel, AudioVolumeSettings } from "./audioTypes";

type LoopSound = {
  source: AudioBufferSourceNode;
  gain: GainNode;
};

export class AudioManager {
  private readonly defaultVolumes: AudioVolumeSettings = {
    master: 1,
    bgm: 0.6,
    se: 0.8,
  };

  private readonly buffers = new Map<string, AudioBuffer>();
  private readonly loadingSounds = new Map<string, Promise<void>>();
  private readonly loopSounds = new Map<string, LoopSound>();

  private readonly context: AudioContext;

  private readonly masterGain: GainNode;
  private readonly bgmGain: GainNode;
  private readonly seGain: GainNode;

  private currentBgm: AudioBufferSourceNode | null = null;
  private readonly bgmFadeGain: GainNode;

  private currentPlaylist: readonly string[] = [];
  private currentPlaylistIndex = 0;

  private isStoppingBgm = false;

  private readonly playlistInterval = 1.5;
  private playlistTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.context = new AudioContext();

    this.masterGain = this.context.createGain();
    this.bgmGain = this.context.createGain();
    this.seGain = this.context.createGain();

    this.bgmGain.connect(this.masterGain);
    this.seGain.connect(this.masterGain);
    this.masterGain.connect(this.context.destination);

    this.bgmFadeGain = this.context.createGain();
    this.bgmFadeGain.connect(this.bgmGain);

    this.setVolumes(this.defaultVolumes);
  }

  setVolume(channel: AudioChannel | "master", volume: number): void {
    const normalizedVolume = Math.max(0, Math.min(1, volume));

    switch (channel) {
      case "master":
        this.masterGain.gain.value = normalizedVolume;
        break;

      case "bgm":
        this.bgmGain.gain.value = normalizedVolume;
        break;

      case "se":
        this.seGain.gain.value = normalizedVolume;
        break;
    }
  }

  setVolumes(settings: AudioVolumeSettings): void {
    this.setVolume("master", settings.master);
    this.setVolume("bgm", settings.bgm);
    this.setVolume("se", settings.se);
  }

  async resume(): Promise<void> {
    if (this.context.state === "suspended") {
      await this.context.resume();
    }
  }

  async suspend(): Promise<void> {
    if (this.context.state === "running") {
      await this.context.suspend();
    }
  }

  async loadSound(id: string, src: string): Promise<void> {
    if (this.buffers.has(id)) return;

    const existingPromise = this.loadingSounds.get(id);

    if (existingPromise) {
      await existingPromise;
      return;
    }

    const loadingPromise = (async () => {
      const response = await fetch(src);

      if (!response.ok) {
        throw new Error(`Failed to load audio: ${src}`);
      }

      const arrayBuffer = await response.arrayBuffer();
      const audioBuffer = await this.context.decodeAudioData(arrayBuffer);

      this.buffers.set(id, audioBuffer);
    })();

    this.loadingSounds.set(id, loadingPromise);

    try {
      await loadingPromise;
    } finally {
      this.loadingSounds.delete(id);
    }
  }

  playSound(id: string, channel: AudioChannel): void {
    const buffer = this.buffers.get(id);

    if (!buffer) {
      throw new Error(`Audio not found: ${id}`);
    }

    const source = this.context.createBufferSource();

    source.buffer = buffer;

    const gainNode = channel === "bgm" ? this.bgmGain : this.seGain;

    source.connect(gainNode);
    source.start();
  }

  hasSound(id: string): boolean {
    return this.buffers.has(id);
  }

  playLoop(id: string): void {
    if (this.loopSounds.has(id)) return;

    const buffer = this.buffers.get(id);

    if (!buffer) {
      throw new Error(`Audio not found: ${id}`);
    }

    const source = this.context.createBufferSource();
    const gain = this.context.createGain();

    source.buffer = buffer;
    source.loop = true;

    source.connect(gain);
    gain.connect(this.seGain);

    source.start();

    this.loopSounds.set(id, { source, gain });
  }

  stopLoop(id: string): void {
    const loopSound = this.loopSounds.get(id);

    if (!loopSound) return;

    loopSound.source.stop();
    loopSound.source.disconnect();
    loopSound.gain.disconnect();

    this.loopSounds.delete(id);
  }

  setLoopVolume(id: string, volume: number): void {
    const loopSound = this.loopSounds.get(id);

    if (!loopSound) return;

    const normalizedVolume = Math.max(0, Math.min(1, volume));

    loopSound.gain.gain.setTargetAtTime(
      normalizedVolume,
      this.context.currentTime,
      0.08,
    );
  }

  playBgm(id: string): void {
    this.clearPlaylistTimer();

    this.isStoppingBgm = false;

    const buffer = this.buffers.get(id);

    if (!buffer) {
      throw new Error(`Audio not found: ${id}`);
    }

    this.stopCurrentBgm();

    const now = this.context.currentTime;

    this.bgmFadeGain.gain.cancelScheduledValues(now);
    this.bgmFadeGain.gain.setValueAtTime(0, now);
    this.bgmFadeGain.gain.linearRampToValueAtTime(1, now + 10);

    const source = this.context.createBufferSource();

    source.buffer = buffer;
    source.loop = false;
    source.connect(this.bgmFadeGain);
    source.start();

    source.addEventListener("ended", () => {
      if (this.currentBgm !== source || this.isStoppingBgm) return;

      this.currentBgm = null;
      source.disconnect();

      this.playlistTimer = setTimeout(() => {
        this.playlistTimer = null;

        if (this.isStoppingBgm) return;

        this.playNextBgm();
      }, this.playlistInterval * 1000);
    });

    this.currentBgm = source;
  }

  private stopCurrentBgm(): void {
    if (!this.currentBgm) return;

    this.currentBgm.stop();
    this.currentBgm.disconnect();
    this.currentBgm = null;
  }

  stopBgm(): void {
    this.clearPlaylistTimer();

    this.currentPlaylist = [];
    this.currentPlaylistIndex = 0;

    if (!this.currentBgm) return;

    this.isStoppingBgm = true;

    const source = this.currentBgm;
    const now = this.context.currentTime;

    this.bgmFadeGain.gain.cancelScheduledValues(now);
    this.bgmFadeGain.gain.setValueAtTime(this.bgmFadeGain.gain.value, now);
    this.bgmFadeGain.gain.linearRampToValueAtTime(0, now + 10);

    source.stop(now + 10);
    this.currentBgm = null;
  }

  playPlaylist(playlist: readonly string[]): void {
    if (playlist.length === 0) {
      throw new Error("Playlist is empty");
    }

    this.currentPlaylist = playlist;
    this.currentPlaylistIndex = 0;

    this.playBgm(this.currentPlaylist[this.currentPlaylistIndex]);
  }

  playNextBgm(): void {
    if (this.currentPlaylist.length === 0) return;

    this.currentPlaylistIndex =
      (this.currentPlaylistIndex + 1) % this.currentPlaylist.length;

    this.playBgm(this.currentPlaylist[this.currentPlaylistIndex]);
  }

  private clearPlaylistTimer(): void {
    if (this.playlistTimer === null) return;

    clearTimeout(this.playlistTimer);
    this.playlistTimer = null;
  }

  playSelect(): void {
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();

    const now = this.context.currentTime;

    oscillator.type = "square";
    oscillator.frequency.setValueAtTime(880, now);
    oscillator.frequency.exponentialRampToValueAtTime(1320, now + 0.06);

    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    oscillator.connect(gain);
    gain.connect(this.seGain);

    oscillator.start(now);
    oscillator.stop(now + 0.12);

    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
    };
  }
}
