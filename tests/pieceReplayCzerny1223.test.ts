// The owner's practice of Czerny Op. 599 No. 89 (target 60), 2026-12-20 to 12-23, replayed take by take through the app's own
// path (flowTask, recordPre / recordFlowRep, coachLine). The fixture holds his takes as stored (no personal ids). What he
// said on 12-23: "I think twice, after a clean take, he said he is lowering the tempo and gave no reason."
//   - bars 20–21: clean at 34, "A little slower: 33". The check ceiling (bps checkFor: 1.1 × the whole run's 30 = 33) cut the
//     ask under the take just played clean.
//   - bars 1–4: the challenge clean at 42 with one wrong note, then 41: the bar with the slip set the climb ask.
// Rule (owner): after a clean take the same part never comes back slower in the same session; every drop names its reason.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseMusicXml } from '../src/engine/piece/score';
import { replayCzerny, type CzernyFixture } from './czernyReplay';

const p = parseMusicXml(readFileSync('src/content/library/czerny-599-89.musicxml', 'utf8'));
const F = JSON.parse(readFileSync('tests/fixtures/czernySession-2026-12-23.json', 'utf8')) as CzernyFixture;
const { steps } = replayCzerny(p, F);
const at = (hms: string) => steps.find((s) => s.x.at.startsWith(`2026-12-23T${hms}`))!;

describe('Czerny Op. 599 No. 89, the owner’s takes of 2026-12-23', () => {
  it('up to the first drop the replay is his session: every ask is the tempo he was asked', () => {
    for (const s of steps.filter((q) => q.x.at <= '2026-12-23T05:10:41')) expect([s.x.at, s.ask.from, s.ask.to, s.ask.tempo]).toEqual([s.x.at, s.x.from, s.x.to, s.x.tempo]);
  });
  it('bars 20–21 clean at 34: never 33 next, and no "a little slower"', () => {
    const s = at('05:10:40');
    if (s.next.from === 19 && s.next.to === 20) expect(s.next.tempo).toBeGreaterThanOrEqual(34);
    expect(s.events.map((e) => e.k)).not.toContain('slower');
  });
  it('bars 1–4, the challenge clean at 42 with one slip: never 41 next', () => {
    const s = at('05:18:43');
    expect([s.next.from, s.next.to]).toEqual([0, 3]);
    expect(s.next.tempo).toBeGreaterThanOrEqual(42);
  });
  it('no part comes back slower after its clean take in the session, until a miss on its bars', () => {
    const bad: string[] = [];
    let last = new Map<string, number>();
    let day = '';
    for (const s of steps) {
      const d = s.x.at.slice(0, 13);
      if (d.slice(0, 10) !== day) last = new Map();
      day = d.slice(0, 10);
      const k = `${s.x.from}-${s.x.to}`;
      if (s.x.clean) last.set(k, s.x.tempo!);
      else for (const key of [...last.keys()]) { const [a, z] = key.split('-').map(Number); if (Object.keys(s.x.be ?? {}).some((b) => +b >= a && +b <= z)) last.delete(key); }
      const nk = `${s.next.from}-${s.next.to}`;
      if (s.next.spot !== 'free' && s.next.tempo < (last.get(nk) ?? 0)) bad.push(`${s.x.at}: bars ${nk} clean at ${last.get(nk)}, next ${s.next.tempo}`);
    }
    expect(bad).toEqual([]);
  });
});
