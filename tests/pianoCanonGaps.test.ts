// AUDIT-TECH-CANON §6 #2–#4 and SPEC-ETUDES owner decision 7 (2026-12-18; SPEC-TECHNIQUE §4.13, SPEC-PIANO-DEPTH §13):
//  1. the technique canon gaps through the existing Drills generators — V7 / vii°7 four-note chords broken and blocked
//     through the inversions (RCM L5–7), the four-note arpeggios from every inversion (LH, then 4 octaves hands together:
//     RCM L9), the chromatic contrary-motion scale with the hands a major / minor 3rd apart (ABRSM G5 / G7), tremolo;
//  2. the classical left hand in Solo (bass figures, left-hand harmony) over the cadence engine's progressions;
//  3. the skill map of a one-track learner shows that track's view and only its areas (one rule: isShownArea).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { catalog, CLH_PER_BEAT, type LevelDef } from '../src/engine/drills/generate';
import { levelDrills } from '../src/engine/drills/plan';
import { levelTempoOf } from '../src/engine/drills/levelTempo';
import { PIANO_GRADE_NPS } from '../src/engine/drills/tierBounds';
import { contentTier } from '../src/engine/contentTier';
import { STEP_SUB, STEP_ALSO } from '../src/engine/subAreas';
import { stepTrackTag } from '../src/engine/tracks';
import { courseView } from '../src/engine/progressView';
import { isShownArea } from '../src/engine/progressModel';
import { registerProgressStores, sourcesOf } from '../src/ui/courseProgress';
import { SkillMap } from '../src/ui/SkillMap';
import { CourseContext, type CourseCtx } from '../src/ui/courseContext';
import { STRINGS } from '../src/i18n/strings';
import type { Progress } from '../src/storage/progress';
import type { Drill } from '../src/engine/drills/types';
vi.setConfig({ testTimeout: 180_000 });

const levelOf = (id: string): LevelDef => {
  for (const f of catalog()) for (const l of f.levels) if (l.id === id) return l;
  throw new Error(`no step ${id}`);
};
const range = (fam: string, a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => `${fam}-${a + i}`);
const TECH = [...range('arpeggios', 24, 31), 'scales-41', 'scales-42', 'fingers-19', 'fingers-20'];
const BASS = range('accomp', 21, 29);
const LHH = range('accomp', 30, 37);
const NEW = [...TECH, ...BASS, ...LHH];
const pc = (p: number) => ((p % 12) + 12) % 12;
const drills = (id: string): Drill[] => levelDrills(levelOf(id), 'fifths-up');

describe('every new step generates in every key', () => {
  it.each(NEW)('%s: all 12 keys, notes on the keyboard, finite and sorted', (id) => {
    const ds = drills(id);
    const l = levelOf(id);
    expect(ds.length).toBe(l.specs.length * 12);
    for (const d of ds) {
      expect(d.notes.length, d.itemId).toBeGreaterThanOrEqual(7);
      for (const n of d.notes) {
        expect(n.pitch, d.itemId).toBeGreaterThanOrEqual(21);
        expect(n.pitch, d.itemId).toBeLessThanOrEqual(108);
        expect(Number.isFinite(n.beat) && n.dur > 0, d.itemId).toBe(true);
      }
      expect(d.title.en).not.toMatch(/undefined|NaN/);
      expect(d.title.he).not.toMatch(/undefined|NaN/);
    }
  });
  it('item ids are unique across the whole catalogue (an item belongs to one step)', () => {
    const seen = new Map<string, string>();
    const dup: string[] = [];
    for (const f of catalog()) for (const l of f.levels) for (const d of levelDrills(l, 'fifths-up')) {
      const was = seen.get(d.itemId);
      if (was && was !== l.id) dup.push(`${d.itemId} ${was} ${l.id}`);
      seen.set(d.itemId, l.id);
    }
    expect(dup.filter((x) => NEW.some((id) => x.includes(` ${id}`)))).toEqual([]);
  });
});

