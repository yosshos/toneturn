// A transcribed phrase is a take like every other (W5; owner 2026-12-22: Transcribe's passes follow the shared rule). Its stage's item
// was built by hand on the screen; it goes through applyDrillTake now. What a pass is: played back clean, written right, never shown, at
// the phrase's own tempo. Three of them open the next stage, as before.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { perfect } from './stopFixtures';
import { analyzeTake } from '../src/engine/drills/analyze';
import { applyDrillTake } from '../src/engine/drills/exerciseGroup';
import { defaultChannel } from '../src/engine/drills/channel';
import { DEFAULT_DRILL_SETTINGS, type ItemState } from '../src/engine/drills/types';
import { comparePhrase, heardOfPlayed, onlySlow, phraseByEar, phraseFor, phraseState, txItemId, type Phrase } from '../src/engine/transcribe';

const at = (min: number) => new Date(Date.parse('2026-12-14T17:00:00Z') + min * 60_000).toISOString();
/** One phrase of a stage, played back exactly at a share of its tempo. */
function take(items: Record<string, ItemState>, level: number, seed: number, o: { speed?: number; ok?: boolean; revealed?: boolean; min?: number } = {}): { st: ItemState; phrase: Phrase; bpm: number } {
  const p0 = phraseFor(level, seed);
  const drill = phraseByEar(p0, 'piano', null);
  const phrase: Phrase = { ...p0, notes: drill.notes.map((n) => ({ midi: n.pitch, beat: n.beat, dur: n.dur })) };
  const bpm = Math.round(phrase.bpm * (o.speed ?? 1));
  const played = perfect(drill.notes, bpm);
  const play = comparePhrase(phrase, heardOfPlayed(played), bpm);
  expect(play.verdict).toBe('clean');
  const st = phraseState(items, { level, phrase, drill, metrics: analyzeTake(drill, bpm, played), play, written: { ok: o.ok === false ? 0 : 4, total: 4 }, revealed: !!o.revealed, bpm, at: at(o.min ?? 0), settings: DEFAULT_DRILL_SETTINGS });
  return { st, phrase, bpm };
}
const passes = (st: ItemState) => st.passLog?.length ?? 0;

describe('a transcribed phrase', () => {
  it('three clean ones at their own tempos are three passes, whatever the tempo of the one before', () => {
    let items: Record<string, ItemState> = {};
    const tempos = new Set<number>();
    for (let i = 0; i < 3; i++) {
      const { st, phrase } = take(items, 5, 11 + i * 7, { min: i * 2 });
      tempos.add(phrase.bpm);
      items = { [st.itemId]: st };
      expect(st.goalBpm, 'the next phrase sets its own goal').toBeGreaterThan(0);
    }
    expect(passes(items[txItemId(5)])).toBe(3);
    expect(items[txItemId(5)].takes).toBe(3);
  });
  it('slowed down, shown, or written wrong: a take, no pass', () => {
    for (const o of [{ speed: 0.75 }, { revealed: true }, { ok: false }]) {
      const { st } = take({}, 5, 11, o);
      expect([st.takes, passes(st)], JSON.stringify(o)).toEqual([1, 0]);
    }
  });
  it('only the tempo missing: the result says so, exactly when the tempo is what kept the pass back', () => {
    for (const speed of [0.5, 0.75, 0.94, 0.96, 1])
      for (const [ok, revealed] of [[true, false], [false, false], [true, true]] as const) {
        const { st, phrase, bpm } = take({}, 5, 11, { speed, ok, revealed });
        const play = { verdict: 'clean', score: 1 } as never;
        const said = onlySlow({ play, written: { ok: ok ? 4 : 0, total: 4 }, revealed, bpm, phrase });
        expect(said, `${speed} ${ok} ${revealed}`).toBe(ok && !revealed && passes(st) === 0);
        if (said) expect(speed).toBeLessThan(0.95);
      }
  });
  it('what a learner has stays: the passes logged before the change, and the best clean tempo', () => {
    const id = txItemId(5);
    const old: ItemState = { itemId: id, family: 'transcribe', key: 5, hands: 'R', cleanBpm: 120, goalBpm: 120, streak: 2, fails: 0, ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 0.9 }, takes: 4, last: at(-3000), history: [{ at: at(-3000), bpm: 120, cv: 0 }], passLog: [{ at: at(-3100), bpm: 90 }, { at: at(-3000), bpm: 120 }] };
    const { st } = take({ [id]: old }, 5, 11);
    expect(st.passLog!.slice(0, 2).map((x) => x.bpm)).toEqual([90, 120]);
    expect([passes(st), st.cleanBpm >= 120, st.takes]).toEqual([3, true, 5]);
  });
  it('it is the shared path itself', () => {
    const p0 = phraseFor(5, 11);
    const drill = phraseByEar(p0, 'piano', null);
    const { st, phrase, bpm } = take({}, 5, 11);
    const played = perfect(drill.notes, bpm);
    const m = analyzeTake(drill, bpm, played);
    const play = comparePhrase(phrase, heardOfPlayed(played), bpm);
    const fresh: ItemState = { itemId: txItemId(5), family: 'transcribe', key: phrase.key, hands: 'R', cleanBpm: 0, goalBpm: phrase.bpm, streak: 0, fails: 0, ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 0 }, takes: 0, last: '', history: [], passLog: [] };
    expect(st).toEqual(applyDrillTake({}, fresh, { ...m, verdict: 'clean', accuracy: play.score }, bpm, at(0), DEFAULT_DRILL_SETTINGS, { targetBpm: phrase.bpm, channel: defaultChannel(drill, fresh) }).state);
  });
});
