// Adaptive Web Audio Chiptune Synth Engine — shifts scale, waveform & tempo by Pokémon type & power

export type SynthMood = "neutral" | "eerie" | "boss" | "crystal" | "breeze" | "cavern";

interface MoodProfile {
  label: string;
  bpm: number;
  leadWave: OscillatorType;
  bassWave: OscillatorType;
  melody: readonly (readonly [number, number])[]; // [midi, beats]
  bass: readonly number[];
}

const PROFILES: Record<SynthMood, MoodProfile> = {
  neutral: {
    label: "CLASSIC TOWN",
    bpm: 132,
    leadWave: "square",
    bassWave: "triangle",
    melody: [
      [76, 1], [74, 1], [72, 1], [74, 1],
      [76, 1], [76, 1], [76, 2],
      [74, 1], [74, 1], [74, 2],
      [76, 1], [79, 1], [79, 2],
      [76, 1], [74, 1], [72, 1], [74, 1],
      [76, 1], [76, 1], [76, 1], [76, 1],
      [74, 1], [74, 1], [76, 1], [74, 1], [72, 4],
    ],
    bass: [60, 60, 65, 67, 60, 60, 65, 67],
  },
  boss: {
    label: "BOSS BATTLE",
    bpm: 158,
    leadWave: "sawtooth",
    bassWave: "square",
    melody: [
      [64, 0.5], [67, 0.5], [71, 0.5], [72, 0.5],
      [76, 1], [75, 0.5], [72, 0.5],
      [69, 1], [71, 0.5], [67, 0.5],
      [64, 2],
      [64, 0.5], [67, 0.5], [72, 0.5], [76, 0.5],
      [79, 1], [76, 1],
      [74, 1], [71, 1],
      [69, 2],
    ],
    bass: [40, 40, 43, 45, 40, 40, 47, 45],
  },
  eerie: {
    label: "LAVENDER NOCTURNE",
    bpm: 102,
    leadWave: "triangle",
    bassWave: "sine",
    melody: [
      [72, 1], [79, 1], [83, 1], [78, 1],
      [72, 1], [79, 1], [83, 1], [78, 1],
      [72, 1.5], [75, 0.5], [74, 1], [71, 1],
      [67, 2], [69, 2],
    ],
    bass: [48, 48, 51, 50, 48, 47, 43, 45],
  },
  crystal: {
    label: "CRYSTAL TIDE",
    bpm: 120,
    leadWave: "sine",
    bassWave: "triangle",
    melody: [
      [74, 1], [78, 1], [81, 1], [86, 1],
      [85, 1], [81, 1], [78, 2],
      [71, 1], [74, 1], [78, 1], [83, 1],
      [81, 2], [79, 2],
    ],
    bass: [50, 54, 57, 50, 47, 50, 54, 55],
  },
  breeze: {
    label: "ROUTE BREEZE",
    bpm: 128,
    leadWave: "square",
    bassWave: "triangle",
    melody: [
      [72, 1], [74, 0.5], [76, 0.5], [79, 1], [81, 1],
      [79, 1], [76, 1], [74, 2],
      [72, 0.5], [74, 0.5], [76, 1], [79, 1], [74, 1],
      [72, 3], [72, 1],
    ],
    bass: [60, 55, 57, 55, 60, 53, 55, 60],
  },
  cavern: {
    label: "IRON CAVERN",
    bpm: 112,
    leadWave: "square",
    bassWave: "sawtooth",
    melody: [
      [62, 1], [65, 1], [69, 1], [68, 1],
      [62, 1], [69, 1], [74, 2],
      [67, 1], [65, 1], [64, 1], [62, 1],
      [57, 2], [62, 2],
    ],
    bass: [38, 38, 41, 45, 38, 43, 41, 40],
  },
};

