// DEV ONLY (e2e and screenshots): a take without playing — when `window.__fakeTake` is set in a dev build, Play skips
// the audio and the real analysis runs on synthesized input built from the drill's own notes. Patterns: 'clean' (all
// on time), 'near' (clean but one wrong note in 12: a challenge's near miss), 'mixed' (some early, late, wrong and missed), 'weak' (most missed). Never active in production builds.

import type { Drill, DrillCalibration, DrillSpec, PlayedNote, TakeMetrics } from '../engine/drills/types';
import { generate } from '../engine/drills/generate';
import { notesPerBeat } from '../engine/drills/analyze';
import { subDrill } from '../engine/drills/stages';
import { analyzeTake, expTimeMs } from '../engine/drills/analyze';
import { analyzeGuitarTake } from '../engine/drills/guitarAnalyze';
import { analyzeDrumTake, drumWindow, type DrumTakeHit } from '../engine/drills/drumAnalyze';
import { isDrumDrill, isGuitarDrill } from '../engine/drills/events';

type Pattern = 'clean' | 'near' | 'mixed' | 'weak' | 'as' | 'loudNote' | 'loud';
/** DEV ONLY (SPEC-DIAGNOSTIC-FEEDBACK smoke tests): with `__fakeTake = 'as'`, the take plays `__fakeAs` (a spec patch:
 *  `{ motion: 'contrary' }`) cleanly, in the take's note value — another known task, graded against the drill. */
const fakeAs = (): Partial<DrillSpec> | null => (import.meta.env.DEV && typeof window !== 'undefined' ? ((window as unknown as { __fakeAs?: Partial<DrillSpec> }).__fakeAs ?? null) : null);
export const fakeTakeOn = (): Pattern | null => (import.meta.env.DEV && typeof window !== 'undefined' ? ((window as unknown as { __fakeTake?: Pattern }).__fakeTake ?? null) : null);
/** DEV ONLY (e2e): `window.__bpm` starts a drill run at this tempo instead of the item's own (the playhead tests). */
export const devBpm = (): number | null => {
  if (!import.meta.env.DEV || typeof window === 'undefined') return null;
  const v = (window as unknown as { __bpm?: number }).__bpm;
  return typeof v === 'number' && v >= 30 ? v : null;
};
/** DEV ONLY (screenshots): `window.__fade` ('rhythm' | 'name' | 'none') presents every fadeable item of a run that way. */
export const devFade = (): 'rhythm' | 'name' | 'none' | null => {
  if (!import.meta.env.DEV || typeof window === 'undefined') return null;
  const v = (window as unknown as { __fade?: string }).__fade;
  return v === 'rhythm' || v === 'name' || v === 'none' ? v : null;
};
/** DEV ONLY (screenshots, e2e): `window.__mode` ('staff' | 'symbol' | 'diagram' | 'ear') forces every take's presentation
 *  mode (SPEC-PRESENTATION-MODES: a forced mode, as a path step or the level test would). */
export const devMode = (): 'staff' | 'symbol' | 'diagram' | 'ear' | null => {
  if (!import.meta.env.DEV || typeof window === 'undefined') return null;
  const v = (window as unknown as { __mode?: string }).__mode;
  return v === 'staff' || v === 'symbol' || v === 'diagram' || v === 'ear' ? v : null;
};
/**
 * With `window.__fakeLive` set too, the synthesized take is played out in time (count-in, beats, the onsets arriving
 * at their moments, no audio), so the live marks and the pocket meter can be seen and tested. The value is the speed
 * (1 = the drill's tempo; 2 = twice as fast).
 */
export const fakeLiveOn = (): number | null => {
  if (!import.meta.env.DEV || typeof window === 'undefined') return null;
  const v = (window as unknown as { __fakeLive?: number | boolean }).__fakeLive;
  return v ? (typeof v === 'number' ? v : 1) : null;
};

