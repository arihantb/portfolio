/**
 * Zero-asset synthesized 8-bit chiptune sound effects using the Web Audio API.
 * Muted by default until the user toggles SFX on via the HUD or interactive shell.
 */

let ctx: AudioContext | null = null;
let enabled = false;
const listeners = new Set<(on: boolean) => void>();

const ensureContext = (): AudioContext | null => {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
};

export const isSfxEnabled = () => enabled;

export const setSfxEnabled = (on: boolean) => {
  enabled = on;
  if (on) ensureContext();
  listeners.forEach((fn) => fn(enabled));
};

export const toggleSfx = () => {
  setSfxEnabled(!enabled);
  if (enabled) sfx.click();
  return enabled;
};

export const onSfxChange = (fn: (on: boolean) => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};

const tone = (
  freq: number,
  duration: number,
  type: OscillatorType = "square",
  gainPeak = 0.08,
  delay = 0,
  endFreq?: number
) => {
  if (!enabled) return;
  const audio = ensureContext();
  if (!audio) return;
  const t0 = audio.currentTime + delay;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (endFreq !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + duration);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.linearRampToValueAtTime(gainPeak, t0 + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain);
  gain.connect(audio.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.01);
};

const noise = (duration: number, gainPeak = 0.06, delay = 0, highpass = 1200) => {
  if (!enabled) return;
  const audio = ensureContext();
  if (!audio) return;
  const t0 = audio.currentTime + delay;
  const sampleCount = Math.max(1, Math.floor(audio.sampleRate * duration));
  const buffer = audio.createBuffer(1, sampleCount, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i++) data[i] = Math.random() * 2 - 1;
  const src = audio.createBufferSource();
  src.buffer = buffer;
  const filter = audio.createBiquadFilter();
  filter.type = "highpass";
  filter.frequency.setValueAtTime(highpass, t0);
  const gain = audio.createGain();
  gain.gain.setValueAtTime(gainPeak, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(audio.destination);
  src.start(t0);
  src.stop(t0 + duration + 0.01);
};

export const sfx = {
  click: () => tone(660, 0.04, "square", 0.05, 0, 880),
  blip: () => tone(520 + Math.random() * 80, 0.035, "triangle", 0.045),
  pickup: () => {
    tone(523.25, 0.07, "square", 0.06, 0);
    tone(659.25, 0.07, "square", 0.06, 0.06);
    tone(783.99, 0.11, "square", 0.065, 0.12);
  },
  levelUp: () => {
    tone(523.25, 0.08, "square", 0.065, 0);
    tone(659.25, 0.08, "square", 0.065, 0.07);
    tone(783.99, 0.08, "square", 0.065, 0.14);
    tone(1046.5, 0.18, "square", 0.07, 0.21);
  },
  slash: () => {
    noise(0.09, 0.07, 0, 1800);
    tone(420, 0.08, "sawtooth", 0.045, 0, 140);
  },
  hit: () => {
    tone(180, 0.09, "square", 0.08, 0, 65);
    noise(0.06, 0.05, 0, 600);
  },
  bossDown: () => {
    tone(392.0, 0.09, "square", 0.065, 0);
    tone(493.88, 0.09, "square", 0.065, 0.08);
    tone(587.33, 0.09, "square", 0.065, 0.16);
    tone(783.99, 0.22, "square", 0.075, 0.24);
  },
  door: () => {
    tone(220, 0.06, "triangle", 0.06, 0, 165);
    tone(310, 0.05, "triangle", 0.05, 0.065);
  },
  campfire: () => {
    noise(0.22, 0.065, 0, 500);
    tone(196, 0.16, "triangle", 0.06, 0.04, 294);
  },
  heal: () => {
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
    notes.forEach((n, i) => tone(n, 0.14, "triangle", 0.06, i * 0.065));
  },
  pigeon: () => {
    tone(880, 0.06, "triangle", 0.055, 0, 1175);
    tone(1046.5, 0.08, "triangle", 0.055, 0.07, 932);
  },
  konami: () => {
    const seq = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    seq.forEach((n, i) => tone(n, i === seq.length - 1 ? 0.26 : 0.08, "square", 0.065, i * 0.075));
  },
};
