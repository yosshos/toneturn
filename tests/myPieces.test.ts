// Owner 2026-12-18 (repertoire, piano classical). His screen: Repertoire › Classical showed "First step" and then folded Level 1,
// Level 2 …, with no card at the top; opening Level 1 listed ONE of his learned pieces (the other sat behind "Show all 39").
//   1. ONE status comparator (engine/library/browse.ts): learned → in progress → the rest; ties by last practised, newest
//      first; then the list's own order. Every list of pieces uses it.
//   2. "My pieces" at the top of Repertoire and of the classical library: (owner 2026-12-20) in progress first, then learned.
//   3. Owner decision 2026-12-18: the Repertoire level needs no promotion round (3 learned pieces at tier ≥ t in ≥ 2 keys =
//      level t at once); his four learned pieces made him Repertoire Level 1.
//   4. Owner decision 2026-12-19: a learned étude counts ONLY in the Études area, never also in Repertoire. His Czerny 599-21
//      is an étude, so it moved to Études; the other three pieces (tiers 0, 1, 2) are Repertoire Level 0 until a third piece
//      at tier 1 is learned. The "My pieces" list still shows every learned piece, études included.
// The data below are the four rows of his toneturn_piece_state (tiers 0, 1, 1, 2, all learned) and the two he opened.
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { LIBRARY, libraryFor, libraryItem, libraryPieceId } from '../src/content/classicalLibrary';
import { labelOf } from '../src/content/library/pieceLabels';
import { browseLibrary, compareStanding, sortByStanding, type PieceStanding } from '../src/engine/library/browse';
import { standingOf, myPieces } from '../src/engine/piece/continue';
import { repStateOf } from '../src/engine/piece/repState';
import { courseAreas } from '../src/engine/progressView';
import type { PlanState, RepLog } from '../src/engine/piece/coach';
import type { Piece } from '../src/engine/piece/score';
import { etudeExercises, type RepPieceLike } from '../src/engine/repertoireArea';
import { libraryPreview, libraryStandings, MyPiecesList, myPieceCards, MY_PIECES_MAX } from '../src/ui/Pieces';
import type { StoredPiece } from '../src/storage/pieceStore';
import { axisSessionWrite } from '../src/engine/axisWrite';
import { mergeAxisRows, type AxisRow } from '../src/storage/axisRows';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const P = {
  title: 'T',
  tempo: 100,
  bars: Array.from({ length: 8 }, (_, i) => ({ number: String(i + 1), start: i * 4, beats: 4 })),
  notes: Array.from({ length: 32 }, (_, i) => ({ midi: 40 + i, start: i, dur: 1, hand: 'R', bar: Math.floor(i / 4) })),
} as unknown as Piece;

const run = (at: string, u: number, o: Partial<RepLog> = {}): RepLog => ({ at, chunk: 'all', tempo: Math.round(100 * u), acc: 1, clean: true, from: 0, to: 7, u, cold: true, ...o });
const planOf = (log: RepLog[], done: boolean, extra: Record<string, unknown> = {}) =>
  ({ target: 100, chunks: [{ id: 'all', kind: 'chunk', from: 0, to: 7, tempo: 60, status: 'open', recent: [], fails: 0, downs: 0, best: 0 }], order: ['all'], cursor: 'all', upsInRow: 0, repsOnCursor: 0, totalUps: 0, loop: null, burst: null, warm: [], day: '2026-12-01', fullRuns: [], done, log, ...extra }) as unknown as PlanState;

/** The owner's rows: id, last take, the run's u (tier 0, 1, 1, 2 on the library's own levels). */
const OWNER: { lib: string; at: string; u: number }[] = [
  { lib: 'behr-in-may', at: '2026-12-17T06:31:18.000Z', u: 1 },
  { lib: 'kohler-190-27', at: '2026-12-15T06:45:10.000Z', u: 1 },
  { lib: 'czerny-599-21', at: '2026-12-18T16:23:03.000Z', u: 1 },
  { lib: 'minuet-g-anh114', at: '2026-12-15T06:45:25.000Z', u: 0.986 },
];
const stored = (lib: string, plan: PlanState, addedAt = '2026-12-01T09:00:00.000Z'): StoredPiece => ({ id: libraryPieceId(lib), libId: lib, instrument: 'piano', piece: P, plan, addedAt, minutes: {} }) as StoredPiece;
const ownerPieces = (): StoredPiece[] => OWNER.map((o) => stored(o.lib, planOf([run(o.at, o.u)], true)));
/** Opened (staged) but never played: no log, no chunks. */
const opened = (lib: string) => stored(lib, planOf([], false), '2026-12-10T09:00:00.000Z');
const inProgress = (lib: string, at: string) => stored(lib, planOf([run(at, 0.5, { to: 3, chunk: 'c0' })], false));
/** Owner decision 2026-12-19: his Czerny 599-21 (an étude) counts in Études only, so Repertoire needs a third tier-1 piece. */
const bach = (at: string) => stored('bach-applicatio-994', planOf([run(at, 1)], true));
const third = (): StoredPiece[] => [...ownerPieces(), bach('2026-12-17T07:00:00.000Z')];
/** SPEC-ETUDES §14 (the catalogue latch opened 2026-12-21: every level holds its études): on the classical track the Repertoire
 *  level is the lower of Pieces and Études, so a Repertoire level needs a learned étude beside its pieces. There is no verified
 *  catalogue étude at tier 0 or 1 yet (the verified ones start at tier 2), and a learned étude of a higher tier counts for the
 *  lower level, so this is the lowest verified étude at or above the level, one whole clean run at target on two days. */
