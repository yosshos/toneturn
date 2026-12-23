// Played run 2026-12-23: the daily workout's Repertoire picker offered "Impressions, Level 1" and "Choose and start" came back to
// the picker's Pieces tab. A learner at Level 0 (or with no level yet) has no minor keys open, so a minor tune had no key to start
// in. `tuneStart` is what the button calls (App startRepTune).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { libraryItem } from '../src/content/classicalLibrary';
import { STANDARD_RECORDS, standardById } from '../src/engine/standardsLib';
import { planRoleTake, tuneStart } from '../src/engine/tuneRoleTakes';
import { emptyTuneStore, freePlayKey, tunePage, tunesTracks } from '../src/engine/tunes';
import { pickerOf, preselectRole, type PickSub } from '../src/engine/workoutPick';
import type { TrackId } from '../src/engine/styles';

const tt = tunesTracks().find((t) => t.course === 'keys')!;
const LEVELS = [null, 0, 1, 2, 3, 4, 5, 6, 7, 8];
/** What the button does with a tune: its start, then the take planned as openTuneRole plans it. */
const take = (tuneId: string, you: number | null, asked: string | null, improvLevel: number | null) => {
  const rec = standardById(tuneId)!;
  const st = tuneStart({ tt, rec, store: emptyTuneStore(), you, improvLevel, asked, byId: standardById });
  return st && planRoleTake({ rec, role: st.role, keyPc: st.keyPc, W: st.W, improvLevel, sub: st.sub as never });
};

describe('"Choose and start" opens a take', () => {
  it('Impressions at Level 0, Solo piano: the reported case', () => {
    expect(take('impressions', 0, 'solo', null)).not.toBeNull();
    expect(take('impressions', null, 'solo', null)).not.toBeNull();
  });
  it('every tune, every level, every Role asked', () => {
    // (the blues forms are practice material, never offered as a tune: the next test holds the picks to it)
    for (const rec of STANDARD_RECORDS.filter((r) => r.kind === 'tune')) for (const you of LEVELS) for (const asked of tt.roles.map((r) => r.id)) expect(take(rec.id, you, asked, null), `${rec.id} L${you} ${asked}`).not.toBeNull();
  }, 240_000);
  it('every pick of every tab the picker opens, per track record and level', () => {
    const records: TrackId[][] = [['jazz'], ['classical'], ['jazz', 'classical'], ['classical', 'jazz'], ['pop'], ['pop', 'jazz']];
    let tunes = 0;
    let pieces = 0;
    for (const tracks of records)
      for (const you of LEVELS) {
        const axis = { passes: () => [], rankHW: () => you, shownHW: () => you, barHW: () => null, placedTier: () => you, courseHW: () => you };
        for (const sub of [undefined, 'pieces', 'etudes', 'standards'] as (PickSub | undefined)[]) {
          const v = pickerOf({ course: 'keys', src: { items: {}, pieces: [], now: Date.UTC(2026, 11, 23), axis: axis as never }, tracks, ...(sub ? { sub } : {}) });
          const role = preselectRole(v.need, tt.roles).role;
          for (const p of v.picks) {
            const tag = `${tracks} L${you} ${v.sub} ${p.exId}`;
            if (p.ref.kind === 'piece') {
              pieces++;
              expect(libraryItem(p.ref.libId), tag).toBeTruthy();
            } else {
              tunes++;
              expect(tracks, tag).toContain('jazz');
              expect(take(p.ref.tuneId, you, role, null), tag).not.toBeNull();
            }
          }
        }
      }
    expect(tunes).toBeGreaterThan(100);
    expect(pieces).toBeGreaterThan(100);
  }, 240_000);
  it('a minor tune before minor keys are open: a free take in the first key a later level opens, said as not counting', () => {
    const rec = standardById('impressions')!;
    const v = tunePage({ tt, record: rec, store: emptyTuneStore(), you: 0, byId: standardById });
    expect(v.open).toEqual([]);
    expect(v.suggested).toBeNull();
    expect(v.sel).toEqual(freePlayKey(tt, rec, 0));
    expect(v.sel.minor).toBe(true);
    expect(v.pick.kind).toBe('closed');
  });
  it('App starts a tune through tuneStart, a tune with no library row too, and marks it in progress only with a planned take', () => {
    const app = readFileSync('src/ui/App.tsx', 'utf8').replace(/\r\n/g, '\n');
    const start = app.slice(app.indexOf('const startRepTune ='), app.indexOf('const chooseRep ='));
    expect(start).toMatch(/const st = tc && tuneStart\(/);
    expect(start).toContain("?? { ref: { kind: 'std' as const, id: tuneId } }");
    expect(start).toMatch(/const planned = \(\) => \{\n\s+updateSettings\([\s\S]*?withCurrentTune[\s\S]*?if \(block\) startLive\(block\);\n\s+\};/);
    expect(start).toMatch(/if \(!openTuneRole\(entry, st\.role, st\.keyPc, st\.W, st\.sub, planned\)\) pieceInstead\(\);/);
  });
});