describe('the music is right', () => {
  it('V7 and vii°7 four-note chords: only the chord tones, 4 positions up to the octave', () => {
    for (const d of drills('arpeggios-24')) {
      const root = pc(d.spec.key + 7);
      const set = new Set([0, 4, 7, 10].map((x) => pc(root + x)));
      expect(d.notes.every((n) => set.has(pc(n.pitch))), d.itemId).toBe(true);
      expect(d.notes.length).toBe(5 * 4 + 4 * 4 + 1);
    }
    for (const d of drills('arpeggios-27')) {
      const root = pc(d.spec.key + 11);
      const set = new Set([0, 3, 6, 9].map((x) => pc(root + x)));
      expect(d.notes.every((n) => set.has(pc(n.pitch))), d.itemId).toBe(true);
      // blocked: 9 chords of 4 notes, each a different position, the last held
      const beats = [...new Set(d.notes.map((n) => n.beat))];
      expect(beats.length).toBe(9);
      for (const b of beats) expect(d.notes.filter((n) => n.beat === b).length).toBe(4);
    }
  });
  it('the arpeggios from every inversion start on the inversion bass (3rd, 5th, 7th of V7)', () => {
    for (const d of drills('arpeggios-30').filter((x) => x.spec.kind === 'arp-dom7')) {
      const root = pc(d.spec.key + 7);
      const first = d.notes[0].pitch;
      expect(pc(first - root)).toBe([4, 7, 10][(d.spec.option ?? 1) - 1]);
    }
    for (const d of drills('arpeggios-31')) {
      expect(d.notes.some((n) => n.hand === 'L') && d.notes.some((n) => n.hand === 'R')).toBe(true);
      const span = Math.max(...d.notes.map((n) => n.pitch)) - Math.min(...d.notes.filter((n) => n.hand === 'R').map((n) => n.pitch));
      expect(span).toBeGreaterThanOrEqual(45);
    }
  });
  it('chromatic contrary motion: the LH on the key note, the RH a major (minor) 3rd above, moving outward', () => {
    for (const [id, gap] of [['scales-41', 4], ['scales-42', 3]] as const)
      for (const d of drills(id)) {
        const L = d.notes.filter((n) => n.hand === 'L');
        const R = d.notes.filter((n) => n.hand === 'R');
        expect(pc(L[0].pitch)).toBe(pc(d.spec.key));
        expect(R[0].pitch - L[0].pitch).toBe(gap);
        expect(R[1].pitch - R[0].pitch).toBe(1);
        expect(L[1].pitch - L[0].pitch).toBe(-1);
        expect(R.length).toBe(2 * 24 + 1);
        expect(R[R.length - 1].pitch).toBe(R[0].pitch);
      }
  });
  it('tremolo: an octave (or the chord) alternating in 16ths, I–IV–V7–I', () => {
    for (const d of drills('fingers-19')) {
      const head = d.notes.slice(0, 8);
      expect(head.map((n) => n.pitch - head[0].pitch)).toEqual([0, 12, 0, 12, 0, 12, 0, 12]);
      expect(head.every((n) => n.dur === 0.25)).toBe(true);
    }
    for (const d of drills('fingers-20')) {
      const first = d.notes.filter((n) => n.beat === 0);
      const second = d.notes.filter((n) => n.beat === 0.25);
      expect(first.length).toBe(1);
      expect(second.length).toBe(2);
      expect(Math.min(...second.map((n) => n.pitch))).toBeGreaterThan(first[0].pitch);
    }
  });
  it('the classical left hand plays only the progression’s chord tones; hands together the RH holds one note a chord', () => {
    for (const id of [...BASS, ...LHH])
      for (const d of drills(id)) {
        const L = d.notes.filter((n) => n.hand === 'L');
        const R = d.notes.filter((n) => n.hand === 'R');
        expect(L.length, d.itemId).toBeGreaterThanOrEqual(7);
        if (d.spec.hands === 'RL') {
          expect(R.length, d.itemId).toBeGreaterThanOrEqual(3);
          expect(R.every((n) => n.dur >= 2), d.itemId).toBe(true);
        } else expect(R.length, d.itemId).toBe(0);
        // the figure's note value: the onsets of the LH sit on its grid
        const per = CLH_PER_BEAT[d.spec.option ?? 0];
        expect(L.every((n) => Math.abs(n.beat * per - Math.round(n.beat * per)) < 1e-6), d.itemId).toBe(true);
        // the left hand stays in the bass register (never above the treble's C5)
        expect(Math.max(...L.map((n) => n.pitch)), d.itemId).toBeLessThanOrEqual(72);
      }
    // the waltz is in 3/4, the bass first in each bar
    const w = drills('accomp-33')[0];
    expect(w.meter).toBe(3);
    const bar0 = w.notes.filter((n) => n.hand === 'L' && n.beat < 3);
    expect(bar0.filter((n) => n.beat === 0).length).toBe(1);
    expect(bar0.filter((n) => n.beat === 1).length).toBeGreaterThanOrEqual(2);
  });
});

