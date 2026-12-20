// Owner 2026-12-20 (Czerny Op. 599 No. 89, "Put it together", bars 1–8 then back to 1–8, ♩ = 30, MIDI): the last note of
// bar 8 was not captured ("3 wrong notes", while Listen played it clean). Cause: the MIDI take's early end (DrillTake) armed
// on any key-up of a note within half a beat of the last written onset; at ♩ = 30 a 16th is half a second and a lifted key
// leaves every key up, so the release of the SECOND-TO-LAST 16th armed a 150 ms end that cut the take before the last note.
// The end is now decided on what was played (engine/drills/earlyEnd.ts tailPlayed) and a note played after it armed
// cancels it. The real piece, the shared grader.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseMusicXml } from '../src/engine/piece/score';
import { chunkDrill } from '../src/engine/piece/toDrill';
import { analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import { earlyEndOk, tailPlayed } from '../src/engine/drills/earlyEnd';
import type { PlayedNote } from '../src/engine/drills/types';

const p = parseMusicXml(readFileSync('src/content/library/czerny-599-89.musicxml', 'utf8'));
const BPM = 30;
const EARLY_END_MS = 150;
const beatMs = 60000 / BPM;
// the task "bars 1–8, then back to 1–8": the first 16 bars of the played-out piece (1–8, 1–8)
const run = chunkDrill(p, 'lib:czerny-599-89', 0, 15, BPM);
const exp = run.notes.map((n) => ({ ...n, t: expTimeMs(run, n.beat, BPM) }));
const lastOn = Math.max(...run.notes.map((n) => n.beat));

/** A human take: each key a little late (lateMs), held `hold` of its written length (a lifted, detached finger at a slow tempo). */
function human(lateMs: number, hold: number, lastLate = lateMs): PlayedNote[] {
  return exp.map((e) => {
    const on = e.t + (e.beat === lastOn ? lastLate : lateMs);
    return { pitch: e.pitch, on, off: on + e.dur * beatMs * hold, vel: 70 };
  });
}
/** The take's end decision, as DrillTake runs it: at each key-up (all keys up), the early end arms unless a note-on within EARLY_END_MS cancels it. Returns the time the take would be cut, or null. */
function cutAt(played: PlayedNote[], arms: (sofar: PlayedNote[]) => boolean): number | null {
  const sorted = [...played].sort((a, b) => a.on - b.on);
  for (let i = 0; i < sorted.length; i++) {
    const sofar = sorted.slice(0, i + 1);
    const off = sorted[i].off!;
    // all keys up at this release: no other played note is down then
    if (sorted.some((q, j) => j !== i && q.on <= off && (q.off ?? Infinity) > off)) continue;
    if (!arms(sofar)) continue;
    const cutT = off + EARLY_END_MS;
    // a note-on before the cut cancels it (the player is still playing)
    if (sorted.slice(i + 1).some((q) => q.on < cutT)) continue;
    return cutT;
  }
  return null;
}
/** The first version of the rule: any release of a note within half a beat of the last written onset. */
const oldArms = (sofar: PlayedNote[]) => sofar[sofar.length - 1].on >= expTimeMs(run, lastOn, BPM) - beatMs / 2 && sofar.length >= run.notes.length * 0.8;
const newArms = (sofar: PlayedNote[]) => sofar.length >= run.notes.length * 0.8 && tailPlayed(run, BPM, sofar);

describe('the real run: Czerny 599 No. 89, bars 1–8 then back to 1–8', () => {
  it('is the 16-bar run in playing order that ends on an eighth after four 16ths', () => {
    expect(p.bars.slice(0, 16).map((b) => b.number).join(' ')).toBe('1 2 3 4 5 6 7 8 1 2 3 4 5 6 7 8');
    expect(run.beats).toBe(32);
    expect(run.notes.length).toBeGreaterThan(100);
    expect(earlyEndOk(run)).toBe(true);
  });

  it('the old rule cut the take before the last note on a lifted, slow take (the owner\'s bug)', () => {
    const t = human(40, 0.5);
    const cut = cutAt(t, oldArms);
    const lastT = exp.find((e) => e.beat === lastOn)!.t + 40;
    expect(cut).not.toBeNull();
    expect(cut!).toBeLessThan(lastT);
  });

  it('the tail rule never cuts before the last note, however the keys are lifted or late', () => {
    for (const hold of [0.2, 0.5, 0.9, 1.1]) for (const late of [-60, 0, 80, 250]) {
      const t = human(late, hold);
      const lastT = exp.find((e) => e.beat === lastOn)!.t + late;
      const cut = cutAt(t, newArms);
      // the take ends after the last note was played (or runs its window), never before
      if (cut !== null) expect(cut, `hold ${hold} late ${late}`).toBeGreaterThanOrEqual(lastT);
    }
  });

  it('a slightly late last note of the passage (before the repeat and at the end) is captured and graded as played', () => {
    for (const lastLate of [120, 400, 700]) {
      const played = human(60, 0.5, lastLate);
      const cut = cutAt(played, newArms);
      const lastT = exp.find((e) => e.beat === lastOn)!.t + lastLate;
      const kept = cut === null ? played : played.filter((q) => q.on < cut);
      expect(kept.length, `late ${lastLate}`).toBe(played.length);
      const m = analyzeTake(run, BPM, kept);
      expect(m.missing, `late ${lastLate}`).toBe(0);
      expect(m.perNote.every((r) => r.ok), `late ${lastLate}`).toBe(true);
      expect(lastT).toBeGreaterThan(0);
    }
  });

  it('the take still ends early (no silence before the feedback) once the last note is played', () => {
    const played = human(30, 0.5);
    const cut = cutAt(played, newArms)!;
    const lastOff = played[played.length - 1].off!;
    expect(cut).toBeCloseTo(lastOff + EARLY_END_MS, 3);
    // …well before the written window's end (the last onset + its length + one more beat)
    expect(cut).toBeLessThan(expTimeMs(run, run.beats + 1, BPM));
  });

  it('a seam: the last note of bar 8 (before the repeat) late into the next bar\'s first note is not lost', () => {
    // bar 8's last written onset of the FIRST pass, played 450 ms late (a human at ♩ = 30), the take goes on to the second pass
    const seam = exp.filter((e) => e.beat < 16).reduce((m, e) => (e.beat > m.beat ? e : m));
    const played = human(30, 0.5).map((q, i) => (exp[i] === seam ? { ...q, on: q.on + 420, off: q.off! + 420 } : q));
    const cut = cutAt(played, newArms);
    expect(cut === null || cut > seam.t + 420 + 100).toBe(true);
    const m = analyzeTake(run, BPM, played);
    expect(m.perNote[exp.indexOf(seam)].ok).toBe(true);
  });
});

describe('tailPlayed', () => {
  const d = chunkDrill(p, 'x', 0, 1, 60);
  const ex = d.notes.map((n) => ({ pitch: n.pitch, on: expTimeMs(d, n.beat, 60) }));
  it('needs every written note of the last half beat', () => {
    expect(tailPlayed(d, 60, ex)).toBe(true);
    expect(tailPlayed(d, 60, ex.slice(0, -1))).toBe(false);
    expect(tailPlayed(d, 60, ex.slice(0, -2))).toBe(false);
  });
  it('a wrong pitch in the tail is not the written note', () => {
    expect(tailPlayed(d, 60, ex.map((q, i) => (i === ex.length - 1 ? { ...q, pitch: q.pitch + 1 } : q)))).toBe(false);
  });
  it('one played note answers one written note (a repeated pitch is played twice)', () => {
    const lastTwoSame = [...ex.slice(0, -1), ex[ex.length - 2]];
    // only meaningful when the last two written pitches are equal; otherwise a repeated early note must not stand in
    const t = ex[ex.length - 1].pitch === ex[ex.length - 2].pitch;
    expect(tailPlayed(d, 60, lastTwoSame)).toBe(t ? true : false);
  });
});