export function fakeTake(drill: Drill, bpm: number, cal: DrillCalibration, pattern: Pattern): { m: TakeMetrics; played: PlayedNote[]; /** Drums: the hits (for a live replay). */ hits?: DrumTakeHit[] } {
  const off = (i: number): { skip?: boolean; dPitch?: number; dt?: number } => {
    if (pattern === 'clean' || pattern === 'loudNote' || pattern === 'loud') return { dt: ((i * 7) % 5) - 2 };
    if (pattern === 'near') return i % 12 === 7 ? { dPitch: 1 } : { dt: ((i * 7) % 5) - 2 };
    if (pattern === 'weak') return i % 5 === 0 ? { dt: 10 } : i % 5 === 1 ? { dPitch: 2 } : { skip: true };
    if (i % 9 === 5) return { skip: true };
    if (i % 7 === 3) return { dPitch: 2 };
    if (i % 5 === 1) return { dt: -95 };
    if (i % 6 === 2) return { dt: 110 };
    return { dt: ((i * 7) % 9) - 4 };
  };
  if (pattern === 'as') {
    const patch = fakeAs();
    const src = patch ? subDrill(generate({ ...drill.spec, ...patch }), notesPerBeat(drill)) : drill;
    const seen = new Set<string>();
    const played: PlayedNote[] = [];
    for (const n of src.notes) {
      const k = `${Math.round(n.beat * 1e4)}:${n.pitch}`;
      if (seen.has(k)) continue;
      seen.add(k);
      const on = expTimeMs(src, n.beat, bpm);
      played.push({ pitch: n.pitch, on, off: on + Math.max(40, ((n.dur * 60000) / bpm) * 0.9), vel: 72 });
    }
    played.sort((a, b) => a.on - b.on);
    // a keyboard's take (MIDI): the exact-match fast path is live on MIDI
    return { m: { ...analyzeTake(drill, bpm, played, cal), src: 'midi' }, played };
  }
  if (isDrumDrill(drill)) {
    const hits: DrumTakeHit[] = [];
    // The early / late hits land just outside the drum timing window but inside its match window (1.6 × W), so they
    // are matched and marked early / late (a tick), never missed + extra.
    const W = drumWindow(drill, bpm);
    drill.notes.forEach((n, i) => {
      const o0 = off(i);
      const o = o0.dt !== undefined && Math.abs(o0.dt) > 50 ? { ...o0, dt: Math.sign(o0.dt) * W * 1.35 } : o0;
      if (o.skip || !n.voice) return;
      hits.push({ voice: o.dPitch ? (n.voice === 'snare' ? 'kick' : 'snare') : n.voice, on: expTimeMs(drill, n.beat, bpm) + (o.dt ?? 0), vel: n.accent ? 110 : n.ghost ? 30 : 80 });
      // 'mixed': now and then an extra hit where nothing is due (a crash between the notes) — drawn as a pink ✕
      if (pattern === 'mixed' && i % 11 === 7) hits.push({ voice: 'crash', on: expTimeMs(drill, n.beat + 0.37, bpm), vel: 90 });
    });
    hits.sort((a, b) => a.on - b.on);
    return { m: analyzeDrumTake(drill, bpm, hits), played: hits.map((h) => ({ pitch: 38, on: h.on, off: null, vel: h.vel })), hits };
  }
  // A phrase graded against its own swing ratio (drill.swingRatio, e.g. 0.58) is played at that ratio, not the grid's 2/3.
  const at = (beat: number): number => {
    const f = beat - Math.floor(beat);
    return drill.swingRatio !== undefined && Math.abs(f - 0.5) < 1e-6 ? (Math.floor(beat) + drill.swingRatio) * (60000 / bpm) : expTimeMs(drill, beat, bpm);
  };
  const played: PlayedNote[] = [];
  drill.notes.forEach((n, i) => {
    const o = off(i);
    if (o.skip) return;
    const on = at(n.beat) + (o.dt ?? 0);
    // 'clean' holds each note to just before the next (5 ms): a 40 ms early release read as "silence before the shifts"
    // on the bass shift items (shiftGap 40 / 60 ms). The other patterns keep the looser release.
    const durMs = (n.dur * 60000) / bpm;
    const len = pattern === 'clean' || pattern === 'loudNote' || pattern === 'loud' ? Math.max(durMs * 0.85, durMs - 5) : Math.max(80, durMs - 40);
    // 'loudNote' (owner 2026-12-11 screenshots): p everywhere, the third note's pitch class 24 % louder every time;
    // 'loud': every note forte
    const third = drill.notes[Math.min(2, drill.notes.length - 1)];
    const vel = pattern === 'loudNote' ? (((n.pitch - third.pitch) % 12 === 0 && n.hand === third.hand) ? 62 : 50 + ((i * 3) % 3)) : pattern === 'loud' ? 96 + ((i * 5) % 9) : 70 + ((i * 13) % 30);
    played.push({ pitch: n.pitch + (o.dPitch ?? 0), on, off: on + len, vel });
  });
  // B5: an improvisation stage's free bars get a synthesized line (a chord tone on each beat, a scale tone between);
  // 'mixed' plays it 6% fast with a non-chord tone on every third beat, 'weak' leaves bars empty (dev screenshots only)
  if (drill.goal.stage) played.push(...fakeStageLine(drill, bpm, pattern));
  played.sort((a, b) => a.on - b.on);
  return { m: isGuitarDrill(drill) ? analyzeGuitarTake(drill, bpm, played, cal) : analyzeTake(drill, bpm, played, cal), played };
}

function fakeStageLine(drill: Drill, bpm: number, pattern: Pattern): PlayedNote[] {
  const g = drill.goal.stage!;
  const k = pattern === 'mixed' ? 1.06 : 1;
  const beatMs = 60000 / bpm / k;
  const meter = drill.meter || 4;
  const out: PlayedNote[] = [];
  const near = (pcs: number[], from: number) => {
    let best = from;
    let dist = 99;
    // (over the stage's split: rootless LH voicings can reach over middle C)
    for (let p = Math.max(62, (g.split ?? 60) + 2); p <= 82; p++) if (pcs.includes(((p % 12) + 12) % 12) && p !== from && Math.abs(p - from) < dist) (best = p), (dist = Math.abs(p - from));
    return best;
  };
  let prev = 70;
  let n = 0;
  for (const [a, z] of g.windows)
    for (let b = a; b < z - 1e-6; b++) {
      if (pattern === 'weak' && Math.floor(b / meter) % 2 === 1) continue;
      const sc = g.scales.find((x) => b >= x.at - 1e-6 && b < x.at + x.beats - 1e-6);
      if (!sc) continue;
      const nonCt = sc.pcs.filter((x) => !sc.cts.includes(x));
      const p1 = near(pattern === 'mixed' && n++ % 3 === 2 && nonCt.length ? nonCt : sc.cts, prev);
      const p2 = near(sc.pcs, p1);
      prev = p2;
      const t1 = b * beatMs;
      const t2 = (b + (g.feel === 'swing' ? 2 / 3 : 0.5)) * beatMs;
      out.push({ pitch: p1, on: t1, off: t1 + beatMs * 0.45, vel: 72 }, { pitch: p2, on: t2, off: t2 + beatMs * 0.3, vel: 64 });
    }
  return out;
}
