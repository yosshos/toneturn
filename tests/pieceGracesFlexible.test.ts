// Written grace notes in a piece with flexible time (hostile classical review, finding 9): the flexible judge (piece/rubato.ts)
// dropped the graces, so a played grace was one key too many: "added", an error, in every take through Chopin Op. 28 No. 4 bars
// 11 and 19. A grace is judged as every module judges one (drills/grace.ts): playing it is right, leaving it out is no wrong note.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseMusicXml } from '../src/engine/piece/score';
import { chunkDrill } from '../src/engine/piece/toDrill';
import { flexNotesOf } from '../src/engine/piece/take';
import { acceptFlex } from '../src/engine/piece/accept';
import { flexJudge } from '../src/engine/piece/rubato';

const steady = (bpm: number) => (b: number) => (b * 60000) / bpm;

describe('flexible judge: written grace notes', () => {
  // a bar of quarters, a grace B before the A on beat 2
  const exp = [0, 1, 2, 3, 4, 5, 6, 7].map((b) => ({ beat: b, pitch: 60 + (b % 4) * 2, ...(b === 2 ? { graces: [{ pitch: 71 }] } : {}) }));
  const play = (withGrace: boolean) => [...(withGrace ? [{ pitch: 71, on: steady(60)(2) - 90 }] : []), ...exp.map((n) => ({ pitch: n.pitch, on: steady(60)(n.beat) }))];
  it('a played grace is no added key, and a grace left out is no missing note', () => {
    expect(flexJudge(exp, play(true), 60, { end: 7 }).errors.n).toBe(0);
    expect(flexJudge(exp, play(false), 60, { end: 7 }).errors.n).toBe(0);
  });
  it('a key that is no grace is still an added key', () => {
    const r = flexJudge(exp, [...play(true), { pitch: 69, on: steady(60)(4.5) }], 60, { end: 7 });
    expect(r.errors.n).toBe(1);
    expect(r.errors.list[0].kind).toBe('added');
  });
  it('the soft count of the graces is the strict judge\'s (played, written, the ones left out)', () => {
    expect(flexJudge(exp, play(true), 60, { end: 7 }).graces).toEqual({ ok: 1, total: 1, missed: [] });
    expect(flexJudge(exp, play(false), 60, { end: 7 }).graces).toEqual({ ok: 0, total: 1, missed: [2] });
  });
});

interface Take { id: number; piece: string; from: number; to: number; bpm: number; notes: [number, number][] }
const takes = JSON.parse(readFileSync('tests/fixtures/chopinPlayedTakes.json', 'utf-8')) as Take[];
const p = parseMusicXml(readFileSync('src/content/library/chopin-28-04.musicxml', 'utf-8'));

describe('Chopin Op. 28 No. 4: the reviewer\'s recorded takes (his played notes; graces on the written B before the A, bars 11 and 19)', () => {
  const judge = (t: Take) => {
    const drill = chunkDrill(p, t.piece, t.from, t.to, t.bpm);
    const played = t.notes.map(([on, pitch]) => ({ pitch, on, off: null, vel: 64 }));
    const fx = flexJudge(flexNotesOf(drill), played, t.bpm, { end: drill.beats });
    return { drill, fx, fa: acceptFlex(p, t.from, drill.notes, fx), played };
  };
  it('the written notes carry two graces in these bars', () => {
    const d = chunkDrill(p, 'chopin-28-04', 0, 25, 54);
    expect(d.notes.filter((n) => n.graces?.length).length).toBe(2);
  });
  for (const t of takes) {
    it(`take ${t.id} (bars ${t.from}-${t.to}): no key is counted added for a grace`, () => {
      const { fa, drill } = judge(t);
      // before: "added" at the beats of the two graces (bars 11 and 19; beat 31 of take 12's own chunk); the one error left is the old A5 of bar 16, played as the score then asked
      expect(fa.errors.list.filter((e) => e.kind === 'added')).toEqual([]);
      expect(drill.notes.filter((n) => n.graces?.length).length).toBeGreaterThan(0);
    });
  }
});
