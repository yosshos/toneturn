// Synthetic PLACEHOLDER takes for the corpus (synth.json in a case folder, meta.json "synthetic": true). They only
// prove the pipeline end to end (WAV encode → decode → resample → analyser frames → the app's graders → report);
// they are NOT evidence that the graders work on real instruments, rooms or phones. Deterministic (seeded noise).

import { pluckSamples } from '../../src/audio/pluck';
import type { SynthRecipe } from './schema';

type P = Record<string, unknown>;
const hzOf = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

function rng(seed: number): () => number {
  let a = seed >>> 0 || 1;
  return () => {
    a ^= a << 13;
    a ^= a >>> 17;
    a ^= a << 5;
    return ((a >>> 0) / 4294967296) * 2 - 1;
  };
}

/** Room noise at `db` dBFS RMS (white, seeded). */
function addNoise(x: Float32Array, db: number, seed = 7): void {
  const amp = Math.pow(10, db / 20) * Math.sqrt(3);
  const r = rng(seed);
  for (let i = 0; i < x.length; i++) x[i] += r() * amp;
}

const num = (p: P, k: string, d: number): number => (typeof p[k] === 'number' ? (p[k] as number) : d);
const arr = <T>(p: P, k: string): T[] => (Array.isArray(p[k]) ? (p[k] as T[]) : []);

/** A sung line: harmonic voice-like tone per note (light vibrato, soft attack / release), gaps between notes. */
function voiceNotes(sr: number, p: P): Float32Array {
  const notes = arr<{ midi: number; cents?: number; startMs: number; endMs: number }>(p, 'notes');
  const len = Math.ceil(((num(p, 'durMs', 0) || Math.max(...notes.map((n) => n.endMs)) + 400) / 1000) * sr);
  const x = new Float32Array(len);
  const vib = num(p, 'vibratoCents', 15);
  for (const n of notes) {
    const f0 = hzOf(n.midi) * Math.pow(2, (n.cents ?? 0) / 1200);
    const a = Math.round((n.startMs / 1000) * sr);
    const b = Math.min(len, Math.round((n.endMs / 1000) * sr));
    let ph = 0;
    for (let i = a; i < b; i++) {
      const t = (i - a) / sr;
      const env = Math.min(1, t / 0.06) * Math.min(1, (b - i) / sr / 0.08);
      const f = f0 * Math.pow(2, (vib * Math.sin(2 * Math.PI * 5.5 * t)) / 1200);
      ph += (2 * Math.PI * f) / sr;
      let s = 0;
      for (let h = 1; h <= 8; h++) s += Math.sin(h * ph) / (h * h * 0.6 + 0.4);
      x[i] += 0.25 * env * s;
    }
  }
  addNoise(x, num(p, 'noiseDb', -60));
  return x;
}

/** One plucked string note at its exact pitch (pluck.ts renders on an integer period; resampled by its rate). */
function pluck(midi: number, sr: number, len: number): Float32Array {
  const { data, rate } = pluckSamples(midi, sr);
  const out = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    const q = i * rate;
    const k = Math.floor(q);
    if (k + 1 >= data.length) break;
    out[i] = data[k] + (data[k + 1] - data[k]) * (q - k);
  }
  return out;
}

/** Strummed chords: at each time, the chord's strings low to high 12 ms apart (the earlier chord is damped). */
function guitarStrums(sr: number, p: P): Float32Array {
  const midis = arr<number>(p, 'midis');
  const at = arr<number>(p, 'atMs');
  const len = Math.ceil((num(p, 'durMs', Math.max(...at) + 1500) / 1000) * sr);
  const x = new Float32Array(len);
  const sorted = [...midis].sort((a, b) => a - b);
  at.forEach((ms, si) => {
    const a = Math.round((ms / 1000) * sr);
    const next = si + 1 < at.length ? Math.round((at[si + 1] / 1000) * sr) : len;
    sorted.forEach((m, k) => {
      const n = pluck(m, sr, len);
      const off = a + Math.round(0.012 * k * sr);
      for (let j = 0; j + off < len; j++) {
        const i = j + off;
        const damp = i < next ? 1 : Math.exp(-(i - next) / (0.01 * sr));
        x[i] += n[j] * 0.5 * damp;
      }
    });
  });
  addNoise(x, num(p, 'noiseDb', -60));
  return x;
}

/** A single-line plucked melody (each note damps the one before, as on one string). */
function pluckedNotes(sr: number, p: P): Float32Array {
  const notes = arr<{ midi: number; atMs: number }>(p, 'notes');
  const len = Math.ceil((num(p, 'durMs', Math.max(...notes.map((n) => n.atMs)) + 1200) / 1000) * sr);
  const x = new Float32Array(len);
  notes.forEach((n, k) => {
    const a = Math.round((n.atMs / 1000) * sr);
    const next = k + 1 < notes.length ? Math.round((notes[k + 1].atMs / 1000) * sr) : len;
    const s = pluck(n.midi, sr, len);
    for (let j = 0; j + a < len; j++) {
      const i = j + a;
      const damp = i < next ? 1 : Math.exp(-(i - next) / (0.006 * sr));
      x[i] += s[j] * 0.8 * damp;
    }
  });
  addNoise(x, num(p, 'noiseDb', -60));
  return x;
}

