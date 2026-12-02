// Lightweight Web Audio SFX & Cry Analyser — no static audio assets needed
const MUTED_STORAGE_KEY = "pokedex-sfx-muted";

let ctx: AudioContext | null = null;
let analyser: AnalyserNode | null = null;
let muted =
  typeof window !== "undefined" && localStorage.getItem(MUTED_STORAGE_KEY) === "true";
let activeAudio: HTMLAudioElement | null = null;
let activeSourceNode: AudioBufferSourceNode | null = null;
let cryPlaying = false;
let playGeneration = 0;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    } catch {
      return null;
    }
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

function getOrCreateAnalyser(ac: AudioContext): AnalyserNode {
  if (!analyser) {
    analyser = ac.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.75;
  }
  return analyser;
}

export function getCryAnalyser(): AnalyserNode | null {
  return analyser;
}

export function isCryPlaying(): boolean {
  return cryPlaying;
}

export function stopActiveCry() {
  playGeneration++;
  if (activeSourceNode) {
    try {
      activeSourceNode.onended = null;
      activeSourceNode.stop();
      activeSourceNode.disconnect();
    } catch {
      // Ignore already stopped source
    }
    activeSourceNode = null;
  }
  if (activeAudio) {
    try {
      activeAudio.onended = null;
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {
      // Ignore audio reset errors
    }
    activeAudio = null;
  }
  cryPlaying = false;
}

export function setSfxMuted(value: boolean) {
  muted = value;
  if (typeof window !== "undefined") {
    localStorage.setItem(MUTED_STORAGE_KEY, String(value));
  }
  if (value) {
    stopActiveCry();
  }
}

export function isSfxMuted() {
  return muted;
}

interface Tone {
  freq: number;
  duration: number;
  type?: OscillatorType;
  delay?: number;
  gain?: number;
}

function playTones(tones: Tone[]) {
  if (muted) return;
  const ac = getCtx();
  if (!ac) return;
  const now = ac.currentTime;
  tones.forEach((t) => {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = t.type ?? "square";
    osc.frequency.setValueAtTime(t.freq, now + (t.delay ?? 0));
    const peak = t.gain ?? 0.08;
    g.gain.setValueAtTime(0, now + (t.delay ?? 0));
    g.gain.linearRampToValueAtTime(peak, now + (t.delay ?? 0) + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, now + (t.delay ?? 0) + t.duration);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(now + (t.delay ?? 0));
    osc.stop(now + (t.delay ?? 0) + t.duration + 0.02);
  });
}

function fallbackHtmlAudioCry(url: string, rate: number, gen: number) {
  if (muted || gen !== playGeneration) return;
  try {
    const audio = new Audio(url);
    audio.volume = 0.25;
    audio.playbackRate = rate;
    (audio as HTMLAudioElement & { preservesPitch?: boolean }).preservesPitch = false;
    activeAudio = audio;
    cryPlaying = true;
    audio.onended = () => {
      if (activeAudio === audio) {
        activeAudio = null;
        cryPlaying = false;
      }
    };
    audio.play().catch(() => {
      if (activeAudio === audio) {
        activeAudio = null;
        cryPlaying = false;
      }
    });
  } catch {
    cryPlaying = false;
  }
}

export interface PlayCryOptions {
  rate?: number;
  bitcrush?: boolean;
}

function playCry(url: string, options?: PlayCryOptions) {
  if (muted || !url) return;
  stopActiveCry();
  const gen = ++playGeneration;
  const rate = options?.rate ?? 1;
  const ac = getCtx();

  if (!ac) {
    fallbackHtmlAudioCry(url, rate, gen);
    return;
  }

  cryPlaying = true;
  fetch(url)
    .then((res) => {
      if (!res.ok) throw new Error("Cry fetch failed");
      return res.arrayBuffer();
    })
    .then((buf) => ac.decodeAudioData(buf))
    .then((audioBuf) => {
      if (muted || gen !== playGeneration) {
        if (gen === playGeneration) cryPlaying = false;
        return;
      }
      if (options?.bitcrush) {
        for (let ch = 0; ch < audioBuf.numberOfChannels; ch++) {
          const data = audioBuf.getChannelData(ch);
          const hold = 6;
          for (let i = 0; i < data.length; i += hold) {
            const q = Math.round(data[i] * 7) / 7;
            for (let j = 0; j < hold && i + j < data.length; j++) {
              data[i + j] = q;
            }
          }
        }
      }
      const node = ac.createBufferSource();
      node.buffer = audioBuf;
      node.playbackRate.value = rate;
      const an = getOrCreateAnalyser(ac);
      const gain = ac.createGain();
      gain.gain.value = 0.28;
      node.connect(an);
      an.connect(gain);
      gain.connect(ac.destination);
      activeSourceNode = node;
      cryPlaying = true;
      node.onended = () => {
        if (activeSourceNode === node) {
          activeSourceNode = null;
          cryPlaying = false;
        }
      };
      node.start();
    })
    .catch(() => {
      fallbackHtmlAudioCry(url, rate, gen);
    });
}

export const sfx = {
  select: () => playTones([{ freq: 880, duration: 0.08 }, { freq: 1320, duration: 0.1, delay: 0.05 }]),
  next: () => playTones([{ freq: 660, duration: 0.06 }, { freq: 990, duration: 0.08, delay: 0.04 }]),
  prev: () => playTones([{ freq: 990, duration: 0.06 }, { freq: 660, duration: 0.08, delay: 0.04 }]),
  close: () => playTones([{ freq: 440, duration: 0.08 }, { freq: 220, duration: 0.12, delay: 0.05 }]),
  hover: () => playTones([{ freq: 1500, duration: 0.04, gain: 0.04 }]),
  correct: () =>
    playTones([
      { freq: 523.25, duration: 0.1 },
      { freq: 659.25, duration: 0.1, delay: 0.08 },
      { freq: 783.99, duration: 0.1, delay: 0.16 },
      { freq: 1046.5, duration: 0.25, delay: 0.24 },
    ]),
  wrong: () =>
    playTones([
      { freq: 220, duration: 0.15, type: "sawtooth" },
      { freq: 147, duration: 0.35, type: "sawtooth", delay: 0.1 },
    ]),
  hit: () =>
    playTones([
      { freq: 180, duration: 0.08, type: "sawtooth", gain: 0.1 },
      { freq: 95, duration: 0.12, type: "square", delay: 0.05, gain: 0.09 },
    ]),
  superHit: () =>
    playTones([
      { freq: 320, duration: 0.06, type: "sawtooth", gain: 0.11 },
      { freq: 640, duration: 0.09, type: "square", delay: 0.05, gain: 0.1 },
      { freq: 160, duration: 0.14, type: "sawtooth", delay: 0.1, gain: 0.09 },
    ]),
  stopCry: stopActiveCry,
  playCry,
  playBitcrushedCry: (url: string, rate = 1) => playCry(url, { rate, bitcrush: true }),
};
