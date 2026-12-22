// Owner 2026-12-19 (AUDIT-FIRSTRUN B1, B2, S5, S6, S11): ONE rule decides every surface. For a classical-only and a jazz-only
// piano learner, nothing a screen lists is tagged only for the other track: the skill map, Drills by topic and by key, the games
// list, the practice hub, the repertoire line, the workout's game, the path's games, and the course start (promise, ladder,
// goals, the first take and the day-3 moment). The rule is tracks.ts (stepInTracks, levelsInTracks, subHasStepsIn,
// areaInTracks) plus gameTrack.ts; a surface that filters by itself shows up here as a leak.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { catalog } from '../src/engine/drills/generate';
import { buildKeyIndex, narrowKeyIndex } from '../src/engine/drills/keyIndex';
import { subTree } from '../src/engine/practice/subTree';
import { aheadIn } from '../src/engine/practice/levelBar';
import { areaInTracks, levelsInTracks, soleTrack, stepInTracks, stepTrackTag, subHasStepsIn, subInTracks } from '../src/engine/tracks';
import { STEP_SUB, SUB_SCOPE, type PianoSubId } from '../src/engine/subAreas';
import { trackOfTag, type TrackId } from '../src/engine/styles';
import { JAZZ_GAMES } from '../src/engine/courses';
import { gameInTracks, gameTrackOf } from '../src/engine/gameTrack';
import { drillsBlurb } from '../src/ui/drillAreas';
import { courseGames } from '../src/ui/courseRows';
import { GAMES2, gameBlurb } from '../src/ui/Arcade';
import { navCtxOf, practicePlaces } from '../src/ui/navRegistry';
import { workoutGame } from '../src/engine/workout2';
import { entryGaps, entryTrackOf, goalsOf, ladderOf, promiseOf, realMusicFor, tasteFor, TRACK_ENTRY, type SelfReport } from '../src/engine/courseStart';
import { registerProgressStores } from '../src/ui/courseProgress';
import { SkillMap } from '../src/ui/SkillMap';
import { CourseContext, type CourseCtx } from '../src/ui/courseContext';
import { STRINGS } from '../src/i18n/strings';
import type { Progress } from '../src/storage/progress';
vi.setConfig({ testTimeout: 180_000 });

const LEARNERS: { name: string; tracks: TrackId[]; other: TrackId }[] = [
  { name: 'classical-only', tracks: ['classical'], other: 'jazz' },
  { name: 'jazz-only', tracks: ['jazz'], other: 'classical' },
];
/** The step is another track's alone (a shared or untagged step is everyone's). */
const ownedBy = (id: string): TrackId | null => { const t = stepTrackTag(id); return t === undefined ? null : trackOfTag(t); };
const FAMS = catalog();

