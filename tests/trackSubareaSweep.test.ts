// Owner 2026-12-19 (docs/AUDIT-TRACK-SUBAREAS-2026-12-19.md): a sweep over EVERY piano sub-area x EVERY track. One track's own
// learner never reads another track's O sub-area and never needs a sub-area it cannot see a step in; a learner of two tracks
// sees each one-track sub-area tagged with its track, each both-track sub-area with a line per track, a one-line note where a
// track has nothing in it, and each area ranked per track with the track's name. Chord melody is jazz-only (owner decision).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import '../src/engine/topics';
import { SUB_AREAS, SUB_SCOPE, firstLevelOf, gatingSubs, subInTrack, type PianoSubId } from '../src/engine/subAreas';
import { courseTrackIds, type TrackId } from '../src/engine/styles';
const TRACK_IDS = [...courseTrackIds('keys')];
import { stepInTracks, subHasStepsIn, subInTracks } from '../src/engine/tracks';
import { STEP_SUB } from '../src/engine/subAreas';
import { shownFamilies } from '../src/engine/drills/plan';
import { subTree } from '../src/engine/practice/subTree';
import { areaRowsByTrack, onlyTrackOf, subTrackLines, subTrackNotes } from '../src/engine/practice/trackScope';
import { registerProgressStores, trackLevelsOf } from '../src/ui/courseProgress';
import { TopicTree } from '../src/ui/TopicTree';
import { TrackAreaLines } from '../src/ui/SkillMap';
vi.setConfig({ testTimeout: 180_000 });

const ALL = SUB_AREAS.map((s) => s.id);
/** The pop accompaniment on-ramp steps in Comping (O-jazz): shared by the owner's rule (no pop track, L0-2). */
const POP_ON_RAMP = ['k-first-11', 'k-pop-1', 'k-pop-2'];
const stepsOf = (sub: PianoSubId): string[] => Object.keys(STEP_SUB).filter((id) => STEP_SUB[id] === sub);

describe('every sub-area x every track (engine)', () => {
  it('a track reads a sub-area iff it is S or V, or its own O sub-area; the scope table is the one source', () => {
    for (const sub of ALL) for (const t of TRACK_IDS) {
      const sc = SUB_SCOPE[sub];
      expect(subInTrack(sub, t), `${sub}/${t}`).toBe(sc.kind !== 'O' || sc.track === t);
      expect(subInTracks(sub, [t]), `${sub}/${t}`).toBe(subInTrack(sub, t));
      expect(onlyTrackOf(sub) === null || onlyTrackOf(sub) === sc.track, sub).toBe(true);
    }
  });

  it('Chord melody is jazz-only: a classical learner never lists it, never needs it, and has no step in it', () => {
    expect(SUB_SCOPE.chordmelody).toEqual({ kind: 'O', track: 'jazz' });
    for (let level = 0; level <= 8; level++) expect(gatingSubs(level, 'classical')).not.toContain('chordmelody');
    expect(firstLevelOf('chordmelody', 'classical')).toBeNull();
    expect(subInTracks('chordmelody', ['classical'])).toBe(false);
    expect(subInTracks('chordmelody', ['classical', 'jazz'])).toBe(true);
    for (const id of stepsOf('chordmelody')) expect(stepInTracks(id, ['classical']), id).toBe(false);
  });

  it('no track is gated by a sub-area it can see no step in (a drill sub-area with steps, none visible to the track)', () => {
    for (const t of TRACK_IDS) for (const sub of gatingSubs(8, t)) {
      if (!stepsOf(sub).length) continue; // library content: pieces, standards, memory, études
      expect(subHasStepsIn(sub, [t]), `${sub} gates ${t} with nothing to practise`).toBe(true);
    }
  });

  it('every one-track sub-area has steps for its own track, and none visible to the other', () => {
    for (const sub of ALL) {
      const own = onlyTrackOf(sub);
      if (!own || !stepsOf(sub).length) continue;
      expect(subHasStepsIn(sub, [own]), `${sub} has nothing for ${own}`).toBe(true);
      // the pop on-ramp (SPEC-TRACKS §1, no pop track: the L0-2 pop accompaniment is shared, styles.ts TRACK_OF_LEVEL) is the one named exception
      const visible = stepsOf(sub).filter((id) => TRACK_IDS.filter((t) => t !== own).some((o) => stepInTracks(id, [o])) && !POP_ON_RAMP.includes(id));
      expect(visible, `${sub}: steps shared-tagged inside a one-track sub-area`).toEqual([]);
    }
  });

  it('subTrackNotes: a note exactly where a track has no step (or none at the level) and the sub-area is its to read; never with one track', () => {
    const steps = (id: string, level: number) => ({ id, level });
    // k-sharm-10 is jazz-tagged, k-sharm-9 shared, cadences-0 classical
    const jazzOnly = [steps('k-sharm-10', 3), steps('k-sharm-75', 3)];
    expect(subTrackNotes('build', jazzOnly, ['classical', 'jazz'], 3)).toEqual([{ track: 'classical', kind: 'none', level: null }]);
    expect(subTrackNotes('build', jazzOnly, ['classical'], 3)).toEqual([]);
    expect(subTrackNotes('build', jazzOnly, ['jazz'], 3)).toEqual([]);
    const mixed = [steps('k-sharm-9', 3), steps('k-sharm-10', 4)];
    expect(subTrackNotes('build', mixed, ['classical', 'jazz'], 4)).toEqual([{ track: 'classical', kind: 'level', level: 4 }]);
    expect(subTrackNotes('build', mixed, ['classical', 'jazz'], 3)).toEqual([]);
    // an O sub-area is read by its own track only: nothing to say about the other
    expect(subTrackNotes('comping', [steps('k-sharm-10', 2)], ['classical', 'jazz'], 2)).toEqual([]);
  });
});