const learnedEtude = (level: number): StoredPiece[] => {
  const lib = (id: string) => libraryFor('piano').find((i) => libraryPieceId(i.id) === id.slice(4))!;
  const e = etudeExercises().filter((x) => x.tier >= level && labelOf(lib(x.id)).verified).sort((a, b) => a.tier - b.tier)[0];
  const libId = lib(e.id).id;
  // Études counts only a real étude (>= 150 notes), so the fixture gets a long score (as in test 4's Czerny)
  const long = { ...P, notes: Array.from({ length: 200 }, (_, i) => ({ midi: 40 + (i % 30), start: i, dur: 1, hand: 'R', bar: Math.floor(i / 8) })) } as unknown as Piece;
  const log = [run('2026-12-10T09:00:00.000Z', 1), run('2026-12-13T09:00:00.000Z', 1)];
  return [{ ...stored(libId, planOf(log, true)), piece: long }];
};
/** Third piece at tier 1 plus a learned étude for Level 1 (SPEC-ETUDES §14). */
const thirdWithEtudes = (): StoredPiece[] => [...third(), ...learnedEtude(1)];

describe('1. the one status comparator', () => {
  const L: PieceStanding = { status: 'learned', at: '2026-12-15T10:00:00Z' };
  const L2: PieceStanding = { status: 'learned', at: '2026-12-18T10:00:00Z' };
  const G: PieceStanding = { status: 'progress', at: '2026-12-19T10:00:00Z' };
  const R: PieceStanding = { status: 'rest' };
  it('learned, then in progress, then the rest; the newest practice first inside a group', () => {
    const xs = [R, G, L, L2];
    expect([...xs].sort(compareStanding)).toEqual([L2, L, G, R]);
  });
  it('a piece with no standing is "the rest"; a tie keeps the list order (stable), so the library order decides', () => {
    expect(sortByStanding(['a', 'b', 'c', 'd'], (x) => (x === 'c' ? L : x === 'b' ? G : undefined))).toEqual(['c', 'b', 'a', 'd']);
    expect(sortByStanding(['x', 'y', 'z'], () => R)).toEqual(['x', 'y', 'z']);
  });
  it('a stored piece: learned from its plan (also one clean run not yet marked), in progress with a take or a stage, else the rest', () => {
    expect(standingOf(ownerPieces()[0]).status).toBe('learned');
    expect(standingOf(ownerPieces()[0]).at).toBe('2026-12-17T06:31:18.000Z');
    expect(standingOf(inProgress('czerny-599-22', '2026-12-18T09:00:00Z')).status).toBe('progress');
    expect(standingOf(opened('bach-applicatio-994')).status).toBe('rest');
  });
});

describe('2. his Level 1: both learned pieces lead the group, inside the first rows, not behind "Show all 40"', () => {
  const piano = LIBRARY.filter((x) => x.instrument === 'piano');
  const ps = [...ownerPieces(), opened('bach-applicatio-994'), opened('czerny-821-17'), opened('minuet-f-anh113')];
  for (const lang of ['en', 'he'] as const)
    it(`${lang}: library order puts them at 1 and 19 (the bug); sorted by status they are the first two`, () => {
      const l1 = browseLibrary(piano, { level: 1 }, lang);
      expect(l1.length).toBe(40);
      expect(l1.findIndex((x) => x.id === 'kohler-190-27')).toBeGreaterThanOrEqual(8); // the old order hid it
      const st = libraryStandings(ps);
      const sorted = sortByStanding(l1, (x) => st.get(x.id));
      expect(sorted.slice(0, 2).map((x) => x.id)).toEqual(['czerny-599-21', 'kohler-190-27']);
      // the rest keep the library order
      expect(sorted.slice(2).map((x) => x.id)).toEqual(l1.filter((x) => !['czerny-599-21', 'kohler-190-27'].includes(x.id)).map((x) => x.id));
    });
  it('the library preview on My pieces: learned first (newest first), the rest in the library order', () => {
    const st = libraryStandings(ps);
    const prog = new Map(ps.map((sp) => [sp.libId!, {}]));
    const ids = libraryPreview(piano, prog, 8, st).map((x) => x.id);
    expect(ids.slice(0, 4)).toEqual(['czerny-599-21', 'behr-in-may', 'minuet-g-anh114', 'kohler-190-27']);
  });
});

