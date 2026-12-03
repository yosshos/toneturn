// SPEC-VOICE-2 §6 item 3 / §4.3.1 (review of stages 1–3): the one-time legacy records and the grandfathered open levels —
// marker in `vocal` written with the rows, only pre-release passes are legacy, a failure leaves the marker unset, the
// old rule's open levels stay open for an existing learner on every device, and a new learner gets the new rule.
import { describe, expect, it, vi } from 'vitest';

const fail = vi.hoisted(() => ({ on: false }));
vi.mock('../src/ui/services', () => ({
  store: {
    updateProgress: (f: (p: unknown) => unknown) => (fail.on ? Promise.reject(new Error('disk full')) : Promise.resolve(f({}))),
  },
}));

import { emptyProgress, type Progress, type VocalTake } from '../src/storage/progress';
import { axisReaders, mergeAxisRows } from '../src/storage/axisRows';
import { startsRows, type Starts } from '../src/storage/testRows';
import { voiceDone, voiceGrandfathered, voiceKeptOpen } from '../src/storage/drillStarts';
import { instOfFamily } from '../src/ui/levelTestWrite';
import { ensureVoiceLegacy, withVoiceLegacy } from '../src/ui/voiceLegacy';
import { VOICE2_RELEASE_AT } from '../src/engine/voicePasses';
import { FORMER_REFS_V1, voiceLevelUnlocked, voiceOldRuleOpen, VOICE_FAMILIES, vocalLevelByRef, voicePractised } from '../src/engine/voiceFamilies';

const fam = (id: string) => VOICE_FAMILIES.find((f) => f.id === id)!;
const PRE = '2026-11-20T10:00:00Z';
const POST = '2026-12-10T10:00:00Z';
const NOW = new Date('2026-12-12T10:00:00Z');
const take = (level: number, at: string): VocalTake => ({ at, item: `v${level}-1`, level, score: 1, m: {} });
const vocalP = (passed: number[], takes: VocalTake[], p: Progress = emptyProgress()): Progress => ({ ...p, vocal: { best: {}, passed, takes } });
const unlocked = (p: Progress, f: string, n: number) => voiceLevelUnlocked(fam(f), n, voiceDone(f, p, undefined, []), voiceKeptOpen(p));

describe('legacy records (§6 item 3)', () => {
  it('only passes with evidence from before the release are legacy; the marker is written in the same update', () => {
    expect(Date.parse(PRE)).toBeLessThan(Date.parse(VOICE2_RELEASE_AT));
    const p = vocalP([1203, 1204], [take(1203, PRE), take(1204, POST)]);
    const q = withVoiceLegacy(p, NOW);
    expect(q.vocal?.legacyAt).toBe(NOW.toISOString());
    const recs = Object.values((q.axisRows?.['ax:voice:store'] as unknown as { passes: Record<string, { exerciseId: string; source: string }[]> }).passes).flat();
    expect(recs.map((r) => [r.exerciseId, r.source])).toEqual([['vocal:1203', 'legacy']]);
    expect(q.vocal?.passed).toEqual([1203, 1204]); // nothing removed
    // a pass whose takes were cut away (older than the last 400) counts as before the release
    expect(Object.keys(withVoiceLegacy(vocalP([1203], []), NOW).axisRows ?? {})).toContain('ax:voice:store');
  });

  it('runs once: with the marker, nothing changes; without local vocal, no marker', () => {
    const q = withVoiceLegacy(vocalP([1203], [take(1203, PRE)]), NOW);
    expect(withVoiceLegacy(q, new Date('2026-12-20T10:00:00Z'))).toBe(q);
    const none = emptyProgress();
    expect(withVoiceLegacy(none, NOW)).toBe(none);
  });

  it('a failed write is logged and leaves the marker unset (the next start retries)', async () => {
    fail.on = true;
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    await expect(ensureVoiceLegacy()).resolves.toBe(false);
    expect(err).toHaveBeenCalled();
    err.mockRestore();
    fail.on = false;
  });
});

describe('grandfathered unlock (§4.3.1, coordinator decision: never lose an open level)', () => {
  it('the frozen old rule: family firsts, after a passed previous (v1 order or by number), the former orders', () => {
    const open = new Set(voiceOldRuleOpen(new Set([1203])));
    for (const n of [1203, 8, 9, 1601, 1301]) expect(open.has(n), String(n)).toBe(true); // 8 after 1203 (v1 order); FORMER firsts
    expect(open.has(1204)).toBe(true); // by number: 1203 passed
    expect(open.has(1205)).toBe(false);
    expect(FORMER_REFS_V1['v-ear'][0]).toBe(8);
  });

  it('an existing learner keeps 8 (v-ear) open; under the new rule alone it would be closed', () => {
    const p = vocalP([1203], [take(1203, PRE)]);
    expect(unlocked(p, 'v-ear', 8)).toBe(false); // before the migration ran: the new rule
    const q = withVoiceLegacy(p, NOW);
    expect([...voiceGrandfathered(q.axisRows)]).toEqual(expect.arrayContaining([8, 9, 1601, 1301]));
    for (const [f, n] of [['v-ear', 8], ['v-time', 9], ['v-agility', 1601], ['v-songs', 1301]] as const) expect(unlocked(q, f, n), `${f} ${n}`).toBe(true);
  });

  it('a second device (synced rows, no local vocal) keeps the same levels open', () => {
    const q = withVoiceLegacy(vocalP([1203], [take(1203, PRE)]), NOW);
    const other: Progress = { ...emptyProgress(), axisRows: q.axisRows };
    expect(other.vocal).toBeUndefined();
    expect(unlocked(other, 'v-ear', 8)).toBe(true);
    expect(unlocked(other, 'v-time', 9)).toBe(true);
  });

  it('a learner known only by a synced v1 voice start is grandfathered on a device with no local data', () => {
    const v1 = startsRows({}, instOfFamily, { 'v-time': 2 } as unknown as Starts);
    const p: Progress = { ...emptyProgress(), axisRows: mergeAxisRows(undefined, v1) };
    const q = withVoiceLegacy(p, NOW);
    expect(q.vocal).toBeUndefined();
    expect(unlocked(q, 'v-agility', 1601)).toBe(true);
  });

  it('a new learner (everything after the release) gets the new rule only', () => {
    const p = vocalP([1203], [take(1203, POST), take(1203, '2026-12-11T10:00:00Z')]);
    const q = withVoiceLegacy(p, NOW);
    expect(voiceGrandfathered(q.axisRows).size).toBe(0);
    expect(axisReaders(q.axisRows).passes('voice', 'pitch')).toEqual([]);
    expect(unlocked(q, 'v-ear', 8)).toBe(false);
    expect(unlocked(q, 'v-time', 9)).toBe(false);
  });
});

describe('voicePractised marks every level an item belongs to', () => {
  it('an item id in several levels marks each of them', () => {
    const levels = new Map<string, number[]>();
    for (const f of VOICE_FAMILIES) for (const n of f.refs) for (const it of vocalLevelByRef(n)?.items ?? []) levels.set(it.id, [...new Set([...(levels.get(it.id) ?? []), n])]);
    for (const [id, ns] of levels) {
      const s = voicePractised({ vocal: { best: { [id]: 0 } } });
      for (const n of ns) expect(s.has(n), `${id} ${n}`).toBe(true);
    }
  });
});
