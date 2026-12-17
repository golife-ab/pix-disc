import { afterEach, describe, expect, test, vi } from "vitest";
import {
  ensureAudio,
  playBasket,
  playBirdie,
  playThrow,
  resetAudioForTests,
} from "@/game/audio/sfx";

type StubOsc = {
  type: OscillatorType;
  frequency: {
    setValueAtTime: ReturnType<typeof vi.fn>;
    linearRampToValueAtTime: ReturnType<typeof vi.fn>;
  };
  connect: ReturnType<typeof vi.fn>;
  start: ReturnType<typeof vi.fn>;
  stop: ReturnType<typeof vi.fn>;
};

type StubGain = {
  gain: {
    setValueAtTime: ReturnType<typeof vi.fn>;
    exponentialRampToValueAtTime: ReturnType<typeof vi.fn>;
  };
  connect: ReturnType<typeof vi.fn>;
};

function stubAudioContext() {
  const oscillators: StubOsc[] = [];
  const gains: StubGain[] = [];
  const resume = vi.fn(async () => undefined);

  const ctx = {
    state: "running" as AudioContextState,
    currentTime: 1,
    destination: {} as AudioDestinationNode,
    resume,
    createOscillator() {
      const osc: StubOsc = {
        type: "sine",
        frequency: {
          setValueAtTime: vi.fn(),
          linearRampToValueAtTime: vi.fn(),
        },
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      };
      oscillators.push(osc);
      return osc as unknown as OscillatorNode;
    },
    createGain() {
      const gain: StubGain = {
        gain: {
          setValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
        },
        connect: vi.fn(),
      };
      gains.push(gain);
      return gain as unknown as GainNode;
    },
  };

  return { ctx: ctx as unknown as AudioContext, oscillators, gains, resume };
}

afterEach(() => {
  resetAudioForTests(null);
  delete (globalThis as { AudioContext?: unknown }).AudioContext;
});

describe("sfx", () => {
  test("ensureAudio skapar och återanvänder AudioContext", () => {
    const { ctx } = stubAudioContext();
    let constructed = 0;
    (globalThis as { AudioContext?: unknown }).AudioContext = class {
      constructor() {
        constructed += 1;
        return ctx;
      }
    };

    expect(ensureAudio()).toBe(ctx);
    expect(ensureAudio()).toBe(ctx);
    expect(constructed).toBe(1);
  });

  test("ensureAudio återupptar suspended context", () => {
    const { ctx, resume } = stubAudioContext();
    (ctx as { state: AudioContextState }).state = "suspended";
    resetAudioForTests(ctx);

    expect(ensureAudio()).toBe(ctx);
    expect(resume).toHaveBeenCalledTimes(1);
  });

  test("playThrow/playBasket/playBirdie kastar inte med stub-AudioContext", () => {
    const { ctx, oscillators } = stubAudioContext();
    resetAudioForTests(ctx);

    expect(() => playThrow()).not.toThrow();
    expect(() => playBasket()).not.toThrow();
    expect(() => playBirdie()).not.toThrow();
    expect(oscillators.length).toBeGreaterThan(0);
    for (const osc of oscillators) {
      expect(osc.start).toHaveBeenCalled();
      expect(osc.stop).toHaveBeenCalled();
      expect(osc.connect).toHaveBeenCalled();
    }
  });

  test("play-funktioner är tysta utan AudioContext", () => {
    resetAudioForTests(null);
    expect(() => playThrow()).not.toThrow();
    expect(() => playBasket()).not.toThrow();
    expect(() => playBirdie()).not.toThrow();
  });
});
