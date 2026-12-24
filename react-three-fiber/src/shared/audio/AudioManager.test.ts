import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AudioManager } from "./AudioManager";

type AudioFetchResponse = {
  ok: boolean;
  arrayBuffer: () => Promise<ArrayBuffer>;
};

const mockSuccessfulAudioFetch = (): ReturnType<typeof vi.fn> => {
  const fetchMock = vi.fn(async () => ({
    ok: true,
    arrayBuffer: async () => new ArrayBuffer(8),
  }));

  vi.stubGlobal("fetch", fetchMock);

  return fetchMock;
};

type OscillatorMock = {
  type: OscillatorType;
  frequency: {
    setValueAtTime: ReturnType<typeof vi.fn>;
    exponentialRampToValueAtTime: ReturnType<typeof vi.fn>;
  };
  connect: ReturnType<typeof vi.fn>;
  start: ReturnType<typeof vi.fn>;
  stop: ReturnType<typeof vi.fn>;
  disconnect: ReturnType<typeof vi.fn>;
  onended: (() => void) | null;
};

type GainMock = {
  gain: {
    value: number;
    cancelScheduledValues: ReturnType<typeof vi.fn>;
    setValueAtTime: ReturnType<typeof vi.fn>;
    linearRampToValueAtTime: ReturnType<typeof vi.fn>;
    exponentialRampToValueAtTime: ReturnType<typeof vi.fn>;
    setTargetAtTime: ReturnType<typeof vi.fn>;
  };
  connect: ReturnType<typeof vi.fn>;
  disconnect: ReturnType<typeof vi.fn>;
};

const createGainMock = (): GainMock => ({
  gain: {
    value: 1,
    cancelScheduledValues: vi.fn(),
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
    setTargetAtTime: vi.fn(),
  },
  connect: vi.fn(),
  disconnect: vi.fn(),
});

type BufferSourceMock = {
  buffer: AudioBuffer | null;
  loop: boolean;
  connect: ReturnType<typeof vi.fn>;
  start: ReturnType<typeof vi.fn>;
  stop: ReturnType<typeof vi.fn>;
  addEventListener: (type: string, listener: EventListener) => void;
  disconnect: ReturnType<typeof vi.fn>;
  emit: (type: "ended") => void;
};

class AudioContextMock {
  static instance: AudioContextMock;

  readonly gainNodes: GainMock[] = [];
  readonly bufferSources: BufferSourceMock[] = [];
  readonly oscillators: OscillatorMock[] = [];

  constructor() {
    AudioContextMock.instance = this;
  }

  createGain = vi.fn((): GainMock => {
    const gainNode = createGainMock();
    this.gainNodes.push(gainNode);
    return gainNode;
  });

  destination: AudioDestinationNode = {} as AudioDestinationNode;
  currentTime = 0;
  state: AudioContextState = "suspended";

