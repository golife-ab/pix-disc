/** Tiny Game Boy–ish SFX via Web Audio (not Phaser sound). */

type Wave = OscillatorType;

type Tone = {
  freq: number;
  duration: number;
  type?: Wave;
  volume?: number;
  slideTo?: number;
  delay?: number;
};

let context: AudioContext | null = null;

function audioCtor(): (new () => AudioContext) | null {
  if (typeof globalThis === "undefined") return null;
  const g = globalThis as typeof globalThis & {
    AudioContext?: new () => AudioContext;
    webkitAudioContext?: new () => AudioContext;
  };
  return g.AudioContext ?? g.webkitAudioContext ?? null;
}

/** Create/resume AudioContext after a user gesture (autoplay policy). */
export function ensureAudio(): AudioContext | null {
  if (!context) {
    const Ctor = audioCtor();
    if (!Ctor) return null;
    context = new Ctor();
  }
  if (context.state === "suspended") {
    void context.resume();
  }
  return context;
}

function playTone(audio: AudioContext, tone: Tone): void {
  const start = audio.currentTime + (tone.delay ?? 0);
  const duration = Math.max(0.02, tone.duration);
  const peak = tone.volume ?? 0.12;

  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = tone.type ?? "square";
  osc.frequency.setValueAtTime(tone.freq, start);
  if (tone.slideTo !== undefined) {
    osc.frequency.linearRampToValueAtTime(tone.slideTo, start + duration);
  }

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  osc.connect(gain);
  gain.connect(audio.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

function playSequence(tones: Tone[]): void {
  const audio = ensureAudio();
  if (!audio) return;
  for (const tone of tones) playTone(audio, tone);
}

/** Short rising whoosh when a throw launches. */
export function playThrow(): void {
  playSequence([
    { freq: 180, slideTo: 420, duration: 0.08, type: "square", volume: 0.1 },
    { freq: 90, slideTo: 60, duration: 0.06, type: "triangle", volume: 0.06, delay: 0.04 },
  ]);
}

/** Soft chain rattle when the disc lands in the basket. */
export function playBasket(): void {
  playSequence([
    { freq: 520, duration: 0.05, type: "square", volume: 0.11 },
    { freq: 390, duration: 0.06, type: "square", volume: 0.09, delay: 0.05 },
    { freq: 620, duration: 0.07, type: "triangle", volume: 0.08, delay: 0.1 },
  ]);
}

/** Bright arpeggio for birdie or better (also fine for ace). */
export function playBirdie(): void {
  playSequence([
    { freq: 392, duration: 0.07, type: "square", volume: 0.1 },
    { freq: 523, duration: 0.07, type: "square", volume: 0.1, delay: 0.07 },
    { freq: 659, duration: 0.09, type: "square", volume: 0.11, delay: 0.14 },
    { freq: 784, duration: 0.12, type: "triangle", volume: 0.09, delay: 0.22 },
  ]);
}

/** Test helper: swap or clear the shared AudioContext. */
export function resetAudioForTests(next: AudioContext | null = null): void {
  context = next;
}
