// SPEC-PIECE-TOUCH v0.2 §9 T9 (principle sweep, memory principle-sweep-tests): every touch line the piece coach can show,
// over the library's scores with written touch, has a number and a target, or bars and an aim; never a bare "not yet";
// never "0 of" (no discouraging zero). Takes played with every dot held, every slur broken and the hands flat — the lines
// fail where they can — at the levels the table distinguishes.
import { readdirSync, readFileSync } from 'fs';
import { describe, expect, it } from 'vitest';
import { parseMusicXml } from '../src/engine/piece/score';
import { chunkDrill } from '../src/engine/piece/toDrill';
import { analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import type { PlayedNote } from '../src/engine/drills/types';
import { touchFeedback, touchVerdict } from '../src/engine/piece/touchLayer';

const CAL = { latencyMs: 0, velMin: 20, velMax: 110 };
const BPM = 72;
const DIR = 'src/content/library/';
// the scores with written articulation or dynamics (a bounded sample: one sweep, not a load test)
const files = readdirSync(DIR).filter((f) => f.endsWith('.musicxml')).sort().filter((f) => /<staccato|<slur|<dynamics|<wedge|<accent/.test(readFileSync(DIR + f, 'utf-8'))).slice(0, 40);

const failedSeen = new Set<string>();

describe('T9 every touch line names a measure and a target', () => {
  it('the sample is not empty', () => expect(files.length).toBeGreaterThan(10));
  for (const f of files) {
    it(f, () => {
      const p = parseMusicXml(readFileSync(DIR + f, 'utf-8'));
      const to = Math.min(p.bars.length - 1, 3);
      const d = chunkDrill(p, 'sweep', 0, to, BPM);
      if (!d.notes.length) return;
      const ms = (b: number) => expTimeMs(d, b, BPM);
      const played: PlayedNote[] = d.notes.map((n) => {
        const on = ms(n.beat);
        const next = d.notes.filter((m) => m.hand === n.hand && m.beat > n.beat + 1e-6).reduce<number | null>((a, m) => (a === null || m.beat < a ? m.beat : a), null);
        const full = (next !== null ? ms(next) : ms(n.beat + n.dur)) - on;
        // dots held through, slurred notes let go early, every note the same loudness
        return { pitch: n.pitch, on, off: on + (n.slur !== undefined ? full * 0.5 : full * 0.97), vel: 64 + (n.hand === 'R' ? 0 : 1) };
      });
      const m = analyzeTake(d, BPM, played, CAL);
      for (const lv of [0, 1, 3, 4, 6, 8]) {
        for (const l of touchVerdict(m.touch, lv, false).lines) {
          for (const lang of ['en', 'he'] as const) {
            const s = touchFeedback(l, p, 0, lang, lv);
            expect(s, `${f} L${lv} ${l.id} ${lang}`).toMatch(/\S/);
            expect(s).not.toMatch(/not yet|עוד לא/i);
            expect(s).not.toMatch(/(^|[^\d])0 (of|מתוך) /);
            if (!l.ok) {
              failedSeen.add(l.id);
              // a number and a target, or bars and an aim
              expect(s, `${f} L${lv} ${l.id} ${lang}: ${s}`).toMatch(/\d/);
              expect(s, `${f} L${lv} ${l.id} ${lang}: ${s}`).toMatch(lang === 'en' ? /aim/ : /היעד/);
            }
          }
        }
      }
    });
  }
  it('the sweep met failed lines of several kinds (it is not vacuous)', () => {
    expect(failedSeen.size).toBeGreaterThanOrEqual(3);
    expect([...failedSeen]).toEqual(expect.arrayContaining(['stac', 'slur']));
  });
});