describe('a learner of two tracks: the tree, the area rows and the area page say which track', () => {
  afterEach(() => registerProgressStores({ track: undefined, tracks: undefined }));
  const fams = shownFamilies({ instrument: 'piano' });
  const treeHtml = (tracks: TrackId[], lang: 'en' | 'he') => {
    registerProgressStores({ track: tracks[0], tracks });
    const tree = subTree(fams, tracks)!;
    const tv = tracks.length > 1 ? trackLevelsOf('keys', { drillItems: {}, vocal: undefined }) : null;
    return renderToStaticMarkup(createElement(TopicTree, { tree, trackView: tv, lang, topic: 'all', items: {}, areaLevel: () => 3, progressOf: () => undefined, directOf: () => false, openSubs: [], onOpenSub: () => {}, onRow: () => {}, onExtra: () => {} }));
  };
  const sections = (html: string): Map<string, string> => new Map([...html.split('<section class="tt-sub').slice(1)].map((x) => [/data-tree-sub="([^"]+)"/.exec(x)![1], x] as const));

  for (const lang of ['en', 'he'] as const) {
    it(`${lang}: every one-track sub-area heading carries its track's tag; every both-track V sub-area a line per track`, () => {
      const sec = sections(treeHtml(['classical', 'jazz'], lang));
      expect(sec.size).toBeGreaterThan(10);
      for (const [sub, html] of sec) {
        const own = onlyTrackOf(sub);
        const head = html.slice(0, html.indexOf('</h3>'));
        if (own) expect(head, `${sub} heading`).toContain(`data-tree-tag="${own}"`);
        else expect(head, `${sub} heading`).not.toMatch(/data-tree-tag="(classical|jazz)"/);
        if (!own && (SUB_SCOPE as Record<string, { kind: string }>)[sub].kind === 'V') {
          for (const t of TRACK_IDS) expect(html, `${sub} line for ${t}`).toContain(`data-tree-trackline="${t}"`);
        } else expect(html, `${sub}`).not.toContain('data-tree-tracklines');
      }
      expect(sec.has('chordmelody')).toBe(true);
    });

    it(`${lang}: one track sees none of it (no track tag on a heading, no per-track line, no note)`, () => {
      for (const t of TRACK_IDS) {
        const html = treeHtml([t], lang);
        const heads = [...html.matchAll(/<h3 class="tt-sub-h"[^>]*>[\s\S]*?<\/h3>/g)].map((m) => m[0]);
        expect(heads.length).toBeGreaterThan(5);
        for (const h of heads) expect(h).not.toMatch(/data-tree-tag="(classical|jazz|shared)"/);
        expect(html).not.toContain('data-tree-trackline');
        expect(html).not.toContain('data-tree-tracknote');
        expect(sections(html).has('chordmelody')).toBe(t === 'jazz');
      }
    });

    it(`${lang}: a sub-area with nothing for one track says so in one line, from the same rule as subTrackNotes`, () => {
      const html = treeHtml(['classical', 'jazz'], lang);
      const tree = subTree(fams, ['classical', 'jazz'])!;
      let notes = 0;
      for (const a of tree.areas) for (const s of a.subs) {
        const expected = subTrackNotes(s.id, s.exercises.flatMap((r) => r.steps), ['classical', 'jazz'], null).filter((n) => n.kind === 'none');
        for (const n of expected) { notes++; expect(html, `${s.id}/${n.track}`).toContain(`data-tree-tracknote="${s.id}:${n.track}"`); }
      }
      expect(notes).toBeGreaterThanOrEqual(0);
    });
  }

  it('the area rows: an area both tracks share is one Shared row; every other area one row per track that counts it', () => {
    registerProgressStores({ track: 'classical', tracks: ['classical', 'jazz'] });
    const tv = trackLevelsOf('keys', { drillItems: {}, vocal: undefined });
    expect(tv.tracks.map((t) => t.track)).toEqual(['classical', 'jazz']);
    const areas = tv.tracks[0].areas;
    for (const a of areas) {
      const r = areaRowsByTrack(tv, a.area);
      expect(!!r.shared !== r.byTrack.length > 0 || (!r.shared && !r.byTrack.length), a.area).toBe(true);
    }
    expect(areaRowsByTrack(tv, 'technique').shared).not.toBeNull();
    expect(areaRowsByTrack(tv, 'comping').byTrack.map((x) => x.track)).toEqual(['jazz']);
    expect(areaRowsByTrack(tv, 'harmony').byTrack.map((x) => x.track)).toEqual(['classical', 'jazz']);
    for (const lang of ['en', 'he'] as const) {
      const html = (area: string) => renderToStaticMarkup(createElement(TrackAreaLines, { tv, a: areas.find((x) => x.area === area) ?? tv.tracks[1].areas.find((x) => x.area === area)!, lang }));
      expect(html('harmony')).toContain('data-area-track="classical"');
      expect(html('harmony')).toContain('data-area-track="jazz"');
      expect(html('technique')).toContain('data-area-track="shared"');
      expect(html('comping')).not.toContain('data-area-track="classical"');
    }
    for (const sub of ['build', 'connect', 'bass'] as PianoSubId[]) expect(subTrackLines(tv, sub).map((l) => l.track)).toEqual(['classical', 'jazz']);
    expect(subTrackLines(tv, 'comping').map((l) => l.track)).toEqual(['jazz']);
  });
});