describe.each(LEARNERS)('$name learner: no surface lists the other track\'s content', ({ tracks, other }) => {
  afterEach(() => registerProgressStores({ track: undefined, tracks: undefined }));

  it('the one rule: levelsInTracks and stepInTracks agree, and the other track\'s steps are all gone', () => {
    for (const f of FAMS) {
      const kept = levelsInTracks(f.levels, tracks).map((l) => l.id);
      for (const l of f.levels) {
        expect(kept.includes(l.id), l.id).toBe(stepInTracks(l.id, tracks));
        if (ownedBy(l.id) === other) expect(kept, l.id).not.toContain(l.id);
      }
    }
  });

  it('Drills by topic: no row is a sub-area or a step of the other track', () => {
    const tree = subTree(FAMS, tracks)!;
    const seen: string[] = [];
    for (const a of tree.areas) for (const s of a.subs) {
      expect(subInTracks(s.id as PianoSubId, tracks), `sub ${s.id}`).toBe(true);
      for (const ex of s.exercises) for (const st of ex.steps) { seen.push(st.id); expect(ownedBy(st.id), st.id).not.toBe(other); }
    }
    for (const ex of tree.loose) for (const st of ex.steps) expect(ownedBy(st.id), st.id).not.toBe(other);
    expect(seen.length).toBeGreaterThan(0);
  });

  // owner 2026-12-19 (walk 2): the WORDS a screen shows follow the same rule as the steps it lists. A classical-only learner reads
  // no jazz vocabulary (Drills rows, the Practice line, the Drills line); a jazz-only learner's course start names no pop.
  it('words: a classical-only learner reads no jazz vocabulary on Drills, Practice or the Drills line', () => {
    if (other !== 'jazz') return;
    const jazzWords = /jazz|\blicks?\b|comping|voicing|bebop|standard|ג׳אז|(?<![א-ת])ליקים?(?![א-ת])|וויסינג|סטנדרט/i; // (ליווי is accompaniment: a classical word too)
    const tree = subTree(FAMS, tracks)!;
    const rows: string[] = [];
    for (const a of tree.areas) for (const s of a.subs) for (const ex of s.exercises) rows.push(ex.name.en, ex.name.he);
    for (const ex of tree.loose) rows.push(ex.name.en, ex.name.he);
    for (const r of rows) expect(r, r).not.toMatch(jazzWords);
    const places = practicePlaces(navCtxOf({ active: 'keys', examPrep: false, jazzOn: true, jazzFocus: false, tracks }));
    for (const p of places) for (const w of [p.label.en, p.label.he, p.blurb?.en ?? '', p.blurb?.he ?? '']) expect(w, `${p.hub} ${w}`).not.toMatch(jazzWords);
    for (const lg of ['en', 'he'] as const) expect(drillsBlurb('keys', tracks)[lg], lg).not.toMatch(jazzWords);
    // the Drills card in Play / Practice games says the track's material, not the shared piano line (Hanon, Barry Harris, voicings)
    const drillsGame = GAMES2.find((g) => g.id === 'drills')!;
    for (const lg of ['en', 'he'] as const) expect(gameBlurb(drillsGame, 'keys', tracks, lg), lg).not.toMatch(/jazz|Harris|voicing|ג׳אז|האריס|וויסינג/i);
    // (owner walk 2026-12-19: "Pop accompaniment" in a classical learner's Drills; pop is not offered by default in either track)
    for (const r of rows) expect(r, r).not.toMatch(/\bpop\b|פופ/i);
  });

  it('words: the Drills card of a jazz-only learner names no classical material', () => {
    if (other !== 'classical') return;
    const drillsGame = GAMES2.find((g) => g.id === 'drills')!;
    for (const lg of ['en', 'he'] as const) expect(gameBlurb(drillsGame, 'keys', tracks, lg), lg).not.toMatch(/Hanon|étude|etude|האנון|אטיוד/i);
    // the one-track card is not the shared line; a learner of both tracks keeps the shared one
    expect(gameBlurb(drillsGame, 'keys', ['classical', 'jazz'], 'en')).toBe(drillsGame.en[1]);
  });

  it('Drills by topic: a row name is said once (a narrowed row is not named by a family title shown under two sub-areas)', () => {
    const seen = new Map<string, string>();
    const tree = subTree(FAMS, tracks)!;
    for (const a of tree.areas) for (const s of a.subs) for (const ex of s.exercises) for (const w of [ex.name.en, ex.name.he]) {
      expect(seen.get(w) ?? `${a.id}/${s.id}`, `"${w}" under ${a.id}/${s.id}`).toBe(`${a.id}/${s.id}`);
      seen.set(w, `${a.id}/${s.id}`);
    }
  });

  it('words: a jazz-only learner\'s course start names no pop', () => {
    if (other !== 'classical') return;
    const t = entryTrackOf('keys', tracks);
    const popWords = /\bpop\b|3\+3\+2|פופ/i;
    const words: string[] = [JSON.stringify(promiseOf('keys', t)), JSON.stringify(ladderOf('keys', t)), JSON.stringify(goalsOf('keys', t))];
    for (const r of ['new', 'bit', 'well'] as SelfReport[]) for (const d of [tasteFor('keys', r, false, t), tasteFor('keys', r, true, t), realMusicFor('keys', r, t)]) {
      words.push(JSON.stringify(d.title), JSON.stringify(d.blurb));
      if (d.run.kind === 'drills') for (const p of d.run.picks) { expect(p.level, d.id).not.toMatch(/^k-pop/); expect(p.band?.style ?? '', d.id).not.toBe('pop'); }
    }
    for (const w of words) expect(w, w).not.toMatch(popWords);
  });

  it('Drills by key: every entry and every general family step is in the learner\'s tracks', () => {
    const idx = narrowKeyIndex(buildKeyIndex(FAMS, 'difficulty'), tracks);
    let n = 0;
    for (const groups of Object.values(idx.pages)) for (const roles of Object.values(groups)) for (const entries of Object.values(roles)) for (const e of entries ?? []) { n++; expect(ownedBy(e.level.id), e.level.id).not.toBe(other); }
    for (const f of idx.general) for (const l of f.levels) expect(ownedBy(l.id), l.id).not.toBe(other);
    expect(n).toBeGreaterThan(0);
  });

  it('games list, the workout game and the path\'s games carry no other-track game', () => {
    const list = courseGames('keys', true, tracks);
    expect(list.length).toBeGreaterThan(0);
    for (const g of list) expect(gameTrackOf(g) === other, g).toBe(false);
    for (const g of JAZZ_GAMES) expect(gameInTracks(g, tracks), g).toBe(tracks.includes('jazz'));
    for (const day of ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07']) for (const jz of ['on', 'focus'] as const) {
      const g = workoutGame('keys', day, jz, tracks);
      if (g) expect(gameTrackOf(g) === other, `${day} ${jz} ${g}`).toBe(false);
    }
  });

  it('practice hub: places and their lines follow the tracks (no Improvise place on the piano: it is inside Drills)', () => {
    const places = practicePlaces(navCtxOf({ active: 'keys', examPrep: false, jazzOn: true, jazzFocus: false, tracks }));
    const text = JSON.stringify(places);
    expect(places.length).toBeGreaterThan(0);
    if (soleTrack(tracks) === 'classical') {
      expect(places.some((p) => p.hub === 'improv')).toBe(false);
      expect(text).not.toMatch(/Jazz standards|ג׳אז/);
    }
    // SPEC-IMPROV-FOLD §8 (owner 2026-12-20): the piano's improvisation lives inside Drills, so no track has an Improvise place; the
    // Drills line says it for a learner who has the jazz track, and a classical-only learner's line does not (the first test above)
    expect(places.some((p) => p.hub === 'improv')).toBe(false);
    if (tracks.includes('jazz')) expect(places.find((p) => p.hub === 'drills')?.blurb?.en).toMatch(/improvisation/);
  });

  it('the skill map lists no family and no sub-area of the other track', () => {
    registerProgressStores({ track: tracks[0], tracks });
    const ctx: CourseCtx = { active: 'keys', mine: ['keys'], open: () => {}, examPrep: false, setExamPrep: () => {}, jazzOn: false, jazzFocus: false, tracks };
    const progress = { lessons: {}, history: [] } as unknown as Progress;
    const html = renderToStaticMarkup(h(CourseContext.Provider, { value: ctx }, h(SkillMap, { t: STRINGS.en, lang: 'en', progress, onBack: () => {}, onPractice: () => {}, onPlacement: () => {} })));
    for (const m of html.matchAll(/data-fam-row="([^"]+)"/g)) expect(levelsInTracks(FAMS.find((f) => f.id === m[1])!.levels, tracks).length, m[1]).toBeGreaterThan(0);
    expect(areaInTracks('improv', tracks)).toBe(tracks.includes('jazz'));
  });

  it('the "from Level n" ahead lists name no sub-area the learner has no step in', () => {
    for (const area of ['technique', 'etudes', 'touch', 'time', 'harmony', 'comping', 'solo', 'improv', 'byear', 'reading', 'repertoire']) for (let next = 0; next <= 8; next++) for (const a of aheadIn(area, next, tracks[0])) expect(subHasStepsIn(a.sub, tracks), `${area} L${next} ${a.sub}`).toBe(true);
  });

  it('a sub-area whose drill steps are all the other track\'s is hidden', () => {
    const subs = [...new Set(Object.values(STEP_SUB))] as PianoSubId[];
    for (const s of subs) {
      const ids = Object.keys(STEP_SUB).filter((k) => STEP_SUB[k] === s);
      if (ids.length && ids.every((id) => ownedBy(id) === other)) expect(subHasStepsIn(s, tracks), s).toBe(false);
    }
    for (const [s, sc] of Object.entries(SUB_SCOPE)) if (sc.kind === 'O' && sc.track === other) expect(subInTracks(s as PianoSubId, tracks), s).toBe(false);
  });

  it('course start: promise, ladder, goals, the first take and the day-3 moment are the learner\'s track\'s', () => {
    const t = entryTrackOf('keys', tracks);
    expect(t).toBe(tracks[0]);
    const otherWords = other === 'jazz' ? /jazz|blues|swing|standard|comp\b|ג׳אז|בלוז|סטנדרט/i : /classical|étude|sonatina|קלאסי|סונטינה/i;
    const words: string[] = [JSON.stringify(promiseOf('keys', t)), JSON.stringify(ladderOf('keys', t)), JSON.stringify(goalsOf('keys', t))];
    expect(ladderOf('keys', t)).toHaveLength(4);
    expect(goalsOf('keys', t).length).toBeGreaterThan(0);
    for (const r of ['new', 'bit', 'well'] as SelfReport[]) for (const d of [tasteFor('keys', r, false, t), tasteFor('keys', r, true, t), realMusicFor('keys', r, t)]) {
      words.push(JSON.stringify(d.title), JSON.stringify(d.blurb));
      if (d.run.kind === 'drills') for (const p of d.run.picks) {
        if (p.level.startsWith('real:')) { expect(other === 'jazz' ? p.level : '', `${d.id} ${p.level}`).not.toMatch(/blues|swing/); continue; }
        expect(ownedBy(p.level), `${d.id} ${p.level}`).not.toBe(other);
        if (other === 'jazz') { expect(p.band?.style ?? '', d.id).not.toMatch(/swing|shuffle/); expect(JSON.stringify(p.band?.chart ?? []), d.id).not.toMatch(/7/); }
      }
      if (d.run.kind === 'lesson') for (const it of d.run.items as { level?: string }[]) if (it.level) expect(ownedBy(it.level), `${d.id} ${it.level}`).not.toBe(other);
    }
    for (const w of words) expect(w, w).not.toMatch(otherWords);
  });
});

describe('a learner of two tracks reads the course default; a track with no text is a named gap', () => {
  it('both tracks (or none recorded) follow the registry default track, not a track of their own', () => {
    expect(entryTrackOf('keys', ['classical', 'jazz'])).toBe(entryTrackOf('keys', undefined));
    expect(entryTrackOf('keys', ['jazz', 'classical'])).toBe(entryTrackOf('keys', []));
    expect(entryTrackOf('ear', ['classical'])).toBeNull(); // a course without tracks keeps its own tables
  });
  it('every track of the piano has its entry text (no fallback to the other track)', () => {
    expect(entryGaps()).toEqual([]);
    expect(Object.keys(TRACK_ENTRY.keys ?? {}).sort()).toEqual(['classical', 'jazz']);
    expect(JSON.stringify(promiseOf('keys', 'classical'))).not.toEqual(JSON.stringify(promiseOf('keys', 'jazz')));
  });
});
