// SPEC-TRACKS v0.2 §2, §6, task T1 (owner 2026-12-15): every piano drill step, library piece and standard carries exactly
// one valid track tag — untagged is an error — and the tags follow the §2 table: an S sub-area's material is shared,
// Harmony · building is S to L2 and Sight-reading S to L3, the O sub-areas (Reharm, Comping, Improvisation) are jazz
// (Latin jazz or an elective inside it), the L0–2 pop on-ramp is shared and every other pop item is on the review list.
// The tag tables are one layer: no row repeats what the step's style or family already gives.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { catalog } from '../src/engine/drills/generate';
import { shownFamilies } from '../src/engine/drills/plan';
import { STEP_SUB, SUB_AREAS, SUB_SCOPE, type PianoSubId } from '../src/engine/subAreas';
import { contentTier } from '../src/engine/contentTier';
import {
  POP_REVIEW,
  STYLE_OF_LEVEL,
  TRACK_OF_FAMILY,
  TRACK_OF_LEVEL,
  TRACK_OF_STYLE,
  isStyleId,
  isTrackTag,
  styleOfFamily,
  styleOfLevel,
  trackOfLevel,
  trackOfPiece,
  trackOfRealTune,
  trackOfStandard,
  trackOfTag,
  type TrackTag,
} from '../src/engine/styles';
import { LIBRARY, LIBRARY_ALL } from '../src/content/classicalLibrary';
import { STANDARD_ENTRIES } from '../src/content/standards';
import { REAL_TUNES } from '../src/content/realMusic';
import type { FamilyDef, LevelDef } from '../src/engine/drills/generate';

/** The §2 table (T2: src/engine/subAreas.ts SUB_SCOPE, the one copy). */
const KIND: Record<PianoSubId, 'S' | 'V' | 'O'> = Object.fromEntries(Object.entries(SUB_SCOPE).map(([k, v]) => [k, v.kind])) as Record<PianoSubId, 'S' | 'V' | 'O'>;
const S_BELOW: Partial<Record<PianoSubId, number>> = Object.fromEntries(Object.entries(SUB_SCOPE).flatMap(([k, v]) => (v.sBelow !== undefined ? [[k, v.sBelow]] : [])));

const steps: { l: LevelDef; f: FamilyDef }[] = catalog().flatMap((f) => f.levels.map((l) => ({ l, f })));
const tagOf = (x: { l: LevelDef; f: FamilyDef }) => trackOfLevel(x.l, x.f);
const isJazz = (t: TrackTag) => trackOfTag(t) === 'jazz';