describe('3. My pieces: the cards', () => {
  const ps = [...ownerPieces(), inProgress('czerny-599-22', '2026-12-18T17:00:00Z'), opened('bach-applicatio-994')];
  it('owner 2026-12-20: the one in progress first, then the learned ones newest first; an opened-but-unplayed piece is not in it', () => {
    const rows = myPieces(ps);
    expect(rows.map((r) => r.id)).toEqual([libraryPieceId('czerny-599-22'), libraryPieceId('czerny-599-21'), libraryPieceId('behr-in-may'), libraryPieceId('minuet-g-anh114'), libraryPieceId('kohler-190-27')]);
    expect(rows.map((r) => r.learned)).toEqual([false, true, true, true, true]);
  });
  it('shown whenever the learner has any started or learned piece; absent with none', () => {
    expect(myPieceCards([], 'en')).toEqual([]);
    expect(myPieceCards([opened('bach-applicatio-994')], 'en')).toEqual([]);
    expect(myPieceCards(ownerPieces(), 'en').length).toBe(4);
  });
  for (const lang of ['en', 'he'] as const)
    it(`${lang}: the block is headed "My pieces", each learned row carries the learned mark, with its legend`, () => {
      const html = renderToStaticMarkup(h(MyPiecesList, { rows: myPieceCards(ownerPieces(), lang), lang, onOpen: () => {} }));
      expect(html).toContain(lang === 'en' ? 'My pieces' : 'היצירות שלי');
      expect(html.match(/data-piece-mine-row=/g)?.length).toBe(MY_PIECES_MAX);
      expect(html).toContain('data-piece-mine-all="learned:4"');
      expect(html.match(/data-piece-markk="learned"/g)?.length).toBeGreaterThanOrEqual(MY_PIECES_MAX);
      expect(html).toContain('data-piece-marks-legend');
      expect(html).not.toMatch(/(^|[^\d])0%/);
    });
  it('up to MY_PIECES_MAX rows in each list, then "Show all N"', () => {
    const many = [...ownerPieces(), inProgress('czerny-599-22', '2026-12-18T17:00:00Z'), inProgress('czerny-599-25', '2026-12-18T17:01:00Z')];
    const html = renderToStaticMarkup(h(MyPiecesList, { rows: myPieceCards(many, 'en'), lang: 'en', onOpen: () => {} }));
    expect(html.match(/data-piece-mine-row=/g)?.length).toBe(2 + MY_PIECES_MAX);
    expect(html).toContain('data-piece-mine-all="learned:4"');
    expect(html).not.toContain('data-piece-mine-all="progress');
  });
});

