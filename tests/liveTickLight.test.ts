// Owner 2026-12-21 (the cursor lags on a long piece): the live marks' tick re-analysed the whole take every 120 ms, touch
// layer included (it grew with the take). The live tick skips the touch layer (opts.live) and never changes what it marks.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseMusicXml } from '../src/engine/piece/score';
import { chunkDrill } from '../src/engine/piece/toDrill';
import { analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import { liveGrade } from '../src/engine/drills/liveGrade';
import { scoreTake, takeSig } from '../src/engine/piece/scoreMarks';

const cal = { latencyMs: 0 } as never;
const p = parseMusicXml(readFileSync('src/content/library/clementi-36-1-i.musicxml', 'utf8'));
const BPM = 110;
const d = chunkDrill(p, 'x', 0, p.bars.length - 1, BPM);
// a take with a few wrong notes, a missed one and a late one
const played = d.notes
  .map((n, i) => ({ pitch: i % 17 === 3 ? n.pitch + 1 : n.pitch, on: expTimeMs(d, n.beat, BPM) + (i % 11 === 5 ? 90 : 12), off: expTimeMs(d, n.beat + n.dur, BPM), vel: 70 }))
  .filter((_, i) => i % 23 !== 7);

describe('live tick', () => {
  it('marks the same notes as the full analysis', () => {
    const full = analyzeTake(d, BPM, played.slice(), cal, { mic: false });
    const live = analyzeTake(d, BPM, played.slice(), cal, { mic: false, live: true });
    const a = liveGrade(d, full, BPM, 1e9);
    const b = liveGrade(d, live, BPM, 1e9);
    expect(takeSig(scoreTake(p, 0, b.perNote, b.extras))).toBe(takeSig(scoreTake(p, 0, a.perNote, a.extras)));
    expect(b.perNote.length).toBe(a.perNote.length);
  });
  it('is cheap per tick on a 76-bar take (no growth with the piece)', () => {
    analyzeTake(d, BPM, played.slice(), cal, { mic: false, live: true });
    const t0 = performance.now();
    for (let i = 0; i < 10; i++) analyzeTake(d, BPM, played.slice(), cal, { mic: false, live: true });
    const per = (performance.now() - t0) / 10;
    expect(per).toBeLessThan(60); // was ~38 ms of a 120 ms tick on a fast machine; the bound is loose for a loaded one
  });
  it('takeSig is equal for equal marks and differs for a changed one', () => {
    const m = new Map([[1, 'ok' as const], [2, 'wrong' as const]]);
    const pl = new Map([[2, [61]]]);
    expect(takeSig({ marks: m, played: pl })).toBe(takeSig({ marks: new Map(m), played: new Map(pl) }));
    expect(takeSig({ marks: m, played: new Map([[2, [62]]]) })).not.toBe(takeSig({ marks: m, played: pl }));
  });
});
