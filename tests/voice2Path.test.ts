// SPEC-VOICE-2 §4.2 (§7 stage 5): sparse levels get repeats in another key (`withRepeats`), and the beginner pacing on
// the voice path (V2-PATH-1).
import { describe, expect, it } from 'vitest';
import { eligible, stepCatalogue, PACE_ABOVE_MEDIAN, PACE_BELOW } from '../src/engine/path';
import { SPARSE_CHECK_RANGES, SPARSE_LEVELS, SPARSE_LISTED, SPARSE_MIN_ITEMS, sparsePassOk, sungContent, vocalLevelByRef } from '../src/engine/voiceFamilies';
import { DEFAULT_RANGE, itemFits, itemTargets, TIMED_KINDS, type VocalItem, type VoiceRange } from '../src/engine/vocal';
import { sessionEarItem } from '../src/engine/voiceEar';
import { STRINGS } from '../src/i18n/strings';
import { VT } from '../src/content/voiceCourseText';
import { sessionKeyItem, VOICE_TOP_FAMILIES } from '../src/engine/voiceTop';
import { courseBase, walkPath } from './helpers/flowWalk';

describe('sparse levels (§4.2, AUD F1.4)', () => {
  const AT_BLIND = new Set(['song', 'scat', 'time', 'edge']);
  const notes = (it: VocalItem, r: VoiceRange) => JSON.stringify(itemTargets(it, r));
  const shifted = (b: VocalItem, d: number): VocalItem => ({ ...b, at: Array.isArray(b.at) ? b.at.map((x) => Math.min(1, Math.max(0, x + d))) : Math.min(1, Math.max(0, (b.at ?? 0.5) + d)) } as VocalItem);
  it('every listed level and every two-item STAGE C level is sparse; the base ids are unchanged and first; repeats are ~k2/~k3 of a base', () => {
    for (const n of SPARSE_LISTED) expect(SPARSE_LEVELS.has(n)).toBe(true);
    for (const f of VOICE_TOP_FAMILIES) for (const n of f.refs) if (vocalLevelByRef(n)?.items.filter((x) => !x.id.includes('~')).length === 2) expect(SPARSE_LEVELS.has(n), String(n)).toBe(true);
    for (const n of SPARSE_LEVELS) {
      const items = vocalLevelByRef(n)!.items;
      const base = items.filter((x) => !x.id.includes('~'));
      expect(base.length, String(n)).toBeLessThanOrEqual(2);
      for (const r of items.filter((x) => x.id.includes('~'))) {
        expect(r.id).toMatch(/~k[23]$/);
        expect(base.map((b) => b.id)).toContain(r.id.replace(/~k[23]$/, ''));
      }
    }
  });
  it('a repeat is a different thing to sing: its notes differ from every other item in each check range (a keyed STAGE C repeat is its own session key); no at-blind repeat', () => {
    for (const n of SPARSE_LEVELS) {
      const items = vocalLevelByRef(n)!.items;
      items.forEach((r, k) => {
        if (!r.id.includes('~')) return;
        expect(AT_BLIND.has(r.kind) && !r.more?.key12, r.id).toBe(false);
        if (r.more?.key12) return;
        for (const g of SPARSE_CHECK_RANGES) for (const x of items.slice(0, k)) expect(notes(r, g), `${r.id} vs ${x.id} in ${g.low}-${g.high}`).not.toBe(notes(x, g));
      });
      // a level left under 3 items had no other repeat that would sing differently (nothing is invented)
      if (items.length < SPARSE_MIN_ITEMS)
        for (const b of items.filter((x) => !x.id.includes('~') && !x.more?.key12)) {
          if (AT_BLIND.has(b.kind)) continue;
          for (const d of [0.12, -0.12]) {
            if (items.some((x) => x.id === `${b.id}~k${d > 0 ? 2 : 3}`)) continue;
            const c = shifted(b, d);
            expect(SPARSE_CHECK_RANGES.some((g) => items.some((x) => notes(x, g) === notes(c, g))), `${b.id} ${d}`).toBe(true);
          }
        }
    }
    // the review's same-exercise cases: no repeat any more
    for (const n of [802, 803, 904, 1308, 1401, 2251, 2252, 2253, 2303]) expect(vocalLevelByRef(n)!.items.some((x) => x.id.includes('~')), String(n)).toBe(false);
  });
  it('the spec examples: v4-1~k2/~k3 (0.12 higher / lower, clamped); vf604-1 keeps only the repeat that sings differently', () => {
    expect(vocalLevelByRef(4)!.items.map((x) => x.id)).toEqual(['v4-1', 'v4-1~k2', 'v4-1~k3']);
    expect(vocalLevelByRef(4)!.items[1].at).toEqual([0.12, 0.37, 0.62, 0.87, 1]);
    const l604 = vocalLevelByRef(604)!.items;
    expect(l604.map((x) => [x.id, x.at])).toEqual([['vf604-1', 0.35], ['vf604-1~k3', 0.23]]);
    for (const g of SPARSE_CHECK_RANGES) expect(notes(l604[1], g)).not.toBe(notes(l604[0], g));
    // the dropped ~k2 (0.47) sings what the base sings in some check range
    expect(SPARSE_CHECK_RANGES.some((g) => notes(shifted(l604[0], 0.12), g) === notes(l604[0], g))).toBe(true);
  });
  it('a sparse level passes only with two different things sung clean: what was sung counts, not the item id; others are unchanged', () => {
    const r = DEFAULT_RANGE;
    const [b, k3] = vocalLevelByRef(604)!.items;
    const same = { ...b, id: 'vf604-1~k2', at: 0.47 } as VocalItem; // sings what the base sings in the default range
    expect(notes(same, r)).toBe(notes(b, r));
    const session = [b, k3, same];
    expect(sparsePassOk(604, [b], session, r)).toBe(false);
    expect(sparsePassOk(604, [b, b], session, r)).toBe(false);
    expect(sparsePassOk(604, [b, same], session, r)).toBe(false); // two ids, one thing sung
    expect(sparsePassOk(604, [b, k3], session, r)).toBe(true);
    const v601 = vocalLevelByRef(601)!.items;
    expect(sparsePassOk(601, v601.slice(0, 1), v601, r)).toBe(true);
  });
  it('every sparse level stays passable in every session: need = min(2, the different things that fit this session) (24 seeds x 3 ranges)', () => {
    const onePasses = new Set<number>();
    for (const n of SPARSE_LEVELS) {
      const def = vocalLevelByRef(n)!;
      const timed = def.items.some((it) => TIMED_KINDS.includes(it.kind));
      for (const g of SPARSE_CHECK_RANGES)
        for (let s = 0; s < 24; s++) {
          const seed = (s * 7919 + 13) >>> 0;
          // as Vocal.tsx openLevel builds a session (timed levels take the raw items)
          const session = timed ? def.items : def.items.map((it, k) => sessionKeyItem(sessionEarItem(it, seed), seed, k)).filter((it) => itemFits(it, g));
          if (!session.length) continue;
          const distinct = new Set(session.map((x) => sungContent(x, g))).size;
          const tag = `${n} seed ${seed} ${g.low}-${g.high}`;
          // all clean always passes
          expect(sparsePassOk(n, session, session, g), tag).toBe(true);
          // one clean item passes exactly when the session offers one thing to sing
          for (const x of session) expect(sparsePassOk(n, [x], session, g), `${tag} ${x.id}`).toBe(distinct < 2);
          if (distinct < 2 && def.items.length >= 2) onePasses.add(n);
        }
    }
    // the review's cases: one different thing fits these sessions, and a level of 2+ items passes on it (before the
    // fix it needed two different item ids clean, so these sessions could never pass)
    for (const n of [2213, 2221, 2223]) expect(onePasses.has(n), String(n)).toBe(true);
  });
  it('the summary names the real reason when the score is reached but the sparse rule is not (en, he)', () => {
    for (const lang of ['en', 'he'] as const) expect(STRINGS[lang].vocalLevelOneMore.length, lang).toBeGreaterThan(5);
    expect(VT.levelOneMore.en).toMatch(/one more different item/);
    expect(VT.levelOneMore.he.length).toBeGreaterThan(5);
  });
});