describe('4. owner decision 2026-12-18: no Repertoire promotion round; 3 learned pieces at a tier in 2 keys are that level at once (études count in Études only, owner decision 2026-12-19)', () => {
  const rep = (ps: StoredPiece[], now = '2026-12-18T20:00:00Z') => courseAreas('keys', { items: {}, pieces: ps as unknown as RepPieceLike[], track: 'classical', now: Date.parse(now) }).find((a) => a.area === 'repertoire')!;
  it('the seeded rows credit tiers 0, 1, 1, 2 (the DB rows)', () => {
    const tiers = ownerPieces().map((sp) => repStateOf(sp.plan, { level: libraryItem(sp.libId!)!.level, verified: true, now: '2026-12-18T20:00:00Z' }).tier);
    expect(tiers).toEqual([0, 1, 1, 2]);
  });
  // owner decision 2026-12-19: his Czerny 599-21 (an étude) counts in Études only, so Repertoire has 3 pieces left (tiers 0, 1, 2)
  it('owner decision 2026-12-19: the learned étude counts in Repertoire · Études, never as a piece; the other three leave Repertoire at Level 0', () => {
    // (the real étude is long: Études counts only a real étude, ≥ 150 notes, so the fixture's czerny gets a long score)
    const long = { ...P, notes: Array.from({ length: 200 }, (_, i) => ({ midi: 40 + (i % 30), start: i, dur: 1, hand: 'R', bar: Math.floor(i / 8) })) } as unknown as Piece;
    const owner = ownerPieces().map((sp) => (sp.libId === 'czerny-599-21' ? { ...sp, piece: long } : sp));
    const areas = courseAreas('keys', { items: {}, pieces: owner as unknown as RepPieceLike[], track: 'classical', now: Date.parse('2026-12-18T20:00:00Z') });
    expect(areas.find((a) => a.area === 'repertoire')!.level).toBe(0);
    const rep0 = areas.find((a) => a.area === 'repertoire')!;
    // the étude is Études' (its line has a level), and its record is stored with Repertoire's (Pieces skips it on this track)
    expect(rep0.pieceSubs!.find((l) => l.sub === 'etudes')!.level).not.toBeNull();
    expect(rep0.persist?.passes.map((p) => p.exerciseId)).toContain(`rep:${libraryPieceId('czerny-599-21')}`);
    expect(myPieces(ownerPieces()).map((r) => r.id)).toContain(libraryPieceId('czerny-599-21')); // still listed under "My pieces"
  });
  it('Repertoire is Level 1 once a third piece at tier 1 is learned: no round waits, nothing is "ready" behind a check', () => {
    // SPEC-ETUDES §14: a learned étude is there too, so Études holds Level 1 as well
    const row = rep(thirdWithEtudes());
    expect(row.level).toBe(1);
    expect(row.round).toBeUndefined();
    expect(row.bar?.missing ?? []).not.toContain('round');
    expect(row.persist?.rankHW).toBe(1);
  });
  it('two pieces at a tier are not enough, and the level is the learner\'s even in the very session the third was learned', () => {
    expect(rep(ownerPieces().slice(0, 2)).level).not.toBe(1);
    // the third piece at tier 1 learned a minute ago: Level 1 at once
    const fresh = [...ownerPieces().filter((sp) => sp.libId !== 'czerny-599-21'), bach('2026-12-18T19:59:00.000Z'), ...learnedEtude(1)]; // SPEC-ETUDES §14: with a learned étude
    expect(rep(fresh, '2026-12-18T20:00:00Z').level).toBe(1);
  });
});