/** Piano-like notes: a hammer click + slightly inharmonic decaying partials; damped at holdMs (damper down). */
function pianoNotes(sr: number, p: P): Float32Array {
  const evs = arr<{ atMs: number; midis: number[]; holdMs?: number; vel?: number }>(p, 'events');
  const len = Math.ceil((num(p, 'durMs', Math.max(...evs.map((e) => e.atMs)) + 1500) / 1000) * sr);
  const x = new Float32Array(len);
  const r = rng(11);
  for (const e of evs) {
    const a = Math.round((e.atMs / 1000) * sr);
    const hold = Math.round(((e.holdMs ?? 1200) / 1000) * sr);
    const vel = e.vel ?? 1;
    for (const m of e.midis) {
      const f0 = hzOf(m);
      const B = 0.0004;
      for (let i = a; i < len; i++) {
        const t = (i - a) / sr;
        const damper = i - a < hold ? 1 : Math.exp(-(i - a - hold) / (0.02 * sr));
        const env = Math.exp(-t / 0.9) * damper * Math.min(1, t / 0.003);
        if (env < 1e-4 && i - a > hold) break;
        let s = 0;
        for (let h = 1; h <= 6; h++) s += (Math.sin(2 * Math.PI * f0 * h * Math.sqrt(1 + B * h * h) * t) * Math.exp(-t * h * 0.8)) / h;
        x[i] += (0.3 * vel * env * s) / Math.sqrt(e.midis.length);
      }
    }
    for (let i = a; i < Math.min(len, a + Math.round(0.004 * sr)); i++) x[i] += r() * 0.05 * vel;
  }
  addNoise(x, num(p, 'noiseDb', -60));
  return x;
}

/** Drum strokes: kick (falling sine + click), snare (noise + 190 Hz body), hat (bright noise), pad (short tap). */
function drumHits(sr: number, p: P): Float32Array {
  const hits = arr<{ atMs: number; voice: 'kick' | 'snare' | 'hat' | 'pad'; vel?: number }>(p, 'hits');
  // A rubber practice pad dies within a few ms; a longer decay (padDecayMs) rings like a drum head or a table.
  const padTau = num(p, 'padDecayMs', 8) / 1000;
  const span = Math.round(0.4 * sr);
  const len = Math.ceil((num(p, 'durMs', Math.max(...hits.map((h) => h.atMs)) + 800) / 1000) * sr);
  const x = new Float32Array(len);
  const r = rng(23);
  for (const h of hits) {
    const a = Math.round((h.atMs / 1000) * sr);
    const v = h.vel ?? 1;
    let ph = 0;
    let hp = 0;
    let prevN = 0;
    for (let i = a; i < Math.min(len, a + span); i++) {
      const t = (i - a) / sr;
      // Fade the last 50 ms, so the end of a stroke's buffer is not a click.
      const tail = Math.min(1, (a + span - i) / (0.05 * sr));
      const n = r();
      let s = 0;
      if (h.voice === 'kick') {
        ph += (2 * Math.PI * (50 + 90 * Math.exp(-t / 0.03))) / sr;
        s = Math.sin(ph) * Math.exp(-t / 0.15) + n * 0.3 * Math.exp(-t / 0.004);
      } else if (h.voice === 'snare') {
        ph += (2 * Math.PI * 190) / sr;
        s = 0.5 * Math.sin(ph) * Math.exp(-t / 0.08) + n * 0.6 * Math.exp(-t / 0.1);
      } else {
        hp = 0.7 * (hp + n - prevN); // one-pole high-pass: the bright part of the noise
        prevN = n;
        s = h.voice === 'hat' ? hp * Math.exp(-t / 0.04) : (0.6 * n + 0.6 * hp) * Math.exp(-t / padTau);
      }
      x[i] += 0.5 * v * s * tail;
    }
  }
  addNoise(x, num(p, 'noiseDb', -60));
  return x;
}

const GENERATORS: Record<string, (sr: number, p: P) => Float32Array> = {
  'voice-notes': voiceNotes,
  'guitar-strums': guitarStrums,
  'plucked-notes': pluckedNotes,
  'piano-notes': pianoNotes,
  'drum-hits': drumHits,
};
export const SYNTH_GENERATORS = Object.keys(GENERATORS);

/** The recipe's samples (mono, at recipe.sampleRate, default 16 kHz). */
export function synthesize(recipe: SynthRecipe): { samples: Float32Array; sampleRate: number } {
  const g = GENERATORS[recipe.generator];
  if (!g) throw new Error(`unknown synth generator "${recipe.generator}" (known: ${SYNTH_GENERATORS.join(', ')})`);
  const sampleRate = recipe.sampleRate ?? 16000;
  return { samples: g(sampleRate, recipe.params ?? {}), sampleRate };
}