describe('levels, tempo and tags', () => {
  const TIERS: Record<string, number> = {
    'arpeggios-24': 5, 'arpeggios-25': 5, 'arpeggios-26': 6, 'arpeggios-27': 6, 'arpeggios-28': 7, 'arpeggios-29': 7, 'arpeggios-30': 7, 'arpeggios-31': 8,
    'scales-41': 5, 'scales-42': 7, 'fingers-19': 6, 'fingers-20': 7,
    ...Object.fromEntries(BASS.map((id, i) => [id, i])),
    ...Object.fromEntries(LHH.map((id, i) => [id, i + 1])),
  };
  it('each step is at the level its source line gives', () => {
    for (const id of NEW) expect(contentTier(id), id).toBe(TIERS[id]);
  });
  it('the ♩ of every timed step reads the shared nps ladder at its level (no own tempo rule)', () => {
    for (const id of NEW) {
      const l = levelOf(id);
      if (!l.nps) continue;
      expect(l.nps[1], id).toBeLessThanOrEqual(PIANO_GRADE_NPS[TIERS[id]] + 0.005);
      const t = levelTempoOf(l);
      expect(t, id).toBeDefined();
      expect(t![0], id).toBeLessThan(t![1]);
    }
    // the broken chords and arpeggios, the chromatic scales and the single-note LH figures all carry the ladder
    for (const id of ['arpeggios-24', 'arpeggios-31', 'scales-41', 'fingers-19', 'accomp-21', 'accomp-29', 'accomp-32', 'accomp-37']) expect(levelOf(id).nps, id).toBeDefined();
  });
  it('sub-areas: technique steps in Technique, the bass figures in Solo · bass, the rest in Solo · left-hand harmony', () => {
    for (const id of range('arpeggios', 24, 31)) expect(STEP_SUB[id]).toBe('arpeggios');
    for (const id of ['scales-41', 'scales-42']) expect(STEP_SUB[id]).toBe('scales');
    for (const id of ['fingers-19', 'fingers-20']) expect(STEP_SUB[id]).toBe('fingers');
    for (const id of BASS) expect(STEP_SUB[id]).toBe('bass');
    for (const id of LHH) expect(STEP_SUB[id]).toBe('lhharmony');
    // the waltz credits Bass by its bass part
    expect(STEP_ALSO['accomp-33']).toEqual([{ sub: 'bass', part: 'bass' }]);
  });
  it('tags: the technique steps are shared (S sub-areas), the classical left hand is classical', () => {
    for (const id of TECH) expect(stepTrackTag(id), id).toBe('shared');
    for (const id of [...BASS, ...LHH]) expect(stepTrackTag(id), id).toBe('classical');
  });
  it('classical Solo is no longer empty: bass at every level 0–8, left-hand harmony at every level 1–8', () => {
    const tiers = (sub: string) => {
      const out = new Set<number>();
      for (const f of catalog()) for (const l of f.levels) {
        if (STEP_SUB[l.id] !== sub) continue;
        const tag = stepTrackTag(l.id);
        if (tag === 'classical' || tag === 'shared') out.add(contentTier(l.id) ?? -1);
      }
      return [...out].sort((a, b) => a - b);
    };
    expect(tiers('bass')).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    expect(tiers('lhharmony')).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });
});

describe('skill map: out-of-track areas are not shown (one rule)', () => {
  afterEach(() => registerProgressStores({ track: undefined, tracks: undefined }));
  it('isShownArea hides not-measured, out-of-track and a gated Improvisation', () => {
    expect(isShownArea({ area: 'comping', status: 'not-started', outOfTrack: true })).toBe(false);
    expect(isShownArea({ area: 'solo', status: 'not-started' })).toBe(true);
    expect(isShownArea({ area: 'x', status: 'not-measured' })).toBe(false);
    expect(isShownArea({ area: 'improv', status: 'started' }, true)).toBe(false);
  });
  it('a classical-only learner: the single view is the classical one; Comping and Improvisation are out of track', () => {
    registerProgressStores({ track: 'classical', tracks: ['classical'] });
    const v = courseView('keys', sourcesOf({ drillItems: {}, vocal: undefined }));
    const out = v.areas.filter((a) => a.outOfTrack).map((a) => a.area).sort();
    expect(out).toEqual(['comping', 'improv']);
    expect(v.areas.filter((a) => isShownArea(a)).map((a) => a.area)).toContain('solo');
    // owner 2026-12-19: Études is a sub-area of Repertoire (O-classical), never an area: the classical learner's Repertoire
    // row holds it; there is no Études row on any track
    expect(v.areas.map((a) => a.area)).not.toContain('etudes');
    expect(v.areas.find((a) => a.area === 'repertoire')!.pieceSubs?.map((l) => l.sub)).toEqual(['pieces', 'etudes']);
    // a jazz learner keeps both Comping and Improvisation; nothing is out of track, and Repertoire has no Études line
    registerProgressStores({ track: 'jazz', tracks: ['jazz'] });
    const j = courseView('keys', sourcesOf({ drillItems: {}, vocal: undefined }));
    expect(j.areas.filter((a) => a.outOfTrack).map((a) => a.area)).toEqual([]);
    expect(j.areas.map((a) => a.area)).not.toContain('etudes');
    expect(j.areas.find((a) => a.area === 'repertoire')!.pieceSubs).toBeUndefined();
  });
  it('the rendered skill map of a classical-only learner lists no Comping or Improvisation row', () => {
    registerProgressStores({ track: 'classical', tracks: ['classical'] });
    const ctx: CourseCtx = { active: 'keys', mine: ['keys'], open: () => {}, examPrep: false, setExamPrep: () => {}, jazzOn: false, jazzFocus: false };
    const progress = { lessons: {}, history: [] } as unknown as Progress;
    const html = renderToStaticMarkup(h(CourseContext.Provider, { value: ctx }, h(SkillMap, { t: STRINGS.en, lang: 'en', progress, onBack: () => {}, onPractice: () => {}, onPlacement: () => {} })));
    const rows = [...html.matchAll(/data-area-row="([^"]+)"/g)].map((m) => m[1]);
    expect(rows).toContain('technique');
    expect(rows).toContain('solo');
    expect(rows).not.toContain('comping');
    expect(rows).not.toContain('improv');
  });
});