describe('5. the level a piece session raises is celebrated by the ONE session-end moment', () => {
  const at = (d: number) => new Date(Date.UTC(2026, 11, 18 + d, 18));
  const write = (rows: Record<string, AxisRow> | undefined, pieces: StoredPiece[], d: number) => {
    const r = axisSessionWrite({ course: 'keys', rows, pieces, deviceId: 'dev', now: at(d), day: at(d).toISOString().slice(0, 10), track: 'classical' });
    return { rows: mergeAxisRows(rows, r.rows)!, ups: r.ups, seeded: r.seeded };
  };
  it('the first write of a course is the silent seed (silentByTakes decides it in the app), the level it later reaches is a record', () => {
    const two = ownerPieces().slice(0, 2);
    const first = write(undefined, two, 0);
    expect(first.seeded).toBe(true);
    expect(first.ups).toEqual([]);
    // the session that learns the third piece at tier 1 (the étude counts in Études): Repertoire Level 1 at once (no round), recorded with its XP
    const next = write(first.rows, thirdWithEtudes(), 1); // SPEC-ETUDES §14: Études holds the level too
    const rep = next.ups.filter((u) => u.area === 'repertoire');
    expect(rep.map((u) => u.to)).toEqual([1]);
    // written once: the same pieces again make no second record
    expect(write(next.rows, thirdWithEtudes(), 1).ups.filter((u) => u.area === 'repertoire')).toEqual([]);
  });

  const walk = (dir: string): string[] => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : /\.tsx$/.test(f) ? [join(dir, f)] : []));
  it('every session-end frame hosts the shared moment: SessionFrame mounts ExitLevelUp; only the workout debrief (its own call) and the dev gallery opt out', () => {
    const frame = readFileSync('src/ui/session/SessionFrame.tsx', 'utf8');
    expect(frame).toMatch(/mode === 'exit' && !stale && !ownLevelUp && <ExitLevelUp lang=\{lang\} \/>/);
    const host = readFileSync('src/ui/session/ExitLevelUp.tsx', 'utf8');
    expect(host).toMatch(/writeAxisSession\(course\)/); // the one session-end write
    expect(host).toMatch(/useSessionLevelUps\(/);
    expect(host).toMatch(/<LevelUpMoment /);
    const optOut = walk('src/ui')
      .filter((f) => readFileSync(f, 'utf8').split('<SessionFrame').slice(1).some((t) => /\bownLevelUp\b/.test(t.slice(0, 400))))
      .map((f) => f.replace(/\\/g, '/'));
    expect(optOut.sort()).toEqual(['src/ui/dev/CreditGallery.tsx', 'src/ui/dev/GraphGallery.tsx', 'src/ui/session/WorkoutDebrief.tsx']);
    // a passed non-Ear round ends on the shared end card with the same host (Ear shows its own in App.tsx)
    expect(readFileSync('src/ui/RoundBrief.tsx', 'utf8')).toMatch(/run\.status === 'passed' && run\.cand\.kind !== 'ear-sprt' && <ExitLevelUp /);
  });
  it('the piece session ends on SessionFrame (exit), so a learned piece reaches the moment', () => {
    expect(readFileSync('src/ui/Pieces.tsx', 'utf8')).toMatch(/<SessionFrame\s+mode="exit"/);
    expect(readFileSync('src/ui/Pieces.tsx', 'utf8')).toMatch(/<ExitLevelUp lang=\{lang\} \/>/); // also over the learned celebration
  });
  // owner 2026-12-18: the studios end without a SessionFrame, so their level-ups showed only at the next app start
  it('the studios without a SessionFrame host the shared moment at their end: Back / Done leave through useExitMoment (the write, the moment, then out); a reharm run returns to a page that opens with it', () => {
    const src = (f: string) => readFileSync(f, 'utf8');
    const improv = src('src/ui/ImprovStudio.tsx');
    expect(improv).toMatch(/const exit = useExitMoment\(lang, onBack, courseOf\(settings\.activeCourse\)\.id\)/);
    expect(improv).toMatch(/\{exit\.host\}/);
    expect(improv).toMatch(/onClick=\{\(\) => \(stop\(\), exit\.leave\(\)\)\}/);
    expect(improv).not.toMatch(/\(stop\(\), onBack\(\)\)/); // no Back that skips the moment
    const drum = src('src/ui/DrumImprov.tsx');
    expect(drum).toMatch(/useExitMoment\(lang, onBack, 'drums'\)/);
    expect(drum).toMatch(/\{exit\.host\}/);
    expect(drum).toMatch(/onClick=\{exit\.leave\}/);
    // Encore's phrase runs are Drills runs (their end is Drills' SessionFrame); the module's own Back leaves through the
    // same hook, so no exit is silent
    const encore = src('src/ui/encore/Encore.tsx');
    expect(encore).toMatch(/const exitMoment = useExitMoment\(lang, \(\) => wayOut\.current\(\), courseOf\(settings\.activeCourse\)\.id\)/);
    expect(encore.match(/\{exitMoment\.host\}/g)?.length).toBe(1); // the home screen (the run is Drills')
    expect(encore).toMatch(/const leaveHome = \(\) => leaveVia\(p\.onBack\)/);
    expect(encore).not.toMatch(/onBack=\{p\.onBack\}|, p\.onBack, libBtn/); // no Back on the home screen that skips the moment
    // the level check ends on its result card: the host mounts there, so the write runs when the check is over
    expect(src('src/ui/ImprovCheck.tsx')).toMatch(/finished \? \(\s*<div className="is-result"[^>]*>[\s\S]*?<ExitLevelUp lang=\{lang\} course=\{course\} \/>/);
    const reharm = src('src/ui/ReharmStudio.tsx');
    expect(reharm).toMatch(/const exitMoment = <ExitLevelUp lang=\{lang\} \/>/);
    expect(reharm.match(/\{exitMoment\}/g)?.length).toBe(2); // the closed button and the open panel
    // the leaving hook settles once the write landed and no moment is open, and a write that never lands never traps the learner
    const host = src('src/ui/session/ExitLevelUp.tsx');
    expect(host).toMatch(/export function useExitMoment\(/);
    expect(host).toMatch(/onSettled/);
    expect(host).toMatch(/SETTLE_MAX_MS/);
    // one host for every module: the files that mount it or leave through the hook are exactly these
    const users = walk('src/ui')
      .filter((f) => /useExitMoment\(|<ExitLevelUp/.test(readFileSync(f, 'utf8')))
      .map((f) => f.replace(/\\/g, '/'))
      .sort();
    expect(users).toEqual(['src/ui/DrumImprov.tsx', 'src/ui/ImprovCheck.tsx', 'src/ui/ImprovStudio.tsx', 'src/ui/Pieces.tsx', 'src/ui/ReharmStudio.tsx', 'src/ui/RoundBrief.tsx', 'src/ui/encore/Encore.tsx', 'src/ui/session/ExitLevelUp.tsx', 'src/ui/session/SessionFrame.tsx']);
  });
});