describe('SPEC-TRACKS T1: one track tag on every piano step', () => {
  it('the §2 table covers every sub-area', () => {
    expect(Object.keys(KIND).sort()).toEqual(SUB_AREAS.map((s) => s.id).sort());
  });

  it('every shown piano step has exactly one valid tag (none untagged)', () => {
    const shown = shownFamilies({}).flatMap((f) => f.levels.map((l) => ({ l, f })));
    expect(shown.length).toBeGreaterThan(900);
    const bad = shown.filter((x) => !isTrackTag(tagOf(x))).map((x) => x.l.id);
    expect(bad).toEqual([]);
    // the whole catalogue too (the microphone-only filter can hide steps from `shown`)
    expect(steps.filter((x) => !isTrackTag(tagOf(x))).map((x) => x.l.id)).toEqual([]);
  });

  // Owner 2026-12-22 (piano audit #17, deliberate change): the jazz scales inside the shared Scales are jazz — offered to a
  // jazz learner only; a pass on one still counts in both tracks (tests/workoutTracks)
  const JAZZ_SCALES = new Set([...['harris-1', 'harris-25', 'harris-26', 'jazz-3', 'jazz-5', 'k-modes-3', 'k-modes-4'], ...[12, 29, 30, 31, 34, 38, 39, 40].map((n) => `scales-${n}`), ...steps.filter((x) => x.f.id === 'k-mmhm').map((x) => x.l.id)]);
  // Owner 2026-12-22 (Touch above Level 4): each level has one classical and one jazz form of the same skill, offered by track
  // (tracks.ts offeredInTrack); a pass on either counts in both, as the jazz scales
  const TRACK_FORMS = new Set([35, 36, 37, 38, 39, 40, 41, 42].map((n) => `control-${n}`));
  // Owner 2026-12-25 (which shared steps are jazz whole): shells, tenths, 6th chords, 9 / 13, swung time, odd metres as comping, the gospel
  // scales, a line over a walking bass. Offered to a jazz learner only; a pass counts in both
  const JAZZ_STEPS = new Set(['arpeggios-7', 'k-sharm-65', 'k-sharm-66', 'k-sharm-71', 'k-sharm-72', 'k-sharm-74', 'voicings-3', 'k-gospel-12', 'k-vocab-1', 'k-vocab-10', 'k-indep-13', ...[1, 2, 3, 4, 5, 6, 7].map((n) => `k-odd-${n}`)]);
  it('an S sub-area step is shared (building to L2, sight-reading to L3), the jazz scales jazz, the Touch forms one a track', () => {
    for (const id of TRACK_FORMS) expect(['classical', 'jazz'], id).toContain(tagOf(steps.find((x) => x.l.id === id)!));
    for (const id of JAZZ_STEPS) expect(isJazz(tagOf(steps.find((x) => x.l.id === id)!)!), id).toBe(true);
    for (const id of JAZZ_SCALES) expect([STEP_SUB[id], tagOf(steps.find((x) => x.l.id === id)!)], id).toEqual(['scales', 'jazz']);
    const bad = steps.filter((x) => {
      if (JAZZ_SCALES.has(x.l.id) || JAZZ_STEPS.has(x.l.id) || TRACK_FORMS.has(x.l.id)) return false;
      const sub = STEP_SUB[x.l.id];
      const t = contentTier(x.l.id) ?? 0;
      const s = KIND[sub] === 'S' || (S_BELOW[sub] !== undefined && t < S_BELOW[sub]!);
      return s && tagOf(x) !== 'shared';
    });
    expect(bad.map((x) => `${x.l.id} ${STEP_SUB[x.l.id]} ${tagOf(x)}`)).toEqual([]);
  });

  it('an O sub-area step (Reharm, Comping, Improvisation) is jazz, Latin jazz or a jazz elective — or L0–2 pop on-ramp', () => {
    const bad = steps.filter((x) => {
      if (KIND[STEP_SUB[x.l.id]] !== 'O') return false;
      const t = tagOf(x)!;
      if (isJazz(t)) return false;
      return !(t === 'shared' && (contentTier(x.l.id) ?? 0) <= 2);
    });
    expect(bad.map((x) => `${x.l.id} ${tagOf(x)}`)).toEqual([]);
  });

  it('a styled step follows its style outside the S sub-areas (k-gospel is the gospel elective)', () => {
    for (const x of steps) {
      const st = styleOfLevel(x.l, x.f);
      if (!st || KIND[STEP_SUB[x.l.id]] === 'S' || st === 'pop') continue;
      const want = x.f.id === 'k-gospel' ? 'jazz:gospel' : TRACK_OF_STYLE[st];
      expect(tagOf(x), x.l.id).toBe(want);
    }
  });

  it('pop: every pop step is jazz material (not offered by default in either track), the ones above the on-ramp are on the review list', () => {
    const pop = steps.filter((x) => styleOfLevel(x.l, x.f) === 'pop' || POP_REVIEW.includes(x.l.id) || x.l.id === 'k-first-11');
    for (const x of pop) {
      const t = contentTier(x.l.id) ?? 0;
      expect(tagOf(x), x.l.id).toBe('jazz');
      if (t > 2) expect(POP_REVIEW, x.l.id).toContain(x.l.id);
    }
    expect(POP_REVIEW.every((id) => steps.some((x) => x.l.id === id))).toBe(true);
  });

  it('the tag tables are one layer: every row names a real step / family and changes what the style or family gives', () => {
    const byId = new Map(steps.map((x) => [x.l.id, x]));
    for (const [id, tag] of Object.entries(TRACK_OF_LEVEL)) {
      const x = byId.get(id);
      expect(x, id).toBeDefined();
      const own = (x!.l.style && isStyleId(x!.l.style) ? x!.l.style : STYLE_OF_LEVEL[id]) ?? null;
      const fs = styleOfFamily(x!.f);
      const fallback = (own && own !== fs && TRACK_OF_STYLE[own]) || TRACK_OF_FAMILY[x!.f.id] || TRACK_OF_STYLE[own ?? fs ?? 'pop'] || null;
      expect(fallback, `${id} repeats ${tag}`).not.toBe(tag);
    }
    const fams = new Set(catalog().map((f) => f.id as string));
    for (const [fam, tag] of Object.entries(TRACK_OF_FAMILY)) {
      expect(fams.has(fam), fam).toBe(true);
      const f = catalog().find((x) => x.id === fam)!;
      const st = styleOfFamily(f);
      expect(st && TRACK_OF_STYLE[st], `${fam} repeats its style's ${tag}`).not.toBe(tag);
    }
  });

  // SPEC-ETUDES §2.2 (deliberate change): the Études parts are the first O-classical rows, so "never O" became "never an
  // O sub-area of the other track"
  it('classical material sits only where the §2 table has a classical column (S and V sub-areas, or an O-classical row)', () => {
    const bad = steps.filter((x) => tagOf(x) === 'classical' && KIND[STEP_SUB[x.l.id]] === 'O' && SUB_SCOPE[STEP_SUB[x.l.id]].track !== 'classical');
    expect(bad.map((x) => x.l.id)).toEqual([]);
  });
});