describe('V2-PATH-1: beginner pacing on the voice path (§4.2, AUD F1.2)', () => {
  const byId = new Map(stepCatalogue().map((s) => [s.id, s] as const));
  for (const track of ['explorer', 'hobby', 'student'] as const)
    it(`${track}: v-breath / v-scale below ${PACE_BELOW} bring a new level at most every other unit; a far-above vocal step waits once`, () => {
      const w = walkPath('voice', track, 'steady', 30);
      expect(w.units.length).toBeGreaterThan(10);
      for (const fam of ['v-breath', 'v-scale']) {
        const at = w.units.map((u, i) => (u.ids.some((id) => byId.get(id)?.ladder?.family === fam && byId.get(id)!.difficulty < PACE_BELOW) ? i : -1)).filter((i) => i >= 0);
        for (let k = 1; k < at.length; k++) expect(at[k] - at[k - 1], `${fam} units ${at.join(',')}`).toBeGreaterThanOrEqual(2);
        for (const u of w.units) expect(u.ids.filter((id) => byId.get(id)?.ladder?.family === fam && byId.get(id)!.difficulty < PACE_BELOW).length).toBeLessThanOrEqual(1);
      }
      // a vocal step 200+ above the median of its unit's ladder steps waits one unit (only once: never a dead end), so
      // such a step is rare on the walk — at most one in a unit
      for (const u of w.units) {
        const ladder = u.ids.map((id) => byId.get(id)!).filter((s) => s?.ladder);
        if (ladder.length < 2) continue;
        const d = ladder.map((s) => s.difficulty).sort((a, b) => a - b);
        const med = d[Math.floor(d.length / 2)];
        expect(ladder.filter((s) => s.kind === 'vocal' && s.difficulty >= med + PACE_ABOVE_MEDIAN).length).toBeLessThanOrEqual(1);
      }
    });

  // A far-above step: a singer who already passed a family's levels below 1200 (its next level ≈ 1350–1430) beside
  // beginner families (≈ 900). The walk rebuilds the path after every freeze.
  const cat = stepCatalogue().filter((s) => eligible(s, courseBase('voice', 'hobby')));
  for (const [fam, id] of [
    ['v-scale', 'vocal:106'],
    ['v-sight', 'vocal:1901'],
    ['v-ear', 'vocal:1207'],
    ['v-time', 'vocal:1105'],
  ] as const)
    it(`a far-above step waits one unit only, across rebuilds, and its ladder slot is refilled (${fam})`, () => {
      const done = cat.filter((s) => s.ladder?.family === fam && s.difficulty < 1200).map((s) => s.id);
      // 30 units: the T0–T2 Time entry (2411–2415) and 2421 now take the first units' new-family slots, so the
      // family reaches 1901 / 1207 near unit 22 / 26 (unit 4 before stage 10a); the step and the rule are the same
      const w = walkPath('voice', 'hobby', 'steady', 30, { done });
      // it waits: some build projects it into the next unit rather than placing it now ...
      const k = w.units.findIndex((u) => u.next?.includes(id));
      expect(k, `${id} projected`).toBeGreaterThanOrEqual(0);
      expect(w.units[k].ids).not.toContain(id);
      // ... and after the freeze the rebuilt unit holds it (never held back a second time)
      expect(w.units[k + 1].ids, `${id} in the unit after the wait`).toContain(id);
      // every unit built after a freeze holds as many ladder steps as the build before projected for it (a held-back
      // step's slot goes to another family; it is not left empty)
      const ladderN = (ids: readonly string[]) => ids.filter((x) => byId.get(x)?.ladder).length;
      for (let i = 0; i + 1 < w.units.length; i++) if (w.units[i].next) expect(ladderN(w.units[i + 1].ids), `unit ${i + 1}`).toBe(ladderN(w.units[i].next!));
    });
});