export function getMoodForPokemon(types: string[], bst = 0): SynthMood {
  if (!types || types.length === 0) return "neutral";
  const set = new Set(types.map((t) => t.toLowerCase()));
  if (bst >= 580 || set.has("dragon") || set.has("fire") || set.has("fighting")) {
    return "boss";
  }
  if (set.has("ghost") || set.has("dark") || set.has("poison")) {
    return "eerie";
  }
  if (set.has("water") || set.has("ice") || set.has("fairy") || set.has("psychic")) {
    return "crystal";
  }
  if (set.has("rock") || set.has("ground") || set.has("steel")) {
    return "cavern";
  }
  return "breeze";
}

const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

class AdaptiveSynthController {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private playing = false;
  private mood: SynthMood = "neutral";
  private cursorTime = 0;
  private listeners = new Set<() => void>();

  private notify() {
    this.listeners.forEach((cb) => cb());
  }

  subscribe(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  isPlaying() {
    return this.playing;
  }

  getMood(): SynthMood {
    return this.mood;
  }

  getMoodLabel(): string {
    return PROFILES[this.mood].label;
  }

  setMood(nextMood: SynthMood) {
    if (this.mood === nextMood) return;
    this.mood = nextMood;
    if (this.playing && this.ctx) {
      // Seamlessly schedule next phrase on new mood
      this.cursorTime = Math.max(this.cursorTime, this.ctx.currentTime + 0.08);
    }
    this.notify();
  }

  private playNote(
    ctx: AudioContext,
    master: GainNode,
    freq: number,
    start: number,
    dur: number,
    type: OscillatorType,
    vol: number
  ) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(vol, start + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, start + dur * 0.9);
    osc.connect(g).connect(master);
    osc.start(start);
    osc.stop(start + dur);
  }

  private scheduleLoop(ctx: AudioContext, master: GainNode) {
    const profile = PROFILES[this.mood];
    const beat = 60 / profile.bpm;
    let cursor = this.cursorTime;

    profile.melody.forEach(([note, beats]) => {
      this.playNote(ctx, master, midi(note), cursor, beat * beats, profile.leadWave, 0.55);
      cursor += beat * beats;
    });

    let bassCursor = this.cursorTime;
    const totalBeats = profile.melody.reduce((acc, [, b]) => acc + b, 0);
    const steps = Math.max(1, Math.floor(totalBeats));
    for (let i = 0; i < steps; i++) {
      const n = profile.bass[i % profile.bass.length];
      this.playNote(ctx, master, midi(n - 12), bassCursor, beat * 0.92, profile.bassWave, 0.4);
      bassCursor += beat;
    }

    this.cursorTime = cursor;
  }

  async start() {
    if (this.playing) return;
    if (typeof window === "undefined") return;
    const AudioCtx =
      window.AudioContext ||
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = this.ctx ?? new AudioCtx();
    this.ctx = ctx;
    if (ctx.state === "suspended") await ctx.resume();

    const master = ctx.createGain();
    master.gain.value = 0.055;
    master.connect(ctx.destination);
    this.master = master;

    this.playing = true;
    this.cursorTime = ctx.currentTime + 0.05;
    this.scheduleLoop(ctx, master);

    this.intervalId = setInterval(() => {
      if (!this.playing || !this.ctx || !this.master) return;
      if (this.cursorTime - this.ctx.currentTime < 1.8) {
        this.scheduleLoop(this.ctx, this.master);
      }
    }, 450);

    this.notify();
  }

  stop() {
    if (!this.playing) return;
    this.playing = false;
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    if (this.master && this.ctx) {
      const m = this.master;
      const now = this.ctx.currentTime;
      m.gain.cancelScheduledValues(now);
      m.gain.linearRampToValueAtTime(0, now + 0.15);
      setTimeout(() => {
        try {
          m.disconnect();
        } catch {
          // Ignore disconnect errors
        }
      }, 250);
    }
    this.master = null;
    this.notify();
  }
}

export const adaptiveSynth = new AdaptiveSynthController();
