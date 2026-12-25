// Played review 2026-12-24 (coordinator 12-25): the headline named the first late or early note, not what failed the take: "Bar 1, beat 2
// came 25 ms early" with 114 of 114 notes right and the evenness over its limit; "1 of 58 notes wrong. 2 are allowed" as the reason of an
// Almost. The headline states the rule that decided the verdict: a take that failed on one rule alone is named by it, on the strip as on
// the coach's line, with the staff's first fault read as the screen reads it.
import { beforeEach, describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { catalog, generate } from '../src/engine/drills/generate';
import { guitarCatalog } from '../src/engine/drills/guitar';
import { analyzeTake, expTimeMs, setGradeTier } from '../src/engine/drills/analyze';
import { missWhy } from '../src/engine/diagnose/missWhy';
import { spotLine, spotsApply, takeSpots } from '../src/engine/drills/takeSpots';
import { takeWords } from '../src/engine/resultWords';
import { notesClean } from '../src/engine/verdict/bar';
import type { Drill, PlayedNote, TakeMetrics } from '../src/engine/drills/types';

beforeEach(() => setGradeTier(3));
type Off = (c: number, beat: number, beatMs: number) => number;
const play = (d: Drill, bpm: number, off: Off, wrong: (i: number) => boolean = () => false, vel: (i: number) => number = (i) => (d.notes[i].accent ? 88 : 64)): PlayedNote[] => {
  const cols = [...new Set(d.notes.map((n) => n.beat))].sort((a, b) => a - b);
  return d.notes.map((n, i) => {
    const on = expTimeMs(d, n.beat, bpm) + off(cols.indexOf(n.beat), n.beat, 60000 / bpm);
    return { pitch: n.pitch + (wrong(i) ? 1 : 0), on, off: on + (n.dur * 60000) / bpm - 15, vel: vel(i) };
  });
};
const PLAYERS: Record<string, (d: Drill, b: number) => PlayedNote[]> = {
  'a little uneven': (d, b) => play(d, b, (c) => [13, -13, 4, -9, 11, -4][c % 6]),
  uneven: (d, b) => play(d, b, (c) => [27, -27, 9, -20][c % 4]),
  'uneven and one slip': (d, b) => play(d, b, (c) => [16, -16, 5, -12][c % 4], (i) => i === Math.floor(d.notes.length / 3)),
  loose: (d, b) => play(d, b, (c) => [48, -44, 20, -50, 38][c % 5]),
  'one slip': (d, b) => play(d, b, () => 0, (i) => i === Math.floor(d.notes.length / 2)),
  'many slips': (d, b) => play(d, b, () => 0, (i) => i % 5 === 2),
  rushing: (d, b) => play(d, b, (c) => -c * 5),
  'late throughout': (d, b) => play(d, b, () => 60),
  'one late note': (d, b) => play(d, b, (c) => (c === 5 ? 40 : 0)),
  swung: (d, b) => play(d, b, (_, beat, ms) => (Math.abs((beat % 1) - 0.5) < 0.01 ? 0.13 * ms : 0)),
  'a stop': (d, b) => play(d, b, (c) => (c > 6 ? 1.4 * (60000 / b) : 0)),
  flat: (d, b) => play(d, b, () => 0, () => false, () => 64),
};
/** The take as the result screen has it: its first fault read off the staff (Drills.tsx withMistake). */
const asShown = (d: Drill, m: TakeMetrics, p: PlayedNote[], bpm: number): TakeMetrics => {
  if (m.octave?.only || !spotsApply(d)) return m;
  const l = spotLine(d, takeSpots(d, m, p, bpm).spots, bpm);
  return l ? { ...m, mistake: l } : m;
};
const bare = (x: string) => x.replace(/[⁦-⁩]/g, '').replace(/[.]$/, '');

describe('the headline names the rule that decided', () => {
  it('every drill family × twelve players: a take that failed on one rule is named by it', () => {
    const bad: string[] = [];
    const seen: Record<string, number> = {};
    for (const f of [...catalog(), ...guitarCatalog()])
      for (const l of f.levels.slice(0, 6)) {
        let d: Drill;
        try {
          d = generate({ ...l.specs[0], key: Array.isArray(l.keys) ? l.keys[0] : 0 } as never);
        } catch {
          continue;
        }
        if (!d.notes.length || d.untimed || d.listen || d.write || d.sung || d.goal.improv || d.goal.stage || d.phrase || String(f.id).startsWith('d-')) continue;
        for (const [who, p] of Object.entries(PLAYERS)) {
          const bpm = Math.max(50, Math.min(120, d.startBpm || 60));
          const notes = p(d, bpm);
          let m: TakeMetrics;
          try {
            m = analyzeTake(d, bpm, notes);
          } catch {
            continue;
          }
          if (m.verdict === 'clean' || !m.why || m.say || m.octave || m.ratio?.only) continue;
          const shown = asShown(d, m, notes, bpm);
          const fails = [!notesClean(m.accuracy) ? 'notes' : '', m.key?.faults ? 'key' : '', (m.hesitations ?? 0) > 0 ? 'stops' : (m.worst ?? 0) > 1 ? 'measure' : ''].filter(Boolean);
          if (fails.length !== 1) continue;
          const rule = fails[0];
          seen[rule] = (seen[rule] ?? 0) + 1;
          const w = missWhy(shown);
          const line = takeWords(shown).line?.en ?? '';
          const ok =
            rule === 'measure'
              ? !!m.swung || bare(w.en).startsWith(bare(m.why.en)) && bare(line).startsWith(bare(m.why.en).split(/(?<=[.!?])\s/)[0].replace(/[.]$/, ''))
              : rule === 'notes'
                ? // (a chord chosen by rule, not written: its own line says the chord and the rule)
                  ((!!d.goal.rbr || !!d.goal.ct || /ctone/.test(d.itemId)) && w.src === 'factor') ||
                  ['notes', 'spot', 'octave'].includes(w.src) || /\d+ (wrong|missing|extra)|notes? (right|wrong|missing|to fix)|instead of|came \d+ ms|unsteady by|swung the eighths/.test(w.en)
                : rule === 'key'
                  ? // (a scale switch: the switch is what it is about, in its own words)
                    w.src === 'key' || (!!d.switches?.length && w.src === 'factor')
                  : /hesitation|stop|started again/i.test(w.en);
          // ("every note" only when it is so: the off-beats alone, 8 of 18, were every note)
          if (/^Every note came (late|early)/.test(line) && takeSpots(d, m, notes, bpm).spots.filter((x) => x.kind === 'late' || x.kind === 'early').length < d.notes.length * 0.9) bad.push(`every | ${d.itemId} | ${who} | ${line}`);
          if (!ok) bad.push(`${rule} | ${d.itemId} | ${who} | ${m.verdict} | why "${m.why.en}" | headline "${line}" (${w.src})`);
        }
      }
    expect(bad.slice(0, 30)).toEqual([]);
    expect(Math.min(seen.measure ?? 0, seen.notes ?? 0)).toBeGreaterThan(500);
    expect(seen.key ?? 0).toBeGreaterThan(5);
  }, 160_000);
});
