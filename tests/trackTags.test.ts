// SPEC-TRACKS v0.2 §2, §6, task T1 (owner 2026-12-15): every piano drill step, library piece and standard carries exactly
// one valid track tag — untagged is an error — and the tags follow the §2 table: an S sub-area's material is shared,
// Harmony · building is S to L2 and Sight-reading S to L3, the O sub-areas (Reharm, Comping, Improvisation) are jazz
// (Latin jazz or an elective inside it), the L0–2 pop on-ramp is shared and every other pop item is on the review list.
// The tag tables are one layer: no row repeats what the step's style or family already gives.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { catalog } from '../src/engine/drills/generate';
import { shownFamilies } from '../src/engine/drills/plan';
import { STEP_SUB, SUB_AREAS, type PianoSubId } from '../src/engine/subAreas';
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

/** The §2 table's scope kind of each piano sub-area (T2 puts this in code; here it only checks the tags). */
const KIND: Record<PianoSubId, 'S' | 'V' | 'O'> = {
  scales: 'S', arpeggios: 'S', fingers: 'S', hands: 'S',
  dynamics: 'S', balance: 'S', articulation: 'S', pedal: 'S',
  pulse: 'S', oddmeter: 'S', subdivision: 'V',
  build: 'V', connect: 'V', reharm: 'O',
  comping: 'O',
  lefthand: 'V', melodychords: 'V',
  vocabulary: 'O', lines: 'O',
  melodic: 'S', transpose: 'S', sing: 'S', harmonic: 'V',
  reading: 'V',
  pieces: 'V', memory: 'S',
};
/** The V sub-areas that are S below a level (§2: building S to L2, sight-reading S to L3). */
const S_BELOW: Partial<Record<PianoSubId, number>> = { build: 3, reading: 4 };

const steps: { l: LevelDef; f: FamilyDef }[] = catalog().flatMap((f) => f.levels.map((l) => ({ l, f })));
const tagOf = (x: { l: LevelDef; f: FamilyDef }) => trackOfLevel(x.l, x.f);
const isJazz = (t: TrackTag) => trackOfTag(t) === 'jazz';

describe('SPEC-TRACKS T1: one track tag on every piano step', () => {
  it('the §2 table covers every sub-area', () => {
    expect(Object.keys(KIND).sort()).toEqual(SUB_AREAS.map((s) => s.id).sort());
  });

  it('every shown piano step has exactly one valid tag (none untagged)', () => {
    const shown = shownFamilies({ emphasis: 'both' }).flatMap((f) => f.levels.map((l) => ({ l, f })));
    expect(shown.length).toBeGreaterThan(900);
    const bad = shown.filter((x) => !isTrackTag(tagOf(x))).map((x) => x.l.id);
    expect(bad).toEqual([]);
    // the whole catalogue too (the microphone-only filter can hide steps from `shown`)
    expect(steps.filter((x) => !isTrackTag(tagOf(x))).map((x) => x.l.id)).toEqual([]);
  });

  it('an S sub-area step is shared (building to L2, sight-reading to L3)', () => {
    const bad = steps.filter((x) => {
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

  it('pop: the L0–2 on-ramp is shared, every pop item above it is on the review list', () => {
    const pop = steps.filter((x) => styleOfLevel(x.l, x.f) === 'pop' || POP_REVIEW.includes(x.l.id) || x.l.id === 'k-first-11');
    for (const x of pop) {
      const t = contentTier(x.l.id) ?? 0;
      if (t <= 2) expect(tagOf(x), x.l.id).toBe('shared');
      else expect(POP_REVIEW, x.l.id).toContain(x.l.id);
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

  it('classical material sits only where the §2 table has a classical column (S and V sub-areas, never O)', () => {
    const bad = steps.filter((x) => tagOf(x) === 'classical' && KIND[STEP_SUB[x.l.id]] === 'O');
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