describe('SPEC-TRACKS T1: one track tag on every library item', () => {
  it('every piano library piece has a valid tag: the classical shelves classical, the jazz roots shelf jazz', () => {
    const piano = LIBRARY_ALL.filter((x) => x.instrument === 'piano');
    expect(piano.length).toBeGreaterThan(300);
    for (const x of piano) {
      const t = trackOfPiece(x);
      expect(isTrackTag(t), x.id).toBe(true);
      expect(t, x.id).toBe(x.period === 'jazz-roots' ? 'jazz' : 'classical');
    }
    expect(LIBRARY.filter((x) => x.instrument === 'piano').every((x) => isTrackTag(trackOfPiece(x)))).toBe(true);
  });

  it('every standard has a valid tag: the Latin group is Latin jazz, the rest jazz', () => {
    expect(STANDARD_ENTRIES.length).toBeGreaterThan(40);
    for (const e of STANDARD_ENTRIES) {
      const t = trackOfStandard(e);
      expect(isTrackTag(t), e.id).toBe(true);
      expect(t, e.id).toBe(e.group === 'latin' ? 'jazz:latin' : 'jazz');
    }
  });

  it('every real-music chart has a valid tag: the pop starter and the first folk songs are the shared on-ramp', () => {
    for (const r of REAL_TUNES) {
      const t = trackOfRealTune(r);
      expect(isTrackTag(t), r.id).toBe(true);
      if (r.group === 'pop') expect(t, r.id).toBe('shared');
    }
  });
});

describe('SPEC-HARMONIZE v0.3 §7: Harmony · reharm by track', () => {
  const RBR = steps.filter((x) => x.f.id === 'k-rbr');
  /** The Reharm items of a track at a level: rules and moved steps tagged S or the track (k-tune-7…10 count as one, §4.3). */
  const itemsAt = (L: number, track: 'classical' | 'jazz') => {
    const ids = steps.filter((x) => STEP_SUB[x.l.id] === 'reharm' && contentTier(x.l.id) === L && ([null, track] as (string | null)[]).includes(trackOfTag(tagOf(x)!))).map((x) => x.l.id);
    return new Set(ids.map((id) => (/^k-tune-(7|8|9|10)$/.test(id) ? 'k-tune-7…10' : id)));
  };
  it('every k-rbr step has a tag; the shared base, the classical ladder and the jazz ladder are as the spec lists them', () => {
    expect(RBR.length).toBe(51);
    for (const x of RBR) expect(tagOf(x), x.l.id).not.toBeNull();
    const ids = (t: TrackTag) => RBR.filter((x) => tagOf(x) === t).map((x) => Number(x.l.id.slice(6))).sort((a, b) => a - b);
    expect(ids('shared')).toEqual([1, 2, 3, 4, 5, 6, 7, 10, 14, 20, 23, 44]);
    expect(ids('classical')).toEqual([18, 24, 27, 28, 38, 45, 46, 47, 48, 49, 50, 51]);
    expect(ids('jazz')).toEqual([8, 9, 11, 12, 13, 15, 16, 17, 19, 21, 22, 25, 26, 29, 30, 31, 32, 33, 34, 35, 36, 37, 39, 40, 41, 42, 52]);
    expect(TRACK_OF_LEVEL['k-ctone-1']).toBe('shared');
  });
  it('every level L1–L8 has ≥ 2 rules per track (S + own); no level has more than 9 items per track', () => {
    for (const track of ['classical', 'jazz'] as const)
      for (let L = 1; L <= 8; L++) {
        const rules = RBR.filter((x) => contentTier(x.l.id) === L && ([null, track] as (string | null)[]).includes(trackOfTag(tagOf(x)!)));
        expect(rules.length, `${track} L${L} rules`).toBeGreaterThanOrEqual(2);
        expect(itemsAt(L, track).size, `${track} L${L} items: ${[...itemsAt(L, track)].join(' ')}`).toBeLessThanOrEqual(9);
      }
  });
});