  resume = vi.fn(async (): Promise<void> => {});
  suspend = vi.fn(async (): Promise<void> => {});
  decodeAudioData = vi.fn(async (): Promise<AudioBuffer> => {
    return {} as AudioBuffer;
  });
  createBufferSource = vi.fn((): BufferSourceMock => {
    const listeners = new Map<string, EventListener>();

    const source: BufferSourceMock = {
      buffer: null as AudioBuffer | null,
      loop: false,
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
      addEventListener: vi.fn((type: string, listener: EventListener) => {
        listeners.set(type, listener);
      }),
      disconnect: vi.fn(),
      emit: (type: "ended") => {
        listeners.get(type)?.(new Event(type));
      },
    };

    this.bufferSources.push(source);

    return source;
  });
  createOscillator = vi.fn((): OscillatorMock => {
    const oscillator: OscillatorMock = {
      type: "sine",
      frequency: {
        setValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
      disconnect: vi.fn(),
      onended: null,
    };

    this.oscillators.push(oscillator);

    return oscillator;
  });

  get masterGain(): GainMock {
    return this.gainNodes[0];
  }

  get bgmGain(): GainMock {
    return this.gainNodes[1];
  }

  get seGain(): GainMock {
    return this.gainNodes[2];
  }

  get bgmFadeGain(): GainMock {
    return this.gainNodes[3];
  }
}

let audioManager: AudioManager;
let audioContext: AudioContextMock;

describe("AudioManager", () => {
  beforeEach(() => {
    vi.stubGlobal("AudioContext", AudioContextMock);

    audioManager = new AudioManager();
    audioContext = AudioContextMock.instance;
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe("setVolume()", () => {
    it("masterの音量を設定できる", () => {
      audioManager.setVolume("master", 0.5);

      expect(audioContext.masterGain.gain.value).toBe(0.5);
    });

    it("BGMの音量を設定できる", () => {
      audioManager.setVolume("bgm", 0.3);
      expect(audioContext.bgmGain.gain.value).toBe(0.3);
    });

    it("SEの音量を設定できる", () => {
      audioManager.setVolume("se", 0.8);
      expect(audioContext.seGain.gain.value).toBe(0.8);
    });

    it("音量を0〜1の範囲に制限できる", () => {
      audioManager.setVolume("master", 1.5);
      expect(audioContext.masterGain.gain.value).toBe(1);

      audioManager.setVolume("master", -0.5);
      expect(audioContext.masterGain.gain.value).toBe(0);
    });

    it("複数チャンネルの音量をまとめて設定できる", () => {
      audioManager.setVolumes({
        master: 0.4,
        bgm: 0.5,
        se: 0.6,
      });

      expect(audioContext.masterGain.gain.value).toBe(0.4);
      expect(audioContext.bgmGain.gain.value).toBe(0.5);
      expect(audioContext.seGain.gain.value).toBe(0.6);
    });
  });

  describe("resume()", () => {
    it("AudioContextがsuspendedのときresumeできる", async () => {
      audioContext.state = "suspended";

      await audioManager.resume();

      expect(audioContext.resume).toHaveBeenCalledOnce();
    });
  });

  describe("suspend()", () => {
    it("AudioContextがrunningのときsuspendできる", async () => {
      audioContext.state = "running";

      await audioManager.suspend();

      expect(audioContext.suspend).toHaveBeenCalledOnce();
    });

    it("AudioContextがsuspendedのときsuspendしない", async () => {
      audioContext.state = "suspended";

      await audioManager.suspend();

      expect(audioContext.suspend).not.toHaveBeenCalled();
    });
  });

  describe("loadSound()", () => {
    it("音声ファイルを読み込める", async () => {
      mockSuccessfulAudioFetch();

      await audioManager.loadSound("test", "/audio/test.mp3");

      expect(fetch).toHaveBeenCalledOnce();
      expect(audioContext.decodeAudioData).toHaveBeenCalledOnce();
      expect(audioManager.hasSound("test")).toBe(true);
    });

    it("読み込み済みの音声を再取得しない", async () => {
      const fetchMock = mockSuccessfulAudioFetch();

      await audioManager.loadSound("test", "/audio/test.mp3");
      await audioManager.loadSound("test", "/audio/test.mp3");

      expect(fetchMock).toHaveBeenCalledOnce();
    });

    it("同時に読み込まれた音声の重複取得を防ぐ", async () => {
      let resolveFetch!: (value: AudioFetchResponse) => void;

      const fetchMock = vi.fn(
        () =>
          new Promise<AudioFetchResponse>((resolve) => {
            resolveFetch = resolve;
          }),
      );

      vi.stubGlobal("fetch", fetchMock);

      const firstLoad = audioManager.loadSound("test", "/audio/test.mp3");
      const secondLoad = audioManager.loadSound("test", "/audio/test.mp3");

      expect(fetchMock).toHaveBeenCalledOnce();

      resolveFetch({
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(8),
      });

      await Promise.all([firstLoad, secondLoad]);

      expect(audioManager.hasSound("test")).toBe(true);
    });

    it("音声ファイルの取得に失敗したらエラーを投げる", async () => {
      vi.stubGlobal(
        "fetch",
        vi.fn(async () => ({
          ok: false,
          arrayBuffer: vi.fn(),
        })),
      );

      await expect(
        audioManager.loadSound("test", "/audio/test.mp3"),
      ).rejects.toThrow("Failed to load audio: /audio/test.mp3");

      expect(audioManager.hasSound("test")).toBe(false);
    });

    it("音声データのデコードに失敗したらエラーを投げる", async () => {
      vi.stubGlobal(
        "fetch",
        vi.fn(async () => ({
          ok: true,
          arrayBuffer: vi.fn(async () => new ArrayBuffer(8)),
        })),
      );

      const error = new Error("Decode failed");
      vi.spyOn(audioContext, "decodeAudioData").mockRejectedValue(error);

      await expect(
        audioManager.loadSound("test", "/audio/test.mp3"),
      ).rejects.toThrow("Decode failed");

      expect(audioManager.hasSound("test")).toBe(false);
    });

    it("読み込みに失敗した後、再試行できる", async () => {
      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce({ ok: false })
        .mockResolvedValueOnce({
          ok: true,
          arrayBuffer: async () => new ArrayBuffer(8),
        });

      vi.stubGlobal("fetch", fetchMock);

      await expect(
        audioManager.loadSound("test", "/audio/test.mp3"),
      ).rejects.toThrow();

      await audioManager.loadSound("test", "/audio/test.mp3");

      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(audioManager.hasSound("test")).toBe(true);
    });
  });

  describe("playSound()", () => {
    it("読み込み済みの音声を再生できる", async () => {
      mockSuccessfulAudioFetch();

      await audioManager.loadSound("test", "/audio/test.mp3");

      audioManager.playSound("test", "se");

      expect(audioContext.createBufferSource).toHaveBeenCalledOnce();
    });

    it("SEチャンネルに接続して再生する", async () => {
      mockSuccessfulAudioFetch();

      await audioManager.loadSound("test", "/audio/test.mp3");

      audioManager.playSound("test", "se");

      const source = audioContext.bufferSources[0];

      expect(source.connect).toHaveBeenCalledWith(audioContext.seGain);
      expect(source.start).toHaveBeenCalledOnce();
    });

    it("BGMチャンネルに接続して再生する", async () => {
      mockSuccessfulAudioFetch();

      await audioManager.loadSound("test", "/audio/test.mp3");

      audioManager.playSound("test", "bgm");

      const source = audioContext.bufferSources[0];

      expect(source.connect).toHaveBeenCalledWith(audioContext.bgmGain);
      expect(source.start).toHaveBeenCalledOnce();
    });

    it("存在しない音声を再生しようとするとエラーを投げる", () => {
      expect(() => {
        audioManager.playSound("unknown", "se");
      }).toThrow("Audio not found: unknown");

      expect(audioContext.createBufferSource).not.toHaveBeenCalled();
    });
  });

  describe("hasSound()", () => {
    it("読み込み済みの音声ならtrueを返す", async () => {
      mockSuccessfulAudioFetch();

      await audioManager.loadSound("test", "/audio/test.mp3");

      expect(audioManager.hasSound("test")).toBe(true);
    });

    it("未読み込みの音声ならfalseを返す", () => {
      expect(audioManager.hasSound("unknown")).toBe(false);
    });
  });

  describe("playSelect()", () => {
    it("選択音を生成して再生する", () => {
      audioManager.playSelect();

      expect(audioContext.createOscillator).toHaveBeenCalledOnce();

      const oscillator = audioContext.oscillators[0];

      expect(oscillator.type).toBe("square");
      expect(oscillator.frequency.setValueAtTime).toHaveBeenCalledWith(
        880,
        audioContext.currentTime,
      );
      expect(
        oscillator.frequency.exponentialRampToValueAtTime,
      ).toHaveBeenCalledWith(1320, audioContext.currentTime + 0.06);

      expect(oscillator.start).toHaveBeenCalledWith(audioContext.currentTime);
      expect(oscillator.stop).toHaveBeenCalledWith(
        audioContext.currentTime + 0.12,
      );
    });

    it("SEチャンネルに接続する", () => {
      audioManager.playSelect();

      const oscillator = audioContext.oscillators[0];
      const gain = audioContext.gainNodes[4];

      expect(oscillator.connect).toHaveBeenCalledWith(gain);
      expect(gain.connect).toHaveBeenCalledWith(audioContext.seGain);
    });

    it("再生終了後にノードを切断する", () => {
      audioManager.playSelect();

      const oscillator = audioContext.oscillators[0];

      oscillator.onended?.();

      expect(oscillator.disconnect).toHaveBeenCalledOnce();
      expect(audioContext.gainNodes[4].disconnect).toHaveBeenCalledOnce();
    });
  });

  describe("playLoop()", () => {
    it("ループ音声を生成して再生する", async () => {
      mockSuccessfulAudioFetch();

      await audioManager.loadSound("test-loop", "/test.ogg");

      audioManager.playLoop("test-loop");

      const source = audioContext.bufferSources[0];
      const gain = audioContext.gainNodes[4];

      expect(source.loop).toBe(true);
      expect(source.start).toHaveBeenCalledOnce();
      expect(source.connect).toHaveBeenCalledWith(gain);
      expect(gain.connect).toHaveBeenCalledWith(audioContext.seGain);
    });

    it("同じIDのループ音声を二重に再生しない", async () => {
      mockSuccessfulAudioFetch();

      await audioManager.loadSound("test-loop", "/test.ogg");

      audioManager.playLoop("test-loop");
      audioManager.playLoop("test-loop");

      expect(audioContext.bufferSources).toHaveLength(1);
      expect(audioContext.bufferSources[0].start).toHaveBeenCalledOnce();
    });

    it("存在しない音声IDを指定するとエラーを投げる", () => {
      expect(() => audioManager.playLoop("unknown")).toThrow(
        "Audio not found: unknown",
      );
    });
  });

  describe("stopLoop()", () => {
    it("ループ音声を停止してノードを解放する", async () => {
      mockSuccessfulAudioFetch();

      await audioManager.loadSound("test-loop", "/test.ogg");
      audioManager.playLoop("test-loop");

      const source = audioContext.bufferSources[0];
      const gain = audioContext.gainNodes[4];

      audioManager.stopLoop("test-loop");

      expect(source.stop).toHaveBeenCalledOnce();
      expect(source.disconnect).toHaveBeenCalledOnce();
      expect(gain.disconnect).toHaveBeenCalledOnce();
    });

    it("再生中でない音声IDを指定しても何もしない", () => {
      expect(() => audioManager.stopLoop("unknown")).not.toThrow();

      expect(audioContext.bufferSources).toHaveLength(0);
    });
  });

  describe("setLoopVolume()", () => {
    it("ループ音声の音量を変更する", async () => {
      mockSuccessfulAudioFetch();

      await audioManager.loadSound("test-loop", "/test.ogg");
      audioManager.playLoop("test-loop");

      const gain = audioContext.gainNodes[4];

      audioManager.setLoopVolume("test-loop", 0.5);

      expect(gain.gain.setTargetAtTime).toHaveBeenCalledWith(
        0.5,
        audioContext.currentTime,
        0.08,
      );
    });

    it("音量が1を超える場合は1に制限する", async () => {
      mockSuccessfulAudioFetch();

      await audioManager.loadSound("test-loop", "/test.ogg");
      audioManager.playLoop("test-loop");

      const gain = audioContext.gainNodes[4];

      audioManager.setLoopVolume("test-loop", 1.5);

      expect(gain.gain.setTargetAtTime).toHaveBeenCalledWith(
        1,
        audioContext.currentTime,
        0.08,
      );
    });

    it("音量が0未満の場合は0に制限する", async () => {
      mockSuccessfulAudioFetch();

      await audioManager.loadSound("test-loop", "/test.ogg");
      audioManager.playLoop("test-loop");

      const gain = audioContext.gainNodes[4];

      audioManager.setLoopVolume("test-loop", -0.5);

      expect(gain.gain.setTargetAtTime).toHaveBeenCalledWith(
        0,
        audioContext.currentTime,
        0.08,
      );
    });

    it("再生中でない音声IDの音量を変更しようとしても何もしない", () => {
      expect(() => audioManager.setLoopVolume("unknown", 0.5)).not.toThrow();

      expect(audioContext.gainNodes).toHaveLength(4);
    });
  });

  describe("playBgm()", () => {
    it("BGMを再生できる", async () => {
      mockSuccessfulAudioFetch();

      await audioManager.loadSound("test", "/audio/test.mp3");

      audioManager.playBgm("test");

      const source = audioContext.bufferSources[0];

      expect(source.buffer).not.toBeNull();
      expect(source.loop).toBe(false);
      expect(source.start).toHaveBeenCalledOnce();
      expect(source.connect).toHaveBeenCalledWith(audioContext.bgmFadeGain);
    });

    it("BGMを10秒かけてフェードインする", async () => {
      mockSuccessfulAudioFetch();

      await audioManager.loadSound("test", "/audio/test.mp3");

      audioManager.playBgm("test");

      const fadeGain = audioContext.bgmFadeGain;

      expect(fadeGain.gain.setValueAtTime).toHaveBeenCalledWith(
        0,
        audioContext.currentTime,
      );

      expect(fadeGain.gain.linearRampToValueAtTime).toHaveBeenCalledWith(
        1,
        audioContext.currentTime + 10,
      );
    });

    it("新しいBGMを再生すると前のBGMを停止する", async () => {
      mockSuccessfulAudioFetch();

      await audioManager.loadSound("first", "/audio/first.mp3");
      await audioManager.loadSound("second", "/audio/second.mp3");

      audioManager.playBgm("first");

      const firstSource = audioContext.bufferSources[0];

      audioManager.playBgm("second");

      expect(firstSource.stop).toHaveBeenCalledOnce();
      expect(firstSource.disconnect).toHaveBeenCalledOnce();
    });

    it("BGM終了後に次の曲までのタイマーを設定する", async () => {
      vi.useFakeTimers();

      mockSuccessfulAudioFetch();

      await audioManager.loadSound("test", "/audio/test.mp3");

      audioManager.playBgm("test");

      const source = audioContext.bufferSources[0];
      source.emit("ended");

      expect(vi.getTimerCount()).toBe(1);
    });

    it("BGM終了から1.5秒後に次の曲へ進む", async () => {
      vi.useFakeTimers();

      mockSuccessfulAudioFetch();

      await audioManager.loadSound("test", "/audio/test.mp3");
      audioManager.playBgm("test");

      const source = audioContext.bufferSources[0];

      const playNextBgmSpy = vi.spyOn(audioManager, "playNextBgm");

      source.emit("ended");

      await vi.advanceTimersByTimeAsync(1499);
      expect(playNextBgmSpy).not.toHaveBeenCalled();

      await vi.advanceTimersByTimeAsync(1);
      expect(playNextBgmSpy).toHaveBeenCalledOnce();
    });
  });

  describe("playNextBgm()", () => {
    it("プレイリストが空なら次のBGMへ進まない", () => {
      const playBgmSpy = vi.spyOn(audioManager, "playBgm");

      audioManager.playNextBgm();

      expect(playBgmSpy).not.toHaveBeenCalled();
    });
  });

  describe("playPlaylist()", () => {
    it("プレイリストの最初の曲を再生する", async () => {
      mockSuccessfulAudioFetch();

      await audioManager.loadSound("first", "/audio/first.mp3");
      await audioManager.loadSound("second", "/audio/second.mp3");

      const playBgmSpy = vi.spyOn(audioManager, "playBgm");

      audioManager.playPlaylist(["first", "second"]);

      expect(playBgmSpy).toHaveBeenCalledWith("first");
    });

    it("空のプレイリストを再生しようとするとエラーを投げる", () => {
      expect(() => {
        audioManager.playPlaylist([]);
      }).toThrow("Playlist is empty");
    });

    it("プレイリストの次の曲を再生する", async () => {
      mockSuccessfulAudioFetch();

      await audioManager.loadSound("first", "/audio/first.mp3");
      await audioManager.loadSound("second", "/audio/second.mp3");

      const playBgmSpy = vi.spyOn(audioManager, "playBgm");

      audioManager.playPlaylist(["first", "second"]);
      audioManager.playNextBgm();

      expect(playBgmSpy).toHaveBeenLastCalledWith("second");
    });

    it("最後の曲の次は最初の曲に戻る", async () => {
      mockSuccessfulAudioFetch();

      await audioManager.loadSound("first", "/audio/first.mp3");
      await audioManager.loadSound("second", "/audio/second.mp3");

      const playBgmSpy = vi.spyOn(audioManager, "playBgm");

      audioManager.playPlaylist(["first", "second"]);
      audioManager.playNextBgm();
      audioManager.playNextBgm();

      expect(playBgmSpy).toHaveBeenLastCalledWith("first");
    });
  });

  describe("stopBgm()", () => {
    it("BGMを10秒かけてフェードアウトする", async () => {
      mockSuccessfulAudioFetch();

      await audioManager.loadSound("test", "/audio/test.mp3");
      audioManager.playBgm("test");

      audioManager.stopBgm();

      expect(
        audioContext.bgmFadeGain.gain.linearRampToValueAtTime,
      ).toHaveBeenLastCalledWith(0, audioContext.currentTime + 10);
    });

    it("10秒後にBGMを停止する", async () => {
      mockSuccessfulAudioFetch();

      await audioManager.loadSound("test", "/audio/test.mp3");
      audioManager.playBgm("test");

      const source = audioContext.bufferSources[0];

      audioManager.stopBgm();

      expect(source.stop).toHaveBeenCalledWith(audioContext.currentTime + 10);
    });

    it("BGM停止時にプレイリストをクリアする", async () => {
      mockSuccessfulAudioFetch();

      await audioManager.loadSound("first", "/audio/first.mp3");
      await audioManager.loadSound("second", "/audio/second.mp3");

      audioManager.playPlaylist(["first", "second"]);
      audioManager.stopBgm();

      const playBgmSpy = vi.spyOn(audioManager, "playBgm");

      audioManager.playNextBgm();

      expect(playBgmSpy).not.toHaveBeenCalled();
    });

    it("再生中のBGMがなくても安全に停止できる", () => {
      expect(() => {
        audioManager.stopBgm();
      }).not.toThrow();
    });

    it("BGM停止時にプレイリストタイマーを解除する", async () => {
      vi.useFakeTimers();

      mockSuccessfulAudioFetch();

      await audioManager.loadSound("first", "/audio/first.mp3");
      await audioManager.loadSound("second", "/audio/second.mp3");

      audioManager.playPlaylist(["first", "second"]);

      const source = audioContext.bufferSources[0];
      source.emit("ended");

      expect(vi.getTimerCount()).toBe(1);

      audioManager.stopBgm();

      expect(vi.getTimerCount()).toBe(0);
    });

    it("存在しないBGMを再生しようとするとエラーを投げる", () => {
      expect(() => {
        audioManager.playBgm("unknown");
      }).toThrow("Audio not found: unknown");

      expect(audioContext.createBufferSource).not.toHaveBeenCalled();
    });

    it("BGM終了時に再生元を切断する", async () => {
      mockSuccessfulAudioFetch();

      await audioManager.loadSound("test", "/audio/test.mp3");
      audioManager.playBgm("test");

      const source = audioContext.bufferSources[0];
      source.emit("ended");

      expect(source.disconnect).toHaveBeenCalledOnce();
    });

    it("停止後にendedイベントが発火しても次の曲へ進まない", async () => {
      mockSuccessfulAudioFetch();

      await audioManager.loadSound("first", "/audio/first.mp3");
      await audioManager.loadSound("second", "/audio/second.mp3");

      audioManager.playPlaylist(["first", "second"]);

      const source = audioContext.bufferSources[0];

      const playNextBgmSpy = vi.spyOn(audioManager, "playNextBgm");

      audioManager.stopBgm();
      source.emit("ended");

      expect(playNextBgmSpy).not.toHaveBeenCalled();
    });

    it("停止後にプレイリストを再生し直せる", async () => {
      mockSuccessfulAudioFetch();

      await audioManager.loadSound("first", "/audio/first.mp3");
      await audioManager.loadSound("second", "/audio/second.mp3");

      audioManager.playPlaylist(["first", "second"]);
      audioManager.stopBgm();

      const playBgmSpy = vi.spyOn(audioManager, "playBgm");

      audioManager.playPlaylist(["first", "second"]);

      expect(playBgmSpy).toHaveBeenLastCalledWith("first");
    });
  });
});
